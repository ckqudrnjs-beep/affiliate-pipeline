/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬 12/16 BK: 새 지도 '소금장터' 그리기(island-world.js build 가 world.town 이면 여기로 넘김).
// 건물·길·소품 모양은 코드로, 겉면은 실사 무늬(tex/town/*.jpg, Poly Haven CC0: 색·울퉁불퉁·거칠기+그늘 세 장).
// 같은 재질은 칸(3×3)마다 한 덩어리로 합쳐 그림(그리기 호출 수 고정). 되풀이 소품은 InstancedMesh. 매 장면 새로 만드는 것 없음.
window.ISLE_TOWN = (() => {
  "use strict";
  let THREE, H, LOW = false;   // LOW = 폰·약한 기기(build 에서 정함)
  const setLow = v => { LOW = v; };
  const S = () => window.ISLE_SIM;
  // r3(12/16 비평 '방이 빈 상자' 3번째 → 방법 바꿈): 방 가구는 Poly Haven CC0 모델 7개(models/town/furniture.glb: 모양만, 무늬는 아틀라스 jpg 한 장).
  // 파일을 미리 받아 두고(작음 ≈140KB), 판을 만들 때 다 왔으면 모델로, 아직이면 예전 상자 모양으로 그림(판 계산과 무관)
  const FM = { ready: false, m: {} };
  // 12/16 감독관: 섬만 하는 사람은 받지 않게 마을을 지을 때 처음 받음. 받기 전에 지은 방은 받은 뒤 방 안 살림만 다시 구움(FM.cbs)
  FM.cbs = [];
  function loadFurn() {
    if (FM.ready || FM.loading) return; FM.loading = true;
    try { fetch("models/town/furniture.glb?v=20261216_town7").then(r => r.ok ? r.arrayBuffer() : null).then(ab => { if (ab && parseGlb(ab, FM.m)) FM.ready = true; if (FM.ready) { const cb = FM.cbs.splice(0); for (const f of cb) try { f(); } catch (e) { console.warn(e); } } }).catch(() => {}); } catch (e) {}
  }
  // 12/17 BK '광장·건물 실사': 거리 소품 모델(models/town/street.glb, Poly Haven CC0: 장사 의자·말린 셔터 — 모양만, 무늬는 아틀라스 jpg 한 장).
  // 가구와 같은 방식: 판을 만들 때 아직이면 예전 모양(대신 그림 묶음)으로 그리고, 받으면 대신 그림을 떼고 모델 한 덩어리로 바꿈(그리기 호출 +1, 그림자 +1)
  const SM = { ready: false, m: {}, cbs: [] };
  function loadStreet() {
    if (SM.ready || SM.loading) return; SM.loading = true;
    try { fetch("models/town/street.glb?v=20261217_art2").then(r => r.ok ? r.arrayBuffer() : null).then(ab => { if (ab && parseGlb(ab, SM.m)) SM.ready = true; if (SM.ready) { const cb = SM.cbs.splice(0); for (const f of cb) try { f(); } catch (e) { console.warn(e); } } }).catch(() => {}); } catch (e) {}
  }
  function parseGlb(ab, out) {   // 우리가 만든 glb(KHR_mesh_quantization: 자리 float · 법선 int8 · 무늬 uint16)를 바로 읽음
    const dv = new DataView(ab); if (dv.getUint32(0, true) !== 0x46546C67) return false;
    const jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jl))), bo = 20 + jl + 8;
    const A = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], C = { 5120: Int8Array, 5123: Uint16Array, 5126: Float32Array }[a.componentType], off = bo + (v.byteOffset || 0) + (a.byteOffset || 0); return new C(ab.slice(off, off + a.count * n * C.BYTES_PER_ELEMENT)); };
    for (const nd of J.nodes) {
      const pr = J.meshes[nd.mesh].primitives[0], P = A(pr.attributes.POSITION), N8 = A(pr.attributes.NORMAL), U16 = A(pr.attributes.TEXCOORD_0), I = A(pr.indices), cnt = P.length / 3;
      const n = new Float32Array(cnt * 3), u = new Float32Array(cnt * 2), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      for (let i = 0; i < cnt; i++) { for (let k = 0; k < 3; k++) { n[i * 3 + k] = N8[i * 4 + k] / 127; const q = P[i * 3 + k]; if (q < mn[k]) mn[k] = q; if (q > mx[k]) mx[k] = q; } u[i * 2] = U16[i * 2] / 65535; u[i * 2 + 1] = U16[i * 2 + 1] / 65535; }
      out[nd.name] = { p: P, n, u, i: I, s: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]], y0: mn[1] };
    }
    return true;
  }
  // 모델을 상자(폭 w · 높이 h · 깊이 d, 바닥 가운데 x,y,z, y축 회전 rot)에 맞춰 묶음 g 에 구움. 앞 = +z
  function bakeModel(g, key, x, y, z, rot, w, h, d, tint, src) {
    const M = (src || FM.m)[key]; if (!M) return false;
    const kx = w / M.s[0], ky = h / M.s[1], kz = d / M.s[2], c = Math.cos(rot), s = Math.sin(rot), v0 = g.v, cnt = M.p.length / 3, t = tint || WHITE;
    for (let i = 0; i < cnt; i++) {
      const lx = M.p[i * 3] * kx, ly = (M.p[i * 3 + 1] - M.y0) * ky, lz = M.p[i * 3 + 2] * kz;
      g.p.push(x + lx * c + lz * s, y + ly, z - lx * s + lz * c);
      let nx = M.n[i * 3] / kx, ny = M.n[i * 3 + 1] / ky, nz = M.n[i * 3 + 2] / kz; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      g.n.push(nx * c + nz * s, ny, -nx * s + nz * c); g.u.push(M.u[i * 2], M.u[i * 2 + 1]);
      const ao = 0.72 + 0.28 * Math.min(1, ly / 0.35);   // 바닥 쪽 그늘
      g.c.push(t[0] * ao, t[1] * ao, t[2] * ao);
    }
    for (let i = 0; i < M.i.length; i++) g.i.push(M.i[i] + v0); g.v += cnt;
    return true;
  }
  // 가구 아틀라스(4×2 칸): 모델 7칸 + 마지막 칸은 그려 넣는 꾸밈 2×2(깔개 둘 · 바다 그림 · 달력). uv 는 glTF 식(위가 0, flipY 끔)
  const DECO = i => { const u0 = 0.75 + (i % 2) * 0.125, v0 = 0.5 + Math.floor(i / 2) * 0.25; return [u0 + 0.004, v0 + 0.25 - 0.004, u0 + 0.125 - 0.004, v0 + 0.004]; };   // box uvr: [좌, 아래, 우, 위]
  // 12/23 '여러 판 이어 하기': 판마다 새로 받아 올리던 큰 그림(한 장 8MB)이 그래픽 메모리에 쌓였음 → 크기마다 한 장만 두고 같이 씀
  const ONCE = {};
  function once(k, f) { if (!ONCE[k]) { ONCE[k] = f(); ONCE[k].userData._shared = 1; } return ONCE[k]; }
  function furnAtlas(tier) {
    const t = new THREE.Texture(); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = tier >= 1024 ? 4 : 1;
    const img = new Image();
    img.onload = () => {
      const W = tier >= 1024 ? img.width : Math.min(img.width, 1024), Hh = W / 2, c = cvs(W, Hh, g => {
        g.drawImage(img, 0, 0, W, Hh);
        const cs = W / 8, R = ISLE_SIM.rng(4242);
        const cell = (i, f) => { g.save(); g.translate(W * 0.75 + (i % 2) * cs, Hh * 0.5 + Math.floor(i / 2) * cs); f(g, cs); g.restore(); };
        const rug = (a, b2, c2) => (g2, n) => { g2.fillStyle = a; g2.fillRect(0, 0, n, n); g2.strokeStyle = b2; g2.lineWidth = n * 0.06; g2.strokeRect(n * 0.06, n * 0.06, n * 0.88, n * 0.88); g2.lineWidth = n * 0.02; g2.strokeStyle = c2; g2.strokeRect(n * 0.14, n * 0.14, n * 0.72, n * 0.72);
          for (let k = 0; k < 5; k++) for (let j = 0; j < 5; j++) { const x = n * (0.24 + k * 0.13), y = n * (0.24 + j * 0.13); g2.fillStyle = (k + j) % 2 ? b2 : c2; g2.beginPath(); g2.moveTo(x, y - n * 0.04); g2.lineTo(x + n * 0.04, y); g2.lineTo(x, y + n * 0.04); g2.lineTo(x - n * 0.04, y); g2.fill(); }
          for (let k = 0; k < 900; k++) { g2.fillStyle = `rgba(0,0,0,${0.03 + R() * 0.05})`; g2.fillRect(R() * n, R() * n, 1 + R() * 2, 1 + R() * 2); } };
        cell(0, rug("#8a2e2a", "#e8c27a", "#2a3a5a")); cell(1, rug("#c8b48a", "#3a5a7a", "#8a3a2a"));
        cell(2, (g2, n) => { const gr = g2.createLinearGradient(0, 0, 0, n); gr.addColorStop(0, "#9cc4e4"); gr.addColorStop(0.55, "#e8eef0"); gr.addColorStop(0.56, "#3a7aa0"); gr.addColorStop(1, "#1e4a6a"); g2.fillStyle = gr; g2.fillRect(0, 0, n, n);   // 바다 그림(돛단배·갈매기)
          g2.fillStyle = "#f4f0e6"; g2.beginPath(); g2.moveTo(n * 0.5, n * 0.22); g2.lineTo(n * 0.5, n * 0.5); g2.lineTo(n * 0.3, n * 0.5); g2.fill(); g2.fillStyle = "#6a3a2a"; g2.fillRect(n * 0.28, n * 0.5, n * 0.3, n * 0.05);
          g2.strokeStyle = "#2a2a2a"; g2.lineWidth = n * 0.012; for (const [x, y] of [[0.72, 0.2], [0.8, 0.28]]) { g2.beginPath(); g2.moveTo(n * x - n * 0.04, n * y); g2.quadraticCurveTo(n * x - n * 0.02, n * y - n * 0.02, n * x, n * y); g2.quadraticCurveTo(n * x + n * 0.02, n * y - n * 0.02, n * x + n * 0.04, n * y); g2.stroke(); } });
        cell(3, (g2, n) => { g2.fillStyle = "#f6f2e8"; g2.fillRect(0, 0, n, n); g2.fillStyle = "#c83a2e"; g2.fillRect(0, 0, n, n * 0.2); g2.fillStyle = "#fff"; g2.font = `bold ${Math.round(n * 0.13)}px sans-serif`; g2.textAlign = "center"; g2.fillText("12", n / 2, n * 0.15);   // 달력
          g2.fillStyle = "#3a3a3a"; g2.font = `${Math.round(n * 0.07)}px sans-serif`; for (let d = 0; d < 31; d++) { const k = d % 7, j = Math.floor(d / 7); g2.fillStyle = k === 0 ? "#c83a2e" : "#3a3a3a"; g2.fillText(String(d + 1), n * (0.1 + k * 0.133), n * (0.33 + j * 0.15)); } });
      });
      t.image = c; t.needsUpdate = true;
    };
    img.src = "models/town/furniture_atlas" + (tier >= 1024 ? "" : "_512") + ".jpg?v=20261216_town6";
    return t;
  }
  function streetAtlas(tier) {   // 거리 소품 아틀라스(2×1: 장사 의자 · 셔터). glTF 식 uv(flipY 끔)
    const t = new THREE.Texture(); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = tier >= 1024 ? 4 : 1;
    const img = new Image(); img.onload = () => { t.image = img; t.needsUpdate = true; };
    img.src = "models/town/street_atlas" + (tier >= 1024 ? "" : "_512") + ".jpg?v=20261217_art2";
    return t;
  }
  // 무늬 한 장이 덮는 길이(m)
  const TILE = { plaster: 2.6, brick: 2.2, concrete: 3.2, paintwood: 1.6, corrugated: 2.0, rooftile: 2.4, asphalt: 4.5, pavers: 2.2, cobble: 2.6, shutter: 2.0, planks: 1.8, inwall: 2.6, infloor: 2.0, yard: 3.4, slate: 1.7, tingate: 3.0, block: 1.6 };
  // 재질: 무늬 묶음 · 그늘 올림 · 테두리 빛 · 금속
  const MDEF = {
    plaster: ["plaster", 0.07, 0.18], brick: ["brick", 0.07, 0.18], concrete: ["concrete", 0.07, 0.16], paintwood: ["paintwood", 0.08, 0.16],
    corrugated: ["corrugated", 0.07, 0.2, 0.45], rooftile: ["rooftile", 0.06, 0.2], asphalt: ["asphalt", 0.05, 0.08], pavers: ["pavers", 0.06, 0.1],
    cobble: ["cobble", 0.06, 0.1], shutter: ["shutter", 0.08, 0.16, 0.4], planks: ["planks", 0.08, 0.14], inwall: ["plaster", 0.26, 0.06], infloor: ["planks", 0.16, 0.05], yard: ["concrete", 0.06, 0.08],
    slate: ["slate", 0.06, 0.2], tingate: ["tingate", 0.07, 0.18, 0.25], block: ["block", 0.07, 0.16],   // 12/22 BK 가 GPT 로 그려 준 겉면: 골 시멘트 지붕 · 푸른 철문 · 블록 담장
  };
  const texCache = {};
  function loadTex(name, kind, tier, srgb) {
    const sz = kind === "r" ? (tier >= 1024 ? "512" : "512") : (tier >= 1024 ? "1k" : "512");
    const key = name + kind + tier;
    if (texCache[key]) return texCache[key];
    const t = new THREE.Texture();
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = tier >= 1024 ? 8 : 2;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    const img = new Image();
    img.onload = () => {
      if (tier < 512) {   // 가장 낮은 단계: 512 를 256 으로 줄여 씀(메모리·대역)
        const c = document.createElement("canvas"); c.width = c.height = 256; c.getContext("2d").drawImage(img, 0, 0, 256, 256); t.image = c;
      } else t.image = img;
      t.needsUpdate = true;
    };
    img.src = "tex/town/" + name + "_" + kind + "_" + sz + ".jpg?v=20261216";
    return (texCache[key] = t);
  }
  // r3(비평 '방 안 벽에 비스듬한 햇빛 띠' 3번째 → 방법 바꿈): 방 안에만 쓰는 재질은 해(첫 방향 빛)를 받지 않음 — 그림자 지도 해상도·치우침 탓에
  // 천장·벽 이음에서 새던 햇빛을 원천 차단. 방 안은 반구광·따뜻한 바닥 반사·천장 등으로 밝힘
  function sunKill(m) {
    return H.patch(m, "sunkill", sh => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin.replace("vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\t#endif", "vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\t#endif\n\t\t#if ( UNROLLED_LOOP_INDEX == 0 )\n\t\tdirectLight.color *= 0.0;\n\t\t#endif"));
    });
  }
  function inMat(src) {   // 방 안 살림용 복사본(같은 무늬·같은 덧칠 + 해 끔)
    const m = src.clone(); m.userData = {}; for (const p of src.userData.patches || []) H.patch(m, p.key, p.fn); return sunKill(m);
  }
  function makeMats(tier) {
    const M = {};
    for (const k in MDEF) {
      const [set, lift, rim, metal] = MDEF[k], arm = loadTex(set, "r", tier, false);
      const m = new THREE.MeshStandardMaterial({ map: loadTex(set, "d", tier, true), normalMap: loadTex(set, "n", tier, false), roughnessMap: arm, aoMap: arm, aoMapIntensity: 0.85, vertexColors: true, roughness: 1, metalness: metal ? metal : 0 });
      if (metal) m.metalnessMap = arm;
      if (k === "asphalt" || k === "cobble" || k === "pavers" || k === "yard") m.normalScale.set(1.2, 1.2);
      M[k] = H.lit(m, lift, rim);
      const CC = { concrete: [0.84, 0.9, 1.3], yard: [0.84, 0.9, 1.3], pavers: [0.78, 1.1, 1.8], paintwood: [0.95, 0.97, 1.08] }[k];   // 무늬 본색 바로잡기(콘크리트 올리브빛·보도 황토빛 → 회색)
      if (CC) m.color.setRGB(CC[0], CC[1], CC[2]);
      if (k !== "asphalt" && k !== "pavers" && k !== "cobble" && k !== "yard" && k !== "infloor" && k !== "inwall") H.weather(M[k]);
      const GR = { asphalt: 0.34, pavers: 0.36, cobble: 0.3, yard: 0.34, concrete: 0.2, plaster: 0.18, brick: 0.14 }[k];
      if (k === "asphalt" || k === "pavers" || k === "cobble" || k === "yard") H.patch(M[k], "spcap", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n reflectedLight.directSpecular /= 1.0 + 3.2 * max(reflectedLight.directSpecular.r, reflectedLight.directSpecular.g);"); });   // 12/23 12차 '해를 마주 보면 돌바닥이 하얗게 탐': 번쩍임에 부드러운 상한
      if (GR) grime(M[k], GR, k === "asphalt" || k === "pavers" || k === "cobble" || k === "yard");
    }
    sunKill(M.inwall); sunKill(M.infloor);
    M.inwall.polygonOffset = true; M.inwall.polygonOffsetFactor = -1; M.inwall.polygonOffsetUnits = -2;   // r2: 방 안벽이 옆 건물 벽(같은 평면)과 겹쳐 대각선 줄로 비치던 것(깊이 다툼) → 안벽을 살짝 앞으로
    M.metal = H.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.35, normalMap: loadTex("shutter", "n", Math.min(tier, 512), false), normalScale: new THREE.Vector2(0.25, 0.25) }), 0.07, 0.2);
    M.glass = H.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.3 }), 0.05, 0.35);   // r1: 환경 반사(PMREM)를 받는 유리
    M.winatlas = H.lit(new THREE.MeshStandardMaterial({ map: winAtlas(), vertexColors: true, roughness: 0.12, metalness: 0.3 }), 0.08, 0.3);   // 막힌 창: 커튼·블라인드 4가지
    M.glow = new THREE.MeshBasicMaterial({ vertexColors: true });   // 천장 등·문 위 등(빛 없이 밝기만)
    M.pool = new THREE.MeshBasicMaterial({ map: radialTex(), vertexColors: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });   // 빛 웅덩이(바닥·벽)
    M.contact = new THREE.MeshBasicMaterial({ map: stripTex(), color: "#0a0b0c", transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 });   // 건물 밑동 접지 그늘
    M.farwin = H.lit(new THREE.MeshStandardMaterial({ map: farWinTex(), vertexColors: true, roughness: 0.92 }), 0.07, 0.1);   // r3: 먼 건물 창 줄
    // 12/23: 창마다 다르게(커튼 친 집·어두운 집·창틀 색) + 벽 물때. 무늬 자리로 정해 늘 같음, 그림 파일 없음
    H.patch(M.farwin, "farwin2", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
      { vec2 fc = floor(vMapUv), ff = vMapUv - fc; float bs = dot(vColor.rgb, vec3(37.1, 91.7, 53.3)), fh = fract(sin(dot(fc, vec2(127.1, 311.7)) + bs) * 43758.5453), f2 = fract(fh * 17.3);
        float win = step(0.22, ff.x) * step(ff.x, 0.78) * step(0.285, ff.y) * step(ff.y, 0.75), av = 1.0 - smoothstep(0.25, 0.9, max(fwidth(vMapUv.x), fwidth(vMapUv.y)));
        vec3 cur = mix(vec3(0.62, 0.56, 0.46), vec3(0.50, 0.42, 0.40), step(0.6, f2)), wc = diffuseColor.rgb;
        if (fh < 0.34) wc = mix(wc, cur, 0.55 * step(ff.x, 0.22 + 0.56 * (0.35 + 0.65 * f2))); else if (fh > 0.80) wc *= 0.55;
        diffuseColor.rgb = mix(diffuseColor.rgb, wc, win * av);
        diffuseColor.rgb *= 1.0 - (1.0 - win) * 0.14 * smoothstep(0.35, 1.0, fract(sin(floor(vMapUv.x * 3.0) * 12.9 + bs) * 4375.8)) * smoothstep(0.0, 1.0, ff.y); }`); });
    M.furn = H.lit(new THREE.MeshStandardMaterial({ map: once("furn" + tier, () => furnAtlas(tier)), vertexColors: true, roughness: 0.8, normalMap: loadTex("planks", "n", Math.min(tier, 512), false), normalScale: new THREE.Vector2(0.35, 0.35) }), 0.1, 0.12);   // r3: 가구 모델·깔개·벽 그림
    M.fabric = sunKill(H.lit(new THREE.MeshStandardMaterial({ map: once("fabric", fabricTex), vertexColors: true, roughness: 0.95 }), 0.1, 0.1));
    sunKill(M.furn);
    M.street = H.lit(new THREE.MeshStandardMaterial({ map: once("street" + tier, () => streetAtlas(tier)), vertexColors: true, roughness: 0.72, metalness: 0.08, side: THREE.DoubleSide }), 0.08, 0.2);   // 12/17: 거리 소품 모델(해를 받음)
    M.cards = H.leafMat(LOW);   // 12/23: 섬 나무와 같은 잎 사진 무늬(island-world.js treeTex 한 장을 같이 씀)
    M.paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, roughnessMap: loadTex("asphalt", "r", Math.min(tier, 512), false), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    M.paint.map = loadTex("asphalt", "d", Math.min(tier, 512), true);   // 칠도 아스팔트 결이 비치게(흰색 × 아스팔트 결을 밝게)
    H.patch(M.paint, "paintlift", sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb = vec3(0.5) + 0.9 * sampledDiffuseColor.rgb; "); });
    M.leaf = H.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.1, 0.32);
    M.awning = H.lit(new THREE.MeshStandardMaterial({ map: awningTex(), vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 0.1, 0.2);
    M.sign = H.lit(new THREE.MeshStandardMaterial({ map: null, roughness: 0.6, vertexColors: true }), 0.12, 0.1);
    M.plaque = H.lit(new THREE.MeshStandardMaterial({ map: null, roughness: 0.8, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 0.12, 0.1);   // 4차: 표지석 새긴 글자(바탕 투명)
    M.puddle = new THREE.MeshStandardMaterial({ color: "#3a4046", roughness: 0.04, metalness: 0.6, alphaMap: puddleTex(), transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 });   // r2: 물웅덩이(하늘 비침)
    return M;
  }
  // r2(12/16 비평 '같은 무늬가 끝없이 되풀이'): 무늬 자리(월드 좌표)를 크게 늘린 두 겹 값 잡음으로 얼룩·때를 곱함 → 같은 무늬 칸이 같아 보이지 않음(그리기 호출·그림 파일 없음)
  function grime(m, amt, big) {
    H.patch(m, "grime" + amt + (big ? "b" : ""), sh => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
        { vec2 gq = vMapUv * 0.19; vec2 gi = floor(gq), gf = fract(gq); gf = gf * gf * (3.0 - 2.0 * gf);
          #define GH(p) fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453)
          float n1 = mix(mix(GH(gi), GH(gi + vec2(1.0, 0.0)), gf.x), mix(GH(gi + vec2(0.0, 1.0)), GH(gi + vec2(1.0, 1.0)), gf.x), gf.y);
          vec2 gq2 = vMapUv * 0.53 + 7.3; vec2 gj = floor(gq2), gg = fract(gq2); gg = gg * gg * (3.0 - 2.0 * gg);
          float n2 = mix(mix(GH(gj), GH(gj + vec2(1.0, 0.0)), gg.x), mix(GH(gj + vec2(0.0, 1.0)), GH(gj + vec2(1.0, 1.0)), gg.x), gg.y);
          float gn = n1 * 0.65 + n2 * 0.35;
          ${big ? `vec2 gq3 = vMapUv * 0.045 + 3.1; vec2 gk = floor(gq3), gh = fract(gq3); gh = gh * gh * (3.0 - 2.0 * gh);
          float n3 = mix(mix(GH(gk), GH(gk + vec2(1.0, 0.0)), gh.x), mix(GH(gk + vec2(0.0, 1.0)), GH(gk + vec2(1.0, 1.0)), gh.x), gh.y);
          diffuseColor.rgb *= mix(0.74, 1.08, smoothstep(0.15, 0.85, n3));   // r3(비평 '포구 바닥이 같은 칸 되풀이'): 아주 큰 얼룩(≈40~50m)` : ""}
          diffuseColor.rgb *= mix(1.0 - ${amt.toFixed(2)}, 1.0 + ${(amt * 0.25).toFixed(3)}, smoothstep(0.18, 0.82, gn)) * vec3(1.0, 0.985 + 0.015 * gn, 0.96 + 0.04 * gn);
          #undef GH
        }`);
    });
  }
  // 12/23 11차 '바닥이 넓게 비고 같은 무늬': 땅에 납작하게 깔리는 자국 8가지(4×2칸) — 땜질한 아스팔트·기름때·젖은 자국·금·바퀴 자국·느티나무 잎·골판지와 종이·빗물받이. 캔버스로 그림(바깥 파일 없음)
  function scuffTex() {
    const K = LOW ? 128 : 256, c = cvs(K * 4, K * 3, g => { const R = ISLE_SIM.rng(1223); g.scale(K / 256, K / 256);
      const cell = (i, f) => { g.save(); g.translate((i % 4) * 256, (i >> 2) * 256); g.beginPath(); g.rect(2, 2, 252, 252); g.clip(); f(); g.restore(); };
      const soft = (x, y, rx, ry, a, rgb) => { g.save(); g.translate(x, y); g.rotate(R() * 3.1); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(0.55, `rgba(${rgb},${a * 0.7})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); };
      const speck = (n, x0, y0, w, h, f) => { for (let k = 0; k < n; k++) { g.fillStyle = f(); const z = 1 + R() * 2.4; g.fillRect(x0 + R() * w, y0 + R() * h, z, z * (0.6 + R() * 0.8)); } };
      cell(0, () => { const e = []; for (let k = 0; k < 44; k++) { const t = k / 44 * 4, sd = Math.floor(t), u = t - sd, j = () => (R() - 0.5) * 7; const a = 30, b = 226, p = a + (b - a) * u; e.push(sd === 0 ? [p, a + j()] : sd === 1 ? [b + j(), p] : sd === 2 ? [b + a - p, b + j()] : [a + j(), b + a - p]); }
        const path = () => { g.beginPath(); e.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
        path(); g.fillStyle = "rgba(38,38,38,0.72)"; g.fill(); g.save(); path(); g.clip(); speck(2600, 20, 20, 216, 216, () => R() < 0.5 ? "rgba(150,146,138,0.28)" : "rgba(10,10,10,0.35)"); g.restore(); path(); g.lineWidth = 6; g.strokeStyle = "rgba(14,14,15,0.8)"; g.stroke(); });
      cell(1, () => { for (let k = 0; k < 9; k++) soft(80 + R() * 96, 80 + R() * 96, 22 + R() * 46, 16 + R() * 34, 0.34, "16,14,12"); for (let k = 0; k < 26; k++) soft(30 + R() * 196, 30 + R() * 196, 3 + R() * 7, 3 + R() * 6, 0.5, "18,15,12"); });
      cell(2, () => { for (let k = 0; k < 14; k++) soft(60 + R() * 136, 40 + R() * 176, 26 + R() * 44, 18 + R() * 30, 0.2, "34,30,26"); });
      cell(3, () => { const br = (x, y, a, n, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < n; k++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 11; y += Math.sin(a) * 11; g.lineTo(x, y); if (n > 5 && R() < 0.22) { const q = [x, y]; g.stroke(); br(x, y, a + (R() < 0.5 ? 1 : -1) * (0.7 + R() * 0.6), Math.floor(n * 0.5), w * 0.65); g.lineWidth = w; g.beginPath(); g.moveTo(q[0], q[1]); } } g.stroke(); };
        g.strokeStyle = "rgba(20,18,16,0.82)"; br(24, 120, 0.1, 19, 3); br(120, 24, 1.5, 17, 2.4); for (let k = 0; k < 6; k++) soft(70 + R() * 116, 70 + R() * 116, 24, 16, 0.14, "24,20,16"); });
      cell(4, () => { for (const [y0, b] of [[86, 34], [150, 30]]) { for (let k = 0; k < 150; k++) { const u = k / 150, x = 8 + u * 240, y = y0 + b * Math.sin(u * 2.1), a = 0.34 * Math.sin(Math.PI * u) * (0.6 + 0.4 * R()); g.fillStyle = `rgba(16,15,14,${a})`; g.fillRect(x, y, 2.4, 5); g.fillRect(x, y + 8, 2.4, 5); g.fillRect(x, y + 16, 2.4, 4); } } });
      cell(5, () => { for (let k = 0; k < 74; k++) { const d = Math.pow(R(), 0.7) * 108, a = R() * 6.283, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = 6 + R() * 6; g.save(); g.translate(x, y); g.rotate(R() * 6.283); g.fillStyle = "rgba(0,0,0,0.28)"; g.beginPath(); g.ellipse(1.5, 2, l, l * 0.45, 0, 0, 7); g.fill(); g.fillStyle = ["#7c6a34", "#8d5f2c", "#6c7438", "#a07c3a", "#5e4a2a"][Math.floor(R() * 5)]; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.75, l, 0); g.quadraticCurveTo(0, l * 0.75, -l, 0); g.fill(); g.strokeStyle = "rgba(40,30,14,0.55)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); } });
      cell(6, () => { const sheet = (x, y, w, h, a, col, f) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(-w / 2 + 3, -h / 2 + 4, w, h); g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, h); f && f(w, h); g.restore(); };
        sheet(104, 112, 116, 84, 0.35, "#8f7148", (w, h) => { g.fillStyle = "rgba(60,44,24,0.55)"; g.fillRect(-w / 2, -h * 0.18, w, 2); g.fillRect(-w / 2, h * 0.2, w, 2); g.fillRect(-w * 0.2, -h / 2, 2, h); g.fillStyle = "rgba(40,30,18,0.22)"; g.fillRect(-w / 2, h * 0.2, w * 0.6, h * 0.3); for (let k = 0; k < 60; k++) { g.fillStyle = "rgba(50,36,20,0.18)"; g.fillRect(-w / 2 + R() * w, -h / 2 + R() * h, 5 * R() + 1, 2); } });
        sheet(188, 176, 34, 26, -0.6, "#c9c4b4"); sheet(176, 66, 24, 32, 1.1, "#b9b5a8"); sheet(56, 196, 22, 16, 0.2, "#a9a496"); });
      cell(7, () => { g.fillStyle = "#2b2c2d"; g.fillRect(44, 78, 168, 100); g.fillStyle = "#6c6a64"; for (const q of [[44, 78, 168, 9], [44, 169, 168, 9], [44, 78, 9, 100], [203, 78, 9, 100]]) g.fillRect(...q); g.fillStyle = "#54534f"; for (let x = 66; x < 200; x += 15) g.fillRect(x, 87, 6, 82); soft(128, 200, 90, 26, 0.22, "24,20,16"); });
      // 12/24 장터 생활 흔적(13차 채점 '장터 가운데가 텅 빔'): 8 쏟아진 소금 · 9 지푸라기와 풀린 새끼줄 · 10 펼쳐 밟힌 골판지 · 11 다라이 물 자국 + 배춧잎 부스러기. 모두 바닥에 납작(글자 없음)
      cell(8, () => { for (let k = 0; k < 16; k++) soft(70 + R() * 110, 80 + R() * 96, 14 + R() * 34, 9 + R() * 20, 0.20, "226,222,212"); for (let k = 0; k < 1500; k++) { const d = Math.pow(R(), 0.6) * 112, a = R() * 6.283, z = 1 + R() * 1.8; g.fillStyle = `rgba(${R() < 0.7 ? "236,233,224" : "176,170,158"},${0.35 + R() * 0.5})`; g.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.72, z, z); }
        g.strokeStyle = "rgba(70,62,52,0.20)"; g.lineWidth = 2; for (let k = 0; k < 34; k++) { const x = 46 + k * 5; g.beginPath(); g.moveTo(x, 92 + R() * 10); g.quadraticCurveTo(x + 14, 128, x + 6, 168 + R() * 12); g.stroke(); } });   // 비질 자국
      cell(9, () => { for (let k = 0; k < 210; k++) { const d = Math.pow(R(), 0.75) * 112, a = R() * 6.283, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.8, q = R() * 3.14, l = 8 + R() * 22, dx = Math.cos(q) * l / 2, dy = Math.sin(q) * l / 2, w = 1 + R() * 1.3; g.lineWidth = w; g.strokeStyle = "rgba(20,14,8,0.35)"; g.beginPath(); g.moveTo(x - dx + 1.2, y - dy + 1.6); g.lineTo(x + dx + 1.2, y + dy + 1.6); g.stroke(); g.strokeStyle = ["#968664", "#7f7050", "#a89a7a", "#665a44"][Math.floor(R() * 4)]; g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); g.stroke(); }
        const rope = f => { g.beginPath(); for (let k = 0; k <= 90; k++) { const t = k / 90, a = t * 10.5, r = 12 + t * 16, x = 60 + t * 128 + Math.cos(a) * r, y = 150 - t * 40 + Math.sin(a * 0.83 + 0.6) * r * 1.5; k ? g.lineTo(x + f, y + f) : g.moveTo(x + f, y + f); } g.stroke(); };
        g.lineCap = "round"; g.lineWidth = 7; g.strokeStyle = "rgba(14,10,6,0.45)"; rope(2.4); g.lineWidth = 5; g.strokeStyle = "#665c4a"; rope(0); g.lineWidth = 3; g.setLineDash([3, 3.4]); g.strokeStyle = "#91866c"; rope(-0.4); g.setLineDash([]); });
      cell(10, () => { g.save(); g.translate(128, 128); g.rotate(0.12); const pt = [[-46, -38], [-40, -84], [44, -80], [48, -38], [104, -34], [102, 34], [46, 40], [42, 88], [-44, 84], [-48, 38], [-106, 32], [-100, -36]].map(q => [q[0] + (R() - 0.5) * 5, q[1] + (R() - 0.5) * 5]), pa = o => { g.beginPath(); pt.forEach((q, i) => i ? g.lineTo(q[0] + o, q[1] + o * 1.3) : g.moveTo(q[0] + o, q[1] + o * 1.3)); g.closePath(); };
        pa(3); g.fillStyle = "rgba(0,0,0,0.34)"; g.fill(); pa(0); g.fillStyle = "#75654f"; g.fill(); g.save(); pa(0); g.clip(); for (let x = -110; x < 110; x += 3.2) { g.fillStyle = x % 2 ? "rgba(40,28,14,0.10)" : "rgba(255,236,200,0.05)"; g.fillRect(x, -100, 1.2, 200); }
        for (let k = 0; k < 12; k++) { const x = -90 + R() * 180, y = -70 + R() * 140, r = 14 + R() * 34, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(44,32,20,0.30)"); q.addColorStop(1, "rgba(44,32,20,0)"); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.restore();
        g.fillStyle = "rgba(38,26,14,0.6)"; g.fillRect(-47, -39, 95, 1.8); g.fillRect(-47, 38, 95, 1.8); g.fillRect(-48, -38, 1.8, 77); g.fillRect(46, -38, 1.8, 77); g.fillStyle = "rgba(196,176,138,0.55)"; g.fillRect(-8, -84, 15, 168); g.restore(); });   // 접힌 금 · 누런 테이프
      cell(11, () => { for (let k = 0; k < 12; k++) soft(70 + R() * 116, 76 + R() * 104, 24 + R() * 40, 16 + R() * 26, 0.26, "22,22,22"); for (let k = 0; k < 30; k++) { const x = 40 + R() * 176, y = 48 + R() * 160, l = 5 + R() * 10; g.save(); g.translate(x, y); g.rotate(R() * 6.283); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(-l + 1.5, -l * 0.3 + 2, l * 2, l * 0.6); g.fillStyle = ["#6f7f45", "#8f9a66", "#a9ae86", "#58683a"][Math.floor(R() * 4)]; g.beginPath(); g.moveTo(-l, 0); g.bezierCurveTo(-l * 0.4, -l * 0.8, l * 0.5, -l * 0.5, l, l * 0.1); g.bezierCurveTo(l * 0.4, l * 0.7, -l * 0.5, l * 0.6, -l, 0); g.fill(); g.strokeStyle = "rgba(214,214,184,0.6)"; g.lineWidth = 1; g.beginPath(); g.moveTo(-l * 0.9, 0); g.lineTo(l * 0.7, 0); g.stroke(); g.restore(); } });
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LOW ? 2 : 8; return t;
  }
  function scuffs(world, ok) {   // 자리는 정해진 난수(판마다 같음), 그리기 1번. 부딪힘·총알·봇 길 무관(그림만)
    const T = world.town, G = ISLE_SIM.TOWN.G, R = ISLE_SIM.rng(9107), g = new GB(), used = [];
    const inside = (x, z, m) => T.bl.some(b => { const c = Math.cos(b.rot || 0), q = Math.sin(b.rot || 0), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * q) < b.w / 2 + m && Math.abs(dx * q + dz * c) < b.d / 2 + m; });
    const HW = [1.15, 0.8, 1.7, 1.5, 2.6, 1.0, 0.62, 0.42, 1.0, 0.8, 0.72, 1.15];
    const put = (r, y, kinds, n, big = 1) => { for (let k = 0, tr = 0; k < n && tr < n * 8; tr++) {
      const kd = kinds[Math.floor(R() * kinds.length)], hw = HW[kd] * (0.8 + R() * 0.5) * big, a = kd === 0 || kd === 7 ? Math.floor(R() * 4) * Math.PI / 2 : R() * 6.283, e = hw * 1.42;
      if (r[1] - r[0] < e * 2 || r[3] - r[2] < e * 2) continue; const x = r[0] + e + R() * (r[1] - r[0] - e * 2), z = r[2] + e + R() * (r[3] - r[2] - e * 2);
      if (!ok(x, z) || inside(x, z, hw * 0.8) || ISLE_SIM.blockedAt(world, x, z, hw * 0.55) || used.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + hw + 0.5)) continue; used.push([x, z, hw]); k++;
      const c = Math.cos(a) * hw, sn = Math.sin(a) * hw, u0 = (kd % 4) / 4 + 0.002, u1 = u0 + 0.246, v1 = 1 - (kd >> 2) / 3 - 0.003, v0 = v1 - 0.328, P = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([p, q]) => [x + p * c + q * sn, y + 0.006, z - p * sn + q * c]);
      g.tri4(P, [0, 1, 0], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], WHITE); } };
    const area = r => (r[1] - r[0]) * (r[3] - r[2]);
    const pin = (x, z, kd, hw, a) => { const c = Math.cos(a) * hw, sn = Math.sin(a) * hw, u0 = (kd % 4) / 4 + 0.002, u1 = u0 + 0.246, v1 = 1 - (kd >> 2) / 3 - 0.003, v0 = v1 - 0.328; if (ok(x, z)) g.tri4([[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([p, q]) => [x + p * c + q * sn, G + 0.016, z - p * sn + q * c]), [0, 1, 0], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], WHITE); };
    // 12/24: 바람에 쓸려 모인 자리(느티나무 단 둘레 · 돌담 · 좌판 밑)에 낙엽·종이, 생선 좌판 앞 물 자국
    for (let k = 0; k < (LOW ? 9 : 20); k++) { const a = k * 2.4 + 0.3, r = 4.9 + 5.2 * hash(k * 3.1); pin(Math.cos(a) * r, -15 + Math.sin(a) * r, 5, 1.0 + 0.6 * hash(k * 7.7), a * 1.7); }
    for (const o of T.it) { if (Math.abs(o.x) > 34 || o.z < -46 || o.z > 17) continue; const c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0), W = (lx, lz) => [o.x + lx * c + lz * sn, o.z - lx * sn + lz * c], h = hash(o.x * 3.7 + o.z);
      if (o.k === "swall") for (let u = -o.hw + 0.8, k = 0; u < o.hw; u += LOW ? 2.6 : 1.5, k++) for (const sd of [1, -1]) if (hash(h * 90 + k * 5 + sd) < 0.7) pin(...W(u, sd * (0.4 + 0.62)), k % 5 === 3 ? 6 : 5, 0.62 + 0.3 * hash(k + h), k * 1.9); }
    // 12/24: 장터 물건 둘레부터(좌판 앞 소금·배춧잎·물 자국, 상자 옆 지푸라기·새끼줄·펼친 골판지) → 그다음 흩어진 얼룩
    for (const p of T.it) { const inSq = p.x > T.square[0] && p.x < T.square[1] && p.z > T.square[2] && p.z < T.square[3]; if (!inSq || p.y > G + 0.1) continue;
      const near = (kinds, r0, n) => { for (let k = 0, tr = 0; k < n && tr < 14; tr++) { const a = R() * 6.283, d = r0 + R() * 1.1, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, m = used.length; put([x - 2.4, x + 2.4, z - 2.4, z + 2.4], G, [kinds[Math.floor(R() * kinds.length)]], 1); if (used.length > m) k++; } };
      if (p.k === "stall") near([8, 11, 11, 9], 1.7, 3); else if (p.k === "crate") near([9, 10, 9], 1.3, 2); else if (p.k === "bench") near([5, 6], 1.2, 1); else if (p.k === "barrel") near([8, 1], 1.0, 1); }
    put(T.square, G, [1, 2, 2, 5, 5, 6, 7, 5, 9, 10, 11, 8, 4], LOW ? 48 : 84, 1.2);
    put(T.quay, G, [1, 2, 2, 3, 4, 6, 9, 8, 11], 34, 1.2);
    for (const y of T.yards) put(y.r, G + 0.075, [0, 1, 2, 3, 3, 5, 6, 7], Math.min(16, Math.max(2, Math.round(area(y.r) / 26))));
    for (const l of T.lots || []) put(l.r, G + 0.085, l.k === "park" ? [0, 1, 1, 3, 4, 4] : [2, 5, 5, 6], Math.min(18, Math.round(area(l.r) / 32)));
    for (const s of T.streets) put(s, G - 0.04, [0, 0, 1, 3, 3, 4], Math.min(16, Math.round(area(s) / 45)));
    return g;
  }
  function puddleTex() { const c = cvs(128, 128, (g) => { const R = ISLE_SIM.rng(808); g.clearRect(0, 0, 128, 128); for (let k = 0; k < 7; k++) { const x = 34 + R() * 60, y = 40 + R() * 48, rx = 16 + R() * 22, ry = 10 + R() * 14; const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry)); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.7, "rgba(255,255,255,0.8)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, R() * 3, 0, Math.PI * 2); g.fill(); } }); return new THREE.CanvasTexture(c); }
  // r1 그림판(캔버스로 그림, 바깥 파일 없음)
  function cvs(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; }
  function winAtlas() {   // 2×2: 커튼 · 블라인드 · 비치는 커튼 · 반쯤 내린 롤 블라인드
    const c = cvs(LOW ? 256 : 512, LOW ? 256 : 512, (g, W) => { g.scale(W / 256, W / 256);
      const cell = (i, f) => { g.save(); g.translate((i % 2) * 128, Math.floor(i / 2) * 128); g.beginPath(); g.rect(0, 0, 128, 128); g.clip(); f(); g.restore(); };
      const room = () => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#5a5048"); gr.addColorStop(1, "#2c2824"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = "rgba(255,226,170,0.25)"; g.beginPath(); g.ellipse(64, 30, 40, 22, 0, 0, Math.PI * 2); g.fill(); };
      // 12/23: 붉은 막대로 보이던 커튼·동그라미 무늬 레이스 → 주름마다 밝기가 이어지는 바랜 천
      const drape = (x0, w, n, c0, a, hem, am = 1) => { for (let x = 0; x < w; x += 0.5) { const q = x / w * n * Math.PI * 2, l = 0.98 - 0.3 * am + am * (0.17 * Math.sin(q + 0.9 * Math.sin(q * 0.37 + n)) + 0.09 * Math.sin(q * 2.3 + 1) + 0.05 * Math.sin(q * 0.31)); g.fillStyle = `rgba(${c0.map(v => Math.min(255, v * l) | 0).join()},${a})`; g.fillRect(x0 + x, 0, 0.6, hem + 0.8 * Math.sin(q)); } };
      cell(0, () => { room(); drape(0, 40, 4.4, [196, 148, 128], 1, 130); drape(90, 38, 4, [196, 148, 128], 1, 130); g.fillStyle = "rgba(20,14,10,0.35)"; g.fillRect(40, 0, 3, 128); g.fillRect(87, 0, 3, 128); g.fillStyle = "#5e4a38"; g.fillRect(0, 0, 128, 5); });
      cell(1, () => { g.fillStyle = "#3a332c"; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 8) { const gr = g.createLinearGradient(0, y, 0, y + 7); gr.addColorStop(0, "#f2ead8"); gr.addColorStop(1, "#bfb39a"); g.fillStyle = gr; g.fillRect(0, y, 128, 7); } g.fillStyle = "#e8e0cc"; g.fillRect(30, 0, 2, 128); g.fillRect(96, 0, 2, 128); });
      cell(2, () => { room(); drape(0, 128, 15, [246, 242, 230], 0.84, 120, 0.5); g.fillStyle = "rgba(255,252,244,0.18)"; g.fillRect(0, 112, 128, 8); });
      cell(3, () => { room(); g.fillStyle = "#3c5a3a"; g.beginPath(); g.ellipse(96, 110, 16, 22, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = "#6a4a32"; g.fillRect(86, 118, 20, 10); const gr = g.createLinearGradient(0, 0, 0, 62); gr.addColorStop(0, "#e8dcc0"); gr.addColorStop(1, "#d2c4a2"); g.fillStyle = gr; g.fillRect(0, 0, 128, 62); g.fillStyle = "#9a8a6a"; g.fillRect(0, 58, 128, 5); });
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function farWinTex() {   // 64×64 한 칸: 벽(흰색 → 꼭짓점 색) + 창 하나(어두운 유리, 위는 하늘 비침) + 창턱. (0,0) 근처는 벽
    const c = cvs(64, 64, g => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#e4e2dc"; g.fillRect(0, 54, 64, 3);
      const gr = g.createLinearGradient(0, 16, 0, 46); gr.addColorStop(0, "#8ea2b2"); gr.addColorStop(0.45, "#4a5864"); gr.addColorStop(1, "#2e3740"); g.fillStyle = gr; g.fillRect(14, 16, 36, 30);
      g.fillStyle = "#d8d6d0"; g.fillRect(31, 16, 2, 30); g.fillRect(12, 46, 40, 3); });
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function radialTex() { const c = cvs(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }); return new THREE.CanvasTexture(c); }
  function stripTex() { const c = cvs(4, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); }); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t; }
  function fabricTex() {   // 이불·요: 체크 + 작은 꽃
    const c = cvs(128, 128, (g) => { g.fillStyle = "#f0e6d6"; g.fillRect(0, 0, 128, 128); g.fillStyle = "rgba(190,70,70,0.35)"; for (let k = 0; k < 128; k += 32) { g.fillRect(k, 0, 10, 128); g.fillRect(0, k, 128, 10); } g.fillStyle = "rgba(60,90,150,0.5)"; for (let k = 0; k < 40; k++) { const x = (k * 37) % 128, y = (k * 71) % 128; g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill(); } });
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function awningTex() {   // 12/23: 새 장난감 같은 단색 천 → 볕에 바랜 방수천(넓은 줄 · 올 · 이음 박음질 · 빗물 자국 · 처마 쪽 때). 색은 꼭짓점 색에 곱함, v 0 = 처마 1 = 용마루
    const W = LOW ? 256 : 512, H2 = W / 2, k = W / 512, c = document.createElement("canvas"); c.width = W; c.height = H2; const g = c.getContext("2d"), rn = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#b9b4aa" : "#f6f2ea"; g.fillRect(i * W / 4, 0, W / 4 + 1, H2); }
    for (let n = 0; n < 26; n++) { const x = rn(0, W), y = rn(0, H2), r = rn(30, 110) * k, gr = g.createRadialGradient(x, y, 0, x, y, r), d = n % 3 === 0; gr.addColorStop(0, d ? "rgba(70,62,50,0.16)" : "rgba(255,250,238,0.22)"); gr.addColorStop(1, d ? "rgba(70,62,50,0)" : "rgba(255,250,238,0)"); g.fillStyle = gr; for (const ox of [-W, 0, W]) { g.save(); g.translate(ox, 0); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); } }
    for (let n = 0; n < 34; n++) { const x = rn(0, W), y = rn(H2 * 0.1, H2 * 0.7), l = rn(40, 150) * k, w = rn(1.5, 7) * k, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, "rgba(60,52,42,0)"); gr.addColorStop(0.5, "rgba(60,52,42,0.13)"); gr.addColorStop(1, "rgba(60,52,42,0)"); g.fillStyle = gr; g.fillRect(x, y, w, l); }
    { const gr = g.createLinearGradient(0, H2 * 0.62, 0, H2); gr.addColorStop(0, "rgba(66,56,42,0)"); gr.addColorStop(1, "rgba(66,56,42,0.42)"); g.fillStyle = gr; g.fillRect(0, H2 * 0.62, W, H2 * 0.38); }
    g.fillStyle = "rgba(0,0,0,0.05)"; for (let y = 0; y < H2; y += 3) g.fillRect(0, y, W, 1); g.fillStyle = "rgba(255,255,255,0.05)"; for (let x = 0; x < W; x += 3) g.fillRect(x, 0, 1, H2);   // 올
    for (let i = 0; i < 4; i += 2) { const x = i * W / 4; g.fillStyle = "rgba(40,34,28,0.3)"; g.fillRect(x, 0, 2 * k, H2); g.fillStyle = "rgba(255,252,244,0.55)"; for (let y = 0; y < H2; y += 9 * k) g.fillRect(x + 5 * k, y, 1.6 * k, 5 * k); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  // 간판 그림판: 가게 이름(지어낸 이름) 20개를 한 장에
  const SIGN_COL = [["#1f4f8a", "#ffffff"], ["#b8322a", "#fff6e0"], ["#f2d24b", "#1d1d1d"], ["#2c6b45", "#ffffff"], ["#f4efe4", "#a2281f"], ["#3a3a3a", "#ffd34a"], ["#e86f2c", "#ffffff"], ["#6b3a8a", "#ffffff"]];
  function signAtlas(names) {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const g = c.getContext("2d");
    const cw = 256, ch = 64;
    names.forEach((n, i) => {
      const x = (i % 4) * cw, y = Math.floor(i / 4) * ch, [bg, fg] = SIGN_COL[i % SIGN_COL.length];
      g.fillStyle = bg; g.fillRect(x, y, cw, ch);
      g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, cw - 10, ch - 10);
      g.fillStyle = fg; g.font = "bold 38px 'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(n, x + cw / 2, y + ch / 2 + 2, cw - 24);
      g.fillStyle = "rgba(0,0,0,0.10)"; for (let k = 0; k < 120; k++) g.fillRect(x + Math.random() * cw, y + Math.random() * ch, 2, 1);   // 바랜 때
    });
    // 12/17: 세로 돌출 간판(64×256 칸, 글자를 위에서 아래로) — 아래 두 줄(y 512~1024)
    names.forEach((n, i) => {
      const x = (i % 16) * 64, y = 512 + Math.floor(i / 16) * 256, [bg, fg] = SIGN_COL[i % SIGN_COL.length], ch2 = [...n.replace(/ /g, "")];
      const gr = g.createLinearGradient(x, 0, x + 64, 0); gr.addColorStop(0, bg); gr.addColorStop(0.5, "#ffffff"); gr.addColorStop(0.52, bg); gr.addColorStop(1, bg);
      g.fillStyle = bg; g.fillRect(x, y, 64, 256); g.globalAlpha = 0.18; g.fillStyle = gr; g.fillRect(x, y, 64, 256); g.globalAlpha = 1;   // 불 켜진 통 간판 느낌(가운데 살짝 밝음)
      g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, 56, 248);
      const fs = Math.min(46, Math.floor(224 / ch2.length)); g.fillStyle = fg; g.font = `bold ${fs}px 'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
      ch2.forEach((c, k) => g.fillText(c, x + 32, y + 128 + (k - (ch2.length - 1) / 2) * fs * 1.02));
    });
    // 12/17: 마을 표지석 글씨(돌 빛 바탕에 새긴 글자, 512×192 칸 at 512,320)
    // 5차: 화강암 점무늬 칸(0,320 256×192, 바탕 투명 · 밝고 어두운 알갱이)
    { const R = ISLE_SIM.rng(322); g.fillStyle = "#9a9996"; g.fillRect(0, 320, 256, 192);   // 6차: 불투명 화강암 판(회색 바탕 + 검정·짙은 회색·흰 알갱이 촘촘·작게) — 콘크리트 결·이음선을 덮음
      for (let k = 0; k < 9000; k++) { const q = R(), v = q < 0.3 ? 40 + R() * 30 : q < 0.75 ? 115 + R() * 40 : 190 + R() * 40; g.fillStyle = `rgb(${v | 0},${v | 0},${(v - 2) | 0})`; const s = R() < 0.8 ? 1 : 2; g.fillRect(Math.floor(R() * 256), 320 + Math.floor(R() * 192), s, s); } }
    // 4차 비평 '밝은 스티커처럼 떠 보임': 바탕은 투명(글자만, M.plaque alphaTest) → 비석 돌결이 그대로 보이고 글자만 새긴 듯
    { const x = 512, y = 320; g.clearRect(x, y, 512, 192);
      g.font = "bold 112px 'Noto Serif KR','Nanum Myeongjo','Batang',serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = "#3d3a36"; g.fillText("소금장터", x + 256, y + 81);
      g.font = "bold 30px 'Noto Serif KR','Nanum Myeongjo','Batang',serif"; g.fillText("바닷바람 부는 우리 마을", x + 256, y + 158); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    // 12/22 낡은 함석 간판(BK·GPT 그림)의 벗겨짐·녹물을 가로 간판마다 다른 자리로 곱해 겹침 → 새것 같은 단색 판이 아니게(세로 간판은 결만 약하게)
    const im = new Image(); im.onload = () => { g.save(); g.globalCompositeOperation = "multiply";
      names.forEach((n, i) => { const x = (i % 4) * cw, y = Math.floor(i / 4) * ch, fx = i & 1, fy = i & 2; g.save(); g.beginPath(); g.rect(x, y, cw, ch); g.clip(); g.translate(x + (fx ? cw : 0), y + (fy ? ch : 0)); g.scale(fx ? -1 : 1, fy ? -1 : 1); g.drawImage(im, 0, 0, cw, ch); g.restore(); });
      g.globalAlpha = 0.6; names.forEach((n, i) => { const x = (i % 16) * 64, y = 512 + Math.floor(i / 16) * 256; g.drawImage(im, 30 + (i * 53) % 330, 40, 62, 246, x, y, 64, 256); }); g.restore(); t.needsUpdate = true; };
    im.src = "tex/town/signplate_512.jpg?v=1"; return t;
  }

  // ───────── 12/24 마당 살림: 돌담·느티나무 돌단·좌판·정자에 붙여 둔 생활 흔적 ─────────
  // 규칙: 기존 엄폐물에 붙이거나(0.3m 안, 무릎 아래) 바닥에 납작. 기댄 자전거·접은 상자는 등진 담(1.1m)보다 낮게. 판 계산·난수 안 건드림(자리 해시)
  function rodT(g, a, b, r, col) { const d = sub(b, a), u = norm(d), p = norm(Math.abs(u[1]) < 0.9 ? cross(u, [0, 1, 0]) : cross(u, [1, 0, 0])), q = cross(u, p), D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]], at = (c, k) => [0, 1, 2].map(m => c[m] + (p[m] * D4[k][0] + q[m] * D4[k][1]) * r);
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, n = norm([0, 1, 2].map(m => p[m] * (D4[k][0] + D4[j][0]) + q[m] * (D4[k][1] + D4[j][1]))); let Q = [at(a, k), at(b, k), at(b, j), at(a, j)]; const f = cross(sub(Q[1], Q[0]), sub(Q[3], Q[0])); if (f[0] * n[0] + f[1] * n[1] + f[2] * n[2] < 0) Q = Q.reverse(); g.tri4(Q, n, [[0, 0], [0, 0], [0, 0], [0, 0]], col); } }
  function cone(g, x, y0, z, r0, r1, h, seg, col, k0 = 0.7) { for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832, P = (t, r, y) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r], m = (a + b) / 2, c0 = col.map(v => v * k0), up = (r0 - r1) / h; g.tri4([P(b, r0, y0), P(a, r0, y0), P(a, r1, y0 + h), P(b, r1, y0 + h)], norm([Math.cos(m), up, Math.sin(m)]), [[0, 0], [0, 0], [0, 0], [0, 0]], [c0, c0, col, col]); } }
  function squareLife(T, B, o) {
    const { G, nearD, by, cardG, blobs } = o, lf = B.get("leaf", 0, 0), pw = B.get("planks", 0, 0), seg = LOW ? 7 : 12, mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], inSq = p => Math.abs(p.x) < 34 && p.z > -46 && p.z < 17;
    const F = (x, z, rot) => { const c = Math.cos(rot), s = Math.sin(rot); return { rot, W: (lx, y, lz) => [x + lx * c + lz * s, G + y, z - lx * s + lz * c] }; };   // +z = 담에서 바깥
    // 플라스틱 간이 의자(등 없음): 벌어진 다리 넷 + 둥근 모서리 판 + 구멍 자국. n 개 포갬
    const stool = (f, lx, lz, n, col) => { for (let k = 0; k < n; k++) { const y = k * 0.06, c = mul(col, 0.92 + 0.08 * k); if (k === 0 || !LOW) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const top = 0.115, bot = 0.152, P = f.W(lx + a * bot, y, lz + b * bot), Q = f.W(lx + a * top, y + 0.36, lz + b * top); rodT(lf, P, Q, 0.022, mul(c, 0.72)); }
        for (const [y1, h, r] of [[0.31, 0.05, 0.152], [0.36, 0.012, 0.142]]) { const q = f.W(lx, y + y1, lz); box(lf, q[0], q[1] + h / 2, q[2], r, h / 2, r, f.rot + 0.02 * k, 1, y1 > 0.33 ? c : mul(c, 0.85), { skip: "-y" }); box(lf, q[0], q[1] + h / 2, q[2], r * 0.8, h / 2, r * 1.08, f.rot + 0.02 * k, 1, y1 > 0.33 ? c : mul(c, 0.85), { skip: "-y" }); box(lf, q[0], q[1] + h / 2, q[2], r * 1.08, h / 2, r * 0.8, f.rot + 0.02 * k, 1, y1 > 0.33 ? c : mul(c, 0.85), { skip: "-y" }); }
        if (k === n - 1) { const q = f.W(lx, y + 0.374, lz); box(lf, q[0], q[1], q[2], 0.036, 0.001, 0.036, f.rot, 1, mul(c, 0.25), { skip: "-y" }); } } };
    const pots = (f, u, n, s0) => { for (let j = 0; j < n; j++) { const h = k => hash(s0 + j * 7.3 + k * 3.1), rr = 0.10 + 0.045 * h(1), ph = 0.17 + 0.12 * h(2), c = hex(["#8f5b45", "#7c4a39", "#6e6a64", "#a59d8e", "#4a565e"][Math.floor(h(3) * 5)]), q = f.W(u + j * 0.34, 0, 0.16 + 0.03 * h(4));
        cone(lf, q[0], q[1], q[2], rr * 0.72, rr * 0.96, ph * 0.8, seg, c, 0.55); cone(lf, q[0], q[1] + ph * 0.8, q[2], rr * 1.08, rr * 1.1, ph * 0.2, seg, c, 0.9); cyl(lf, q[0], q[1] + ph * 0.9, q[2], rr * 1.04, 0.012, seg, hex("#2a1f17"), 1);
        cardBush(cardG, q[0], q[1] + ph + rr * (0.9 + 0.7 * h(5)), q[2], rr * (1.6 + 0.8 * h(6)), rr * (1.2 + 1.2 * h(7)), s0 + j, 0.9 + 0.3 * h(8)); } };
    // 스티로폼 상자(어물): 옆이 살짝 벌어지고 뚜껑 턱
    const foam = (f, lx, lz, y, rt, lid) => { const c = hex("#d9d8d0"), q = f.W(lx, y, lz), R = f.rot + rt; box(lf, q[0], q[1] + 0.1, q[2], 0.235, 0.1, 0.15, R, 1, c, { skip: "-y", vc: p => mul(c, 0.72 + 0.28 * Math.min(1, (p[1] - q[1]) / 0.12)) }); box(lf, q[0], q[1] + 0.2, q[2], 0.25, 0.012, 0.165, R, 1, mul(c, 0.7), {}); if (lid) { box(lf, q[0], q[1] + 0.232, q[2], 0.25, 0.022, 0.165, R, 1, c, { skip: "-y" }); box(lf, q[0], q[1] + 0.256, q[2], 0.2, 0.004, 0.12, R, 1, mul(c, 0.93), { skip: "-y" }); } else box(lf, q[0], q[1] + 0.214, q[2], 0.21, 0.003, 0.125, R, 1, hex("#7f8f96"), { skip: "-y" }); };
    const basin = (f, lx, lz, r, col, water) => { const q = f.W(lx, 0, lz); cone(lf, q[0], q[1], q[2], r * 0.78, r, 0.16, seg + 2, col, 0.6); cyl(lf, q[0], q[1] + 0.15, q[2], r * 1.05, 0.018, seg + 2, mul(col, 1.15), 1); cyl(lf, q[0], q[1] + 0.166, q[2], r * 0.93, 0.004, seg + 2, water ? hex("#55686e") : mul(col, 0.45), 1); };
    const cardb = (f, lx, w, h, n) => { for (let k = 0; k < n; k++) { const b = 0.05 + k * 0.018, t = 0.10, P = (x, y, o2) => f.W(lx + x, y, b + 0.004 * k + t * (1 - y / h) + o2), c = hex(["#9a7a50", "#a98a5e", "#8d6e46"][k % 3]), w2 = w * (1 - 0.06 * k), h2 = h * (1 - 0.05 * k); const Q = [P(-w2, 0, 0.012), P(w2, 0, 0.012), P(w2, h2, 0.012), P(-w2, h2, 0.012)]; face(lf, Q, 1, c, {}); face(lf, [P(-w2, h2, 0.012), P(w2, h2, 0.012), P(w2, h2, 0), P(-w2, h2, 0)], 1, mul(c, 1.15), {}); face(lf, [P(w2, 0, 0.012), P(w2, 0, 0), P(w2, h2, 0), P(w2, h2, 0.012)], 1, mul(c, 0.7), {}); face(lf, [P(-w2, 0, 0), P(-w2, 0, 0.012), P(-w2, h2, 0.012), P(-w2, h2, 0)], 1, mul(c, 0.7), {});
        if (k === n - 1) { const l = (x0, x1, y0, y1, cc) => face(lf, [P(x0, y0, 0.014), P(x1, y0, 0.014), P(x1, y1, 0.014), P(x0, y1, 0.014)], 1, cc, {}); l(-w2, w2, h2 * 0.31, h2 * 0.325, mul(c, 0.55)); l(-w2, w2, h2 * 0.7, h2 * 0.715, mul(c, 0.55)); l(-0.03, 0.03, 0, h2, hex("#b59c70")); } } };
    // 담에 기댄 자전거(손잡이 0.98m): 살대 바퀴 · 뼈대 · 안장 · 앞바구니
    const bike = (f, lx, dir, col) => { const tilt = 0.17, P = (x, y, w = 0) => f.W(lx + x * dir, y, 0.29 - y * tilt + w), R = 0.325, N = LOW ? 10 : 18, BK = hex("#1b1c1e"), ST = hex("#8e9294"), hub = { r: [-0.52, R], f: [0.54, R] };
      for (const k of ["r", "f"]) { const [hx, hy] = hub[k]; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; rodT(lf, P(hx + Math.cos(a) * R, hy + Math.sin(a) * R), P(hx + Math.cos(b) * R, hy + Math.sin(b) * R), 0.019, BK); if (!LOW) rodT(lf, P(hx + Math.cos(a) * (R - 0.024), hy + Math.sin(a) * (R - 0.024)), P(hx + Math.cos(b) * (R - 0.024), hy + Math.sin(b) * (R - 0.024)), 0.008, ST); }
        for (let i = 0; i < (LOW ? 3 : 7); i++) { const a = i / (LOW ? 3 : 7) * Math.PI; rodT(lf, P(hx + Math.cos(a) * R * 0.95, hy + Math.sin(a) * R * 0.95), P(hx - Math.cos(a) * R * 0.95, hy - Math.sin(a) * R * 0.95), LOW ? 0.004 : 0.0028, ST); } }
      const bb = [-0.08, 0.3], st = [-0.23, 0.78], hd = [0.36, 0.76], hd2 = [0.33, 0.88]; for (const [a, b, r] of [[bb, st, 0.017], [bb, hd, 0.02], [[-0.2, 0.7], hd2, 0.016], [bb, hub.r, 0.012], [[-0.2, 0.7], hub.r, 0.011], [hd2, hub.f, 0.015]]) rodT(lf, P(...a), P(...b), r, col);
      rodT(lf, P(-0.2, 0.70), P(-0.24, 0.86), 0.013, ST); rodT(lf, P(0.33, 0.86), P(0.30, 0.97), 0.013, ST); rodT(lf, P(0.30, 0.97, -0.05), P(0.24, 0.98, 0.20), 0.012, ST); rodT(lf, P(0.24, 0.98, 0.16), P(0.16, 0.975, 0.21), 0.017, BK);
      { const q = P(-0.25, 0.885); box(lf, q[0], q[1], q[2], 0.13, 0.026, 0.055, f.rot, 1, BK, {}); box(lf, q[0] , q[1] + 0.012, q[2], 0.075, 0.022, 0.075, f.rot, 1, mul(BK, 1.3), {}); }
      rodT(lf, P(-0.08, 0.3, 0.02), P(0.03, 0.17, 0.05), 0.01, ST); { const q = P(0.05, 0.165, 0.08); box(lf, q[0], q[1], q[2], 0.045, 0.012, 0.035, f.rot, 1, BK, {}); }
      for (const [a, b] of [[-0.86, -0.17], [0.2, 0.86]]) { const M = LOW ? 3 : 6, hx = a < 0 ? hub.r[0] : hub.f[0]; for (let i = 0; i < M; i++) { const t0 = 0.5 + i / M * 1.9 * (a < 0 ? 1 : 0.9), t1 = 0.5 + (i + 1) / M * 1.9 * (a < 0 ? 1 : 0.9); rodT(lf, P(hx + Math.cos(t0) * 0.36, R + Math.sin(t0) * 0.36), P(hx + Math.cos(t1) * 0.36, R + Math.sin(t1) * 0.36), 0.017, mul(col, 0.9)); } void b; }
      { const q = P(0.52, 0.84, 0.0), c = hex("#6c7072"), n = LOW ? 2 : 4; for (const y of [0.74, 0.92]) for (const [a, b] of [[[0.40, -0.1], [0.66, -0.1]], [[0.66, -0.1], [0.66, 0.12]], [[0.66, 0.12], [0.40, 0.12]], [[0.40, 0.12], [0.40, -0.1]]]) rodT(lf, P(a[0], y, a[1]), P(b[0], y, b[1]), 0.006, c); for (let i = 0; i <= n; i++) { const x = 0.40 + 0.26 * i / n; rodT(lf, P(x, 0.74, 0.12), P(x, 0.92, 0.12), 0.0035, c); rodT(lf, P(x, 0.74, -0.1), P(x, 0.74, 0.12), 0.0035, c); } void q; }
      const b0 = f.W(lx, 0, 0.26); blobs.push([b0[0], b0[2], 0.95, 0.26, f.rot]); };
    const broom = (f, lx, len, col) => { rodT(pw, f.W(lx, 0.2, 0.27), f.W(lx + 0.1, len, 0.03), 0.012, hex("#b99a68")); for (let k = 0; k < (LOW ? 4 : 9); k++) { const u = (k / (LOW ? 3 : 8) - 0.5); rodT(lf, f.W(lx + 0.02, 0.27, 0.255), f.W(lx + u * 0.26, 0.012, 0.29 + 0.03 * Math.sin(k * 2.1)), 0.013, mul(col, 0.8 + 0.3 * hash(k))); } };
    const shade = (f, lx, w) => { const q = f.W(lx, 0, 0.18); blobs.push([q[0], q[2], w, 0.3, f.rot]); };
    const RED = hex("#7e3a30"), BLU = hex("#3f5b76"), GRN = hex("#43604f"), RUB = hex("#663a2f"), STR = hex("#8d7038");
    // 돌담(반 두께 0.4): 양쪽 면을 따라 늘어놓음
    for (const [i, p] of by("swall").filter(inSq).entries()) for (const sd of [1, -1]) {
      const n = [Math.sin(p.rot) * sd, Math.cos(p.rot) * sd], f = F(p.x + n[0] * 0.4, p.z + n[1] * 0.4, p.rot + (sd < 0 ? Math.PI : 0)), k = (i * 2 + (sd < 0 ? 1 : 0)) % 6, hw = p.hw;
      if (k === 0) { bike(f, -1.9, 1, hex("#36495a")); pots(f, 0.6, 5, 41); shade(f, 1.3, 0.95); basin(f, 3.2, 0.24, 0.2, RUB, true); }
      else if (k === 1) { stool(f, -hw + 0.5, 0.2, 4, RED); stool(f, -hw + 0.92, 0.19, 2, BLU); shade(f, -hw + 0.7, 0.55); cardb(f, 0.2, 0.42, 0.72, 3); shade(f, 0.2, 0.5); pots(f, 2.3, 4, 77); shade(f, 2.8, 0.75); }
      else if (k === 2) { pots(f, -hw + 0.4, 4, 19); shade(f, -hw + 0.9, 0.75); bike(f, 0.6, -1, hex("#5f332d")); foam(f, 3.0, 0.18, 0, 0.05, 1); foam(f, 3.02, 0.18, 0.25, -0.06, 0); shade(f, 3.0, 0.36); }
      else if (k === 3) { foam(f, -2.6, 0.18, 0, 0.04, 1); foam(f, -2.05, 0.18, 0, -0.05, 0); shade(f, -2.3, 0.6); broom(f, -0.8, 1.05, STR); basin(f, 0.7, 0.25, 0.22, RUB, false); basin(f, 1.2, 0.19, 0.15, BLU, true); shade(f, 0.9, 0.5); stool(f, hw - 0.6, 0.2, 3, GRN); shade(f, hw - 0.6, 0.24); }
      else if (k === 4) { pots(f, -2.4, 6, 53); shade(f, -1.5, 1.1); stool(f, 1.5, 0.2, 3, BLU); shade(f, 1.5, 0.24); cardb(f, 2.5, 0.36, 0.62, 2); }
      else { cardb(f, -2.3, 0.4, 0.66, 3); shade(f, -2.3, 0.46); foam(f, -1.2, 0.18, 0, 0.06, 1); shade(f, -1.2, 0.34); pots(f, 0.6, 5, 91); shade(f, 1.3, 0.95); }
    }
    // 느티나무 돌단(반 3.6, 턱 3.68) 네 면
    for (const p of by("bigtree")) [0, 1, 2, 3].forEach(k => { const a = k * Math.PI / 2, f = F(p.x + Math.sin(a) * 3.68, p.z + Math.cos(a) * 3.68, a);
      if (k === 0) { broom(f, 2.6, 1.0, STR); basin(f, -2.4, 0.24, 0.21, GRN, false); shade(f, -2.4, 0.26); }
      else if (k === 1) { bike(f, -2.0, 1, hex("#3d5043")); stool(f, 2.7, 0.2, 2, RED); shade(f, 2.7, 0.24); }
      else if (k === 2) { pots(f, -3.1, 3, 131); shade(f, -2.75, 0.55); pots(f, 2.2, 3, 137); shade(f, 2.55, 0.55); }
      else { stool(f, -2.9, 0.2, 3, BLU); stool(f, -2.5, 0.2, 1, RED); shade(f, -2.7, 0.5); cardb(f, 2.5, 0.4, 0.6, 2); shade(f, 2.5, 0.45); } });
    // 좌판 양 끝(반 1.4): 어물 상자 · 고무 대야
    by("stall").filter(inSq).forEach((p, i) => { for (const sd of [1, -1]) { const c = Math.cos(p.rot), sn = Math.sin(p.rot), f = F(p.x + sd * 1.43 * c, p.z - sd * 1.43 * sn, p.rot + sd * Math.PI / 2), h = hash(i * 5.1 + sd * 2.3); if (sd < 0 && LOW) continue;
      if (h < 0.4) { foam(f, -0.2, 0.18, 0, 0.05, 1); foam(f, -0.18, 0.18, 0.25, -0.07, h < 0.2 ? 1 : 0); shade(f, -0.2, 0.34); } else if (h < 0.7) { basin(f, -0.25, 0.24, 0.21, RUB, true); basin(f, 0.2, 0.18, 0.14, BLU, false); shade(f, 0, 0.45); } else { foam(f, 0.15, 0.18, 0, 0.04, 0); stool(f, -0.32, 0.18, 1, h < 0.85 ? RED : BLU); shade(f, 0, 0.45); } } });
    // 정자 마루(0.55m) 위: 방석 · 장기판 · 주전자와 잔 · 접은 신문 — 0.2m 아래. 디딤돌 옆 고무신
    for (const p of by("pavilion")) { const f = F(p.x, p.z, 0), Y = 0.55, bx = (lx, y, lz, hx, hy, hz, r, col, g = lf) => { const q = f.W(lx, Y + y, lz); box(g, q[0], q[1], q[2], hx, hy, hz, r, 1, col, { skip: "-y" }); };
      const cush = (lx, lz, r, col) => { bx(lx, 0.022, lz, 0.23, 0.022, 0.23, r, mul(col, 0.75)); bx(lx, 0.045, lz, 0.205, 0.012, 0.205, r, col); bx(lx, 0.0585, lz, 0.02, 0.002, 0.02, r, mul(col, 0.4)); };
      const cx = -1.5, cz = -0.9; bx(cx, 0.06, cz, 0.24, 0.03, 0.26, 0.1, hex("#a87b45")); bx(cx, 0.0915, cz, 0.215, 0.0015, 0.235, 0.1, hex("#c39a5e")); for (const [a, b] of [[-0.18, -0.2], [0.18, -0.2], [0.18, 0.2], [-0.18, 0.2]]) bx(cx + a, 0.015, cz + b, 0.02, 0.015, 0.02, 0.1, hex("#6a4a28"));
      if (!LOW) { const c0 = Math.cos(0.1), s0 = Math.sin(0.1), L = (u, v, hx, hz) => bx(cx + u * c0 + v * s0, 0.094, cz - u * s0 + v * c0, hx, 0.0006, hz, 0.1, hex("#4a321a")); for (let k = 0; k < 9; k++) L(-0.19 + k * 0.0475, 0, 0.0012, 0.215); for (let k = 0; k < 10; k++) L(0, -0.215 + k * 0.0478, 0.19, 0.0012);
        for (let k = 0; k < 17; k++) { const u = Math.floor(hash(k * 3.3 + 1) * 9), v = Math.floor(hash(k * 5.7 + 2) * 10), lx = -0.19 + u * 0.0475, lz = -0.215 + v * 0.0478, q = f.W(cx + lx * c0 + lz * s0, Y + 0.094, cz - lx * s0 + lz * c0); cyl(lf, q[0], q[1], q[2], 0.019, 0.011, 8, hex("#d6b780"), 1); cyl(lf, q[0], q[1] + 0.011, q[2], 0.012, 0.0008, 8, hex(k % 2 ? "#8c2f22" : "#2c5a44"), 1); } }
      cush(cx - 0.62, cz, 0.2, hex("#7c4a46")); cush(cx + 0.62, cz + 0.05, -0.15, hex("#4c6076")); cush(1.7, -1.3, 0.4, hex("#7c4a46")); cush(1.82, -1.26, 0.1, hex("#8a7a50"));
      { const q = f.W(cx + 0.42, Y, cz + 0.62), al = hex("#a9a290"); cone(lf, q[0], q[1], q[2], 0.085, 0.10, 0.05, seg, al, 0.7); cone(lf, q[0], q[1] + 0.05, q[2], 0.10, 0.055, 0.075, seg, al, 1); cyl(lf, q[0], q[1] + 0.125, q[2], 0.05, 0.012, seg, mul(al, 0.8), 1); cyl(lf, q[0], q[1] + 0.137, q[2], 0.012, 0.02, 6, hex("#2a2a2a"), 1); rodT(lf, [q[0] + 0.08, q[1] + 0.05, q[2]], [q[0] + 0.155, q[1] + 0.115, q[2] + 0.02], 0.013, al); rodT(lf, [q[0] - 0.07, q[1] + 0.09, q[2]], [q[0] - 0.05, q[1] + 0.19, q[2]], 0.006, al); rodT(lf, [q[0] - 0.05, q[1] + 0.19, q[2]], [q[0] + 0.05, q[1] + 0.19, q[2]], 0.009, hex("#2a2a2a")); rodT(lf, [q[0] + 0.05, q[1] + 0.19, q[2]], [q[0] + 0.07, q[1] + 0.09, q[2]], 0.006, al);
        for (const [a, b] of [[0.24, 0.05], [0.19, -0.13]]) cone(lf, q[0] + a, q[1], q[2] + b, 0.024, 0.035, 0.05, seg, hex("#c9c3b2"), 0.8); }
      bx(1.0, 0.006, 0.4, 0.2, 0.006, 0.14, 0.5, hex("#b9b5a8")); bx(0.99, 0.0125, 0.41, 0.1, 0.0006, 0.045, 0.5, hex("#6f6d66")); bx(1.09, 0.0128, 0.32, 0.06, 0.0006, 0.02, 0.5, hex("#6f6d66"));
      for (const [lx, r, c] of [[-0.75, 0.1, "#d8d6cf"], [-0.62, -0.05, "#d8d6cf"], [0.55, 0.3, "#23364a"], [0.68, 0.22, "#23364a"]]) { const q = f.W(lx, 0.4, p.hd + 0.17); box(lf, q[0], q[1] + 0.02, q[2], 0.043, 0.02, 0.12, r, 1, hex(c), { skip: "-y" }); box(lf, q[0], q[1] + 0.0405, q[2] - 0.02, 0.03, 0.001, 0.07, r, 1, hex("#1c1a18"), { skip: "-y" }); }
    }
    // 걸상 위: 접은 신문
    by("bench").filter(inSq).forEach((p, i) => { if (i % 3) return; const f = F(p.x, p.z, p.rot), q = f.W(0.45, 0.477, 0.02); box(lf, q[0], q[1], q[2], 0.15, 0.005, 0.11, p.rot + 0.3, 1, hex("#b9b5a8"), { skip: "-y" }); });
    void nearD;
  }

  // ───────── 모양 쌓기(자리·법선·무늬·색) ─────────
  function GB() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.v = 0; }
  GB.prototype.tri4 = function (P, N, U, C) {   // P: 네 점(바깥에서 볼 때 반시계), N: 법선, U: 네 무늬 자리, C: 네 색 또는 한 색
    const v = this.v;
    for (let k = 0; k < 4; k++) { const p = P[k]; this.p.push(p[0], p[1], p[2]); this.n.push(N[0], N[1], N[2]); this.u.push(U[k][0], U[k][1]); const c = C[k] && C[k].length ? C[k] : C; this.c.push(c[0], c[1], c[2]); }
    this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); this.v += 4;
  };
  GB.prototype.geo = function () {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.v > 65000 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };
  function appendGB(dst, src) { const v0 = dst.v; for (let i = 0; i < src.p.length; i++) dst.p.push(src.p[i]); for (let i = 0; i < src.n.length; i++) dst.n.push(src.n[i]); for (let i = 0; i < src.u.length; i++) dst.u.push(src.u[i]); for (let i = 0; i < src.c.length; i++) dst.c.push(src.c[i]); for (const i of src.i) dst.i.push(i + v0); dst.v += src.v; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  // 네 점 면: 무늬는 월드 좌표(이웃 조각과 이어짐). mode 'wall' = 세로면(u 가로, v 높이) · 'flat' = 바닥(축 ax) · 'unit' = 면마다 0~1
  function face(g, P, tile, col, o) {
    let n = norm(cross(sub(P[1], P[0]), sub(P[2], P[0])));
    const U = [];
    if (o && o.unit) { const a = o.unit; U.push([0, 0], [a[0], 0], [a[0], a[1]], [0, a[1]]); }
    else if (Math.abs(n[1]) < 0.7) {   // 세로면
      const tx = n[2], tz = -n[0], tl = Math.hypot(tx, tz) || 1;
      for (const p of P) U.push([(p[0] * tx + p[2] * tz) / tl / tile + (o && o.uo || 0), p[1] / tile]);
    } else {
      const ax = o && o.ax || [1, 0], az = [-ax[1], ax[0]];
      for (const p of P) U.push([(p[0] * ax[0] + p[2] * ax[1]) / tile, (p[0] * az[0] + p[2] * az[1]) / tile]);
    }
    if (o && o.uvr) { const r = o.uvr; U.length = 0; U.push([r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]); }   // 그림판 한 칸(창 커튼 등)
    let C = col;
    if (o && o.vc) C = P.map(p => o.vc(p, col));   // 꼭짓점마다 색(벽 띠·모서리 그늘)
    else if (o && o.ao != null && Math.abs(n[1]) < 0.7) C = P.map(p => p[1] < o.ao + 0.05 ? [col[0] * 0.72, col[1] * 0.72, col[2] * 0.72] : col);   // 땅 닿는 아래 모서리 어둡게
    if (o && o.grad) C = P.map(p => { const k = p[1] > o.grad[0] ? 1 : 0; return [col[0] + o.grad[1][0] * k, col[1] + o.grad[1][1] * k, col[2] + o.grad[1][2] * k]; });
    g.tri4(P, n, U, C);
  }
  // 상자(가운데 cx,cy,cz · 반 크기 · y축 회전 rot: 시뮬레이션 L() 과 같은 방향). skip: 안 그릴 면 '+x-x+y-y+z-z'
  function box(g, cx, cy, cz, hx, hy, hz, rot, tile, col, o = {}) {
    const c = Math.cos(rot || 0), s = Math.sin(rot || 0);
    const W = (lx, ly, lz) => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c];
    const sk = o.skip || "", ax = [c, -s];
    const F = (key, pts) => { if (sk.includes(key)) return; face(g, pts, tile, o.cols && o.cols[key] || col, { ...o, ax: o.ax || ax }); };
    F("+z", [W(-hx, -hy, hz), W(hx, -hy, hz), W(hx, hy, hz), W(-hx, hy, hz)]);
    F("-z", [W(hx, -hy, -hz), W(-hx, -hy, -hz), W(-hx, hy, -hz), W(hx, hy, -hz)]);
    F("+x", [W(hx, -hy, hz), W(hx, -hy, -hz), W(hx, hy, -hz), W(hx, hy, hz)]);
    F("-x", [W(-hx, -hy, -hz), W(-hx, -hy, hz), W(-hx, hy, hz), W(-hx, hy, -hz)]);
    F("+y", [W(-hx, hy, hz), W(hx, hy, hz), W(hx, hy, -hz), W(-hx, hy, -hz)]);
    F("-y", [W(-hx, -hy, -hz), W(hx, -hy, -hz), W(hx, -hy, hz), W(-hx, -hy, hz)]);
  }
  function cyl(g, cx, y0, cz, r, h, seg, col, tile, o = {}) {   // 세로 원기둥(위 뚜껑 포함)
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const p0 = [cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r], p1 = [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r];
      const q = [p1, p0, [p0[0], y0 + h, p0[2]], [p1[0], y0 + h, p1[2]]];
      const n0 = [Math.cos(a0), 0, Math.sin(a0)], n1 = [Math.cos(a1), 0, Math.sin(a1)];
      const v = g.v; for (const [p, nn, uu] of [[q[0], n1, [(i + 1) / seg * 2, 0]], [q[1], n0, [i / seg * 2, 0]], [q[2], n0, [i / seg * 2, h / tile]], [q[3], n1, [(i + 1) / seg * 2, h / tile]]]) { g.p.push(...p); g.n.push(...nn); g.u.push(...uu); g.c.push(col[0], col[1], col[2]); }
      g.i.push(v, v + 1, v + 2, v, v + 2, v + 3); g.v += 4;
      if (!o.open) { const v2 = g.v, top = y0 + h; for (const p of [[cx, top, cz], [p1[0], top, p1[2]], [p0[0], top, p0[2]]]) { g.p.push(...p); g.n.push(0, 1, 0); g.u.push(p[0] / tile, p[2] / tile); g.c.push(col[0], col[1], col[2]); } g.i.push(v2, v2 + 1, v2 + 2); g.v += 3; }
    }
  }
  // r3(비평 '실외기가 흰 상자'): 실외기 앞 둥근 팬 자리(어두운 원) + 날개 셋 + 가로 망살. 가운데 (cx,cy,cz), 앞 방향 = rot 의 +z
  function fanFace(g, cx, cy, cz, rot, r) {
    const c = Math.cos(rot), s = Math.sin(rot), W = (lx, ly, lz) => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c], n = [s, 0, c], seg = 14, dk = hex("#26292b"), v = g.v;
    g.p.push(...W(0, 0, 0)); g.n.push(...n); g.u.push(0.5, 0.5); g.c.push(...dk);
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; g.p.push(...W(Math.cos(a) * r, Math.sin(a) * r, 0)); g.n.push(...n); g.u.push(0.5, 0.5); g.c.push(...dk); }
    for (let i = 0; i < seg; i++) g.i.push(v, v + 1 + i, v + 2 + i);
    g.v += seg + 2;
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.4, q = W(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, 0.01); box(g, q[0], q[1], q[2], r * 0.42, 0.035, 0.006, rot, 1, hex("#6a6e70"), { skip: "-z" }); }   // 날개(비스듬하지 않은 납작 판)
    for (let k = -3; k <= 3; k++) { const q = W(0, k * r / 3.5, 0.03); box(g, q[0], q[1], q[2], r * Math.sqrt(Math.max(0.05, 1 - (k / 3.6) ** 2)), 0.008, 0.008, rot, 1, hex("#b8bcbe"), {}); }   // 망살
  }
  // 12/17: 작은 둥근 덩이(눌린 20면체, 꼭짓점 그늘) — 꽃나무·물건 더미
  const ICO0 = [];
  function blob(g, x, y, z, r, ry, col, seed) {
    if (!ICO0.length) { const ico = new THREE.IcosahedronGeometry(1, 0), P = ico.attributes.position; for (let i = 0; i < P.count; i++) ICO0.push([P.getX(i), P.getY(i), P.getZ(i)]); ico.dispose(); }
    const v0 = g.v;
    for (let i = 0; i < ICO0.length; i++) { const q = ICO0[i], j = 0.85 + 0.3 * hash(seed + q[0] * 3.1 + q[1] * 5.7 + q[2] * 7.3), sh = 0.62 + 0.38 * (q[1] + 1) / 2; g.p.push(x + q[0] * r * j, y + q[1] * ry * j, z + q[2] * r * j); g.n.push(q[0], q[1], q[2]); g.u.push(0, 0); g.c.push(col[0] * sh, col[1] * sh, col[2] * sh); g.i.push(v0 + i); }
    g.v += ICO0.length;
  }
  // 12/23 섬 나무와 같은 잎(실제 잎 사진으로 엮은 가지 뭉치, island-world.js LU 칸): 잎 카드 한 장(삼각형 2, 재질이 양면·법선 안 뒤집음).
  // c 가운데 · f 바라보는 쪽 · up 위 · hs 반 크기 · row 칸(0 잔잎 · 1 둥근 잎 · 2 귤잎) · shade(점) → 색 · nor(점) → 법선 · bend 마주 보는 두 귀를 뒤로 젖힘
  function leafCard(g, c, f, up, hs, row, shade, nor, bend = 0.28) {
    const a = norm(cross(f, up)), b = cross(f, a), v0 = g.v;
    for (let i = 0; i < 4; i++) { const sa = i === 0 || i === 3 ? -1 : 1, sb = i < 2 ? -1 : 1, d = (i % 2 ? -bend : bend * 0.25) * hs, q = [0, 1, 2].map(k => c[k] + (a[k] * sa + b[k] * sb) * hs + f[k] * d), n = norm(nor(q)), k = shade(q);
      g.p.push(q[0], q[1], q[2]); g.n.push(n[0], n[1], n[2]); g.u.push(0.375 + (sa < 0 ? 0.004 : 0.996) * 0.3125, 20 + (row + (sb < 0 ? 0.008 : 0.992)) / 3); g.c.push(k[0], k[1], k[2]); }
    g.i.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3); g.v += 4;
  }
  // 막힌 잎 바닥(속심 겉면) 무늬 자리: 폭 w · 높이 h(m) 조각을 제 크기대로
  const coreUV = (w, h, s) => { const c = H.LU.core, k = c[1] - c[0], du = Math.min(1, w / 1.0) * k, u = c[0] + hash(s) * (k - du), v = 20 + hash(s + 0.7) * 5, fl = hash(s + 0.3) < 0.5, q = [[u, v], [u + du, v], [u + du, v + h / 5.4], [u, v + h / 5.4]]; return fl ? [q[1], q[0], q[3], q[2]] : q; };
  const leafDepth = M => M._ld || (M._ld = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: M.cards.map, alphaTest: 0.45 }));
  // 낮은 관목 한 포기(회양목): 둥글게 두른 잎 카드. 아래·속은 어둡고 위·겉은 밝게
  function cardBush(g, x, y, z, rx, ry, seed, k = 1, tilt = 0) {
    const n = LOW ? 4 : 7, hs = Math.min(rx, ry * 1.25) * (LOW ? 0.92 : 0.72), w = 0.92 + 0.16 * hash(seed + 0.9), warm = 0.94 + 0.14 * hash(seed + 4.4);
    for (let j = 0; j < n; j++) { const a = seed * 1.7 + j * 2.39996, e = j === 0 ? 1.35 : 0.15 + 0.75 * hash(seed + j * 3.3), f = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], c = [x + f[0] * rx * 0.5 + Math.cos(seed) * tilt * 0.1, y + (f[1] - 0.45) * ry * 0.75, z + f[2] * rx * 0.5], t = hash(seed + j * 7.1) * 6.28;
      leafCard(g, c, f, norm([Math.cos(t), 0.3, Math.sin(t)]), hs * (0.85 + 0.3 * hash(seed + j)), hash(seed + j * 5.1) < 0.8 ? 1 : 0, q => { const h = Math.max(0, Math.min(1, (q[1] - y) / (ry * 2) + 0.5)), b = (0.50 + 0.55 * h) * k * w; return [0.125 * b * warm, 0.205 * b, 0.066 * b]; }, q => [(q[0] - x) / rx * 0.7, 0.55 + (q[1] - y) / ry * 0.4, (q[2] - z) / rx * 0.7]); }
  }
  const lin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  const hex = (h, k = 1) => { const n = parseInt(h.slice(1), 16); return [lin((n >> 16 & 255) / 255) * k, lin((n >> 8 & 255) / 255) * k, lin((n & 255) / 255) * k]; };   // sRGB → 선형(THREE.Color 와 같음)
  const WHITE = [1, 1, 1];

  // 칸(3×3)마다 재질별 묶음
  function Bins(T, mergeTrim) {
    const X0 = -150, Z0 = -140, CW = 300 / 3, CH = 270 / 3, map = new Map();
    return {
      CW, CH, X0, Z0,
      get(mat, x, z, layer = "core") {   // r2: 벽·지붕(core)도 땅처럼 재질마다 한 덩어리. 약한 기기 결투장은 trim 도 core 에 합쳐 호출 절감
        if (mergeTrim && layer === "trim") layer = "core";
        const one = layer !== "trim", ci = one ? 1 : Math.max(0, Math.min(2, Math.floor((x - X0) / CW))), cj = one ? 1 : Math.max(0, Math.min(2, Math.floor((z - Z0) / CH)));   // 땅은 한 덩어리(늘 보임)
        const k = layer + "|" + mat + "|" + ci + "," + cj;
        let b = map.get(k); if (!b) map.set(k, b = { g: new GB(), mat, layer, ci, cj }); return b.g;
      },
      all() { return map; },
    };
  }

  // ───────── 건물 ─────────
  const PLASTER = ["#f1ece2", "#e9e1cf", "#dfe7e2", "#d9e2ea", "#efd9c6", "#e6e2d6", "#d8d4c8", "#f0e6c8"].map(h => hex(h));
  const BRICK = ["#ffffff", "#f0e4dc", "#e4dcd8", "#ffe9df"].map(h => hex(h));
  const CONC = ["#f2f2ee", "#e6e4dc", "#dcdcd8", "#ece6da"].map(h => hex(h));
  const FRAME = ["#f4f2ec", "#2e3c36", "#5a3a28", "#3c4a5c", "#e8e2d2", "#7a2e24"].map(h => hex(h));
  const SHUT = ["#c9cdcf", "#8fa0a6", "#6f8a76", "#a9b2b8", "#4f6a86"].map(h => hex(h));
  function skinCol(b) { return b.skin === "brick" ? BRICK[b.tint % BRICK.length] : b.skin === "concrete" ? CONC[b.tint % CONC.length] : PLASTER[b.tint % PLASTER.length]; }
  function hash(n) { const a = Math.sin(n * 127.1) * 43758.5453; return a - Math.floor(a); }

  // r1: 방 바닥·천장을 벽 가까이 0.45m 띠로 나눠 벽 쪽 꼭짓점을 어둡게(모서리 그늘). up=true 바닥(위를 봄), false 천장
  function aoGrid(g, b, y, x0, x1, z0, z1, up, tile, col, rx, rz) {
    const cb = Math.cos(b.rot), sb = Math.sin(b.rot), W = (lx, lz) => [b.x + lx * cb + lz * sb, y, b.z - lx * sb + lz * cb];
    const BD = up ? 0.62 : 0.45, cuts = (a, e, r) => [a, -r + BD, r - BD, e].filter(v => v >= a && v <= e).sort((p, q) => p - q).filter((v, i, A) => i === 0 || v - A[i - 1] > 0.01);
    const xs = cuts(x0, x1, rx), zs = cuts(z0, z1, rz), ao = (lx, lz) => { const d = Math.min(rx - Math.abs(lx), rz - Math.abs(lz)); const t = Math.max(0, Math.min(1, d / BD)), k = up ? 0.5 + 0.5 * t * (2 - t) : 0.7 + 0.3 * t; return [col[0] * k, col[1] * k, col[2] * k]; };   // r2: 벽 밑 그늘 띠 더 진하고 넓게
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
      const Lc = up ? [[xs[i], zs[j + 1]], [xs[i + 1], zs[j + 1]], [xs[i + 1], zs[j]], [xs[i], zs[j]]] : [[xs[i], zs[j]], [xs[i + 1], zs[j]], [xs[i + 1], zs[j + 1]], [xs[i], zs[j + 1]]];
      const P = Lc.map(q => W(q[0], q[1])), U = Lc.map(q => [q[0] / tile, q[1] / tile]), C = Lc.map(q => ao(q[0], q[1]));
      g.tri4(P, [0, up ? 1 : -1, 0], U, C);
    }
  }
  function buildTownMeshes(world, opts, M, root, signTex, innerOnly) {
    const D = opts.duel, QL0D = !!(D && opts.qual === 0);
    const T = world.town, G = ISLE_SIM.TOWN.G, B = Bins(T, QL0D), LOW = !!opts.mobile;
    const qPad = QL0D ? 10 : 26, nearD = (x, z, pad = qPad) => !D || Math.hypot(x - D.cx, z - D.cz) <= D.r + Math.min(pad, qPad);
    const farBox = new GB();
    const putFarB = b => {
      const col = skinCol(b), cy = G + b.h / 2 - 0.1, hy = b.h / 2 + 0.1, fl = Math.max(1, Math.round((b.h + 0.2) / 3.1));
      box(farBox, b.x, cy, b.z, b.w / 2, hy, b.d / 2, b.rot, 3, col, { skip: "-y+y-x+x", unit: [Math.max(1, Math.round(b.w / 3.2)), fl] });
      box(farBox, b.x, cy, b.z, b.w / 2, hy, b.d / 2, b.rot, 3, col, { skip: "-y+y-z+z", unit: [Math.max(1, Math.round(b.d / 3.2)), fl] });
      box(farBox, b.x, cy, b.z, b.w / 2, hy, b.d / 2, b.rot, 3, [col[0] * 0.88, col[1] * 0.88, col[2] * 0.88], { skip: "-y-x+x-z+z", unit: [0.02, 0.02] });
    };
    const L = (b, lx, lz) => { const c = Math.cos(b.rot), s = Math.sin(b.rot); return [b.x + lx * c + lz * s, b.z - lx * s + lz * c]; };
    const signs = new GB(), glowG = new GB(), poolG = new GB();   // r1: 밝은 등(빛 없음) · 빛 웅덩이
    const coverG = new GB(), coverHC = [];
    const QL = opts.qual != null ? opts.qual : LOW ? 1 : 2, streetP = [], FB = { shutter: new GB(), metal: new GB() };   // 12/17: 거리 소품 모델 자리 · 모델 오기 전 대신 그림   // r3(감독관): 엄폐 가구 먼 그림(집이 방 안 살림 거리 밖일 때만 보이는 단순 상자) + 집 가운데(꼭짓점마다)
    // 바깥 벽 무늬 아래 단(콘크리트 걸레받이)·층 띠·처마 돌림띠
    function facadeTrim(b, top, flat, gap) {   // gap: 앞면 걸레받이를 비울 [가운데, 반폭](문·가게 앞)
      const tr = B.get("concrete", b.x, b.z, "trim"), core = B.get("concrete", b.x, b.z), hw = b.w / 2, hd = b.d / 2, cc = CONC[(b.tint + 1) % CONC.length];
      for (const sd of [1, -1]) {   // 앞·뒤
        const segs = sd > 0 && gap ? [[-hw + 0.02, gap[0] - gap[1]], [gap[0] + gap[1], hw - 0.02]] : [[-hw + 0.02, hw - 0.02]];
        for (const [u0, u1] of segs) { if (u1 - u0 < 0.1) continue; const q = L(b, (u0 + u1) / 2, sd * (hd + 0.03)); box(core, q[0], G + 0.2, q[1], (u1 - u0) / 2, 0.22, 0.04, b.rot, TILE.concrete, cc, { skip: "-y", ao: G }); }
        if (b.skin !== "brick") for (let y = G + 3.1; y < top - 1.0; y += 3.1) { const q2 = L(b, 0, sd * (hd + 0.05)); box(tr, q2[0], y, q2[1], hw - 0.02, 0.07, 0.05, b.rot, TILE.concrete, cc, { skip: "-y" }); }
        if (flat) { const q3 = L(b, 0, sd * (hd + 0.08)); box(core, q3[0], top + 0.02, q3[1], hw + 0.02, 0.12, 0.09, b.rot, TILE.concrete, cc); }
        if (flat && QL > 1) { const q4 = L(b, 0, sd * (hd + 0.05)); box(tr, q4[0], top - 0.3, q4[1], hw + 0.01, 0.05, 0.06, b.rot, TILE.concrete, cc, { skip: "-y" }); }   // 12/17: 처마 밑 둘째 돌림띠(그늘 진 두 단 처마돌림)
      }
    }
    // 창(막힌 건물 겉): 유리 + 틀 + 아래 턱 + 가끔 실외기·방범창
    function fakeWindow(b, u, y0, ww, wh, sd, R, side) {
      const hd = b.d / 2, hw = b.w / 2, fcol = FRAME[Math.floor(R * 6) % FRAME.length];
      const P = (lu, lz) => side ? L(b, sd * lz, lu) : L(b, lu, sd * lz);
      const rot = b.rot + (side ? (sd > 0 ? Math.PI / 2 : -Math.PI / 2) : (sd > 0 ? 0 : Math.PI));
      const base = side ? hw : hd;
      const q = P(u, base + 0.01), vi = Math.floor(R * 97) % 4, cu = (vi % 2) * 0.5, cv = vi < 2 ? 0.5 : 0;   // r1: 검은 구멍 대신 커튼·블라인드(4가지) + 환경 반사
      box(B.get("winatlas", 0, 0, "ground"), q[0], y0 + wh / 2, q[1], ww / 2, wh / 2, 0.01, rot, 1, hex("#e4e6e8"), { skip: "-z+x-x+y-y", uvr: [cu + 0.01, cv + 0.01, cu + 0.49, cv + 0.49] });
      const fr = B.get("paintwood", b.x, b.z, "trim");
      const f = (du, dy, hu, hy) => { const p = P(u + du, base + 0.05); box(fr, p[0], y0 + dy, p[1], hu, hy, 0.05, rot, TILE.paintwood, fcol, { skip: "-z" }); };
      f(-ww / 2 - 0.04, wh / 2, 0.05, wh / 2 + 0.05); f(ww / 2 + 0.04, wh / 2, 0.05, wh / 2 + 0.05); f(0, wh + 0.04, ww / 2 + 0.09, 0.05); f(0, wh * 0.5, 0.025, wh / 2);   // 가운데 살
      const ct = B.get("concrete", b.x, b.z, "trim"), sc2 = b.skin === "brick" ? hex("#e8e2d6") : skinCol(b).map(v => Math.min(1, v * 1.18));   // 4차: 창 둘레 = 벽보다 한 단계 밝게
      if (QL > 0) {   // 12/17 BK '건물이 상자': 창 둘레 돌림(옆 기둥 0.16m · 머리 0.2m 튀어나옴) → 유리가 벽 안으로 들어가 보이고 PC 는 그림자가 짐
        if (!LOW) for (const sg of [-1, 1]) { const p = P(u + sg * (ww / 2 + 0.16), base + 0.08); box(ct, p[0], y0 + wh / 2, p[1], 0.07, wh / 2 + 0.1, 0.08, rot, TILE.concrete, sc2, { skip: "-z-y+y" }); }
        const hq = P(u, base + 0.1); if (!LOW || y0 < G + 5) box(ct, hq[0], y0 + wh + 0.18, hq[1], ww / 2 + 0.26, 0.08, 0.1, rot, TILE.concrete, sc2, { skip: LOW ? "-z+x-x" : "-z" });
      }
      const s = P(u, base + 0.11); box(ct, s[0], y0 - 0.06, s[1], ww / 2 + 0.26, 0.055, 0.12, rot, TILE.concrete, CONC[0], { skip: LOW ? "-z+x-x" : "-z" });   // 창턱(r1 보다 두껍고 앞으로)
      if (R < 0.16 && y0 > G + 2) { const a = P(u + (R < 0.08 ? -0.2 : 0.2), base + 0.25); acUnit(b, a, y0 - 0.65, rot); }
      else if ((R > 0.9 && !(LOW && y0 > G + 2.2)) || (QL > 0 && y0 < G + 2.2 && R > 0.42)) {   // 5차: 폰은 위층 방범창 없음   // 방범창(1층은 자주): 틀 + 세로살 + 가로살 셋, 창 둘레 앞
        const gr = B.get("metal", b.x, b.z, "trim"), gc = hex(R > 0.7 ? "#c4c8ca" : "#3a3d40");
        for (let k = LOW ? -1 : -3; k <= (LOW ? 1 : 3); k++) { const p = P(u + k * (ww + 0.2) / (LOW ? 4 : 7), base + 0.21); box(gr, p[0], y0 + wh / 2, p[1], 0.011, wh / 2 + 0.06, 0.011, rot, 1, gc, { skip: "-y+y" }); }   // 4차: 폰은 세로살 셋 · 가로살 둘
        for (const yy of LOW ? [-0.04, wh + 0.04] : [-0.04, wh * 0.5, wh + 0.04]) { const p = P(u, base + 0.21); box(gr, p[0], y0 + yy, p[1], ww / 2 + 0.13, 0.014, 0.016, rot, 1, gc, { skip: "-z" }); }
      }
    }
    function acUnit(b, p, y, rot) {
      const g = B.get("metal", b.x, b.z, "trim");
      box(g, p[0], y + 0.3, p[1], 0.38, 0.3, 0.16, rot, 1, hex("#e6e8e6"), {});
      const c = Math.cos(rot), s = Math.sin(rot), f = [p[0] + 0.165 * s, p[1] + 0.165 * c];
      fanFace(g, f[0] - 0.08 * c, y + 0.3, f[1] + 0.08 * s, rot, 0.21); box(g, p[0] + 0.25 * c + 0.166 * s, y + 0.3, p[1] - 0.25 * s + 0.166 * c, 0.06, 0.22, 0.004, rot, 1, hex("#c8ccc8"), { skip: "-z" });   // r3: 둥근 팬 + 옆 조작판
    }
    function drainPipe(b, lu, top) {
      const p = L(b, lu, b.d / 2 + 0.07), g = B.get("metal", b.x, b.z, "trim");
      box(g, p[0], (G + top) / 2, p[1], 0.05, (top - G) / 2, 0.05, b.rot, 1, hex("#9aa0a0"), { skip: "-y" });
    }
    // 12/23 11차 '벽이 크고 민 상자': 옆벽 뒤쪽 모서리(창 없는 0.2~0.85m)에 전기 계량기 + 위아래 전선관 + 환기구 갓 + 물 꼭지 관. 두께 12cm 안쪽 그림만(충돌 그대로), 기존 metal 묶음(그리기 +0)
    function sideKit(b, top) {
      const hw = b.w / 2, hd = b.d / 2, g = B.get("metal", b.x, b.z, "trim"), GY = hex("#9c9d96"), DK = hex("#55595a"), LT = hex("#c2c0b4"), RT = hex("#8a6a52");
      for (const sx of [-1, 1]) {
        if (b.open && !b.open[sx > 0 ? "r" : "l"]) continue; const h = hash(b.seed + 83 + sx * 3); if (h > 0.82) continue;
        const bx = (lz, y, hy, hz, dp, col) => { const p = L(b, sx * (hw + dp), lz); box(g, p[0], y, p[1], dp, hy, hz, b.rot, 1, col, {}); };
        const z0 = -hd + 0.42, hi = Math.min(top - 0.35, G + 3.0);
        bx(z0, G + 1.55, 0.23, 0.15, 0.07, GY); bx(z0, G + 1.62, 0.09, 0.09, 0.075, DK); bx(z0, G + 1.81, 0.02, 0.17, 0.085, LT);
        bx(z0 + 0.06, (G + 1.78 + hi) / 2, (hi - G - 1.78) / 2, 0.018, 0.022, DK); bx(z0 - 0.06, G + 0.72, 0.62, 0.018, 0.022, DK);
        if (h < 0.55 && hi > G + 2.5) { bx(z0 + 0.34, G + 2.42, 0.12, 0.12, 0.06, LT); bx(z0 + 0.34, G + 2.40, 0.07, 0.085, 0.064, DK); }
        if (h > 0.25) { bx(z0 + 0.36, G + 0.42, 0.32, 0.022, 0.028, RT); bx(z0 + 0.36, G + 0.72, 0.035, 0.05, 0.05, RT); }
      }
    }
    // 12/17 BK '건물을 실사로': 벽을 아래 띠(1.2m)·모서리 띠(0.7m)로 나눠 꼭짓점 그늘(땅에 닿는 밑동·모서리 때). 무늬는 월드 좌표라 이음 없음
    function shell(g, b, y0, y1, tile, col, uo) {
      const c = Math.cos(b.rot), s = Math.sin(b.rot), W = (lx, y, lz) => [b.x + lx * c + lz * s, y, b.z - lx * s + lz * c], hw = b.w / 2, hd = b.d / 2;
      const ys = [y0, Math.min(y1 - 0.2, G + 1.25), y1];
      for (const [P, H] of [[(u, y) => W(u, y, hd), hw], [(u, y) => W(-u, y, -hd), hw], [(u, y) => W(hw, y, -u), hd], [(u, y) => W(-hw, y, u), hd]]) {
        const us = H > 1.6 && !LOW ? [-H, -H + 0.7, H - 0.7, H] : [-H, H], ax = P(1, 0), o0 = P(0, 0), dx = ax[0] - o0[0], dz = ax[2] - o0[2];
        const vc = p => { const u = (p[0] - o0[0]) * dx + (p[2] - o0[2]) * dz, du = H - Math.abs(u), hy = p[1] - G, k = (0.6 + 0.4 * Math.min(1, Math.max(0, hy) / 1.25)) * (0.86 + 0.14 * Math.min(1, du / 0.7)); return [col[0] * k, col[1] * k, col[2] * k]; };
        for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < ys.length; j++) face(g, [P(us[i], ys[j]), P(us[i + 1], ys[j]), P(us[i + 1], ys[j + 1]), P(us[i], ys[j + 1])], tile, col, { uo, vc });
      }
    }
    // 12/17: 노란 가스관(한국 골목 집 겉벽): 한쪽 끝 세로관 + 층마다 가로관 + 고정 쇠 + 1층 계량기 상자
    function gasPipe(b, sg, nf, shop, top) {
      const g = B.get("metal", b.x, b.z, "trim"), Y = hex("#e2b21e"), lu = sg * (b.w / 2 - 0.42), hd = b.d / 2 + 0.07, y0 = shop ? G + 2.95 : G + 0.55, y1 = G + (nf - 1) * 3.1 + 0.62;
      const v = L(b, lu, hd); box(g, v[0], (y0 + y1) / 2, v[1], 0.04, (y1 - y0) / 2, 0.04, b.rot, 1, Y, {});   // 4차: 굵기 0.04(멀리서도 보이게)
      if (!shop && !LOW) { const m = L(b, lu, hd + 0.05); box(g, m[0], G + 1.25, m[1], 0.17, 0.2, 0.09, b.rot, 1, hex("#b8bcb8"), { skip: "-z" }); }
      const run = Math.min(b.w - 1.2, 3.6);
      for (let k = 1; k < nf; k++) { const y = G + k * 3.1 + 0.62, h = L(b, lu - sg * run / 2, hd); box(g, h[0], y, h[1], run / 2 + 0.04, 0.04, 0.04, b.rot, 1, Y, {});
        if (!LOW) for (let t = 0; t <= 2; t++) { const c = L(b, lu - sg * run * t / 2, hd - 0.03); box(g, c[0], y, c[1], 0.015, 0.05, 0.035, b.rot, 1, hex("#5a5e60"), { skip: "-z" }); } }
    }
    // 12/17: 세로 돌출 간판(벽에서 0.7m, 2층 높이, 양면 글씨). 가게 이름은 지어낸 것
    function vSign(b, sg, idx) {
      if (idx < 0) return;
      const hd = b.d / 2, lu = sg * (b.w / 2 - 0.35), y0 = G + 3.55, h = 1.9, out = 0.72, rot = b.rot + Math.PI / 2, [bg] = SIGN_COL[idx % SIGN_COL.length];
      const cq = L(b, lu, hd + 0.1 + out / 2); box(B.get("metal", b.x, b.z, "trim"), cq[0], y0 + h / 2, cq[1], out / 2, h / 2, 0.07, rot, 1, hex(bg, 0.85), { skip: "+z-z" });
      for (const yy of [y0 + 0.25, y0 + h - 0.25]) { const a = L(b, lu, hd + 0.08); box(B.get("metal", b.x, b.z, "trim"), a[0], yy, a[1], 0.03, 0.03, 0.1, b.rot, 1, hex("#3a3c3e"), {}); }
      const u0 = (idx % 16) * 64 / 1024 + 1 / 1024, u1 = u0 + 62 / 1024, vt = 1 - (512 + Math.floor(idx / 16) * 256 + 2) / 1024, vb = vt - 252 / 1024, c = Math.cos(rot), s = Math.sin(rot);
      for (const sd of [1, -1]) { const f = L(b, lu + sd * 0.071, hd + 0.1 + out / 2), n = [s * sd, 0, c * sd], W = (lx, ly) => [f[0] + lx * c * sd, y0 + h / 2 + ly, f[1] - lx * s * sd];
        signs.tri4([W(-out / 2 + 0.03, -h / 2 + 0.03), W(out / 2 - 0.03, -h / 2 + 0.03), W(out / 2 - 0.03, h / 2 - 0.03), W(-out / 2 + 0.03, h / 2 - 0.03)], n, [[u0, vb], [u1, vb], [u1, vt], [u0, vt]], WHITE); }
    }
    // 가게 앞(막힌 건물): 셔터 또는 유리 진열창 + 간판 + 차양
    function shopFront(b, R, room, sy = G + 3.15, sh = 0.36) {
      const hd = b.d / 2, ow = Math.min(b.w - 1.0, 4.6), rot = b.rot;
      if (!room) {
        if (R < 0.5) {   // 내린 셔터
          const q = L(b, 0, hd + 0.02), sc = SHUT[Math.floor(R * 10) % SHUT.length];
          if (QL > 1) {   // 4차: 폰(낮음)은 삼각형 한도(50만) 때문에 예전 판. 12/17: CC0 말린 셔터 모델(셔터 통·옆 레일 깊이) — 오기 전엔 예전 판(대신 그림)
            const mq = L(b, 0, hd + 0.15); streetP.push({ key: "shutter", x: mq[0], y: G, z: mq[1], rot, w: ow + 0.12, h: 2.95, d: 0.3, t: [sc[0] * 1.15, sc[1] * 1.15, sc[2] * 1.15] });
            box(FB.shutter, q[0], G + 1.3, q[1], ow / 2, 1.3, 0.02, rot, TILE.shutter, sc, { skip: "-z-y", ao: G });
            const hq = L(b, 0, hd + 0.14); box(FB.metal, hq[0], G + 2.75, hq[1], ow / 2 + 0.08, 0.16, 0.14, rot, 1, sc);
          } else {
            box(B.get("shutter", b.x, b.z), q[0], G + 1.3, q[1], ow / 2, 1.3, 0.02, rot, TILE.shutter, sc, { skip: "-z-y", ao: G });
            const hq = L(b, 0, hd + 0.14); box(B.get("metal", b.x, b.z), hq[0], G + 2.75, hq[1], ow / 2 + 0.08, 0.16, 0.14, rot, 1, sc);
          }
        } else {   // 진열창 + 유리문
          const q = L(b, 0, hd + 0.01);
          box(B.get("glass", b.x, b.z), q[0], G + 1.5, q[1], ow / 2, 1.2, 0.01, rot, 1, hex("#2c3a40"), { skip: "-z+x-x+y-y", grad: [G + 1.8, [0.2, 0.26, 0.3]] });
          const fr = B.get("metal", b.x, b.z, "trim"), fc = hex("#4a4f52");
          for (const du of [-ow / 2, -0.5, 0.5, ow / 2]) { const p = L(b, du, hd + 0.04); box(fr, p[0], G + 1.35, p[1], 0.04, 1.35, 0.04, rot, 1, fc, { skip: "-y" }); }
          const t = L(b, 0, hd + 0.04); box(fr, t[0], G + 2.72, t[1], ow / 2 + 0.04, 0.04, 0.04, rot, 1, fc); box(fr, t[0], G + 0.35, t[1], ow / 2, 0.35, 0.045, rot, 1, hex("#5a5f60"), { skip: "-y" });
        }
      }
      if (b.sign) {   // 간판
        const i = Math.max(0, ISLE_TOWN_SIGNS_DEF.indexOf(b.sign)), sw = Math.min(b.w - 0.8, 4.2), q = L(b, 0, hd + 0.08);
        box(B.get("paintwood", b.x, b.z), q[0], sy, q[1], sw / 2 + 0.06, sh, 0.07, rot, TILE.paintwood, hex("#2a2a2a"), { skip: "-z" });
        const f = L(b, 0, hd + 0.155), c = Math.cos(rot), s = Math.sin(rot), u0 = (i % 4) / 4, v0 = 1 - (Math.floor(i / 4) + 1) / 16;
        const W = (lx, ly) => [f[0] + lx * c, sy + ly, f[1] - lx * s], hh = sh - 0.06;
        signs.tri4([W(-sw / 2, -hh), W(sw / 2, -hh), W(sw / 2, hh), W(-sw / 2, hh)], [s, 0, c], [[u0, v0], [u0 + 0.25, v0], [u0 + 0.25, v0 + 1 / 16], [u0, v0 + 1 / 16]], WHITE);
      }
      if (!room && R > 0.35 && R < 0.8) {   // 차양(줄무늬 천)
        const aw = Math.min(b.w - 0.6, 5.0), col = hex(["#96604f", "#647e94", "#6a8270", "#a98d62", "#7a6c80"][Math.floor(R * 50) % 5]);
        const c = Math.cos(rot), s = Math.sin(rot), base = L(b, 0, hd);
        const W = (lx, ly, lz) => [base[0] + lx * c + lz * s, ly, base[1] - lx * s + lz * c];
        const g = B.get("awning", b.x, b.z), y1 = G + 2.85, y0 = G + 2.35, dz = 1.25;
        face(g, [W(-aw / 2, y1, 0.02), W(aw / 2, y1, 0.02), W(aw / 2, y0, dz), W(-aw / 2, y0, dz)].reverse(), 1, col, { unit: [aw / 2, 1] });
        face(g, [W(-aw / 2, y0, dz), W(aw / 2, y0, dz), W(aw / 2, y0 - 0.22, dz), W(-aw / 2, y0 - 0.22, dz)], 1, col, { unit: [aw / 2, 0.2] });
      }
    }
    // 맞배지붕(용마루는 로컬 x 방향)
    // r2: 옆 건물에 붙은 쪽은 처마를 내밀지 않음(옆 2층 방 안으로 처마 밑면이 뚫고 들어와 대각선 줄로 보이던 것)
    const foot = (o, x, z, m) => { const dx = x - o.x, dz = z - o.z, c = Math.cos(o.rot), s = Math.sin(o.rot), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < o.w / 2 + m && Math.abs(lz) < o.d / 2 + m; };
    const touch = (b, lx, lz, top) => { const q = L(b, lx, lz); return T.bl.some(o => o !== b && (o.room ? o.room.top + 0.3 : G + o.h) > top - 0.3 && foot(o, q[0], q[1], 0.05)); };
    function gable(b, top, pk, ov, mat, col) {
      const oxp = touch(b, b.w / 2 + 0.3, 0, top) ? 0.02 : ov, oxm = touch(b, -b.w / 2 - 0.3, 0, top) ? 0.02 : ov, ozp = touch(b, 0, b.d / 2 + 0.3, top) ? 0.02 : ov, ozm = touch(b, 0, -b.d / 2 - 0.3, top) ? 0.02 : ov;
      const xp = b.w / 2 + oxp, xm = -(b.w / 2 + oxm), yr = top + 0.1 + pk, yeOf = o => top - o * pk / (b.d / 2) * 0.6;
      const c = Math.cos(b.rot), s = Math.sin(b.rot), W = (lx, y, lz) => [b.x + lx * c + lz * s, y, b.z - lx * s + lz * c];
      const g = B.get(mat, b.x, b.z), tile = TILE[mat];
      for (const sd of [1, -1]) {
        const o = sd > 0 ? ozp : ozm, hd = b.d / 2 + o, ye = yeOf(o), sl = Math.hypot(hd, yr - ye);
        const P = sd > 0 ? [W(xm, ye, hd), W(xp, ye, hd), W(xp, yr, 0), W(xm, yr, 0)] : [W(xp, ye, -hd), W(xm, ye, -hd), W(xm, yr, 0), W(xp, yr, 0)];
        face(g, P, tile, col, { unit: [b.w / tile * (sd > 0 ? 1 : -1) + 0.001, sl / tile] });
        const U = P.map(p => [p[0], p[1] - 0.1, p[2]]).reverse();   // 아래면
        face(B.get("concrete", b.x, b.z), U, TILE.concrete, hex("#9a948a"), { unit: [1, 1] });
        const E = sd > 0 ? [W(xm, ye - 0.1, hd), W(xp, ye - 0.1, hd), W(xp, ye, hd), W(xm, ye, hd)] : [W(xp, ye - 0.1, -hd), W(xm, ye - 0.1, -hd), W(xm, ye, -hd), W(xp, ye, -hd)];
        face(B.get("paintwood", b.x, b.z), E, TILE.paintwood, hex("#3a3530"), {});   // 처마 끝
        for (const x of [xm, xp]) { const V = [W(x, ye - 0.1, sd * hd), W(x, ye, sd * hd), W(x, yr, 0), W(x, yr - 0.1, 0)]; face(B.get("paintwood", b.x, b.z), V, TILE.paintwood, hex("#3a3530"), {}); face(B.get("paintwood", b.x, b.z), V.slice().reverse(), TILE.paintwood, hex("#3a3530"), {}); }   // 12/16 비평 r4: 박공 쪽 지붕 두께 면(옆에서 지붕판 속으로 총알만 막히던 틈)
      }
      const hw = (xp - xm) / 2, ye = yeOf(Math.max(ozp, ozm)), hd = b.d / 2 + Math.max(ozp, ozm);
      // 박공(삼각 벽)
      const sk = B.get(b.skin, b.x, b.z), scol = skinCol(b);
      for (const sx of [1, -1]) {
        const x = sx * b.w / 2, P0 = W(x, top, sx * b.d / 2), P1 = W(x, top, -sx * b.d / 2), P2 = W(x, yr - 0.05, 0);
        const n = norm(cross(sub(P1, P0), sub(P2, P0))), tx = n[2], tz = -n[0];
        const v = sk.v; for (const p of [P0, P1, P2]) { sk.p.push(...p); sk.n.push(...n); sk.u.push((p[0] * tx + p[2] * tz) / TILE[b.skin], p[1] / TILE[b.skin]); sk.c.push(...scol); }
        sk.i.push(v, v + 1, v + 2); sk.v += 3;
        const e0 = W(x + sx * ov, ye - 0.1, sx * hd), e1 = W(x + sx * ov, yr, 0);
        box(B.get("paintwood", b.x, b.z, "trim"), (e0[0] + e1[0]) / 2, (ye + yr) / 2, (e0[2] + e1[2]) / 2, 0.04, 0.02, 0.02, b.rot, 1, hex("#3a3530"), {});
      }
      const rq = W((xp + xm) / 2, yr + 0.02, 0); box(g, rq[0], yr + 0.04, rq[2], hw, 0.08, 0.16, b.rot, tile, [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8], { skip: "-y" });   // 용마루
    }
    function flatRoof(b, top, parapetH) {
      const hw = b.w / 2, hd = b.d / 2, g = B.get("concrete", b.x, b.z);
      box(g, b.x, top + 0.01, b.z, hw, 0.01, hd, b.rot, TILE.concrete, hex("#bdb8ae"), { skip: "-y-x+x-z+z" });
      if (parapetH > 0) {
        const sk = B.get(b.skin, b.x, b.z), col = skinCol(b), cap = B.get("concrete", b.x, b.z, "trim");
        for (const [lx, lz, phw, phd] of [[0, hd - 0.1, hw, 0.1], [0, -hd + 0.1, hw, 0.1], [-hw + 0.1, 0, 0.1, hd - 0.2], [hw - 0.1, 0, 0.1, hd - 0.2]]) {
          const q = L(b, lx, lz); box(sk, q[0], top + parapetH / 2, q[1], phw, parapetH / 2, phd, b.rot, TILE[b.skin], col, { skip: "-y" });
          box(cap, q[0], top + parapetH + 0.03, q[1], phw + 0.03, 0.03, phd + 0.03, b.rot, TILE.concrete, CONC[1], { skip: "-y" });
        }
      }
      const R = hash(b.seed + 3);
      if (b.kind === "roof") return;   // r1: 올라가는 옥상엔 충돌 없는 물탱크·실외기를 두지 않음(사진기를 뚫던 흰 상자)
      if (R < 0.35 && b.w > 5) { const q = L(b, (R - 0.17) * b.w, -hd * 0.3); cyl(B.get("metal", b.x, b.z, "trim"), q[0], top, q[1], 0.6, 1.3, 10, hex(R < 0.18 ? "#4f7fb0" : "#e8e4da"), 2); }   // 물탱크
      else if (R < 0.6) acUnit(b, L(b, b.w * 0.2, 0), top, b.rot);
    }
    // 막힌 건물(둘레·보통)
    for (const b of T.bl) {
      if (b.kind === "room" || innerOnly) continue;
      if (D && !nearD(b.x, b.z, 24)) { putFarB(b); continue; }
      const top = G + b.h, hw = b.w / 2, hd = b.d / 2, col = skinCol(b), sk = B.get(b.skin, b.x, b.z), R = hash(b.seed);
      if (QL > 0) shell(sk, b, G - 0.1, top, TILE[b.skin], col, hash(b.seed + 1) * 7);
      else box(sk, b.x, (G - 0.1 + top) / 2, b.z, hw, (top - G + 0.1) / 2, hd, b.rot, TILE[b.skin], col, { skip: "-y+y", ao: G, uo: hash(b.seed + 1) * 7 });
      const dU = (R - 0.5) * (b.w - 2.2);
      facadeTrim(b, top, b.roof !== "gable", b.shop && !b.closed ? [0, Math.min(b.w - 1.0, 4.6) / 2 + 0.05] : [dU, 0.62]);
      if (b.roof === "gable") gable(b, top, b.pk, 0.4, hash(b.seed + 5) < 0.3 ? "slate" : "rooftile", hash(b.seed + 5) < 0.3 ? hex(["#ffffff", "#eef0ee", "#f2ece2"][b.tint % 3]) : hex(["#ffffff", "#e8ded6", "#d6dbe0"][b.tint % 3]));
      else flatRoof(b, top, b.kind === "roof" ? 0 : 0.55);
      const nf = Math.max(1, Math.floor((b.h - 0.4) / 3.1));
      // 앞면: 1층 가게 또는 문 + 위층 창
      if (b.shop && !b.closed) shopFront(b, R, false);
      else { const dq = L(b, dU, hd + 0.02), dr = b.rot; box(B.get("paintwood", b.x, b.z), dq[0], G + 1.08, dq[1], 0.5, 1.05, 0.02, dr, TILE.paintwood, FRAME[b.tint % FRAME.length], { skip: "-z-y" }); const st = L(b, dU, hd + 0.25); box(B.get("concrete", b.x, b.z), st[0], G + 0.07, st[1], 0.7, 0.08, 0.25, dr, TILE.concrete, CONC[0], { skip: "-y" }); if (!b.closed || nf === 1) fakeWindow(b, (R < 0.5 ? 1 : -1) * Math.min(1.6, b.w / 2 - 0.9), G + 0.95, 1.1, 1.3, 1, hash(b.seed + 7)); }
      const nw = Math.max(1, Math.floor((b.w - 1.0) / 2.6));
      for (let k = 1; k < nf; k++) for (let i = 0; i < nw; i++) fakeWindow(b, -hw + (i + 0.5) * b.w / nw, G + k * 3.1 + 0.95, 1.15, 1.4, 1, hash(b.seed + k * 13 + i));
      // 뒷면(안마당·골목 쪽): 둘레 건물 뒤는 바깥이라 안 그림
      if (!b.closed) for (let k = 0; k < nf; k++) for (let i = 0; i < nw; i++) if (hash(b.seed + 31 + k * 7 + i) < 0.75) fakeWindow(b, -hw + (i + 0.5) * b.w / nw, G + k * 3.1 + 0.95, 1.0, 1.25, -1, hash(b.seed + 41 + k * 5 + i));
      for (const sx of [1, -1]) if (b.open[sx > 0 ? "r" : "l"]) { const n2 = Math.max(1, Math.floor((b.d - 1.5) / 3)); for (let k = 0; k < nf; k++) for (let i = 0; i < n2; i++) if (hash(b.seed + 51 + k * 3 + i + sx) < 0.7) fakeWindow(b, -hd + (i + 0.5) * b.d / n2, G + k * 3.1 + 0.95, 1.0, 1.25, sx, hash(b.seed + 61 + k + i), true); }
      if (hash(b.seed + 9) < 0.6) drainPipe(b, (hash(b.seed + 9) < 0.3 ? -1 : 1) * (hw - 0.15), top); sideKit(b, top);
      if (QL > 0 && nf >= 2 && hash(b.seed + 71) < 0.6) gasPipe(b, (hash(b.seed + 9) < 0.3 ? 1 : -1), nf, b.shop && !b.closed, top);
      if (QL > 0 && b.sign && nf >= 2 && b.w >= 5) vSign(b, hash(b.seed + 83) < 0.5 ? 1 : -1, ISLE_TOWN_SIGNS_DEF.indexOf(b.sign));
      if (b.kind === "roof" && b.stair) {   // 바깥 계단(콘크리트) + 쇠 난간
        const st = b.stair, rl = B.get("metal", b.x, b.z);
        for (let k = 1; k <= st.n; k++) { const lx = st.sx0 + st.sgn * (k - 0.5) * st.run, q = L(b, lx, -hd - 0.55); box(B.get("concrete", b.x, b.z), q[0], G + (k * 0.3 - 0.1) / 2 - 0.05, q[1], st.run / 2 + 0.005, (k * 0.3 + 0.1) / 2, 0.55, b.rot, TILE.concrete, CONC[2], { skip: "-y", ao: G }); }
        const a = L(b, st.sx0 + st.sgn * st.n * st.run / 2, -hd - 1.08);
        const len = st.n * st.run, ang = Math.atan2(st.n * 0.3, len), c = Math.cos(b.rot), s = Math.sin(b.rot);
        // 비스듬한 손잡이(가는 상자 여러 토막)
        for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8, lx = st.sx0 + st.sgn * len * t, q = L(b, lx, -hd - 1.08); box(rl, q[0], G + t * st.n * 0.3 + 0.95, q[1], len / 16 + 0.02, 0.03, 0.03, b.rot, 1, hex("#3c4044"), {}); if (k % 2 === 0) box(rl, q[0], G + t * st.n * 0.3 + 0.48, q[1], 0.025, 0.48, 0.025, b.rot, 1, hex("#3c4044"), { skip: "-y" }); }
        void a; void ang; void c; void s;
      }
      if (b.kind === "roof") for (const c of world.colliders) if (c.tag === "parapet" && Math.abs(c.x - b.x) < b.w && Math.abs(c.z - b.z) < b.w + b.d) { if (Math.hypot(c.x - b.x, c.z - b.z) > Math.hypot(b.w, b.d) / 2 + 0.3) continue; box(B.get(b.skin, b.x, b.z), c.x, (c.y0 + c.y1) / 2, c.z, c.hw, (c.y1 - c.y0) / 2, c.hd, c.rot, TILE[b.skin], col, {}); box(B.get("concrete", b.x, b.z, "trim"), c.x, c.y1 + 0.03, c.z, c.hw + 0.03, 0.03, c.hd + 0.03, c.rot, TILE.concrete, CONC[1], { skip: "-y" }); }
    }
    // 들어가는 집: 벽 조각(창·문 구멍 그대로) · 바닥 · 천장 · 2층 계단 · 지붕
    const inner = [];
    const byRoom = new Map(); world.colliders.forEach(c => { if (c.room != null) (byRoom.get(c.room) || byRoom.set(c.room, []).get(c.room)).push(c); });
    for (const b of T.bl) {
      if (b.kind !== "room") continue;
      if (D && !nearD(b.x, b.z, 24)) { if (!innerOnly) putFarB(b); continue; }
      const rm = b.room, two = !!rm.fy2, col = skinCol(b), hw = b.w / 2, hd = b.d / 2, R = hash(b.seed);
      const ins = { planks: new GB(), paintwood: new GB(), metal: new GB(), fabric: new GB(), furn: new GB() };   // r2: 방 안 살림을 재질마다 한 덩어리(가까운 집만 보임)
      const sk = B.get(b.skin, b.x, b.z), iw = B.get("inwall", b.x, b.z), icol = hex(["#f6eee0", "#efe8d8", "#f4e9da", "#ece6da"][b.tint % 4]);
      const cs = byRoom.get(rm.i) || [];
      const lv = two ? [[rm.fy, rm.ceil1], [rm.fy2, rm.top]] : [[rm.fy, rm.top]], wain = hex(["#a9b9a4", "#b89e80", "#a2b2c2", "#c9b28c", "#b7a6b8"][b.tint % 5]), BASEB = hex("#5a4232"), RAIL = hex("#e9dfc8");
      const LOC = (x, z) => { const dx = x - b.x, dz = z - b.z, cb = Math.cos(b.rot), sb = Math.sin(b.rot); return [dx * cb - dz * sb, dx * sb + dz * cb]; };
      // r2(12/16 감독관 '벽 조각 이음매가 세로줄 · 창 안쪽 주황 빛샘'): 벽 조각마다 상자를 다 그리던 것 → 바깥면·안면만 그리고, 옆·위·아래 면은
      // 다른 조각에 덮이지 않은 부분만(창·문 구멍 둘레 = 밝은 회벽 '안쪽 턱' 재질, 건물 모서리 = 겉벽). 안면은 겹침 없이 맞닿게(같은 월드 무늬)
      const parts = []; for (const c of cs) if (c.tag === "wall") for (const p of (c.sh && c.sh.length ? c.sh : [c])) { const [lx, lz] = LOC(p.x, p.z); parts.push({ p, x0: lx - p.hw, x1: lx + p.hw, z0: lz - p.hd, z1: lz + p.hd, y0: Math.max(G - 0.1, p.y0), y1: p.y1 }); }
      const yTop = Math.max(...parts.map(q => q.y1)), REV = [icol[0] * 0.9, icol[1] * 0.9, icol[2] * 0.88];
      const uncovered = (ax, X, sg, a0, a1, y0, y1, self) => {   // 면(축 ax 의 X 평면, 바깥 sg) 중 다른 조각에 안 덮인 높이 구간들
        let ys = [[y0, y1]];
        for (const q of parts) { if (q === self) continue;
          const lo = ax === "x" ? q.x0 : q.z0, hi = ax === "x" ? q.x1 : q.z1, b0 = ax === "x" ? q.z0 : q.x0, b1 = ax === "x" ? q.z1 : q.x1;
          const beyond = sg > 0 ? lo <= X + 0.01 && hi >= X + 0.05 : hi >= X - 0.01 && lo <= X - 0.05;
          if (!beyond || b0 > a0 + 0.01 || b1 < a1 - 0.01) continue;
          ys = ys.flatMap(([p0, p1]) => { const o = []; if (q.y0 > p0) o.push([p0, Math.min(p1, q.y0)]); if (q.y1 < p1) o.push([Math.max(p0, q.y1), p1]); return o.filter(r => r[1] - r[0] > 0.01); }); }
        return ys;
      };
      const capped = (Y, up, self) => parts.some(q => q !== self && Math.abs((up ? q.y0 : q.y1) - Y) < 0.02 && q.x0 <= self.x0 + 0.01 && q.x1 >= self.x1 - 0.01 && q.z0 <= self.z0 + 0.01 && q.z1 >= self.z1 - 0.01);
      for (const pt of parts) {
        const p = pt.p, y0 = pt.y0, y1 = pt.y1, lx = (pt.x0 + pt.x1) / 2, lz = (pt.z0 + pt.z1) / 2;
        const thinZ = p.hd < p.hw || (Math.abs(p.hd - 0.125) < 0.01);
        const thick = Math.abs(Math.abs(lz) - (hd - 0.125)) < 0.05 ? "z" : Math.abs(Math.abs(lx) - (hw - 0.125)) < 0.05 ? "x" : (thinZ ? "z" : "x");
        const outSign = thick === "z" ? Math.sign(lz) : Math.sign(lx);
        const outKey = (thick === "z" ? (outSign > 0 ? "+z" : "-z") : (outSign > 0 ? "+x" : "-x")), inKey = outKey[0] === "+" ? "-" + outKey[1] : "+" + outKey[1];
        const only = k => "+x-x+y-y+z-z".replace(k, "");
        const ex = thick === "z" ? 0.004 : 0, ez = thick === "z" ? 0 : 0.004;   // 바깥면만 4mm 겹침(T 이음 틈 가림)
        box(sk, p.x, (y0 + y1) / 2, p.z, p.hw + ex, (y1 - y0) / 2, p.hd + ez, p.rot, TILE[b.skin], col, { skip: only(outKey), ao: G, uo: hash(b.seed + 1) * 7 });
        // 옆면(벽 따라 양 끝): 덮이지 않은 높이만. 건물 바깥 모서리면 겉벽, 아니면 안쪽 턱
        const sax = thick === "z" ? "x" : "z";
        for (const sg of [1, -1]) {
          const X = sax === "x" ? (sg > 0 ? pt.x1 : pt.x0) : (sg > 0 ? pt.z1 : pt.z0), a0 = sax === "x" ? pt.z0 : pt.x0, a1 = sax === "x" ? pt.z1 : pt.x1;
          const corner = sax === "x" ? Math.abs(X) > hw - 0.02 : Math.abs(X) > hd - 0.02, key = (sg > 0 ? "+" : "-") + sax;
          for (const [ya, yb] of uncovered(sax, X, sg, a0, a1, y0, y1, pt)) box(corner ? sk : iw, p.x, (ya + yb) / 2, p.z, p.hw, (yb - ya) / 2, p.hd, p.rot, corner ? TILE[b.skin] : TILE.inwall, corner ? col : REV, { skip: only(key), ao: corner ? G : null });
        }
        if (!capped(y1, true, pt)) box(y1 >= yTop - 0.01 ? sk : iw, p.x, (y0 + y1) / 2, p.z, p.hw, (y1 - y0) / 2, p.hd, p.rot, y1 >= yTop - 0.01 ? TILE[b.skin] : TILE.inwall, y1 >= yTop - 0.01 ? col : REV, { skip: only("+y") });   // 창턱(안쪽 턱) 또는 벽 꼭대기
        if (y0 > G - 0.05 && !capped(y0, false, pt)) box(iw, p.x, (y0 + y1) / 2, p.z, p.hw, (y1 - y0) / 2, p.hd, p.rot, TILE.inwall, [REV[0] * 0.85, REV[1] * 0.85, REV[2] * 0.85], { skip: only("-y") });   // 창·문 윗면
        // 안벽: 걸레받이(0.12) · 허리 판벽(0.9) · 띠 · 벽지, 바닥·천장 쪽 0.35m 는 꼭짓점 그늘
        const cs2 = [y0, y1]; for (const [Lv] of lv) for (const d of [0.12, 0.35, 0.9, 0.96]) cs2.push(Lv + d); for (const [, Cv] of lv) cs2.push(Cv - 0.35, Cv);
        const ys = cs2.filter(v => v >= y0 && v <= y1).sort((a, q) => a - q).filter((v, i, A) => i === 0 || v - A[i - 1] > 0.005);
        for (let k = 0; k + 1 < ys.length; k++) {
          const a = ys[k], e = ys[k + 1], ym = (a + e) / 2, lvl = lv.find(([Lv, Cv]) => ym >= Lv - 0.01 && ym <= Cv + 0.01), h = lvl ? ym - lvl[0] : 9;
          const bc = !lvl ? icol : h < 0.12 ? BASEB : h < 0.9 ? wain : h < 0.96 ? RAIL : icol;
          const vc = (q) => { if (!lvl) return bc; const hh = q[1] - lvl[0], dc = lvl[1] - q[1]; let m = hh < 0.12 ? 1 : hh < 0.4 ? 0.62 + 0.38 * (hh - 0.12) / 0.28 : 1; if (dc < 0.35) m *= 0.74 + 0.26 * Math.max(0, dc) / 0.35; return [bc[0] * m, bc[1] * m, bc[2] * m]; };
          box(iw, p.x, (a + e) / 2, p.z, p.hw, (e - a) / 2, p.hd, p.rot, TILE.inwall, bc, { skip: only(inKey), vc });
        }
        // r2: 걸레받이 나무 띠(벽에서 1.5cm 나옴) — 층 바닥마다, 이 조각이 그 높이를 덮을 때
        for (const [Lv] of lv) if (y0 <= Lv + 0.01 && y1 >= Lv + 0.13) { const io = thick === "z" ? -outSign * (p.hd + 0.012) : -outSign * (p.hw + 0.012), q = thick === "z" ? L(b, lx, lz + io) : L(b, lx + io, lz); box(ins.paintwood, q[0], Lv + 0.065, q[1], thick === "z" ? p.hw : 0.014, 0.065, thick === "z" ? 0.014 : p.hd, p.rot, TILE.paintwood, BASEB, { skip: "-y" }); }
      }
      for (const c of cs) {
        if (c.tag === "wall") {
        } else if (c.tag === "floor") {
          aoGrid(B.get("infloor", b.x, b.z), b, rm.fy - 0.0, -c.hw, c.hw, -c.hd, c.hd, true, TILE.infloor, hex(["#c8a27a", "#b89a80", "#d2b08a"][b.tint % 3]), hw - 0.25, hd - 0.25);
        } else if (c.tag === "slab") {
          const [sx0, sz0] = LOC(c.x, c.z);
          aoGrid(B.get("infloor", b.x, b.z), b, c.y1, sx0 - c.hw, sx0 + c.hw, sz0 - c.hd, sz0 + c.hd, true, TILE.infloor, hex(["#c8a27a", "#b89a80", "#d2b08a"][(b.tint + 1) % 3]), hw - 0.25, hd - 0.25);   // r3(비평): 2층도 1층처럼 나무 마루(노란 장판 → 판자)
          aoGrid(iw, b, c.y0, sx0 - c.hw, sx0 + c.hw, sz0 - c.hd, sz0 + c.hd, false, TILE.inwall, icol, hw - 0.25, hd - 0.25);
          box(iw, c.x, (c.y0 + c.y1) / 2, c.z, c.hw, (c.y1 - c.y0) / 2, c.hd, c.rot, TILE.inwall, icol, { skip: "+y-y" });
        } else if (c.tag === "stair") {
          box(B.get("concrete", b.x, b.z), c.x, (rm.fy - 0.15 + c.y1) / 2, c.z, c.hw, (c.y1 - rm.fy + 0.15) / 2, c.hd, c.rot, TILE.concrete, CONC[3], { skip: "-y" });
        } else if (c.tag === "rail") {
          const g = B.get("metal", b.x, b.z);
          box(g, c.x, c.y1 - 0.03, c.z, c.hw + 0.01, 0.03, c.hd + 0.01, c.rot, 1, hex("#4a3a2c"), {});
          const n = Math.max(2, Math.round(Math.max(c.hw, c.hd) * 2 / 0.5)), along = c.hw > c.hd;
          for (let k = 0; k <= n; k++) { const t = -1 + 2 * k / n, lx = along ? t * c.hw : 0, lz = along ? 0 : t * c.hd, q = [c.x + lx * c.cos + lz * c.sin, c.z - lx * c.sin + lz * c.cos]; box(g, q[0], (c.y0 + c.y1) / 2, q[1], 0.02, (c.y1 - c.y0) / 2, 0.02, c.rot, 1, hex("#2f3236"), { skip: "-y" }); }
        } else if (c.tag === "roof" && !c.nm) {   // 2층 평지붕 판
          box(B.get("concrete", b.x, b.z), c.x, (c.y0 + c.y1) / 2, c.z, c.hw, (c.y1 - c.y0) / 2, c.hd, c.rot, TILE.concrete, hex("#bdb8ae"), { cols: { "+x": col, "-x": col, "+z": col, "-z": col } });   // r3(비평 '방 벽에 비스듬한 햇빛 띠'): 밑면도 그림 — 그림자는 빛 반대쪽 면으로 그려서 윗면만 있던 판이 그림자를 못 드리웠음
          aoGrid(iw, b, c.y0 - 0.005, -(hw - 0.25), hw - 0.25, -(hd - 0.25), hd - 0.25, false, TILE.inwall, icol, hw - 0.25, hd - 0.25);
        }
      }
      if (!two) {   // 1층 천장 + 맞배지붕
        aoGrid(iw, b, rm.top - 0.005, -(hw - 0.25), hw - 0.25, -(hd - 0.25), hd - 0.25, false, TILE.inwall, icol, hw - 0.25, hd - 0.25);
        gable(b, rm.top, b.pk, 0.5, "rooftile", hex(["#ffffff", "#f0e0d8", "#d8dde4"][b.tint % 3]));
      } else {   // 2층 지붕 둘레 낮은 난간(그림만)
        const top = rm.top + 0.25, cap = B.get("concrete", b.x, b.z, "trim");
        for (const [lx, lz, phw, phd] of [[0, hd - 0.1, hw, 0.1], [0, -hd + 0.1, hw, 0.1], [-hw + 0.1, 0, 0.1, hd - 0.2], [hw - 0.1, 0, 0.1, hd - 0.2]]) { const q = L(b, lx, lz); box(sk, q[0], top + 0.25, q[1], phw, 0.25, phd, b.rot, TILE[b.skin], col, { skip: "-y" }); box(cap, q[0], top + 0.53, q[1], phw + 0.03, 0.03, phd + 0.03, b.rot, TILE.concrete, CONC[1], { skip: "-y" }); }
      }
      facadeTrim(b, two ? rm.top + 0.25 : rm.top, false, [0, rm.DW / 2 + 0.14]);
      // 문틀 + 문턱(r1: 들어가는 문은 밝은 틀 · 바깥으로 열린 문짝 · 두 칸 디딤돌 · 문 위 작은 등과 벽의 빛 → 멀리서도 '여기 들어감')
      { const fr = B.get("paintwood", b.x, b.z, "trim"), fcol = hex(["#f2ede2", "#ece4d2", "#f4efe6"][b.tint % 3]);
        for (const sx of [-1, 1]) { const q = L(b, sx * (rm.DW / 2 + 0.08), hd + 0.04); box(fr, q[0], rm.fy + rm.DH / 2 - 0.04, q[1], 0.1, rm.DH / 2 + 0.1, 0.06, b.rot, TILE.paintwood, fcol, { skip: "-z" }); }
        const t = L(b, 0, hd + 0.04); box(fr, t[0], rm.fy + rm.DH + 0.08, t[1], rm.DW / 2 + 0.18, 0.1, 0.06, b.rot, TILE.paintwood, fcol, { skip: "-z" });
        const s = L(b, 0, hd + 0.24); box(B.get("concrete", b.x, b.z), s[0], G + 0.075, s[1], rm.DW / 2 + 0.34, 0.08, 0.26, b.rot, TILE.concrete, hex("#ece8de"), { skip: "-y" });
        const s2 = L(b, 0, hd + 0.62); box(B.get("concrete", b.x, b.z), s2[0], G + 0.035, s2[1], rm.DW / 2 + 0.24, 0.04, 0.14, b.rot, TILE.concrete, hex("#ddd8cc"), { skip: "-y" });
        // 문짝: 경첩(문 오른쪽 끝)에서 바깥으로 150° 열려 벽에 비스듬히 붙음(총알·움직임은 안 막는 그림)
        { const hx0 = rm.DW / 2 + 0.03, hz0 = hd + 0.05, th = 150 * Math.PI / 180, dx = -Math.cos(th), dz = Math.sin(th), lw = rm.DW / 2 - 0.02;
          const cq = L(b, hx0 + dx * lw / 2, hz0 + dz * lw / 2), cb = Math.cos(b.rot), sb = Math.sin(b.rot), wx = dx * cb + dz * sb, wz = -dx * sb + dz * cb;
          box(B.get("paintwood", b.x, b.z), cq[0], rm.fy + (rm.DH - 0.06) / 2, cq[1], lw / 2, (rm.DH - 0.06) / 2, 0.025, Math.atan2(-wz, wx), TILE.paintwood, hex(["#2f5a8a", "#7a2e24", "#3c6a4a", "#b88a50"][b.tint % 4]), {}); }
        // 문 위 등 + 벽에 번진 빛
        { const lx = b.shop && b.sign ? Math.min(b.w - 0.8, 4.2) / 2 + 0.26 : 0, lq = L(b, lx, hd + 0.13); box(glowG, lq[0], rm.fy + rm.DH + 0.36, lq[1], 0.13, 0.07, 0.07, b.rot, 1, hex("#fff2cc", 2.2), { skip: "-z" });
          const bq = L(b, lx, hd + 0.04); box(B.get("metal", b.x, b.z, "trim"), bq[0], rm.fy + rm.DH + 0.36, bq[1], 0.05, 0.05, 0.06, b.rot, 1, hex("#3a3c3e"), {});
          const wq = L(b, lx, hd + 0.015), c = Math.cos(b.rot), sn = Math.sin(b.rot), Wv = (lx, y) => [wq[0] + lx * c, y, wq[1] - lx * sn], yc = rm.fy + rm.DH + 0.3;
          face(poolG, [Wv(-1.0, yc - 0.9), Wv(1.0, yc - 0.9), Wv(1.0, yc + 0.7), Wv(-1.0, yc + 0.7)], 1, hex("#ffd9a0", 0.55), { unit: [1, 1] }); } }
      // 창틀(구멍 안쪽 테두리) + 아래 턱
      for (const wn of rm.wins) {
        const y0 = wn.f ? rm.fy2 + 0.95 : rm.fy + rm.SILL, y1 = wn.f ? rm.fy2 + 2.0 : rm.fy + rm.WTOP, ww = rm.WW;
        const side = wn.s === "l" || wn.s === "r", sd = wn.s === "f" || wn.s === "r" ? 1 : -1, base = side ? hw : hd;
        const P = (lu, ln) => side ? L(b, sd * ln, lu) : L(b, lu, sd * ln), rot = b.rot + (side ? (sd > 0 ? Math.PI / 2 : -Math.PI / 2) : (sd > 0 ? 0 : Math.PI));
        const fr = B.get("paintwood", b.x, b.z, "trim"), fcol = FRAME[(b.tint + 3) % FRAME.length];
        for (const du of [-1, 1]) { const q = P(wn.u + du * (ww / 2 + 0.05), base + 0.02); box(fr, q[0], (y0 + y1) / 2, q[1], 0.06, (y1 - y0) / 2 + 0.06, 0.045, rot, TILE.paintwood, fcol, {}); }
        const tq = P(wn.u, base + 0.02); box(fr, tq[0], y1 + 0.05, tq[1], ww / 2 + 0.11, 0.06, 0.045, rot, TILE.paintwood, fcol, {});
        const sq = P(wn.u, base + 0.06); box(B.get("concrete", b.x, b.z, "trim"), sq[0], y0 - 0.04, sq[1], ww / 2 + 0.16, 0.04, 0.1, rot, TILE.concrete, CONC[0], {});
        if (QL > 0) { const hq = P(wn.u, base + 0.1); box(B.get("concrete", b.x, b.z, "trim"), hq[0], y1 + 0.2, hq[1], ww / 2 + 0.24, 0.07, 0.1, rot, TILE.concrete, b.skin === "brick" ? hex("#d8d2c4") : CONC[(b.tint + 2) % CONC.length], { skip: "-z" }); }   // 12/17: 창 머리 돌림
        if (hash(b.seed + wn.u * 7 + (wn.f ? 3 : 0)) < 0.45) {   // 열어 둔 덧문(벽에 붙음)
          const sc = FRAME[(b.tint + 1) % FRAME.length];
          for (const du of [-1, 1]) { const q = P(wn.u + du * (ww / 2 + 0.36), base + 0.05); box(B.get("paintwood", b.x, b.z, "trim"), q[0], (y0 + y1) / 2, q[1], 0.27, (y1 - y0) / 2, 0.025, rot, TILE.paintwood, sc, {}); }
        }
      }
      if (b.shop) shopFront(b, R, true, two ? G + 3.0 : rm.top - 0.42, 0.27);
      if (hash(b.seed + 9) < 0.6) drainPipe(b, (hash(b.seed + 9) < 0.3 ? -1 : 1) * (hw - 0.15), two ? rm.top + 0.25 : rm.top); sideKit(b, rm.top);
      // 방 안 살림(가까울 때만; 결투장 밖 건물은 외관만 유지하고 내부 가구 생략)
      if (D && !nearD(b.x, b.z, 6)) continue;
      const fg = ins.planks, pg = ins.paintwood;
      const RL = (lx, lz) => L(b, lx, lz);
      // r3: 가구 = Poly Haven CC0 모델(모델이 아직 안 왔으면 예전 상자). 앞은 방 안쪽, 크기는 판 계산 충돌 상자 그대로
      const FACE = { "-x": -Math.PI / 2, "+x": Math.PI / 2, "-z": Math.PI };
      const MOD = { wardrobe: "wardrobe", ibul: "wardrobe", dresser: "stand", bookshelf: "bookshelf", shelves: "shelves", table: "table", lowtable: "lowtable", shelf: "bookshelf", shelf2: "bookshelf" };
      const MTINT = { wardrobe: ["#ffffff", "#f0d8c0", "#d8e4f0", "#e8e0d0"], ibul: ["#e8c8a0", "#ffffff", "#d8c0a8"], dresser: ["#ffffff", "#f0e0c8", "#e0e8f0"], shelves: ["#ffffff", "#f0e4d0"], table: ["#ffffff", "#e8d8c0"], lowtable: ["#ffffff", "#d8b890"] };
      const books = (cx, cz, rot, w, h, d, y0, fr, seed) => {   // 책·물건(작은 상자) 줄: fr = 모델 선반 판 높이(비율)
        const c = Math.cos(rot), sn = Math.sin(rot), Rb = ISLE_SIM.rng(seed);
        for (const f of fr) { let x = -w / 2 + 0.06; const yy = y0 + f * h + 0.005;
          while (x < w / 2 - 0.12) { const bw = 0.03 + Rb() * 0.05, bh = 0.11 + Rb() * 0.1; if (Rb() < 0.18) { x += 0.08; continue; } const lz = -d * 0.1, px = cx + (x + bw) * c + lz * sn, pz = cz - (x + bw) * sn + lz * c;
            box(ins.metal, px, yy + bh / 2, pz, bw, bh / 2, d * 0.32, rot, 1, hex(["#8a2e2a", "#2a4a7a", "#d8c89a", "#3a6a4a", "#e8e2d4", "#6a3a5a", "#c87a2a"][Math.floor(Rb() * 7)]), { unit: [1, 1] }); x += bw * 2 + 0.004; } }
      };
      for (const f of rm.furn) {
        const q = RL(f.x, f.z), y0 = f.up ? rm.fy2 : rm.fy, side = f.face === "-x" || f.face === "+x";
        const rot = b.rot + (FACE[f.face] || 0), w = 2 * (side ? f.hd : f.hw), d = 2 * (side ? f.hw : f.hd), tl = MTINT[f.k], tint = tl ? hex(tl[(b.tint + Math.round(f.x * 3) + (f.up ? 1 : 0) + 99) % tl.length]) : WHITE;
        if (FM.ready && f.k === "tvset") { bakeModel(ins.furn, "stand", q[0], y0, q[1], rot, w, f.h * 0.54, d, hex(["#ffffff", "#e8d0b0"][b.tint % 2])); bakeFurn(ins, { k: f.k, x: q[0], z: q[1], y: y0, rot, w, d, h: f.h, t: 0, only: 1 }); continue; }
        if (FM.ready && MOD[f.k]) {
          if (f.k === "shelf") {   // 1층 벽 선반(옆벽에 붙음, 길이 z): 책장 모델을 안쪽(−sx)으로
            const r2 = b.rot + (rm.sx > 0 ? -Math.PI / 2 : Math.PI / 2); bakeModel(ins.furn, "bookshelf", q[0], y0, q[1], r2, 2 * f.hd, f.h, 2 * f.hw, WHITE); books(q[0], q[1], r2, 2 * f.hd, f.h, 2 * f.hw, y0, [0.07, 0.32, 0.59, 0.86], b.seed + 5); continue;
          }
          bakeModel(ins.furn, MOD[f.k], q[0], y0, q[1], rot, w, f.h, d, tint);
          if (f.k === "bookshelf") books(q[0], q[1], rot, w, f.h, d, y0, [0.07, 0.32, 0.59], b.seed + Math.round(f.x * 10));
          else if (f.k === "shelves") books(q[0], q[1], rot, w, f.h, d, y0, [0.19, 0.41, 0.66], b.seed + 3 + Math.round(f.z * 10));
          else if (f.k === "shelf2") bakeFurn(ins, { k: f.k, x: q[0], z: q[1], y: y0, rot, w, d, h: f.h, t: 0, only: 1 });
          else if (f.k === "table") for (const sg of [-1, 1]) {   // 의자 둘(그림만, 총알은 지나감)
            const cx = f.x + (side ? 0 : sg * (f.hw + 0.22)), cz = f.z + (side ? sg * (f.hd + 0.22) : 0), cq = RL(cx, cz), cr = b.rot + (side ? (sg > 0 ? Math.PI : 0) : (sg > 0 ? -Math.PI / 2 : Math.PI / 2));
            const fl = f.up ? 1 : 0, st2 = rm.stair, inStair = st2 && fl === 0 && cx > st2.x0 - 0.3 && cx < st2.x1 + 0.3 && cz > st2.z0s - st2.n * st2.run - 0.3 && cz < st2.z0s + 0.3;
            const hitF = rm.furn.some(o => o !== f && (o.up ? 1 : 0) === fl && Math.abs(o.x - cx) < o.hw + 0.25 && Math.abs(o.z - cz) < o.hd + 0.25);
            if (!inStair && !hitF && Math.abs(cx) < b.w / 2 - 0.5 && Math.abs(cz) < b.d / 2 - 0.5) bakeModel(ins.furn, "chair", cq[0], y0, cq[1], cr, 0.44, 0.92, 0.5, hex(["#ffffff", "#f0d8c8"][b.tint % 2]));
          }
          continue;
        }
        if (f.k === "shelf") { for (const sx of [-1, 1]) { const e = RL(f.x, f.z + sx * f.hd); box(fg, e[0], y0 + f.h / 2, e[1], f.hw, f.h / 2, 0.03, b.rot, TILE.planks, hex("#a07a58"), {}); } for (let k = 0; k < 4; k++) box(fg, q[0], y0 + 0.1 + k * 0.5, q[1], f.hw, 0.02, f.hd, b.rot, TILE.planks, hex("#b08a66"), {}); for (let k = 0; k < 3; k++) { const p = RL(f.x, f.z + (k - 1) * 0.3); box(pg, p[0], y0 + 0.62 + k * 0.5, p[1], 0.14, 0.11, 0.12, b.rot, 1, hex(["#c84a3a", "#e8d29a", "#4f7fb0"][k]), { unit: [1, 1] }); } }
        else if (f.k === "table") { box(fg, q[0], y0 + f.h - 0.03, q[1], f.hw, 0.03, f.hd, b.rot, TILE.planks, hex("#9a6e4a"), {}); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = RL(f.x + sx * (f.hw - 0.06), f.z + sz * (f.hd - 0.06)); box(fg, p[0], y0 + (f.h - 0.06) / 2, p[1], 0.03, (f.h - 0.06) / 2, 0.03, b.rot, TILE.planks, hex("#7a5a3e"), { skip: "-y" }); } }
        else if (f.k === "counter") { box(pg, q[0], y0 + f.h / 2, q[1], f.hw, f.h / 2, f.hd, b.rot, TILE.paintwood, hex("#6f8a76"), { skip: "-y" }); box(fg, q[0], y0 + f.h + 0.02, q[1], f.hw + 0.04, 0.025, f.hd + 0.04, b.rot, TILE.planks, hex("#b8946e"), {}); }
        else if (FURN_I[f.k]) bakeFurn(ins, { k: f.k, x: q[0], z: q[1], y: y0, rot, w, d, h: f.h, t: b.tint + Math.round(f.x * 3) + (f.up ? 2 : 0) });
        else { box(fg, q[0], y0 + f.h / 2, q[1], f.hw, f.h / 2, f.hd, b.rot, TILE.planks, hex(f.k === "crate" ? "#c8a074" : "#a8845e"), { skip: "-y" }); }
      }
      // r3: 방 틀 꾸밈(그림만) — 가운데 깔개 · 빈 벽에 그림/달력. 층마다 집 번호로 돌림
      for (const fl of two ? [0, 1] : [0]) {
        const fy0 = fl ? rm.fy2 : rm.fy, hs = (Math.abs(b.seed | 0) + fl * 3) % 4, ihx = hw - 0.25, ihz = hd - 0.25;
        if (FM.ready && (fl || !b.shop)) {   // 깔개: 가운데(물건 자리 둘레), 가구와 겹치면 줄임
          let rw = Math.min(1.3, ihx - 1.3), rd = Math.min(0.9, ihz - 1.5); const cz = -0.3;
          for (const f of rm.furn) if ((f.up ? 1 : 0) === fl && !f.soft) { while (rw > 0.5 && Math.abs(f.x) < f.hw + rw && Math.abs(f.z - cz) < f.hd + rd) { rw -= 0.1; rd = Math.max(0.5, rd - 0.07); } }
          if (rw > 0.55) { const rq = RL(0, cz); box(ins.furn, rq[0], fy0 + 0.006, rq[1], rw, 0.004, rd, b.rot, 1, WHITE, { skip: "-y-x+x-z+z", uvr: DECO(hs % 2) }); }
        }
        if (FM.ready) {   // 벽 그림: 뒷벽(−z) 양쪽 → 옆벽 가운데. 창·키 큰 가구·문과 안 겹치는 첫 두 곳
          const W2 = rm.wins.filter(wn => (wn.f ? 1 : 0) === fl), cand = [[-ihx * 0.45, -ihz, "+z"], [ihx * 0.45, -ihz, "+z"], [-ihx, 0, "+x"], [ihx, 0, "-x"], [0, -ihz, "+z"]];
          for (let u = -0.8; u <= 0.81; u += 0.2) cand.push([u * ihx, -ihz, "+z"], [-ihx, u * ihz, "+x"], [ihx, u * ihz, "-x"]);   // 12/16: 방마다 벽 그림이 꼭 하나는 걸리게(먼저 다섯 자리, 안 되면 벽을 따라)
          let n = 0;
          for (const [lx, lz, fc] of cand) {
            if (n >= 2) break;
            const along = fc === "+z" ? lx : lz, s0 = fc === "+z" ? "b" : fc === "+x" ? "l" : "r";
            if (W2.some(wn => wn.s === s0 && Math.abs(wn.u - along) < rm.WW / 2 + 0.6)) continue;
            if (rm.furn.some(f => (f.up ? 1 : 0) === fl && f.h > 1.1 && Math.abs(f.x - lx) < f.hw + 0.5 && Math.abs(f.z - lz) < f.hd + 0.5)) continue;
            if (two && fl === 0 && rm.stair && Math.abs(lx - (rm.stair.x0 + rm.stair.x1) / 2) < 1.2) continue;
            const off = 0.03, px = fc === "+x" ? lx + off : fc === "-x" ? lx - off : lx, pz = fc === "+z" ? lz + off : lz, wq = RL(px, pz), wr = b.rot + (FACE[fc] || 0);
            const art = (hs + n) % 2 ? 3 : 2, aw = art === 3 ? 0.28 : 0.42, ah = art === 3 ? 0.36 : 0.3;
            box(ins.paintwood, wq[0], fy0 + 1.55, wq[1], aw + 0.035, ah + 0.035, 0.018, wr, 1, hex(["#3a2a20", "#e8e0d0", "#6a4a30"][(hs + n) % 3]), {});   // 틀
            const fq = fc === "+x" ? RL(px + 0.02, pz) : fc === "-x" ? RL(px - 0.02, pz) : RL(px, pz + 0.02);
            box(ins.furn, fq[0], fy0 + 1.55, fq[1], aw, ah, 0.002, wr, 1, WHITE, { skip: "-z+x-x+y-y", uvr: DECO(art) }); n++;
          }
        }
      }
      for (const fy of two ? [rm.fy, rm.fy2] : [rm.fy]) {   // 천장 등(밝은 판 + 테) + 바닥에 번진 빛(r1)
        const cy = fy === rm.fy ? (two ? rm.ceil1 : rm.top) : rm.top, lx = -rm.sx * 0.6, lz = -0.4, q = RL(lx, lz);
        box(pg, q[0], cy - 0.03, q[1], 0.3, 0.03, 0.3, b.rot, 1, hex("#d8d2c4"), {});
        box(glowG, q[0], cy - 0.065, q[1], 0.24, 0.006, 0.24, b.rot, 1, hex("#fff3d6", 2.4), { skip: "+y" });
        const cb = Math.cos(b.rot), sb = Math.sin(b.rot), r = 2.4, Wf = (a, e, y = fy + 0.012) => [q[0] + a * cb + e * sb, y, q[1] - a * sb + e * cb];
        face(poolG, [Wf(-r, r), Wf(r, r), Wf(r, -r), Wf(-r, -r)], 1, hex("#ffd8a0", 0.62), { unit: [1, 1] });   // r2: 바닥 빛 웅덩이 더 넓고 밝게
        const rc2 = 1.1; face(poolG, [Wf(-rc2, -rc2, cy - 0.01), Wf(rc2, -rc2, cy - 0.01), Wf(rc2, rc2, cy - 0.01), Wf(-rc2, rc2, cy - 0.01)], 1, hex("#fff0d0", 0.5), { unit: [1, 1] });   // 천장 둘레 번짐
      }
      // r2: 창 밑 라디에이터(쇠, 그림만 — 벽에 붙은 0.12m)
      for (const wn of rm.wins) {
        const fl = wn.f ? rm.fy2 : rm.fy, side = wn.s === "l" || wn.s === "r", sd = wn.s === "f" || wn.s === "r" ? 1 : -1, base = (side ? hw : hd) - 0.25 - 0.07;
        if (rm.furn.some(f => (f.up ? 1 : 0) === (wn.f ? 1 : 0) && (side ? Math.abs(f.x - sd * base) < f.hw + 0.3 && Math.abs(f.z - wn.u) < f.hd + 0.5 : Math.abs(f.z - sd * base) < f.hd + 0.3 && Math.abs(f.x - wn.u) < f.hw + 0.5))) continue;
        const q = side ? L(b, sd * base, wn.u) : L(b, wn.u, sd * base), rot = b.rot + (side ? Math.PI / 2 : 0), rw = rm.WW * 0.42, rc = hex(["#e8e4da", "#d8dcd8", "#ece2cc"][b.tint % 3]);
        box(ins.metal, q[0], fl + 0.42, q[1], rw, 0.27, 0.05, rot, 1, rc, {});
        for (let k = -3; k <= 3; k++) { const o = k * rw / 3.6, qq = side ? L(b, sd * base, wn.u + o) : L(b, wn.u + o, sd * base); box(ins.metal, qq[0], fl + 0.42, qq[1], 0.018, 0.29, 0.065, rot, 1, [rc[0] * 0.86, rc[1] * 0.86, rc[2] * 0.86], { skip: "-y" }); }
        const pq = side ? L(b, sd * base, wn.u - rw - 0.06) : L(b, wn.u - rw - 0.06, sd * base); box(ins.metal, pq[0], fl + 0.2, pq[1], 0.02, 0.2, 0.02, rot, 1, hex("#9a8a70"), { skip: "-y" });
      }
      // r3(감독관 '총알을 막는 가구가 멀리서 사라짐'): 엄폐 가구(키 0.8m 넘고 충돌 있음)는 먼 데서도 단순 상자로 보임(가까우면 모델이 대신)
      { const COVC = { fridge: "#d8dcd8", wardrobe: "#7a8a9a", ibul: "#9a8060", dresser: "#7a8a9a", bookshelf: "#c8c4b8", shelves: "#8a98a4", shelf: "#c8c4b8", shelf2: "#a88a66", tvset: "#6a5440", rail: "#8a8e92", crate: "#b8946a", counter: "#6f8a76" };
        for (const f of rm.furn) { if (f.soft || f.h < 0.8 || f.k === "table" || f.k === "lowtable") continue;
          const v0 = coverG.v, q = RL(f.x, f.z), y0 = f.up ? rm.fy2 : rm.fy, fh = f.k === "tvset" ? f.h * 0.75 : f.h;
          box(coverG, q[0], y0 + fh * 0.49, q[1], f.hw * 0.94, fh * 0.49, f.hd * 0.94, b.rot, 1, hex(COVC[f.k] || "#9a7a5a", 0.8), { skip: "-y", unit: [1, 1] });
          for (let k = v0; k < coverG.v; k++) coverHC.push(b.x, b.z); } }
      inner.push({ x: b.x, z: b.z, ins });
    }
    // 둘레 길 끝 벽 + 철문
    for (const e of T.ends) {
      if (D && !nearD(e.x, e.z, 28)) continue;
      const g = B.get("block", e.x, e.z), cc = WHITE;
      box(g, e.x, G + 1.75, e.z, e.hw, 1.85, e.hd, 0, TILE.block, cc, { skip: "-y", ao: G });
      box(B.get("concrete", e.x, e.z, "trim"), e.x, G + 3.65, e.z, e.hw + 0.05, 0.06, e.hd + 0.06, 0, TILE.concrete, CONC[0], { skip: "-y" });
      if (e.gate) { const along = e.hw > e.hd, gw = Math.min(5, (along ? e.hw : e.hd) - 1); box(B.get("tingate", e.x, e.z), e.x + (along ? 0 : (e.x < 0 ? 0.32 : -0.32)), G + 1.4, e.z + (along ? (e.z < 0 ? 0.32 : -0.32) : 0), along ? gw : 0.02, 1.4, along ? 0.02 : gw, 0, TILE.tingate, WHITE, { skip: "-y" }); }
    }
    return { B, inner, signs, glowG, poolG, coverG, coverHC, streetP, FB, farBox };
  }

  // ───────── 땅: 아스팔트 길 · 보도(연석) · 장터 자갈 · 안마당 콘크리트 · 포구 둑 ─────────
  // 12/24(눈가림 채점 '마당이 넓게 비고 같은 돌바닥'): 느티나무 둘레 원형 판석 길 + 동서·남북 판석 길 + 가장자리 띠돌 + 마당 둘레 배수로. 전부 바닥에 납작(8mm) — 기존 보도 무늬 묶음에 넣어 그리기 수 그대로
  function squarePaving(T, B, flat) {
    const G = ISLE_SIM.TOWN.G, q = T.square, y = G + 0.007, y2 = G + 0.011, cx = 0, cz = -15, g = B.get("yard", cx, cz, "ground"), JT = hex("#8d8570"), ED = hex("#d2cab2", 1.25), r0 = 7.5, r1 = 9.7, ew = 0.17, gap = 0.008;
    const tone = (a, b2) => { const h = hash(a * 3.17 + b2 * 7.31), h2 = hash(a * 5.3 + b2 * 1.9 + 4), k = 0.92 + 0.3 * h; return [1.34 * k, (1.33 + 0.05 * h2) * k, (1.12 + 0.12 * h2) * k]; };   // 화강 판석: 장마다 조금씩 다른 잿빛
    const P = (t, r, h) => [cx + Math.cos(t) * r, h, cz + Math.sin(t) * r], sector = (t0, t1, a, b2, h, col) => { const m = (t0 + t1) / 2; face(g, [P(t0, a, h), P(t1, a, h), P(t1, b2, h), P(t0, b2, h)].reverse(), TILE.yard, col, { ax: [Math.cos(m), Math.sin(m)] }); };
    { const n = LOW ? 24 : 44, W = Math.PI * 2 / n; for (let k = 0; k < n; k++) { const t0 = k * W, t1 = t0 + W; sector(t0, t1, r0, r1, y, JT); sector(t0, t1, r0, r0 + ew, y2, ED); sector(t0, t1, r1 - ew, r1, y2, ED);
      const rm = (r0 + r1) / 2 + (LOW ? 0 : (k % 2 ? 0.12 : -0.12)), d = gap / rm; for (const [a, b2, j] of [[r0 + ew + gap, rm - gap, 0], [rm + gap, r1 - ew - gap, 1]]) sector(t0 + d, t1 - d, a, b2, y2, tone(k, j)); } }
    const path = (x0, x1, z0, z1, s0) => { const v = x1 - x0 < z1 - z0, R = (a0, a1, b0, b1) => v ? [b0, b1, a0, a1] : [a0, a1, b0, b1], [a, e, w0, w1] = v ? [z0, z1, x0, x1] : [x0, x1, z0, z1], wm = (w0 + w1) / 2; flat("yard", R(a, e, w0, w1), y, JT);
      flat("yard", R(a, e, w0, w0 + ew), y2, ED); flat("yard", R(a, e, w1 - ew, w1), y2, ED);
      const L = LOW ? 2.0 : 1.15, n = Math.max(1, Math.round((e - a) / L)), l = (e - a) / n; for (const j of [0, 1]) for (let k = 0; k < n + j; k++) { const u0 = a + Math.max(0, (k - j * 0.5) * l), u1 = a + Math.min(e - a, (k + 1 - j * 0.5) * l); flat("yard", R(u0 + gap, u1 - gap, j ? wm + gap : w0 + ew + gap, j ? w1 - ew - gap : wm - gap), y2, tone(k + s0, j + s0)); } };
    path(q[0] + 0.9, cx - r1 + 0.1, -16.1, -13.9, 11); path(cx + r1 - 0.1, q[1] - 0.9, -16.1, -13.9, 37); path(-1.1, 1.1, q[2] + 0.9, cz - r1 + 0.1, 59); path(-1.1, 1.1, cz + r1 - 0.1, 4.9, 83);
    const wd = 0.085, e = 0.72, DK = hex("#3a3b3a"), LP = hex("#a8a294");   // 배수로: 양옆 콘크리트 턱 + 가운데 어두운 골
    for (const [a, b2, c, d] of [[q[0] + e, q[1] - e, q[2] + e, 0], [q[0] + e, q[1] - e, q[3] - e, 0], [q[2] + e, q[3] - e, q[0] + e, 1], [q[2] + e, q[3] - e, q[1] - e, 1]]) { const R = (o0, o1) => d ? [c + o0, c + o1, a, b2] : [a, b2, c + o0, c + o1]; flat("yard", R(-wd - 0.1, -wd), y, LP); flat("yard", R(wd, wd + 0.1), y, LP); flat("yard", R(-wd, wd), y, DK); }
  }

  function buildGround(world, M, B) {
    const T = world.town, G = ISLE_SIM.TOWN.G;
    const flat = (mat, r, y, col, layer) => { const cx = (r[0] + r[1]) / 2, cz = (r[2] + r[3]) / 2, g = B.get(mat, cx, cz, layer || "ground"); face(g, [[r[0], y, r[3]], [r[1], y, r[3]], [r[1], y, r[2]], [r[0], y, r[2]]], TILE[mat], col, { ax: [1, 0] }); };
    // 길: 칸에 맞춰 잘라 깔기(칸 넘는 긴 길은 나눔)
    const split = (r, fn) => { const xs = [r[0]], zs = [r[2]]; for (let x = B.X0 + B.CW; x < r[1]; x += B.CW) if (x > r[0]) xs.push(x); xs.push(r[1]); for (let z = B.Z0 + B.CH; z < r[3]; z += B.CH) if (z > r[2]) zs.push(z); zs.push(r[3]); for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) fn([xs[i], xs[i + 1], zs[j], zs[j + 1]]); };
    for (const s of T.streets) split(s, r => flat("asphalt", r, G - 0.04, hex("#d8d8d8")));
    split(T.square, r => flat("cobble", r, G, hex("#e8e2d8")));
    squarePaving(T, B, flat);
    split(T.quay, r => flat("pavers", r, G, hex("#d6d2ca")));
    // 구역: 보도(살짝 높음) + 연석 + 안마당·골목 콘크리트
    for (const bk of T.blocks) {
      const [x0, x1, z0, z1] = bk;
      split(bk, r => flat("pavers", r, G + 0.06, hex("#ece6dc")));
      const kc = CONC[1], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (const [ex, ez, hx, hz] of [[cx, z0 + 0.09, (x1 - x0) / 2, 0.09], [cx, z1 - 0.09, (x1 - x0) / 2, 0.09], [x0 + 0.09, cz, 0.09, (z1 - z0) / 2], [x1 - 0.09, cz, 0.09, (z1 - z0) / 2]]) split([ex - hx, ex + hx, ez - hz, ez + hz], r => { const g = B.get("concrete", (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, "ground"); box(g, (r[0] + r[1]) / 2, G + 0.005, (r[2] + r[3]) / 2, (r[1] - r[0]) / 2, 0.065, (r[3] - r[2]) / 2, 0, TILE.concrete, kc, { skip: "-y" }); });
    }
    for (const y of T.yards) flat("yard", y.r, G + 0.075, hex("#cfc9bd"));
    for (const a of T.al) flat("yard", a.r, G + 0.075, hex("#c6c0b4"));
    // 12/16 덜어 낸 구역: 주차장(아스팔트 + 흰 칸 줄) · 작은 광장(돌 바닥)
    for (const l of T.lots || []) split(l.r, r => flat(l.k === "park" ? "asphalt" : "cobble", r, G + 0.085, hex(l.k === "park" ? "#cfcfcf" : "#e2dccf")));
    // 포구 둑 끝: 콘크리트 갓돌 + 바다 쪽 벽 + 계류 기둥 + 폐타이어 방현재
    { const zq = T.quay[3], g = B.get("concrete", 0, zq, "core");
      for (let x = T.quay[0]; x < T.quay[1]; x += 20) { const x1 = Math.min(T.quay[1], x + 20); box(B.get("concrete", (x + x1) / 2, zq), (x + x1) / 2, G - 3.2, zq + 0.25, (x1 - x) / 2, 3.25, 0.25, 0, TILE.concrete, hex("#b8b4aa"), { skip: "-y-z", ao: -9 });
        for (const [y0, y1, a, b2] of [[-0.15, 0.32, "#33382c", "#4a4c3e"], [0.32, 0.75, "#4a4c3e", "#b8b4aa"]]) { const zz = zq + 0.504, ca = hex(a), cb = hex(b2); B.get("concrete", (x + x1) / 2, zq).tri4([[x, y0, zz], [x1, y0, zz], [x1, y1, zz], [x, y1, zz]], [0, 0, 1], [[x / 3.2, y0 / 3.2], [x1 / 3.2, y0 / 3.2], [x1 / 3.2, y1 / 3.2], [x / 3.2, y1 / 3.2]], [ca, ca, cb, cb]); }   // 12/24 물 닿는 자리: 젖어 검푸른 띠 → 위로 갈수록 마름(그림만)
        box(B.get("concrete", (x + x1) / 2, zq), (x + x1) / 2, G + 0.08, zq - 0.2, (x1 - x) / 2, 0.08, 0.2, 0, TILE.concrete, CONC[0], { skip: "-y" }); }
      void g; }
    // 길 칠: 가운데 노란 점선 · 가장자리 흰 선 · 장터 앞 건널목
    const P = new GB();
    const stripe = (x0, x1, z0, z1, col) => face(P, [[x0, G - 0.035, z1], [x1, G - 0.035, z1], [x1, G - 0.035, z0], [x0, G - 0.035, z0]], 4, col, { ax: [1, 0] });
    const Y = hex("#e8b830"), Wt = hex("#f2f2ee");
    for (const s of T.streets) {
      const v = (s[1] - s[0]) < (s[3] - s[2]), wid = v ? s[1] - s[0] : s[3] - s[2]; if (wid < 8) continue;
      const m = v ? (s[0] + s[1]) / 2 : (s[2] + s[3]) / 2, a = v ? s[2] : s[0], e = v ? s[3] : s[1];
      for (let u = a + 2; u < e - 2; u += 6) { const cross = T.streets.some(o => o !== s && (v ? (u > o[2] - 1 && u < o[3] + 1 && o[1] - o[0] > o[3] - o[2]) : (u > o[0] - 1 && u < o[1] + 1 && o[3] - o[2] > o[1] - o[0]))); if (cross) continue; if (v) stripe(m - 0.08, m + 0.08, u, u + 3, Y); else stripe(u, u + 3, m - 0.08, m + 0.08, Y); }
      for (const sd of [-1, 1]) { const q = m + sd * (wid / 2 - 0.45); if (v) stripe(q - 0.06, q + 0.06, a + 1, e - 1, Wt); else stripe(a + 1, e - 1, q - 0.06, q + 0.06, Wt); }
    }
    for (const l of T.lots || []) if (l.k === "park") {   // 주차 칸 줄(두 줄, 3.2m 칸)
      const [x0, x1, z0, z1] = l.r, ys = G + 0.09, ln = (a0, a1, b0, b1) => face(P, [[a0, ys, b1], [a1, ys, b1], [a1, ys, b0], [a0, ys, b0]], 4, Wt, { ax: [1, 0] });
      for (const [za, zb] of [[z0 + 2.2, z0 + 8.2], [z1 - 8.2, z1 - 2.2]]) { for (let x = x0 + 2.4; x < x1 - 1.4; x += 3.2) ln(x - 0.06, x + 0.06, za, zb); ln(x0 + 2.4, x1 - 1.6, za + (za < (z0 + z1) / 2 ? 0 : 5.88), za + (za < (z0 + z1) / 2 ? 0.12 : 6)); }
    }
    for (const [x0, x1, z0, z1, v] of [[-6, 6, -50.5, -47.5, 0], [-6, 6, 18, 21, 0], [-38.5, -35.5, -47, -41, 1], [35.5, 38.5, -47, -41, 1]]) {   // 건널목
      if (!v) for (let x = x0 + 0.3; x < x1 - 0.3; x += 1.0) stripe(x, x + 0.5, z0, z1, Wt); else for (let z = z0 + 0.3; z < z1 - 0.3; z += 1.0) stripe(x0, x1, z, z + 0.5, Wt);
    }
    // 12/24: 장터 자리 금 — 좌판마다 발밑에 둘러 그은 노란 페인트 금(닳아 군데군데 끊김, 바닥에 납작)
    { const R = ISLE_SIM.rng(5151); for (const p of T.it) if (p.k === "stall") { const c = Math.cos(p.rot || 0), q = Math.sin(p.rot || 0), hw = 1.95, hd = 1.75, w = 0.045;
      const bar = (u0, u1, v0, v1, l) => { const at = (u, v) => [p.x + u * c + v * q, G + 0.008, p.z - u * q + v * c], m = at((u0 + u1) / 2, (v0 + v1) / 2); if (ISLE_SIM.blockedAt(world, m[0], m[2], 0.1)) return; face(P, [at(u0, v1), at(u1, v1), at(u1, v0), at(u0, v0)], 4, [Y[0] * l * 0.92, Y[1] * l, Y[2] * l + 0.07], { ax: [1, 0] }); };
      for (const s of [-1, 1]) { for (let u = -hw; u < hw - 0.05; u += 0.65) if (R() > 0.2) bar(u, Math.min(hw, u + 0.35 + R() * 0.31), s * hd - w, s * hd + w, 0.5 + R() * 0.3); for (let v = -hd; v < hd - 0.05; v += 0.583) if (R() > 0.2) bar(s * hw - w, s * hw + w, v, Math.min(hd, v + 0.32 + R() * 0.27), 0.5 + R() * 0.3); } } }
    // 맨홀·빗물받이
    const R = ISLE_SIM.rng(4242), mh = B.get("metal", 0, 0, "ground");
    for (const s of T.streets) { const v = (s[1] - s[0]) < (s[3] - s[2]); for (let k = 0; k < 4; k++) { const x = v ? (s[0] + s[1]) / 2 + (R() - 0.5) * 3 : s[0] + R() * (s[1] - s[0]), z = v ? s[2] + R() * (s[3] - s[2]) : (s[2] + s[3]) / 2 + (R() - 0.5) * 3; cyl(mh, x, G - 0.045, z, 0.38, 0.015, 12, hex("#3a3c3e"), 1); } }
    return P;
  }

  // 12/17 BK '차량 디자인이 ㅜㅜ'(맨 상자·검은 네모 창·8각 바퀴 = 장난감): 동네 1톤 트럭(캡오버 + 옆판 내리는 짐칸)·승합차(캡오버 화물 밴)를
  // 옆모양(z,y)을 모서리 깎아 밀어 낸 몸통(유리창 위 몸통은 조금 좁게) + 몸통에 판 바퀴 아치(속 검은 휠하우스) + 둥근 바퀴(타이어 옆면·움푹 들어간 철 휠·구멍) +
  // 유리(앞·옆·뒤, vglass 환경 반사, 둘레 고무 틀) + 전조등·방향등·그릴·검은 플라스틱 범퍼·번호판 자리(글자 없음)·거울·손잡이·문 틈·흙받이·와이퍼·짐칸 보호대·짐 몇 개로.
  // 칠(P: 차 색이 곱해짐 · 꼭짓점 색 = 아래쪽 흙때) / 고정색(F) / 유리(G) 세 덩어리 → 기존 재질(metal·vglass) 묶음에 구움: 그리기 호출·셰이더 그대로(새 재질·무늬 없음).
  // hq=false(폰·아주 낮음): 모서리 깎기·잔 부품 빼고 바퀴 8각 → 차 한 대 삼각형이 예전보다 적음. 충돌 상자(island-sim truck·van)는 손대지 않음: 모양은 그 상자 안(거울·범퍼 끝만 몇 cm).
  function vehGeos(hq) {
    const FLAT = [0.5, 0.5, 0.5, 0.5], D = { uvr: FLAT };
    const dirt = y => { const t = Math.max(0, Math.min(1, (y - 0.36) / 0.62)), s = t * t * (3 - 2 * t); return [0.58 + 0.42 * s, 0.55 + 0.45 * s, 0.49 + 0.51 * s]; };   // 아래 흙때(누런 회색) → 위 깨끗
    const pv = (g, p, n, c) => { g.p.push(p[0], p[1], p[2]); g.n.push(n[0], n[1], n[2]); g.u.push(0.5, 0.5); g.c.push(c[0], c[1], c[2]); };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // 네 점(또는 세 점) 면: 꼭짓점마다 법선·색. hint 쪽을 바라보게 감는 방향을 맞춤
    function poly(g, P, N, C, hint) {
      if (g.glass && P.length === 4) return pane(g, P, C[0], hint);
      const fn = cross(sub(P[1], P[0]), sub(P[2], P[0]));
      if (dot(fn, hint) < 0) { P = P.slice().reverse(); N = N && N.slice().reverse(); C = C && C.slice().reverse(); }
      const v = g.v, n0 = norm(hint);
      for (let k = 0; k < P.length; k++) pv(g, P[k], N ? N[k] : n0, C ? C[k] : WHITE);
      if (P.length === 4) g.i.push(v, v + 1, v + 2, v, v + 2, v + 3); else g.i.push(v, v + 1, v + 2);
      g.v += P.length;
    }
    // 12/17 감독 r1 '유리가 검은 판': 유리 한 장 = 위가 밝은 하늘 띠 + 아래 가장자리 조금 밝게 + (PC) 비스듬한 빛 줄기(세로 4칸, 꼭짓점 색). P = 아래 둘 · 위 둘
    function pane(g, P, col, hint) {
      const n = hq ? 4 : 1, L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      const k = (y, t, top) => { const sky = 1.05 + 2.1 * Math.max(0, Math.min(1, (y - 1.2) / 0.62)) + (top ? 0 : 0.25), st = hq ? Math.max(0, 1 - Math.abs(t - (top ? 0.25 : 0.55)) / 0.22) * 1.3 : 0; return sky + st; };
      g.glass = false;
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, Q = [L(P[0], P[1], t0), L(P[0], P[1], t1), L(P[3], P[2], t1), L(P[3], P[2], t0)];
        poly(g, Q, null, Q.map((q, j) => { const m = k(q[1], j === 0 || j === 3 ? t0 : t1, j > 1); return [col[0] * m, col[1] * m, col[2] * m]; }), hint); }
      g.glass = true;
    }
    // 판(가운데 c · 면 안 두 축 u,v · 반 크기 w,h · 바깥 n)
    const rect = (g, c, u, v, w, h, n, col) => poly(g, [[c[0] - u[0] * w - v[0] * h, c[1] - u[1] * w - v[1] * h, c[2] - u[2] * w - v[2] * h], [c[0] + u[0] * w - v[0] * h, c[1] + u[1] * w - v[1] * h, c[2] + u[2] * w - v[2] * h], [c[0] + u[0] * w + v[0] * h, c[1] + u[1] * w + v[1] * h, c[2] + u[2] * w + v[2] * h], [c[0] - u[0] * w + v[0] * h, c[1] - u[1] * w + v[1] * h, c[2] - u[2] * w + v[2] * h]], null, [col, col, col, col], n);
    const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
    const sideR = (g, s, x, z, y, hz, hy, col) => rect(g, [s * x, y, z], Z, Y, hz, hy, [s, 0, 0], col);          // 옆면(x=±) 판
    const frontR = (g, sz, z, x, y, hx, hy, col) => rect(g, [x, y, z], X, Y, hx, hy, [0, 0, sz], col);           // 앞(-z)·뒤(+z) 판
    const sideQ = (g, s, x, Q, col) => poly(g, Q.map(q => [s * x, q[1], q[0]]), null, [col, col, col, col], [s, 0, 0]);   // 옆면 네 점(z,y)
    // 옆모양(z,y[,아치 표시]) 을 폭 ±hw 로 밀어 냄. c>0 이면 모서리 깎기(옆면은 c 만큼 안쪽 외곽선, 띠는 ±(hw-c)). 아치 변(표시 둘 다)은 o.alt(검은 휠하우스)
    function ext(g, prof, hw, c, o = {}) {
      const P = prof.slice(); let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) P.reverse();
      const n = P.length, E = [], VN = [], SM = [], IN = [], colf = o.col || (y => dirt(y));
      for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1; E.push([dy / l, -dz / l]); }   // 바깥 법선 (z,y)
      for (let i = 0; i < n; i++) { const e0 = E[(i + n - 1) % n], e1 = E[i], m = [e0[0] + e1[0], e0[1] + e1[1]], l = Math.hypot(m[0], m[1]) || 1; VN.push([m[0] / l, m[1] / l]); SM.push(e0[0] * e1[0] + e0[1] * e1[1] > 0.64);
        const k = c / Math.max(0.5, (m[0] * e1[0] + m[1] * e1[1]) / l); IN.push([P[i][0] - m[0] / l * k, P[i][1] - m[1] / l * k]); }
      const R = (x, q) => [x, q[1], q[0]], N3 = (e, s, k) => norm([s * k, e[1], e[0]]);
      for (const s of [1, -1]) {   // 옆면
        const Q = c > 0 ? IN : P, T = THREE.ShapeUtils.triangulateShape(Q.map(q => new THREE.Vector2(q[0], q[1])), []), x = s * hw;
        for (const t of T) poly(g, t.map(k => R(x, Q[k])), null, t.map(k => colf(Q[k][1])), [s, 0, 0]);
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, e = E[i], dn = o.skipDown && e[1] < -0.9; if (dn && !(c > 0)) continue; if (o.skipUp && e[1] > 0.9) continue;
        const alt = o.alt && P[i][2] && P[j][2], gg = alt ? o.alt.g : g, ca = alt ? [o.alt.col, o.alt.col] : [colf(P[i][1]), colf(P[j][1])];
        const ni = SM[i] ? VN[i] : e, nj = SM[j] ? VN[j] : e, h = [0, e[1], e[0]];
        if (c > 0) {
          const xi = hw - c;
          if (!dn) poly(gg, [R(-xi, P[i]), R(xi, P[i]), R(xi, P[j]), R(-xi, P[j])], [N3(ni, 0, 0), N3(ni, 0, 0), N3(nj, 0, 0), N3(nj, 0, 0)], [ca[0], ca[0], ca[1], ca[1]], h);
          for (const s of [1, -1]) { const cc = [colf(P[i][1]), colf(P[j][1])];
            poly(g, [R(s * xi, P[i]), R(s * hw, IN[i]), R(s * hw, IN[j]), R(s * xi, P[j])], [N3(ni, s, 0.45), N3(ni, s, 1.6), N3(nj, s, 1.6), N3(nj, s, 0.45)], [cc[0], colf(IN[i][1]), colf(IN[j][1]), cc[1]], [s * 0.7, e[1], e[0]]); }
        } else poly(gg, [R(-hw, P[i]), R(hw, P[i]), R(hw, P[j]), R(-hw, P[j])], [N3(ni, 0, 0), N3(ni, 0, 0), N3(nj, 0, 0), N3(nj, 0, 0)], [ca[0], ca[0], ca[1], ca[1]], h);
      }
    }
    const arch = (zc, yc, ra, yb, seg) => { const t0 = Math.asin(Math.max(-1, Math.min(1, (yb - yc) / ra))), out = []; for (let k = 0; k <= seg; k++) { const t = t0 + (Math.PI - 2 * t0) * k / seg; out.push([zc + Math.cos(t) * ra, yc + Math.sin(t) * ra, 1]); } return out; };
    // 바퀴(바깥 면 x=±x0, 안쪽으로 w): 타이어 면 + 불룩한 옆면 + 움푹 들어간 철 휠(구멍 넷) + 허브
    const TY = hex("#1b1c1d"), TW = hex("#2a2b2d"), RIM = hex("#a9aba6"), RIMD = hex("#3e403f"), HUB = hex("#76786f"), LIP = hex("#55575a");
    function wheel(g, s, cz, r, x0, w) {
      const seg = hq ? 16 : 12, cy = r, Xo = s * x0, Xi = s * (x0 - w), Xs = s * (x0 - 0.02);
      const Pt = (a, rr, x) => [x, cy + Math.cos(a) * rr, cz + Math.sin(a) * rr], Rn = (a, k, kx) => norm([s * kx, Math.cos(a) * k, Math.sin(a) * k]);
      for (let i = 0; i < seg; i++) {
        const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
        if (Math.cos((a0 + a1) / 2) < 0.5) poly(g, [Pt(a0, r, Xi), Pt(a1, r, Xi), Pt(a1, r, Xs), Pt(a0, r, Xs)], [Rn(a0, 1, 0), Rn(a1, 1, 0), Rn(a1, 1, 0), Rn(a0, 1, 0)], [TY, TY, TY, TY], [0, Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2)]);   // 타이어 바닥면(위쪽은 휠하우스·짐칸 속이라 안 그림)
        if (hq) {
          const rs = r * 0.66, rh = r * 0.3, Xr = s * (x0 - 0.045), hole = i % (seg / 4 | 0) === 1 ? RIMD : RIM;
          poly(g, [Pt(a0, r, Xs), Pt(a1, r, Xs), Pt(a1, rs, Xo), Pt(a0, rs, Xo)], [Rn(a0, 0.8, 0.6), Rn(a1, 0.8, 0.6), Rn(a1, 0.1, 1), Rn(a0, 0.1, 1)], [TY, TY, TW, TW], [s, 0, 0]);   // 옆면(불룩)
          poly(g, [Pt(a0, rs, Xo), Pt(a1, rs, Xo), Pt(a1, rs * 0.98, Xr), Pt(a0, rs * 0.98, Xr)], null, [LIP, LIP, LIP, LIP], [s * 0.3, -Math.cos((a0 + a1) / 2), -Math.sin((a0 + a1) / 2)]);   // 움푹 테
          poly(g, [Pt(a0, rs * 0.98, Xr), Pt(a1, rs * 0.98, Xr), Pt(a1, rh, Xr), Pt(a0, rh, Xr)], null, [RIM, RIM, hole, hole], [s, 0, 0]);   // 철 휠(구멍 넷)
          poly(g, [Pt(a0, rh, Xr), Pt(a1, rh, Xr), [s * (x0 - 0.025), cy, cz]], [X.map(q => q * s), X.map(q => q * s), X.map(q => q * s)], [HUB, HUB, HUB], [s, 0, 0]);   // 허브
        } else if (i % 2 === 0) {   // 폰: 타이어 옆면 12각 → 휠 6각(작아서 안 보임) — 삼각형 아낌
          const rs = r * 0.62, Xr = s * (x0 - 0.02), a2 = (i + 2) / seg * Math.PI * 2, o0 = Pt(a0, r, Xs), o1 = Pt(a1, r, Xs), o2 = Pt(a2, r, Xs), i0 = Pt(a0, rs, Xr), i2 = Pt(a2, rs, Xr);
          poly(g, [o0, o1, i0], null, [TY, TY, TW], [s, 0, 0]); poly(g, [o1, o2, i2], null, [TY, TY, TW], [s, 0, 0]); poly(g, [o1, i2, i0], null, [TY, TW, TW], [s, 0, 0]);
          poly(g, [i0, i2, [Xr, cy, cz]], null, [RIM, RIM, HUB], [s, 0, 0]);
        }
      }
    }
    const DK = hex("#1a1b1c"), PLA = hex("#2c2d2e"), CH = hex("#202122"), LIGHT = hex("#e6e8e3"), LIGHTR = hex("#b9bdbb"), AMB = hex("#d08a2a"), RED = hex("#9a1e18"), REDD = hex("#5e1410"), PLATE = hex("#d9dbd2"), MIR = hex("#2a2b2d"), DECK = hex("#62645f"), STEEL = hex("#8c8e8a"), BOXC = hex("#4a4c4d");
    // 공통 앞모습: 그릴 · 전조등 · 방향등 · 범퍼 · 번호판(빈 판) · (hq) 와이퍼 · 거울(차 색 몸통 + 회색 팔 + 뒤쪽 거울면)
    function frontEnd(P, F, zf, hwB, yBump, wsB, wsT, hwL, mirY) {
      const zz = zf - 0.004;
      frontR(F, -1, zz, 0, 0.75, 0.38, 0.1, DK);   // 그릴 바탕
      if (hq) for (const y of [0.69, 0.75, 0.81]) box(F, 0, y, zz - 0.006, 0.36, 0.012, 0.006, 0, 1, hex("#8a8c88"), { ...D, skip: "+z-y" });   // 그릴 살
      for (const s of [1, -1]) {
        if (hq) { frontR(F, -1, zz, s * 0.6, 0.76, 0.17, 0.095, PLA); box(F, s * 0.6, 0.765, zz - 0.012, 0.15, 0.075, 0.012, 0, 1, LIGHT, { ...D, skip: "+z" }); frontR(F, -1, zz - 0.0245, s * 0.64, 0.765, 0.06, 0.045, LIGHTR); }   // 전조등(테 + 볼록 유리 + 속 반사판)
        else frontR(F, -1, zz, s * 0.6, 0.765, 0.16, 0.085, LIGHT);
        frontR(F, -1, zz, s * 0.62, 0.615, 0.13, 0.03, AMB);   // 방향등
      }
      box(F, 0, yBump, zf + 0.03, hwB, 0.1, 0.04, 0, 1, PLA, { ...D, skip: hq ? "-y+z" : "-y+z+y" });   // 범퍼(검은 플라스틱, 충돌 상자 앞면까지)
      frontR(F, -1, zf - 0.014, 0, yBump - 0.01, 0.17, 0.055, PLATE);   // 번호판 자리(글자 없음)
      frontR(F, -1, zf - 0.008, 0, 0.24, hwB - 0.06, 0.06, CH);   // 범퍼 밑 검은 턱(충돌 상자 아래까지)
      if (hq) { const dz = wsT[0] - wsB[0], dy = wsT[1] - wsB[1], l = Math.hypot(dz, dy), u = [0, dy / l, dz / l], nn = [0, dz / l, -dy / l]; for (const s of [1, -1]) rect(F, [s * 0.3, wsB[1] + u[1] * 0.07 + nn[1] * 0.012, wsB[0] + u[2] * 0.07 + nn[2] * 0.012], X, u, 0.26, 0.012, nn, DK); }   // 와이퍼
      for (const s of [1, -1]) {   // 거울: A 기둥 앞(옆 유리 위에 안 겹침) · 팔이 보이게 몸통에서 0.1m 떨어짐
        const mx = s * (hwL + 0.1), mz = zf + 0.12;
        box(P, mx, mirY, mz, 0.03, 0.075, 0.05, 0, 1, dirt(1.2), { ...D, skip: hq ? "" : (s > 0 ? "-x-y+y" : "+x-y+y") });
        if (hq) { box(F, s * (hwL + 0.04), mirY - 0.05, mz, 0.05, 0.01, 0.01, 0, 1, MIR, D); box(F, s * (hwL + 0.04), mirY + 0.05, mz, 0.05, 0.01, 0.01, 0, 1, MIR, D); rect(F, [mx, mirY, mz + 0.051], X, Y, 0.024, 0.065, Z, hex("#9aa8b2")); }
        else rect(F, [mx, mirY, mz + 0.051], X, Y, 0.026, 0.07, Z, hex("#8a98a2"));
      }
    }
    // 무늬 자리: 상수 UV 면 법선 무늬(셔터) 접선이 0 으로 무너져 반짝이 점이 생김 → 위치로 아주 작은 UV(무늬 몇 텍셀 = 사실상 평평). 짐칸 바닥(진짜 UV)은 그대로
    const geo = g => { for (let i = 0; i < g.v; i++) if (g.u[i * 2] === 0.5 && g.u[i * 2 + 1] === 0.5) { const x = g.p[i * 3], y = g.p[i * 3 + 1], z = g.p[i * 3 + 2]; g.u[i * 2] = 0.31 + (x + z) * 0.005; g.u[i * 2 + 1] = 0.37 + (y + 0.5 * x) * 0.005; } return g.geo(); };
    const glass = () => { const g = new GB(); g.glass = true; return g; };
    const out = {};
    // ── 1톤 트럭: 충돌 운전칸 z -2.30~-0.80 · x ±0.86 · 높이 2.0 / 짐칸 -0.80~2.30 · ±0.88 · 1.05(디딤 0.75).
    // 12/17 감독 r1: 앞유리를 세워 그린 모양이 충돌 상자 앞면에서 0.06m 안(보이지 않는 벽 없앰). 폰은 위·아래 몸통 폭을 같게 겹쳐 허리선 흰 틈 없앰
    {
      const P = new GB(), F = new GB(), G = glass(), c1 = hq ? 0.05 : 0, c2 = hq ? 0.05 : 0, AS = hq ? 9 : 4, zf = -2.27, hwL = 0.85, hwU = hq ? 0.82 : hwL - 0.001, yb = hq ? 1.17 : 1.18;
      ext(P, [[-0.8, 0.28], ...arch(-1.45, 0.32, 0.42, 0.28, AS), [-2.2, 0.28], [-2.26, 0.36], [zf, 1.16], [-2.265, 1.21], [-0.8, 1.21]], hwL, c1, { skipDown: true, skipUp: !hq, alt: { g: F, col: DK } });   // 아래 몸통(아치)
      const wsB = [-2.268, 1.23], wsT = [-2.257, 1.95];
      ext(P, [[-0.8, yb], [-2.267, yb], wsB, wsT, [-2.24, 2.0], [-0.86, 2.0], [-0.8, 1.94]], hwU, c2, { skipDown: true });   // 유리 몸통
      { const dz = wsT[0] - wsB[0], dy = wsT[1] - wsB[1], l = Math.hypot(dz, dy), u = [0, dy / l, dz / l], nn = [0, dz / l, -dy / l], m = [0, (wsB[1] + wsT[1]) / 2, (wsB[0] + wsT[0]) / 2], hx = hwU - c2 - 0.07;
        if (hq) rect(F, [0, m[1] + nn[1] * 0.003, m[2] + nn[2] * 0.003], X, u, hx + 0.025, l / 2 - 0.02, nn, DK); rect(G, [0, m[1] + nn[1] * 0.006, m[2] + nn[2] * 0.006], X, u, hx, l / 2 - 0.045, nn, WHITE); }   // 앞유리 + 고무 틀
      for (const s of [1, -1]) {
        const win = [[-2.15, 1.29], [-0.98, 1.29], [-0.98, 1.84], [-2.14, 1.84]], fr = [[-2.18, 1.26], [-0.95, 1.26], [-0.95, 1.87], [-2.17, 1.87]];
        if (hq) sideQ(F, s, hwU + 0.003, fr, DK); sideQ(G, s, hwU + 0.006, win, hex("#d4d8dc"));   // 문 유리 + 틀
        sideR(F, s, hwL + 0.002, -0.93, 0.76, 0.004, 0.42, DK); if (hq) sideR(F, s, hwU + 0.002, -0.93, 1.55, 0.004, 0.32, DK);   // 문 뒤 틈
        if (hq) { sideR(F, s, hwL + 0.002, -1.5, 0.78, 0.6, 0.004, DK); box(F, s * 0.855, 1.07, -1.08, 0.012, 0.018, 0.07, 0, 1, hex("#3a3b3c"), D); sideR(F, s, hwL + 0.002, -0.9, 0.4, 0.07, 0.03, hex("#2e2f30")); }   // 문 아래 틈 · 손잡이 · 디딤판
      }
      if (hq) { frontR(G, 1, -0.8 + 0.006, 0, 1.58, 0.42, 0.2, hex("#c8ccd0")); frontR(F, 1, -0.8 + 0.003, 0, 1.58, 0.45, 0.23, DK); }   // 운전칸 뒤 창
      frontEnd(P, F, zf, 0.84, 0.4, wsB, wsT, hwL, 1.36);
      box(F, 0, 0.46, 0.55, 0.42, 0.16, 1.7, 0, 1, CH, { ...D, skip: hq ? "+y-y" : "+y-y+z-z" });   // 사다리 프레임(밑 어둠)
      // 12/17 감독 r1: 짐칸 밑 = 공구함(앞) + 옆 보호판(뒤) — 충돌 상자 옆면(±0.88)까지 그림
      for (const s of [1, -1]) for (const [z0, z1, cc] of [[-0.76, 0.15, BOXC], [0.15, 1.0, CH], [1.9, 2.26, CH]]) { if (hq) box(F, s * 0.82, 0.4, (z0 + z1) / 2, 0.05, 0.25, (z1 - z0) / 2, 0, 1, cc, { ...D, skip: s > 0 ? "-x-y" : "+x-y" }); else sideR(F, s, 0.87, (z0 + z1) / 2, 0.4, (z1 - z0) / 2, 0.25, cc); }
      if (hq) for (const s of [1, -1]) { box(F, s * 0.874, 0.56, -0.3, 0.004, 0.03, 0.08, 0, 1, hex("#6a6c6a"), D); for (const y of [0.3, 0.52]) box(F, s * 0.874, y, 0.575, 0.004, 0.025, 0.42, 0, 1, STEEL, { ...D, skip: s > 0 ? "-x" : "+x" }); }   // 공구함 손잡이 · 옆 보호대 가로살
      // 짐칸: 바닥(골판 무늬) + 옆판·뒤판·앞판(칠) + 기둥 + 보호대
      box(F, 0, 0.7, 0.76, 0.87, 0.06, 1.52, 0, 0.5, DECK, { skip: hq ? "-y" : "-y+z-z" });
      for (const s of [1, -1]) {
        box(P, s * 0.865, 0.905, 0.76, 0.015, 0.145, 1.5, 0, 1, dirt(0.9), { ...D, skip: "-y" });
        if (hq) { for (const y of [0.85, 0.97]) box(P, s * 0.882, y, 0.76, 0.006, 0.02, 1.46, 0, 1, dirt(y), { ...D, skip: "-x+x".replace(s > 0 ? "+x" : "-x", "") }); box(P, s * 0.865, 1.055, 0.76, 0.02, 0.012, 1.52, 0, 1, WHITE, { ...D, skip: "-y" });
          for (const z of [-0.72, 0.76, 2.24]) box(F, s * 0.884, 0.9, z, 0.006, 0.15, 0.035, 0, 1, hex("#3c3e40"), { ...D, skip: s > 0 ? "-x" : "+x" }); }   // 옆판 골 · 위 테 · 기둥
      }
      box(P, 0, 0.905, 2.265, 0.87, 0.145, 0.015, 0, 1, dirt(0.9), { ...D, skip: "-y" }); box(P, 0, 0.905, -0.745, 0.87, 0.145, 0.015, 0, 1, dirt(0.9), { ...D, skip: "-y" + (hq ? "" : "-z") });
      if (hq) { for (const y of [0.85, 0.97]) box(P, 0, y, 2.282, 0.82, 0.02, 0.006, 0, 1, dirt(y), { ...D, skip: "-z" }); for (const s of [1, -1]) box(F, s * 0.55, 0.99, 2.29, 0.05, 0.02, 0.012, 0, 1, hex("#3a3b3c"), D); }   // 뒤판 골 · 고리
      if (hq) { for (const s of [1, -1]) box(F, s * 0.79, 1.34, -0.73, 0.022, 0.29, 0.022, 0, 1, CH, { ...D, skip: "-y" }); for (const y of [1.62, 1.33]) box(F, 0, y, -0.73, 0.8, 0.02, 0.02, 0, 1, CH, D); for (const x of [-0.4, 0, 0.4]) box(F, x, 1.34, -0.73, 0.012, 0.28, 0.012, 0, 1, CH, D); }   // 운전칸 보호대(파이프 틀)
      else { for (const sz of [1, -1]) { frontR(F, sz, -0.73 + sz * 0.012, 0, 1.6, 0.8, 0.025, CH); for (const s of [1, -1]) frontR(F, sz, -0.73 + sz * 0.012, s * 0.78, 1.32, 0.025, 0.26, CH); } }   // 폰: 보호대 = 위 막대 + 기둥 둘(판 대신)
      // 뒤: 뒤등(빨강·노랑·흰) · 번호판 · 범퍼 막대 · 흙받이
      for (const s of [1, -1]) { if (hq) { box(F, s * 0.66, 0.56, 2.25, 0.15, 0.06, 0.03, 0, 1, REDD, { ...D, skip: "-y-z" }); frontR(F, 1, 2.282, s * 0.71, 0.56, 0.08, 0.045, RED); frontR(F, 1, 2.282, s * 0.585, 0.56, 0.045, 0.045, AMB); } else frontR(F, 1, 2.282, s * 0.66, 0.56, 0.15, 0.06, RED);
        frontR(F, 1, 1.9, s * 0.72, 0.36, 0.11, 0.2, DK); }   // 흙받이(고무)
      frontR(F, 1, 2.29, 0, 0.44, 0.17, 0.055, PLATE);
      if (hq) box(F, 0, 0.34, 2.22, 0.72, 0.035, 0.03, 0, 1, CH, D);
      for (const s of [1, -1]) { wheel(F, s, -1.45, 0.32, 0.83, 0.2); wheel(F, s, 1.45, 0.32, 0.845, 0.22); }
      out.truckP = geo(P); out.truckF = geo(F); out.truckG = geo(G);
      // 짐(PC): 짐칸 바닥 위 접은 천막(0.08m — 옆판 높이 1.05 아래, 엄폐 차이 없음)
      const A = new GB(); if (hq) { box(A, 0.1, 0.8, -0.5, 0.62, 0.04, 0.2, 0, 1, hex("#3f6a4a"), { ...D, skip: "-y" }); box(A, 0.12, 0.845, -0.5, 0.56, 0.006, 0.012, 0, 1, hex("#c8b878"), { ...D, skip: "-y" }); }
      out.cargoA = A.v ? geo(A) : null; out.cargoB = null;
    }
    // ── 승합차(캡오버 화물·승합): 충돌 z ±2.35 · x ±0.9 · 높이 1.95 — 앞·뒤·지붕을 상자에서 0.06m 안으로
    {
      const P = new GB(), F = new GB(), G = glass(), c1 = hq ? 0.05 : 0, c2 = hq ? 0.05 : 0, AS = hq ? 9 : 4, zf = -2.336, zr = 2.31, hwL = 0.88, hwU = hq ? 0.86 : hwL - 0.001, yb = hq ? 1.04 : 1.05;
      ext(P, [[2.24, 0.28], ...arch(1.5, 0.3, 0.41, 0.28, AS), ...arch(-1.5, 0.3, 0.41, 0.28, AS), [-2.27, 0.28], [-2.33, 0.36], [zf, 1.03], [-2.33, 1.08], [2.3, 1.08], [zr, 1.03], [zr, 0.38]], hwL, c1, { skipDown: true, skipUp: !hq, alt: { g: F, col: DK } });
      const wsB = [-2.335, 1.1], wsT = [-2.33, 1.91];
      ext(P, [[-2.335, yb], [2.3, yb], [2.3, 1.9], [2.255, 1.95], [-2.3, 1.95], wsT, wsB], hwU, c2, { skipDown: true });
      { const dz = wsT[0] - wsB[0], dy = wsT[1] - wsB[1], l = Math.hypot(dz, dy), u = [0, dy / l, dz / l], nn = [0, dz / l, -dy / l], m = [0, (wsB[1] + wsT[1]) / 2 + 0.02, (wsB[0] + wsT[0]) / 2], hx = hwU - c2 - 0.07;
        if (hq) rect(F, [0, m[1] + nn[1] * 0.003, m[2] + nn[2] * 0.003], X, u, hx + 0.025, l / 2 - 0.03, nn, DK); rect(G, [0, m[1] + nn[1] * 0.006, m[2] + nn[2] * 0.006], X, u, hx, l / 2 - 0.055, nn, WHITE); }
      for (const s of [1, -1]) {
        const y0 = 1.16, y1 = 1.82, wins = [[-2.2, -2.2, -1.3, 1], [-1.0, -1.0, 0.14, 0.8], [0.38, 0.38, 2.1, 0.62]];
        for (const [za, zb, zc, k] of wins) { if (hq) sideQ(F, s, hwU + 0.003, [[za - 0.03, y0 - 0.03], [zc + 0.03, y0 - 0.03], [zc + 0.03, y1 + 0.03], [zb - 0.03, y1 + 0.03]], DK); sideQ(G, s, hwU + 0.006, [[za, y0], [zc, y0], [zc, y1], [zb, y1]], hex("#d4d8dc", k)); }   // 문 유리 · 미닫이 문 유리 · 뒤 옆 유리(진한 선팅)
        for (const z of s > 0 ? [-1.22, -1.1, 0.26] : [-1.22, -1.1]) { sideR(F, s, hwL + 0.002, z, 0.69, 0.004, 0.37, DK); if (hq) sideR(F, s, hwU + 0.002, z, 1.48, 0.004, 0.36, DK); }   // 문 틈(오른쪽 = 미닫이 문)
        if (hq) { box(F, s * 0.885, 0.98, -1.36, 0.012, 0.018, 0.07, 0, 1, hex("#3a3b3c"), D); if (s > 0) { box(F, 0.885, 0.98, -0.98, 0.012, 0.018, 0.07, 0, 1, hex("#3a3b3c"), D); sideR(F, 1, 0.88 + 0.003, 1.13, 1.04, 0.85, 0.008, DK); } else sideR(F, -1, 0.88 + 0.003, 1.6, 0.98, 0.05, 0.04, hex("#55575a")); }   // 손잡이 · 미닫이 문 레일 · 주유구
      }
      frontR(G, 1, 2.3 + 0.006, 0, 1.5, 0.64, 0.27, hex("#c8ccd0", 0.75)); if (hq) frontR(F, 1, 2.3 + 0.003, 0, 1.5, 0.68, 0.31, DK);   // 뒤 유리
      frontEnd(P, F, zf, 0.87, 0.4, wsB, wsT, hwL, 1.25);
      const zq = zr + 0.004;
      for (const s of [1, -1]) { if (hq) { frontR(F, 1, zq, s * 0.785, 0.92, 0.045, 0.1, RED); frontR(F, 1, zq, s * 0.785, 0.74, 0.045, 0.07, AMB); frontR(F, 1, zq, s * 0.785, 1.04, 0.045, 0.025, LIGHTR); } else frontR(F, 1, zq, s * 0.785, 0.84, 0.045, 0.17, RED); }   // 뒤등(세로)
      if (hq) { for (const x of [-0.725, 0.725]) frontR(F, 1, zq - 0.001, x, 1.17, 0.004, 0.66, DK); frontR(F, 1, zq - 0.001, 0, 0.51, 0.8, 0.004, DK); box(F, 0, 1.06, zr + 0.015, 0.12, 0.02, 0.015, 0, 1, hex("#3a3b3c"), D); }   // 뒷문 틈 · 손잡이
      box(F, 0, 0.4, zr, 0.87, 0.1, 0.04, 0, 1, PLA, { ...D, skip: hq ? "-y-z" : "-y-z+y" }); frontR(F, 1, zq - 0.001, 0, 0.62, 0.17, 0.055, PLATE);   // 뒤 범퍼 · 번호판
      box(F, 0, 0.34, 0, 0.7, 0.1, 2.0, 0, 1, CH, { ...D, skip: hq ? "+y-y" : "+y-y+z-z" });   // 밑 어둠
      for (const s of [1, -1]) { frontR(F, 1, 1.95, s * 0.72, 0.32, 0.11, 0.17, DK); if (hq) frontR(F, 1, -1.06, s * 0.72, 0.32, 0.11, 0.14, DK); }   // 흙받이
      if (hq) for (const s of [1, -1]) box(F, s * 0.66, 1.96, 0.2, 0.018, 0.012, 1.8, 0, 1, CH, { ...D, skip: "-y" });   // 지붕 레일(낮게)
      for (const s of [1, -1]) for (const z of [-1.5, 1.5]) wheel(F, s, z, 0.3, 0.865, 0.2);
      out.vanP = geo(P); out.vanF = geo(F); out.vanG = geo(G);
    }
    return out;
  }

  // 12/24(눈가림 채점 '트럭 창틀이 찢긴 듯 검고 흰 톱니'): 구운 모델은 고무 창틀(폭 2.4cm)이 그림 한 칸보다 조금 클 뿐이라 비스듬한 변이 톱니로 보임.
  // 같은 자리(tools/isle_veh_truck.py House·door·rubber 와 같은 수식)에 진짜 모양의 고무 띠(바깥 비탈 · 윗면 · 안쪽 비탈)를 덮음. 창 사이 살 · 바퀴 아치 고무도 같이. 높이는 겉면에서 1.2cm(맞음·충돌 그대로)
  function vehTrim(hq) {
    const RUB = hex("#1c1d1f"), RUBT = hex("#26282a"), r0 = 0.09;
    const house = ys => { const at = y => { let i = 0; while (i < ys.length - 2 && y > ys[i + 1][0]) i++; const a = ys[i], b = ys[i + 1], t = (y - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t); };
      const fz = (x, y) => { const [w, a] = at(y), q = Math.abs(x), x1 = w * 0.6, x2 = w - r0; return a + (q < x1 ? 0.010 * q / x1 : 0.010 + 0.018 * (q - x1) / (x2 - x1)); };
      const e = 0.01;
      return { side: s => (z, y) => [[s * at(y)[0], y, z], norm([s, -(at(y + e)[0] - at(y - e)[0]) / (2 * e), 0])],
        front: (x, y) => [[x, y, fz(x, y)], norm([(fz(x + e, y) - fz(x - e, y)) / (2 * e), (fz(x, y + e) - fz(x, y - e)) / (2 * e), -1])],
        back: (x, y) => [[x, y, at(y)[2]], norm([0, -(at(y + e)[2] - at(y - e)[2]) / (2 * e), 1])], at }; };
    const round = (Q, r, n) => { const o = [], m = Q.length; for (let i = 0; i < m; i++) { const a = Q[(i + m - 1) % m], b = Q[i], c = Q[(i + 1) % m], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
        for (let k = 0; k <= n; k++) { const t = k / n, p = (1 - t) * (1 - t) * r / lu, q = t * t * r / lv; o.push([b[0] + u[0] * p + v[0] * q, b[1] + u[1] * p + v[1] * q]); } } return o; };
    // 띠: 길 P(면 위 두 값) · S(두 값 → 점·법선) · prof [[옆으로, 위로, 색]] (옆으로 + = 길 왼쪽)
    const strip = (g, P, S, prof, closed) => {
      const n = P.length, rows = P.map((p, i) => { const a = closed || i ? P[(i + n - 1) % n] : p, b = closed || i < n - 1 ? P[(i + 1) % n] : p, d0 = norm([p[0] - a[0], p[1] - a[1], 0]), d1 = norm([b[0] - p[0], b[1] - p[1], 0]), e0 = a === p ? d1 : d0, e1 = b === p ? d0 : d1; let m = [-(e0[1] + e1[1]), e0[0] + e1[0]]; const l = Math.hypot(...m) || 1; m = [m[0] / l, m[1] / l]; const k = 1 / Math.max(0.6, -e1[1] * m[0] + e1[0] * m[1]);
        return prof.map(([o, h]) => { const [q, nn] = S(p[0] + m[0] * o * k, p[1] + m[1] * o * k); return [[q[0] + nn[0] * h, q[1] + nn[1] * h, q[2] + nn[2] * h], nn]; }); });
      for (let i = 0; i < (closed ? n : n - 1); i++) { const a = rows[i], b = rows[(i + 1) % n];
        for (let j = 0; j < prof.length - 1; j++) { let Q = [a[j][0], b[j][0], b[j + 1][0], a[j + 1][0]], nn = norm(cross(sub(Q[1], Q[0]), sub(Q[3], Q[0]))); if (nn[0] * a[j][1][0] + nn[1] * a[j][1][1] + nn[2] * a[j][1][2] < 0) { Q = Q.reverse(); nn = nn.map(v => -v); }
          g.tri4(Q, nn, [[0, 0], [0, 0], [0, 0], [0, 0]], prof[j][2]); } } };
    const PR = hq ? [[-0.026, 0.0008, RUB], [-0.019, 0.012, RUBT], [0.016, 0.012, RUB], [0.030, 0.0035, RUB]] : [[-0.026, 0.006, RUB], [0.026, 0.006, RUB]], BAR = hq ? [[-0.013, 0.002, RUB], [-0.009, 0.011, RUBT], [0.009, 0.011, RUB], [0.013, 0.002, RUB]] : [[-0.013, 0.006, RUB], [0.013, 0.006, RUB]];
    const flip = p => p.map(([o, h, c]) => [-o, h, c]).reverse(), ccw = P => { let A = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; }); return A > 0; };
    const ring = (g, Q, S, r) => { const P = round(Q, r, hq ? 3 : 1); strip(g, P, S, ccw(P) ? PR : flip(PR), true); };   // 안쪽(길 왼쪽 = 반시계일 때 안) → 유리 쪽
    const archs = (g, zc, yc, r, xs) => { const n = hq ? 16 : 7, t0 = Math.asin((0.29 - yc) / r), P = []; for (let k = 0; k <= n; k++) { const t = t0 + (Math.PI - 2 * t0) * k / n; P.push([zc + Math.cos(t) * r, yc + Math.sin(t) * r]); }
      const p = hq ? [[-0.036, 0.0015, RUB], [-0.028, 0.012, RUBT], [0.004, 0.012, RUB], [0.012, -0.03, RUB]] : [[-0.032, 0.005, RUB], [0.010, 0.005, RUB]]; for (const s of [1, -1]) strip(g, P, (z, y) => [[s * xs, y, z], [s, 0, 0]], p, false); };
    const out = {};
    { const g = new GB(), zf = -2.262, C = house([[1.175, 0.842, zf + 0.008, -0.815], [1.26, 0.835, zf + 0.016, -0.82], [1.90, 0.790, zf + 0.075, -0.84], [1.955, 0.765, zf + 0.100, -0.86]]);
      for (const s of [1, -1]) { ring(g, [[-2.04, 1.275], [-1.02, 1.275], [-1.02, 1.86], [-1.955, 1.86]], C.side(s), 0.05); strip(g, [[-1.86, 1.275], [-1.86, 1.862]], C.side(s), BAR, false); }
      const wf = (yb, yt, xb, xt) => { const o = []; for (const u of hq ? [-1, -0.72, -0.36, 0, 0.36, 0.72] : [-1, -0.7, 0, 0.7]) o.push([xb * u, yb]); o.push([xb, yb]); for (const u of hq ? [1, 0.72, 0.36, 0, -0.36, -0.72] : [1, 0.7, 0, -0.7]) o.push([xt * u, yt]); o.push([-xt, yt]); return o; };
      const front = (g2, H2, yb, yt, xb, xt) => strip(g2, wf(yb, yt, xb, xt), H2.front, PR, true);
      front(g, C, 1.283, 1.872, 0.702, 0.644); ring(g, [[-0.43, 1.39], [0.43, 1.39], [0.43, 1.79], [-0.43, 1.79]], C.back, 0.03);
      archs(g, -1.45, 0.32, 0.41, 0.85); out.truck = g.geo();
      const v = new GB(), vf = -2.322, vr = 2.30, N = house([[1.06, 0.872, vf + 0.008, vr - 0.004], [1.13, 0.866, vf + 0.014, vr - 0.008], [1.84, 0.822, vf + 0.085, vr - 0.045], [1.905, 0.795, vf + 0.115, vr - 0.065]]);
      for (const s of [1, -1]) { for (const Q of [[[-2.12, 1.15], [-1.30, 1.15], [-1.30, 1.80], [-2.02, 1.80]], [[-1.02, 1.17], [0.14, 1.17], [0.14, 1.80], [-1.02, 1.80]], [[0.40, 1.17], [2.02, 1.17], [2.00, 1.80], [0.40, 1.80]]]) ring(v, Q, N.side(s), 0.05);
        for (const [z, a, b] of [[-1.92, 1.15, 1.80], [-0.42, 1.175, 1.795], [1.22, 1.175, 1.795]]) strip(v, [[z, a], [z, b]], N.side(s), BAR, false); }
      front(v, N, 1.152, 1.823, 0.73, 0.674); ring(v, [[-0.63, 1.23], [0.63, 1.23], [0.59, 1.77], [-0.59, 1.77]], N.back, 0.03);
      for (const z of [-1.5, 1.5]) archs(v, z, 0.30, 0.40, 0.88); out.van = v.geo(); }
    return out;
  }

  // ───────── 소품 모양(로컬, InstancedMesh 용) ─────────
  function propGeos(LOW, QL) {
    const out = {};
    const mk = f => { const g = new GB(); f(g); return g.geo(); };
    // 12/24 나무 궤짝(13차 채점 '무늬만 입힌 네모'): 어두운 속 + 가로 널 다섯(사이 틈) + 테두리·빗댄 각목 + 모서리 깎은 기둥 + 뚜껑 널 + 못. 겉은 ±1.02(예전 모서리 기둥과 같음, 부딪힘 상자에서 1cm 안). 폰 = 널 무늬 판 + 각목 앞면만(삼각형 예전과 비슷)
    out.crate = mk(g => { const S = [[[1, 0], [0, 1]], [[0, -1], [1, 0]], [[-1, 0], [0, -1]], [[0, 1], [-1, 0]]], W0 = [0.49, 0.425, 0.345], pl = (k, y) => W0.map(q => q * k * 3.5 * (0.62 + 0.38 * Math.min(1, y / 1.1)));   // 무늬가 어두워 꼭짓점 색으로 밝힘 · 아래로 갈수록 때
      const gy = 1 / 9.4;   // planks 무늬 널 하나 폭
      S.forEach(([u, n], si) => {
        const at = (x, y, d) => [u[0] * x + n[0] * d, y, u[1] * x + n[1] * d];
        const q = (x0, x1, y0, y1, d, k, ho, sd, N) => { const L = [at(x0, y0, d), at(x1, y0, d), at(x1, y1, d), at(x0, y1, d)], uu = ((sd * 0.618) % 1) * 0 + Math.floor(((sd * 0.618) % 1) * 9) * gy + 0.012, vv = (sd * 0.377) % 1;
          const U = ho ? [[uu, vv], [uu, vv + (x1 - x0) * 0.28], [uu + gy - 0.03, vv + (x1 - x0) * 0.28], [uu + gy - 0.03, vv]] : [[uu, vv], [uu + gy - 0.03, vv], [uu + gy - 0.03, vv + (y1 - y0) * 0.28], [uu, vv + (y1 - y0) * 0.28]];   // 결은 널의 긴 쪽으로
          g.tri4(L, N || [n[0], 0, n[1]], U, [pl(k, y0), pl(k, y0), pl(k, y1), pl(k, y1)]); };
        const dq = (L, N, k, y) => { const uu = 3 * gy + 0.012; g.tri4(L, N, [[uu, 0], [uu, 0.8], [uu + gy - 0.03, 0.8], [uu + gy - 0.03, 0]], pl(k, y)); };
        if (LOW) { const U = [[0, 0], [0, 0.6], [5 * gy, 0.6], [5 * gy, 0]]; g.tri4([at(-0.96, 0, 0.96), at(0.96, 0, 0.96), at(0.96, 2, 0.96), at(-0.96, 2, 0.96)], [n[0], 0, n[1]], U, [pl(0.7, 0), pl(0.7, 0), pl(0.85, 2), pl(0.85, 2)]); }
        else { dq([at(-0.93, 0.02, 0.88), at(0.93, 0.02, 0.88), at(0.93, 1.95, 0.88), at(-0.93, 1.95, 0.88)], [n[0], 0, n[1]], 0.10, 1);
          for (let i = 0; i < 5; i++) { const y0 = 0.17 + i * 0.334, sd = si * 5 + i + 1; q(-0.9, 0.9, y0, y0 + 0.296, 0.945 + 0.012 * ((sd * 7) % 3 - 1), 0.80 + 0.26 * ((sd * 0.618) % 1), true, sd); } }
        const w = 0.115, L = Math.hypot(1.7, 1.66), dx = -1.66 / L * w, dy = 1.7 / L * w, fl = si % 2 ? -1 : 1, D3 = 0.985;   // 빗댄 각목(면마다 방향이 번갈아)
        const A = [-0.86 * fl, 0.17], B2 = [0.86 * fl, 1.83], cs = [[A[0] - dx * fl, A[1] - dy], [B2[0] - dx * fl, B2[1] - dy], [B2[0] + dx * fl, B2[1] + dy], [A[0] + dx * fl, A[1] + dy]], o = fl > 0 ? [0, 1, 2, 3] : [1, 0, 3, 2];
        dq(o.map(i => at(cs[i][0], cs[i][1], D3)), [n[0], 0, n[1]], 1.0, 1);
        if (!LOW) { const up = [cs[3], cs[2]], dn = [cs[1], cs[0]]; for (const [e, k, sy] of [[up, 1.05, 1], [dn, 0.42, -1]]) { let [p, r] = e; if (fl < 0) [p, r] = [r, p]; const nn = [u[0] * -0.7 * fl * sy, 0.7 * sy, u[1] * -0.7 * fl * sy]; dq([at(p[0], p[1], D3), at(r[0], r[1], D3), at(r[0], r[1], 0.93), at(p[0], p[1], 0.93)], nn, k, 1); } }
        q(-0.87, 0.87, 0.0, 0.2, 1.0, 0.92, true, si + 31); q(-0.87, 0.87, 1.78, 1.94, 1.0, 1.02, true, si + 41);   // 아래·위 가로 각목
        if (!LOW) { dq([at(-0.87, 0.2, 1.0), at(0.87, 0.2, 1.0), at(0.87, 0.2, 0.93), at(-0.87, 0.2, 0.93)], [0, 1, 0], 1.1, 1); dq([at(-0.87, 1.78, 0.93), at(0.87, 1.78, 0.93), at(0.87, 1.78, 1.0), at(-0.87, 1.78, 1.0)], [0, -1, 0], 0.32, 1); }
        // 모서리 기둥: 앞면 둘(이 면의 왼·오른쪽) + 깎은 모서리 + 안쪽 옆면
        const c0 = LOW ? 1.02 : 0.975; q(-c0, -0.84, 0, 1.95, 1.02, 0.98, false, si * 2 + 51); q(0.84, c0, 0, 1.95, 1.02, 0.90, false, si * 2 + 52);
        if (!LOW) { const m = S[(si + 3) % 4][1], N = norm([n[0] + u[0], 0, n[1] + u[1]]); void m; dq([at(c0, 0, 1.02), at(1.02, 0, c0), at(1.02, 1.95, c0), at(c0, 1.95, 1.02)], N, 1.35, 1.2);
          dq([at(-0.84, 0, 1.02), at(-0.84, 0, 0.93), at(-0.84, 1.95, 0.93), at(-0.84, 1.95, 1.02)], [u[0], 0, u[1]], 0.55, 1); dq([at(0.84, 0, 0.93), at(0.84, 0, 1.02), at(0.84, 1.95, 1.02), at(0.84, 1.95, 0.93)], [-u[0], 0, -u[1]], 0.55, 1);
          for (const x of [-0.91, 0.91]) for (const y of [0.07, 1.89]) { const r = 0.017; g.tri4([at(x - r, y - r, 1.023), at(x + r, y - r, 1.023), at(x + r, y + r, 1.023), at(x - r, y + r, 1.023)], [n[0], 0, n[1]], [[0, 0], [0.004, 0], [0.004, 0.004], [0, 0.004]], [0.05, 0.045, 0.04]); }   // 못
          q(-1.0, 1.0, 1.95, 2.0, 1.0, 1.05, true, si + 61); }
      });
      const N = 5; for (let i = 0; i < (LOW ? 1 : N); i++) { const z0 = LOW ? -1.02 : -1.0 + i * 0.4 + 0.012, z1 = LOW ? 1.02 : z0 + 0.376, X = LOW ? 1.02 : 1.0, uu = LOW ? 0 : (i * 2 + 1) * gy + 0.012, du = LOW ? 5 * gy : gy - 0.03, k = LOW ? 0.95 : 0.9 + 0.22 * ((i * 0.618) % 1);
        g.tri4([[-X, 2, z1], [X, 2, z1], [X, 2, z0], [-X, 2, z0]], [0, 1, 0], [[uu, 0.1 * i], [uu, 0.1 * i + 0.56], [uu + du, 0.1 * i + 0.56], [uu + du, 0.1 * i]], pl(k, 2)); }   // 뚜껑 널
      if (!LOW) g.tri4([[-0.98, 1.96, 0.98], [0.98, 1.96, 0.98], [0.98, 1.96, -0.98], [-0.98, 1.96, -0.98]], [0, 1, 0], [[0, 0], [0.05, 0], [0.05, 0.05], [0, 0.05]], [0.05, 0.04, 0.03]); });
    out.pallet = mk(g => { for (const lz of [-0.42, 0, 0.42]) box(g, 0, 0.05, lz, 0.6, 0.05, 0.06, 0, 0.8, hex("#c8b090"), {}); for (let k = -4; k <= 4; k++) box(g, k * 0.135, 0.125, 0, 0.055, 0.025, 0.5, 0, 0.8, hex("#d8c0a0"), {}); });
    // 12/24 '무늬 없는 잿빛 상자': 같은 크기(폭 1.1 · 깊이 0.9 · 높이 1 → 짐 높이로 늘임) 안에 배부른 포대 석 줄. 속 상자는 틈으로만 보임(가림·총알 상자 그대로)
    out.load = mk(g => { box(g, 0, 0.48, 0, 0.5, 0.48, 0.4, 0, 1, hex("#8c8576"), { skip: "-y" });
      const NY = 3, nu = LOW ? 4 : 7, nv = LOW ? 3 : 5; for (let y = 0; y < NY; y++) for (let k = 0; k < 2; k++) { const al = y % 2, sx = al ? 0.55 : 0.275, sz = al ? 0.225 : 0.45, cx = al ? 0 : (k ? 0.275 : -0.275), cz = al ? (k ? 0.225 : -0.225) : 0, cy = (y + 0.5) / NY, sy = 0.5 / NY * 1.06, t = 0.9 + 0.14 * hash(y * 3 + k * 7), C0 = [1.45 * t, 1.42 * t, 1.3 * t];
        const L = al ? 0 : 1, sg = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e), P = (a, b) => { const ca = Math.cos(b), x = sg(Math.cos(a) * 1, 0.42) * Math.pow(Math.max(0, ca), 0.3), z = sg(Math.sin(a) * 1, 0.42) * Math.pow(Math.max(0, ca), 0.3), yy = sg(Math.sin(b), 0.75) * (1 - 0.16 * Math.pow(Math.abs(L ? z : x), 4)); return [cx + sx * x * 0.995, Math.max(0, cy + sy * yy + 0.012 * Math.sin(x * 9 + z * 7 + y)), cz + sz * z * 0.995]; };
        const v0 = g.v; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu * 2; i++) { const a = i / (nu * 2) * Math.PI * 2, b = (j / nv - 0.5) * Math.PI, p = P(a, b), n = norm([(p[0] - cx) / sx / sx, (p[1] - cy) / sy / sy * 0.12, (p[2] - cz) / sz / sz]), lc = L ? (p[2] - cz) / sz : (p[0] - cx) / sx, band = Math.abs(Math.abs(lc) - 0.72) < 0.1 ? [0.58, 0.68, 0.78] : [1, 1, 1], sh = 0.62 + 0.38 * Math.min(1, Math.max(0, (p[1] - cy) / sy * 0.5 + 0.75)); g.p.push(...p); g.n.push(...n); g.u.push(p[0] + p[2] * 0.3, p[1] * 0.6 + p[2]); g.c.push(C0[0] * band[0] * sh, C0[1] * band[1] * sh, C0[2] * band[2] * sh); g.v++; }
        const w = nu * 2 + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu * 2; i++) { const a = v0 + j * w + i; g.i.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } } });
    out.barrel = mk(g => { cyl(g, 0, 0, 0, 0.3, 0.9, 14, WHITE, 1); cyl(g, 0, 0.28, 0, 0.312, 0.04, 14, hex("#dddddd"), 1, { open: true }); cyl(g, 0, 0.6, 0, 0.312, 0.04, 14, hex("#dddddd"), 1, { open: true }); });
    out.jersey = mk(g => {   // 콘크리트 방벽: 아래 넓고 위 좁은 단면을 길게 밀어 냄
      const pr = [[0.3, 0], [0.3, 0.08], [0.2, 0.3], [0.09, 0.8], [0, 0.84], [-0.09, 0.8], [-0.2, 0.3], [-0.3, 0.08], [-0.3, 0]], hx = 1.5;
      for (let i = 0; i < pr.length - 1; i++) { const [z0, y0] = pr[i], [z1, y1] = pr[i + 1], top = Math.min(y0, y1) >= 0.79; face(g, [[hx, y0, z0], [hx, y1, z1], [-hx, y1, z1], [-hx, y0, z0]], TILE.concrete, top ? hex("#e8b830") : WHITE, { ao: 0 }); }   // r1: 윗머리 노란 칠(가까이서도 무엇인지 읽힘)
      for (const sz of [-1, 1]) for (let k = -2; k <= 2; k++) { const x0 = k * 0.55 - 0.12, x1 = x0 + 0.22, z0 = sz * 0.205, z1 = sz * 0.125, ya = 0.33, yb = 0.75; face(g, sz > 0 ? [[x0, ya, z0 + 0.004], [x1, ya, z0 + 0.004], [x1 + 0.18, yb, z1 + 0.004], [x0 + 0.18, yb, z1 + 0.004]] : [[x1, ya, z0 - 0.004], [x0, ya, z0 - 0.004], [x0 + 0.18, yb, z1 - 0.004], [x1 + 0.18, yb, z1 - 0.004]], 1, hex("#2a2a28"), { unit: [1, 1] }); }   // 비스듬한 검은 띠
      for (const sx of [1, -1]) for (let i = 1; i < pr.length - 2; i++) { const a = pr[0], q = pr[i], r = pr[i + 1]; const P = sx > 0 ? [[hx, a[1], a[0]], [hx, r[1], r[0]], [hx, q[1], q[0]]] : [[-hx, a[1], a[0]], [-hx, q[1], q[0]], [-hx, r[1], r[0]]]; const n = norm(cross(sub(P[1], P[0]), sub(P[2], P[0]))), v = g.v; for (const pp of P) { g.p.push(...pp); g.n.push(...n); g.u.push(pp[2], pp[1]); g.c.push(1, 1, 1); } g.i.push(v, v + 1, v + 2); g.v += 3; }
      for (const k of [-0.75, 0.75]) box(g, k, 0.45, 0, 0.3, 0.06, 0.19, 0, 1, hex("#e0e0dc"), {});
    });
    // 트럭·승합차 모양은 12/23 부터 구운 모델(models/island/truck.glb). vehGeos 는 모델을 못 받았을 때만 씀
    // 12/17 BK '광장 소품 실사': 좌판 = 판자 상판 + 앞 가림 천 + 쇠 기둥·도리 + 상판 위 플라스틱 바구니(빨강·파랑)에 담은 물건(잎 재질 덩어리 stallGoods)
    out.stall = mk(g => { box(g, 0, 0.86, 0, 1.4, 0.04, 0.6, 0, 1, WHITE, {}); box(g, 0, 0.83, 0, 1.43, 0.012, 0.63, 0, 1, hex("#6a5a48"), { skip: "+y" });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, sx * 1.32, 1.15, sz * 0.52, 0.03, 1.15, 0.03, 0, 1, hex("#7a7a74"), { skip: "-y" });
      for (const sz of [-1, 1]) box(g, 0, 2.08, sz * 0.52, 1.34, 0.025, 0.025, 0, 1, hex("#6a6a64"), {});   // 위 도리
      box(g, 0, 0.45, 0, 1.36, 0.4, 0.56, 0, 1, hex("#9a8a70"), { skip: "-y" });
      for (const sz of [-1, 1]) box(g, 0, 0.47, sz * 0.575, 1.37, 0.36, 0.012, 0, 1, hex(sz > 0 ? "#2f5f8a" : "#8a3a2a"), { skip: "-y" }); });   // 앞·뒤 가림 천
    out.stallGoods = mk(g => {   // 바구니(8각 통) + 물건 더미(눌린 20면체) — 귤·배추·양파·마늘·고추·조개
      const ico = new THREE.IcosahedronGeometry(1, 0), IP = ico.attributes.position, OP = new THREE.OctahedronGeometry(1, 0).attributes.position /* 7차: 폰 색 덩이는 8면체 */, GD = [["#c08a50", "#8f5c50"], ["#809460", "#5a7284"], ["#b29568", "#8d8a80"], ["#d8d2c4", "#5a7284"], ["#93493c", "#8f5c50"], ["#8a7a6a", "#5d6a62"]];
      for (let k = 0; k < 6; k++) { const x = -1.08 + k * 0.43, z = (k % 2 ? 0.16 : -0.12), [gc, bc] = GD[k];
        cyl(g, x, 0.9, z, 0.19, 0.13, 8, hex(bc), 1, { open: true }); cyl(g, x, 0.9, z, 0.17, 0.005, 8, hex(bc, 0.6), 1);
        for (let m = LOW ? 3 : 0; m < 3; m++) { const ox = x + (m - 1) * 0.08, oz = z + (m % 2 ? 0.05 : -0.04), r = 0.11 + (m % 2) * 0.02, v0 = g.v, c0 = hex(gc);
          for (let i = 0; i < IP.count; i++) { const px = IP.getX(i), py = IP.getY(i), pz = IP.getZ(i); g.p.push(ox + px * r, 1.0 + py * r * 0.6 + 0.02 * m, oz + pz * r); g.n.push(px, py, pz); g.u.push(0, 0); const sh = 0.75 + 0.25 * (py + 1) / 2; g.c.push(c0[0] * sh, c0[1] * sh, c0[2] * sh); }
          for (let i = 0; i < IP.count; i++) g.i.push(v0 + i); g.v += IP.count; }
        // 5차: 다라이 안 색 다른 작은 덩이(고추·굵은소금·건어물) 2~3개
        for (let m = 0; m < (LOW ? 2 : 3); m++) { const SP = LOW ? OP : IP; const r = (0.045 + 0.015 * ((k + m) % 2)) * (LOW ? 1.8 : 1), ox = x + (m - 1) * 0.09 + 0.02, oz = z + (m % 2 ? -0.07 : 0.08), v0 = g.v, c0 = hex(["#93463a", "#e4e0d8", "#a0865f", "#a45a46", "#d2ccbe", "#7a6248"][(k * 2 + m) % 6]);
          for (let i = 0; i < SP.count; i++) { const px = SP.getX(i), py = SP.getY(i), pz = SP.getZ(i); g.p.push(ox + px * r * (m === 2 ? 1.6 : 1), 1.07 + 0.012 * m + py * r * 0.55, oz + pz * r); g.n.push(px, py, pz); g.u.push(0, 0); const sh = 0.75 + 0.25 * (py + 1) / 2; g.c.push(c0[0] * sh, c0[1] * sh, c0[2] * sh); }
          for (let i = 0; i < SP.count; i++) g.i.push(v0 + i); g.v += SP.count; } }
      // 12/24 좌판에 매단 살림(기둥·도리에 붙음, 시야를 안 가리게 작게): 엮은 마늘 두 줄 · 알전구 셋
      if (!LOW) { const dot = (x, y, z, r, sy, c0) => { const v0 = g.v; for (let i = 0; i < OP.count; i++) { const px = OP.getX(i), py = OP.getY(i), pz = OP.getZ(i); g.p.push(x + px * r, y + py * r * sy, z + pz * r); g.n.push(px, py, pz); g.u.push(0, 0); const sh = 0.7 + 0.3 * (py + 1) / 2; g.c.push(c0[0] * sh, c0[1] * sh, c0[2] * sh); } for (let i = 0; i < OP.count; i++) g.i.push(v0 + i); g.v += OP.count; };
        for (const [sx, sz] of [[-1, 1], [1, -1]]) for (let k = 0; k < 9; k++) dot(sx * 1.32 + (k % 3 - 1) * 0.03, 1.86 - k * 0.055, sz * 0.55 + (k % 2 ? 0.02 : -0.005) * sz, 0.036, 0.9, hex(k % 4 === 3 ? "#b39a84" : "#d2c4b0"));
        for (const x of [-0.8, 0, 0.8]) { box(g, x, 2.0, 0.52, 0.006, 0.06, 0.006, 0, 1, hex("#2a2826"), { skip: "-y+y" }); dot(x, 1.92, 0.52, 0.032, 1.2, hex("#f0e2bc", 1.3)); } }
      if (!LOW) for (const sx of [-1, 1]) { const x = sx * 0.95; cyl(g, x, 0.02, 0.05, 0.24, 0.42, 8, hex("#efece4"), 1); cyl(g, x, 0.44, 0.05, 0.17, 0.08, 8, hex("#e2ddd0"), 1); }   // 상판 밑 소금 자루 둘(가림 천 안)
      ico.dispose(); });
    // 12/23: 판판한 지붕 → 기둥 사이가 처지고 끝이 물결치는 천(앞뒤 비탈 + 늘어뜨린 끝단)
    out.canopy = mk(g => { const y = 2.3, NX = LOW ? 6 : 12, NZ = LOW ? 2 : 4;
      const P = (u, v, sz) => { const x = -1.55 + 3.1 * u, sag = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.1)); return [x, y + 0.15 - 0.4 * v - 0.075 * sag - 0.012 * Math.sin(u * 22) * v, sz * 0.85 * v]; };
      const grid = (fn, nu, nv, uv, flip) => { const v0 = g.v, e = 1e-3; for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) { const u = a / nu, v = b / nv, p = fn(u, v), q = fn(u + e, v), r = fn(u, v + e), ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], bx = r[0] - p[0], by2 = r[1] - p[1], bz = r[2] - p[2]; let nx = ay * bz - az * by2, ny = az * bx - ax * bz, nz = ax * by2 - ay * bx; const L = (flip ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1); g.p.push(p[0], p[1], p[2]); g.n.push(nx * L, ny * L, nz * L); const w = uv(u, v); g.u.push(w[0], w[1]); g.c.push(1, 1, 1); g.v++; }
        for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { const i0 = v0 + b * (nu + 1) + a, i1 = i0 + 1, i2 = i0 + nu + 1, i3 = i2 + 1; if (flip) g.i.push(i0, i2, i1, i1, i2, i3); else g.i.push(i0, i1, i2, i1, i3, i2); } };
      for (const sz of [-1, 1]) { grid((u, v) => P(u, v, sz), NX, NZ, (u, v) => [u * 1.5, 1 - v * 0.9], sz > 0);
        grid((u, v) => { const p = P(u, 1, sz); return [p[0], p[1] - v * (0.2 + 0.03 * Math.cos(u * 37.7)), p[2] + sz * (0.02 * v + 0.016 * Math.sin(u * 25) * v)]; }, NX * 2, 1, (u, v) => [u * 1.5, 0.2 - v * 0.19], sz > 0); } });
    // 12/17: 광장 나무 살 의자(주물 옆틀 + 앉는 살 넷 + 등 살 셋). 앞 = +z, 폭 1.7m
    out.benchW = mk(g => { for (const z of [0.17, 0.06, -0.05, -0.16]) box(g, 0, 0.455, z, 0.85, 0.018, 0.048, 0, TILE.planks, hex("#c08a5a"), {});
      for (let k = 0; k < 3; k++) box(g, 0, 0.56 + k * 0.105, -0.235 - k * 0.012, 0.85, 0.052, 0.014, 0, TILE.planks, hex(k % 2 ? "#a87448" : "#b07c50"), {}); });
    out.benchF = mk(g => { const C = hex("#2c3430"); for (const sx of [-0.74, 0.74]) { box(g, sx, 0.21, 0.19, 0.03, 0.21, 0.03, 0, 1, C, { skip: "-y" }); box(g, sx, 0.42, 0.0, 0.03, 0.025, 0.24, 0, 1, C, {});
        if (LOW) box(g, sx, 0.42, -0.22, 0.03, 0.42, 0.03, 0, 1, C, { skip: "-y" }); else for (let k = 0; k < 6; k++) box(g, sx, 0.07 + k * 0.14, -0.2 - k * 0.008, 0.03, 0.07, 0.03, 0, 1, C, {});   // 뒤 다리 ~ 등받이 기둥(살짝 뒤로)
        box(g, sx, 0.63, 0.02, 0.035, 0.018, 0.22, 0, 1, C, {}); box(g, sx, 0.54, 0.2, 0.025, 0.09, 0.025, 0, 1, C, {}); } });   // 팔걸이
    out.pole = mk(g => { cyl(g, 0, -0.2, 0, 0.16, 9.2, 10, WHITE, TILE.concrete); box(g, 0, 8.4, 0, 1.1, 0.06, 0.07, 0, 1, hex("#5a5a56"), {}); for (const x of [-0.9, -0.3, 0.3, 0.9]) cyl(g, x, 8.46, 0, 0.05, 0.16, 6, hex("#dcdcd4"), 1); box(g, 0.2, 6.6, 0.2, 0.16, 0.25, 0.16, 0, 1, hex("#6a6e70"), {}); });
    // 12/17: 가로등 = 받침(0.5m) + 두 단 기둥(가늘어짐) + 꼭대기 모자 + 팔(버팀 살) + 납작 등갓(아래 빛은 glow 묶음)
    out.lamp = mk(g => { const C = hex("#56605e"), D = hex("#3e4644"); cyl(g, 0, -0.2, 0, 0.15, 0.7, 10, D, 1); cyl(g, 0, 0.5, 0, 0.17, 0.05, 10, D, 1); cyl(g, 0, 0.5, 0, 0.095, 2.0, 10, C, 1, { open: true }); cyl(g, 0, 2.5, 0, 0.075, 1.75, 10, C, 1, { open: true }); cyl(g, 0, 4.25, 0, 0.1, 0.06, 10, D, 1);
      box(g, 0.6, 4.12, 0, 0.62, 0.035, 0.035, 0, 1, C, {});    // 팔
      { const a = [0.06, 3.62], b = [0.62, 4.1], t = 0.024, L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, P = (e, sy, z) => [e[0] + nx * t * sy, e[1] + ny * t * sy, z], U = [[0, 0], [1, 0], [1, 1], [0, 1]];   // 비스듬한 버팀(12/24: 네모 다섯이 점선처럼 끊겨 보이던 것 → 이어진 쇠막대 하나)
        g.tri4([P(a, -1, t), P(b, -1, t), P(b, 1, t), P(a, 1, t)], [0, 0, 1], U, C); g.tri4([P(b, -1, -t), P(a, -1, -t), P(a, 1, -t), P(b, 1, -t)], [0, 0, -1], U, C); g.tri4([P(a, 1, t), P(b, 1, t), P(b, 1, -t), P(a, 1, -t)], [nx, ny, 0], U, C); g.tri4([P(a, -1, -t), P(b, -1, -t), P(b, -1, t), P(a, -1, t)], [-nx, -ny, 0], U, C); }
      box(g, 1.12, 4.1, 0, 0.3, 0.05, 0.17, 0, 1, hex("#6a7270"), {}); box(g, 1.12, 4.035, 0, 0.27, 0.02, 0.14, 0, 1, hex("#e8e4d8"), { skip: "+y" }); box(g, 1.12, 4.17, 0, 0.22, 0.025, 0.12, 0, 1, D, { skip: "-y" }); });
    out.container = mk(g => {
      box(g, 0, 1.3, 0, 1.22, 1.3, 3.05, 0, 2.0, WHITE, { skip: "-y" });
      for (const sz of [-1, 1]) for (const sx of [-1, 1]) box(g, sx * 1.2, 1.3, sz * 3.03, 0.07, 1.3, 0.07, 0, 1, hex("#a8a8a4"), {});   // 모서리 기둥
      for (const sz of [-1, 1]) for (const y of [0.06, 2.54]) box(g, 0, y, sz * 3.03, 1.22, 0.06, 0.06, 0, 1, hex("#9a9a96"), {});   // 끝 테
      for (const sx of [-0.62, -0.22, 0.22, 0.62]) { box(g, sx, 1.3, 3.1, 0.045, 1.2, 0.045, 0, 1, hex("#6e6e6a"), {}); for (const y of [0.35, 2.25]) box(g, sx, y, 3.14, 0.07, 0.06, 0.03, 0, 1, hex("#5a5a56"), {}); box(g, sx + 0.1, 1.2, 3.14, 0.11, 0.025, 0.025, 0, 1, hex("#7a7a76"), {}); }   // 잠금 막대(굵게) + 손잡이
      box(g, 0, 1.3, 3.06, 0.008, 1.26, 0.01, 0, 1, hex("#3a3a38"), {});   // 문 가운데 틈
      const c = g.c, P = g.p; for (let i = 0; i < c.length; i += 3) { const y = P[i + 1], k = Math.min(1, Math.max(0, y / 1.1)); c[i] *= 0.66 + 0.34 * k; c[i + 1] *= 0.52 + 0.48 * k; c[i + 2] *= 0.42 + 0.58 * k; }   // 녹 번짐(아래가 갈색으로 어둡게)
    });
    out.bin = mk(g => { cyl(g, 0, 0, 0, 0.33, 1.05, 12, WHITE, 1); cyl(g, 0, 1.05, 0, 0.36, 0.08, 12, hex("#cfcfcf"), 1); });
    out.acu = mk(g => { // 12/23 '길가의 무늬 없는 흰 상자': 바랜 철판 + 덮개 턱 + 받침 발 + 뒤·옆 바람 구멍 줄 + 배관
      const sh = q => { const k = 0.70 + 0.30 * Math.min(1, q[1] / 0.5); return [k * 0.98, k * 0.96, k * 0.90]; }, DK = hex("#3c4144"), MD = hex("#8d9290");
      box(g, 0, 0.40, 0, 0.42, 0.33, 0.17, 0, 1, WHITE, { skip: "-y", vc: sh }); box(g, 0, 0.74, 0, 0.435, 0.018, 0.185, 0, 1, hex("#c4c6be"), {});
      for (const x of [-0.3, 0.3]) box(g, x, 0.035, 0, 0.05, 0.035, 0.2, 0, 1, DK, { skip: "-y" });
      box(g, -0.08, 0.41, 0.172, 0.28, 0.28, 0.005, 0, 1, DK, { skip: "-z" }); for (let k = 0; k < 5; k++) box(g, -0.08, 0.21 + k * 0.1, 0.18, 0.28, 0.008, 0.006, 0, 1, MD, { skip: "-z" }); box(g, 0.31, 0.41, 0.172, 0.004, 0.30, 0.004, 0, 1, DK, { skip: "-z" });
      for (let k = 0; k < 6; k++) { box(g, 0, 0.17 + k * 0.09, -0.172, 0.37, 0.022, 0.004, 0, 1, DK, { skip: "+z" }); if (k > 1) box(g, 0.422, 0.17 + k * 0.09, 0, 0.004, 0.018, 0.13, 0, 1, DK, { skip: "-x" }); }
      box(g, 0.36, 0.2, -0.2, 0.03, 0.2, 0.03, 0, 1, hex("#b8b09c"), {}); });
    out.moto = mk(g => { box(g, 0, 0.7, 0, 0.16, 0.2, 0.7, 0, 1, WHITE, {}); box(g, 0, 0.92, 0.25, 0.14, 0.06, 0.32, 0, 1, hex("#1f1f1f"), {}); for (const z of [-0.62, 0.62]) box(g, 0, 0.3, z, 0.05, 0.3, 0.3, 0, 1, hex("#202224"), {}); box(g, 0, 1.05, -0.62, 0.32, 0.02, 0.02, 0, 1, hex("#3a3a3a"), {}); box(g, 0, 0.85, -0.66, 0.03, 0.2, 0.03, 0, 1, hex("#3a3a3a"), {}); });
    out.planter = mk(g => box(g, 0, 0.35, 0, 1.1, 0.35, 0.45, 0, TILE.concrete, WHITE, { skip: "-y" }));
    out.shrub = mk(g => { const ico = new THREE.IcosahedronGeometry(0.5, 1); const p = ico.attributes.position, n = ico.attributes.normal; for (const ox of [-0.55, 0, 0.55]) { for (let i = 0; i < p.count; i += 3) { const v = g.v; for (let k = 0; k < 3; k++) { const j = i + k, jit = 1 + 0.15 * Math.sin(p.getX(j) * 17 + p.getY(j) * 11 + ox * 5); g.p.push(ox + p.getX(j) * jit * 0.9, 0.95 + p.getY(j) * 0.55, p.getZ(j) * 0.7); g.n.push(n.getX(j), n.getY(j), n.getZ(j)); g.u.push(0, 0); const t = 0.75 + 0.25 * Math.sin(j * 1.7 + ox); g.c.push(0.22 * t, 0.42 * t, 0.16 * t); } g.i.push(v, v + 1, v + 2); g.v += 3; } } });
    out.hedgeCore = mk(g => box(g, 0, 0.5, 0, 1, 0.5, 1, 0, 1, hex("#34502a"), { skip: "-y" }));   // 5차: 잎 카드 틈으로 보이는 속(어두운 회양목 빛)
    out.bollard = mk(g => { cyl(g, 0, 0, 0, 0.22, 0.55, 10, hex("#2c2e30"), 1); cyl(g, 0, 0.55, 0, 0.3, 0.08, 10, hex("#e8b830"), 1); });   // r2: 노란 머리(둑 끝 줄이 읽히게)
    out.creel = mk(g => {   // r2 통발 더미: 쇠테 상자(그물 면) 2×2 + 위 하나 + 감긴 밧줄
      const cell = (x, y, z, col) => { box(g, x, y + 0.19, z, 0.34, 0.19, 0.26, 0, 1, hex(col, 0.85), { unit: [1, 1] }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, x + sx * 0.34, y + 0.19, z + sz * 0.26, 0.015, 0.2, 0.015, 0, 1, hex("#2a2c2e"), {}); for (const yy of [0.01, 0.37]) box(g, x, y + yy, z, 0.35, 0.012, 0.27, 0, 1, hex("#2a2c2e"), {}); };
      cell(-0.37, 0, -0.27, "#2f6fa8"); cell(0.37, 0, -0.27, "#e07a2a"); cell(-0.37, 0, 0.27, "#e07a2a"); cell(0.37, 0, 0.27, "#3c8a52"); cell(0.05, 0.4, 0, "#2f6fa8");
      cyl(g, 0.5, 0.4, 0.3, 0.2, 0.08, 10, hex("#c8b070"), 1); });
    out.dinghy = mk(g => {   // r2 뭍에 올린 작은 배(받침목 위, 0.8배 크기 · 돛대·선실 없음)
      const pr = [[0.02, -0.75], [0.5, -0.68], [0.85, -0.45], [1.05, -0.12], [1.15, 0.2], [1.18, 0.24]].map(([r, y]) => new THREE.Vector2(r * 0.8, (y + 0.75) * 0.8 + 0.3));
      const lt = new THREE.LatheGeometry(pr, 14); lt.scale(1, 1, 2.6); lt.computeVertexNormals();
      const P = lt.attributes.position, N = lt.attributes.normal, UV = lt.attributes.uv, ix = lt.index, v0 = g.v;
      for (let i = 0; i < P.count; i++) { const y = P.getY(i); g.p.push(P.getX(i), y, P.getZ(i)); g.n.push(N.getX(i), N.getY(i), N.getZ(i)); g.u.push(UV.getX(i), UV.getY(i)); g.c.push(...(y < 0.55 ? [0.2, 0.2, 0.21] : y > 1.05 ? [0.86, 0.86, 0.83] : [1, 1, 1])); }
      for (let i = 0; i < ix.count; i += 3) g.i.push(v0 + ix.getX(i), v0 + ix.getX(i + 1), v0 + ix.getX(i + 2)); g.v += P.count;
      box(g, 0, 1.08, 0, 0.86, 0.01, 2.0, 0, 1, hex("#9a7a58"), { skip: "-y" }); for (const z of [-1.1, 0.2, 1.3]) box(g, 0, 1.12, z, 0.78, 0.05, 0.07, 0, 1, hex("#7a5a3a"), {});
      for (const z of [-1.2, 1.2]) box(g, 0, 0.16, z, 0.7, 0.16, 0.12, 0, 1, hex("#6a5038"), { skip: "-y" });   // 받침목
      box(g, 0.3, 1.25, -1.4, 0.22, 0.14, 0.22, 0, 1, hex("#e07a2a"), {}); });
    out.tire = mk(g => { const t = new THREE.TorusGeometry(0.42, 0.14, 6, 12); const p = t.attributes.position, n = t.attributes.normal, ix = t.index; const v0 = g.v; for (let i = 0; i < p.count; i++) { g.p.push(p.getX(i), p.getY(i), p.getZ(i)); g.n.push(n.getX(i), n.getY(i), n.getZ(i)); g.u.push(0, 0); g.c.push(0.12, 0.12, 0.13); } for (let i = 0; i < ix.count; i++) g.i.push(v0 + ix.getX(i)); g.v += p.count; });
    out.boat = mk(g => {   // 작은 고깃배(물 위 그림만). r1: 배 몸통 = 회전체(Lathe)를 길게 늘인 모양
      { const pr = [[0.02, -0.75], [0.5, -0.68], [0.85, -0.45], [1.05, -0.12], [1.15, 0.2], [1.18, 0.24]].map(([r, y]) => new THREE.Vector2(r, y));
        const lt = new THREE.LatheGeometry(pr, 16); lt.scale(1, 1, 3.0); lt.computeVertexNormals();
        const P = lt.attributes.position, N = lt.attributes.normal, UV = lt.attributes.uv, ix = lt.index, v0 = g.v;
        for (let i = 0; i < P.count; i++) { const y = P.getY(i); g.p.push(P.getX(i), y, P.getZ(i)); g.n.push(N.getX(i), N.getY(i), N.getZ(i)); g.u.push(UV.getX(i), UV.getY(i)); g.c.push(...(y < -0.35 ? [0.16, 0.17, 0.18] : y > 0.12 ? [0.85, 0.85, 0.82] : [1, 1, 1])); }
        for (let i = 0; i < ix.count; i += 3) g.i.push(v0 + ix.getX(i), v0 + ix.getX(i + 1), v0 + ix.getX(i + 2)); g.v += P.count; }
      box(g, 0, 0.21, -3.55, 0.7, 0.05, 0.25, 0, 1, WHITE, {});
      box(g, 0, 0.215, 0.2, 1.08, 0.01, 3.1, 0, 1, hex("#9a7a58"), { skip: "-y" });
      for (const z of [-1.6, -0.6, 2.2]) box(g, 0, 0.28, z, 0.95, 0.06, 0.08, 0, 1, hex("#7a5a3a"), {});   // 가로대
      cyl(g, 0, 0.3, 2.1, 0.06, 5.6, 6, hex("#d8d4c8"), 1); box(g, 0, 4.6, 2.1, 0.9, 0.03, 0.03, 0, 1, hex("#5a5a56"), {}); box(g, 0, 1.9, 1.1, 0.03, 0.03, 1.0, 0, 1, hex("#5a5a56"), {}); box(g, 0.35, 0.42, -2.0, 0.3, 0.18, 0.3, 0, 1, hex("#e07a2a"), {});   // r3: 긴 돛대(5.6m)·가로대·붐 = 바다 쪽 윤곽 · 그물 통
      for (const y of [0.8, 1.0]) box(g, 0, y, 1.2, 0.62, 0.012, 0.72, 0, 1, hex("#c83a2e"), { skip: "-y" });   // 선실 위 빨간 띠
      box(g, 0, 0.8, 1.2, 0.6, 0.6, 0.7, 0, 1, hex("#f2f2ee"), { skip: "-y" }); box(g, 0, 1.1, 0.48, 0.5, 0.22, 0.01, 0, 1, hex("#2a3a44"), {});
      box(g, 0, 0.05, 3.41, 1.2, 0.08, 0.02, 0, 1, hex("#3a6a9a"), {});
    });
    out.crane = mk(g => {   // 먼 항만 크레인 윤곽(바다 건너, 안개 속)
      const C = hex("#4a5660"), Y = hex("#b0743a");
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, sx * 6, 15, sz * 5, 0.5, 15, 0.5, 0, 1, C, { skip: "-y" });
      for (const sz of [-1, 1]) box(g, 0, 29.5, sz * 5, 6.5, 0.6, 0.45, 0, 1, C, {});
      for (const sx of [-1, 1]) box(g, sx * 6, 12, 0, 0.35, 0.35, 5, 0, 1, C, {});
      box(g, 0, 31, -6, 1.2, 0.9, 30, 0, 1, Y, {}); box(g, 0, 37, 0, 0.6, 6, 0.6, 0, 1, C, {});
      box(g, 0, 28.6, -14, 1.4, 1.0, 1.4, 0, 1, hex("#d8d4cc"), {});
    });
    // r3(비평 '초록 덩어리'): 그물 더미 = 매끈한 잡음 주름 모양(shape) 하나로 더미와 그물코 선(전깃줄 묶음에 함께 그림)을 같이 만듦
    const netShape = (x, y, z) => { const fold = 0.5 + 0.5 * Math.sin(x * 7.3 + z * 4.1 + Math.sin(z * 5.2) * 1.5), lump = 0.7 + 0.45 * (0.5 + 0.5 * Math.sin(x * 4.1 + 1.3) * Math.sin(z * 3.7 + y * 2.3)), lobe = 1 + 0.18 * Math.sin(Math.atan2(z, x) * 3 + 0.7); const yy = Math.max(-0.05, y) * 0.5 * lump + fold * 0.07; const sp = (y < 0.15 ? 1.25 : 1) * lobe; return [x * 1.05 * sp, Math.max(0.01, yy + 0.05), z * 0.75 * sp]; };
    out.netLines = [];   // 마름모 그물코: 방위각 ± 고도 같은 줄 두 갈래(겉면에서 2cm 띄움)
    { const S = (u, v) => { const ce = Math.cos(v), q = netShape(ce * Math.cos(u), Math.sin(v), ce * Math.sin(u)); return [q[0] * 1.02, q[1] + 0.02, q[2] * 1.02]; };
      for (const sg of [1, -1]) for (let k = 0; k < 28; k++) { let pr = null; for (let s2 = 0; s2 <= 14; s2++) { const v = -0.1 + s2 * 0.1, u = k * Math.PI * 2 / 28 + sg * v * 1.6, q = S(u, Math.min(1.45, v)); if (pr) out.netLines.push(pr, q); pr = q; } } }
    out.net = mk(g => {
      const ico = new THREE.IcosahedronGeometry(1, 3), IP = ico.attributes.position, key = new Map(), V = [], F = [];
      for (let i = 0; i < IP.count; i++) { const q = [IP.getX(i), IP.getY(i), IP.getZ(i)], k = q.map(v => Math.round(v * 1e4)).join(","); let j = key.get(k); if (j == null) { j = V.length; key.set(k, j); V.push(q); } F.push(j); }
      ico.dispose();
      const hs = (a, b, c) => { const q = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return q - Math.floor(q); };
      const P = V.map(([x, y, z]) => netShape(x, y, z));
      const N = P.map(() => [0, 0, 0]); for (let t = 0; t < F.length; t += 3) { const a = P[F[t]], b = P[F[t + 1]], c = P[F[t + 2]], n = cross(sub(b, a), sub(c, a)); for (const j of [F[t], F[t + 1], F[t + 2]]) { N[j][0] += n[0]; N[j][1] += n[1]; N[j][2] += n[2]; } }
      const v0 = g.v; P.forEach((q, j) => { const n = norm(N[j]), m = 0.45 + 0.55 * hs(q[0] * 9, q[1] * 9, q[2] * 9), ao = 0.45 + 0.55 * Math.min(1, q[1] / 0.4), bl = 0.5 + 0.5 * Math.sin(q[0] * 2.3 + q[2] * 3.1); g.p.push(...q); g.n.push(...n); g.u.push(0, 0); g.c.push((0.07 + 0.03 * bl) * m * ao, (0.17 + 0.02 * bl) * m * ao, (0.12 + 0.1 * bl) * m * ao); });   // 초록·청록 섞인 얼룩 + 바닥 쪽 어둡게
      for (let t = 0; t < F.length; t += 3) g.i.push(v0 + F[t], v0 + F[t + 1], v0 + F[t + 2]); g.v += P.length;
      for (let k = 0; k < 7; k++) { const a = -0.9 + k * 0.3, y = 0.06 + 0.3 * Math.max(0, 1 - Math.abs(a) / 1.1); cyl(g, a, y, 0.18 * Math.sin(k * 1.7), 0.075, 0.1, 8, hex(k % 2 ? "#f2f0ea" : "#d8402e"), 1); }   // 뜸 줄(더미 위를 가로지름)
      const t = new THREE.TorusGeometry(0.28, 0.06, 5, 14), TP = t.attributes.position, TN = t.attributes.normal, tv = g.v;   // 감긴 밧줄(더미 옆)
      for (let i = 0; i < TP.count; i++) { g.p.push(TP.getX(i) + 1.15, TP.getZ(i) * 0.6 + 0.08, TP.getY(i) + 0.35); g.n.push(TN.getX(i), TN.getZ(i), TN.getY(i)); g.u.push(0, 0); g.c.push(...hex("#c8b070")); }
      for (let i = 0; i < t.index.count; i += 3) g.i.push(tv + t.index.getX(i), tv + t.index.getX(i + 2), tv + t.index.getX(i + 1)); g.v += TP.count; t.dispose();
    });
    return out;
  }
  // r1 방 살림(단위 크기: 폭 x -0.5~0.5 · 높이 0~1 · 깊이 z -0.5~0.5, 앞 = +z). InstancedMesh 로 마을 전체 한 번씩 그림
  // r2: 종류마다 [재질, 모양] 여러 벌. 집마다 크기·방향·색을 입혀 방 안 덩어리(재질별)에 구워 넣음(bakeFurn) → 따로 그리기 호출 없음
  const FURN_I = {
    fridge: [["metal", g => { box(g, 0, 0.5, 0, 0.5, 0.5, 0.5, 0, 1, WHITE, { skip: "-y", unit: [1, 1] }); box(g, 0, 0.68, 0.505, 0.48, 0.006, 0.006, 0, 1, hex("#6a6e70"), {}); for (const y of [0.45, 0.85]) box(g, 0.38, y, 0.52, 0.025, 0.1, 0.02, 0, 1, hex("#9aa0a4"), {}); box(g, 0, 0.36, 0.506, 0.44, 0.28, 0.004, 0, 1, hex("#5a7f9a", 0.8), { skip: "-z" }); for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) box(g, -0.3 + i * 0.2, 0.18 + k * 0.17, 0.46, 0.06, 0.06, 0.04, 0, 1, hex(["#d8402e", "#3a8ad0", "#f0c040", "#4ab060"][(i + k) % 4]), {}); }]],
    shelf2: [["planks", g => { box(g, 0, 0.5, -0.45, 0.5, 0.5, 0.05, 0, 1, hex("#8a6a4c"), { unit: [1, 1] }); for (const sx of [-1, 1]) box(g, sx * 0.47, 0.5, 0, 0.03, 0.5, 0.5, 0, 1, hex("#9a7652"), { unit: [1, 1] }); for (let k = 0; k < 4; k++) box(g, 0, 0.04 + k * 0.3, 0, 0.47, 0.02, 0.48, 0, 1, hex("#b08a66"), { unit: [1, 1] }); }],
      ["metal", g => { for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) box(g, -0.36 + i * 0.18, 0.13 + k * 0.3, 0.05 + (i % 2) * 0.1, 0.07, 0.07 + (i % 3) * 0.02, 0.15, 0, 1, hex(["#e8d29a", "#c84a3a", "#4f7fb0", "#f2f0e8", "#6aa060", "#e88a3a"][(i * 3 + k) % 6]), { unit: [1, 1] }); }]],
    wardrobe: [["planks", g => { box(g, 0, 0.49, 0, 0.5, 0.49, 0.5, 0, 1, WHITE, { skip: "-y", unit: [1, 1] }); box(g, 0, 0.99, 0.02, 0.52, 0.015, 0.52, 0, 1, hex("#e8dccc"), {}); box(g, 0, 0.5, 0.505, 0.006, 0.46, 0.006, 0, 1, hex("#3a2a20"), {}); for (const sx of [-1, 1]) box(g, sx * 0.06, 0.55, 0.52, 0.012, 0.07, 0.02, 0, 1, hex("#d8c8a0"), {}); for (const sx of [-1, 1]) box(g, sx * 0.25, 0.5, 0.503, 0.2, 0.42, 0.003, 0, 1, hex("#f4ece0"), { skip: "-z" }); }]],
    lowtable: [["planks", g => { box(g, 0, 0.9, 0, 0.5, 0.1, 0.5, 0, 1, hex("#a8784e"), { unit: [1, 1] }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, sx * 0.42, 0.4, sz * 0.4, 0.05, 0.4, 0.06, 0, 1, hex("#7a5638"), { skip: "-y" }); }],
      ["metal", g => { box(g, -0.18, 1.06, 0.05, 0.09, 0.06, 0.09, 0, 1, hex("#f2f0ea"), { skip: "-y" }); box(g, 0.2, 1.03, -0.1, 0.14, 0.03, 0.1, 0, 1, hex("#c8b48a"), { skip: "-y" }); }]],   // 그릇·쟁반
    bedding: [["fabric", g => { box(g, 0, 0.5, 0.05, 0.5, 0.5, 0.45, 0, 1, WHITE, { skip: "-y", unit: [2, 3] }); box(g, 0, 1.3, -0.39, 0.38, 0.35, 0.08, 0, 1, hex("#f8f4ec"), { unit: [1, 1] }); box(g, 0, 1.05, 0.2, 0.52, 0.12, 0.28, 0, 1, hex("#c8d8f0"), { unit: [2, 1] }); }]],
    ibul: [["planks", g => {   // 이불장: 미닫이 두 짝 + 위 작은 칸 + 받침
      box(g, 0, 0.52, 0, 0.5, 0.47, 0.5, 0, 1, WHITE, { skip: "-y", unit: [1, 1] }); box(g, 0, 0.025, 0, 0.47, 0.025, 0.46, 0, 1, hex("#5a4232"), { skip: "-y" });
      box(g, 0, 0.78, 0.505, 0.49, 0.006, 0.006, 0, 1, hex("#3a2a20"), {}); box(g, 0, 0.42, 0.506, 0.004, 0.36, 0.006, 0, 1, hex("#3a2a20"), {});
      for (const sx of [-1, 1]) { box(g, sx * 0.245, 0.42, 0.504, 0.23, 0.34, 0.003, 0, 1, hex("#f2e6cc"), { skip: "-z" }); box(g, sx * 0.05, 0.45, 0.515, 0.01, 0.06, 0.012, 0, 1, hex("#c8a060"), {}); } }]],
    quilts: [["fabric", g => { const C = ["#e86a6a", "#f2d27a", "#7aa8e0", "#f0e8dc", "#8ac08a"]; for (let k = 0; k < 4; k++) box(g, (k % 2 ? 0.03 : -0.03) + (k === 3 ? 0.02 : 0), 0.125 + k * 0.25, (k % 2 ? -0.02 : 0.02), 0.48 - k * 0.02, 0.12, 0.46 - (k % 2) * 0.03, (k - 1.5) * 0.04, 1, hex(C[k]), { unit: [1.6, 0.5] }); }]],
    cushions: [["fabric", g => { for (const sx of [-1, 1]) { box(g, sx * 0.25, 0.45, 0, 0.22, 0.45, 0.46, 0, 1, hex(sx > 0 ? "#c84a5a" : "#3a6aa8"), { skip: "-y", unit: [1, 1] }); box(g, sx * 0.25, 0.92, 0, 0.18, 0.04, 0.4, 0, 1, hex(sx > 0 ? "#e07080" : "#5a8ac8"), { unit: [1, 1] }); } }]],
    rail: [["metal", g => {   // 옷걸이: 두 기둥 + 가로대 + 발
      for (const sx of [-1, 1]) { box(g, sx * 0.46, 0.5, 0, 0.018, 0.5, 0.05, 0, 1, hex("#b8bcc0"), { skip: "-y" }); box(g, sx * 0.46, 0.012, 0, 0.03, 0.012, 0.48, 0, 1, hex("#8a8e92"), {}); }
      box(g, 0, 0.97, 0, 0.48, 0.012, 0.03, 0, 1, hex("#c8ccd0"), {}); }],
      ["fabric", g => { const C = ["#e8e2d6", "#3a4a6a", "#c86a3a", "#6a8a5a", "#d8c0d8", "#2a2a30"]; for (let k = 0; k < 6; k++) { const x = -0.36 + k * 0.145, l = 0.32 + (k % 3) * 0.1; box(g, x, 0.95 - l, (k % 2) * 0.04 - 0.02, 0.06, l, 0.42, (k % 2 ? 0.05 : -0.05), 1, hex(C[k]), { unit: [0.5, 1] }); } }]],
    tvset: [["planks", g => { box(g, 0, 0.27, 0, 0.5, 0.27, 0.5, 0, 1, WHITE, { skip: "-y", unit: [1, 1] }); box(g, 0, 0.27, 0.505, 0.004, 0.22, 0.004, 0, 1, hex("#3a2a20"), {}); for (const sx of [-1, 1]) box(g, sx * 0.08, 0.3, 0.515, 0.012, 0.04, 0.012, 0, 1, hex("#c8a060"), {}); }],
      ["metal", g => {   // 브라운관 TV(깊은 상자) + 화면 + 토끼귀 안테나
        box(g, 0, 0.77, -0.06, 0.36, 0.22, 0.38, 0, 1, hex("#3a3c40"), { skip: "-y" }); box(g, 0, 0.78, 0.325, 0.3, 0.17, 0.006, 0, 1, hex("#24323a"), { skip: "-z" }); box(g, 0.25, 0.66, 0.326, 0.03, 0.03, 0.006, 0, 1, hex("#d84a3a"), { skip: "-z" });
        for (const sx of [-1, 1]) box(g, sx * 0.06, 1.06, -0.1, 0.006, 0.1, 0.006, sx * 0.5, 1, hex("#9aa0a4"), {}); }]],
  };
  const FURN_TINT = { fridge: ["#f2f2ee", "#e8eef2", "#f0ece0"], wardrobe: ["#d8c0a0", "#f0e8dc", "#b89878", "#e0d4c4"], bedding: ["#ffffff", "#f0e0e8", "#e0ecf8", "#f4f0d8"], ibul: ["#c89a6a", "#e8d8bc", "#a87850", "#d8c4a4"], tvset: ["#8a6a4a", "#b89a74", "#6a5038"] };
  const furnCache = {};
  function bakeFurn(ins, f) {   // 단위 모양(폭 x -0.5~0.5 · 높이 0~1 · 깊이 z, 앞 +z)을 크기·회전·자리·색 입혀 재질별 묶음에 붙임
    const parts = furnCache[f.k] || (furnCache[f.k] = FURN_I[f.k].map(([mat, fn]) => { const g = new GB(); fn(g); return [mat, g]; }));
    const tl = FURN_TINT[f.k], tc = tl ? hex(tl[((f.t % tl.length) + tl.length) % tl.length]) : WHITE, c = Math.cos(f.rot), s = Math.sin(f.rot);
    parts.forEach(([mat, src], pi) => {
      if (f.only != null && pi !== f.only) return;   // r3: 모델로 바꾼 것은 덧붙임(물건 줄)만
      const dst = ins[mat], v0 = dst.v, tint = pi === 0 ? tc : WHITE;
      for (let i = 0; i < src.v; i++) {
        const x = src.p[i * 3] * f.w, y = src.p[i * 3 + 1] * f.h, z = src.p[i * 3 + 2] * f.d;
        dst.p.push(f.x + x * c + z * s, f.y + y, f.z - x * s + z * c);
        let nx = src.n[i * 3] / f.w, ny = src.n[i * 3 + 1] / f.h, nz = src.n[i * 3 + 2] / f.d; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        dst.n.push(nx * c + nz * s, ny, -nx * s + nz * c);
        dst.u.push(src.u[i * 2], src.u[i * 2 + 1]);
        dst.c.push(src.c[i * 3] * tint[0], src.c[i * 3 + 1] * tint[1], src.c[i * 3 + 2] * tint[2]);
      }
      for (const i of src.i) dst.i.push(i + v0); dst.v += src.v;
    });
  }
  function instancedList(geo, mat, list, setup, shadow) {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), o = new THREE.Object3D(), col = new THREE.Color();
    list.forEach((it, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); const c = setup(o, it, col.setRGB(1, 1, 1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c || col); });
    m.count = list.length; m.castShadow = !!shadow; m.receiveShadow = true;
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere(); m.userData.cat = "prop";
    return m;
  }

  // ───────── 12/25 결투장 '느티나무 마당' 장날: 소금 가마니 더미 · 옹기전 · 손수레(자리·충돌 = island-sim.js marketDay) + 청사초롱 줄 ─────────
  //  무늬 한 장(가마니 인쇄 · 옹기 유약 · 짚 · 비단)에 전부 구워 그리기 +1. 무늬는 코드로 그림(외부 그림 없음)
  const MK_RG = { sack: [0, 0, 0.5, 0.5], jar: [0.5, 0, 1, 0.5], straw: [0, 0.5, 0.5, 1], silk: [0.5, 0.5, 1, 1] };
  function marketMat() {
    const K = LOW ? 512 : 1024, H2 = K / 2, R = ISLE_SIM.rng(251225);
    const c = cvs(K, K, g => {
      g.save(); g.scale(H2 / 512, H2 / 512);
      // 가마니: 실로 짠 흰 자루 + 파란 인쇄(물결 · 천일염 · 20kg)
      g.fillStyle = "#d9d5c8"; g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 6) for (let x = 0; x < 512; x += 6) { const v = ((x + y) / 6) % 2 ? 10 : -12; g.fillStyle = v > 0 ? "rgba(255,255,250," + (0.10 + 0.14 * R()) + ")" : "rgba(70,64,50," + (0.06 + 0.10 * R()) + ")"; g.fillRect(x, y, 6, 6); }
      g.fillStyle = "rgba(38,84,140,.86)"; g.fillRect(0, 118, 512, 20); g.fillRect(0, 384, 512, 12);
      g.strokeStyle = "rgba(38,84,140,.82)"; g.lineWidth = 9; for (let k = 0; k < 2; k++) { g.beginPath(); for (let x = 120; x <= 392; x += 8) g.lineTo(x, 352 + k * 16 + Math.sin(x / 21) * 7); g.stroke(); }
      g.fillStyle = "rgba(30,70,124,.92)"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 118px 'Pretendard Variable',Pretendard,'Noto Sans KR',sans-serif"; g.fillText("천일염", 256, 252); g.font = "800 40px 'Pretendard Variable',Pretendard,sans-serif"; g.fillText("20kg", 432, 420);
      for (let k = 0; k < 46; k++) { g.fillStyle = "rgba(92,78,54," + (0.03 + 0.07 * R()) + ")"; g.beginPath(); g.ellipse(R() * 512, 400 + R() * 112 * (R() < 0.7 ? 1 : -3), 14 + R() * 50, 6 + R() * 22, R() * 3, 0, 7); g.fill(); }
      g.strokeStyle = "rgba(60,52,40,.5)"; g.setLineDash([9, 7]); g.lineWidth = 4; for (const x of [16, 496]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } g.setLineDash([]);
      g.restore();
      // 옹기: 짙은 갈색 유약, 물레 자국(가로) + 흘러내린 유약(세로) + 손으로 훑은 무늬
      g.save(); g.translate(H2, 0); g.scale(H2 / 512, H2 / 512); g.beginPath(); g.rect(0, 0, 512, 512); g.clip();
      { const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, "#5b3a22"); q.addColorStop(0.35, "#6d4427"); q.addColorStop(0.7, "#563420"); q.addColorStop(1, "#3c2618"); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }
      for (let k = 0; k < 120; k++) { g.fillStyle = R() < 0.5 ? "rgba(20,10,5," + 0.10 * R() + ")" : "rgba(214,150,92," + 0.09 * R() + ")"; g.fillRect(0, R() * 512, 512, 1 + R() * 5); }
      for (let k = 0; k < 70; k++) { const x = R() * 512, y = R() * 300, l = 40 + R() * 220, w = 3 + R() * 12, q = g.createLinearGradient(0, y, 0, y + l), a = 0.05 + 0.14 * R(), t = R() < 0.6 ? "28,14,7" : "180,116,64"; q.addColorStop(0, "rgba(" + t + ",0)"); q.addColorStop(0.7, "rgba(" + t + "," + a + ")"); q.addColorStop(1, "rgba(" + t + ",0)"); g.fillStyle = q; g.fillRect(x, y, w, l); }
      g.strokeStyle = "rgba(196,134,82,.30)"; g.lineWidth = 7; for (let k = 0; k < 6; k++) { g.beginPath(); for (let t = 0; t <= 1; t += 0.05) g.lineTo(k * 86 + t * 86, 196 + Math.sin(t * Math.PI) * -34); g.stroke(); }
      g.strokeStyle = "rgba(24,12,6,.5)"; g.lineWidth = 5; for (const y of [150, 226]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
      g.restore();
      // 짚: 가로로 누운 결 + 새끼줄 매듭 줄
      g.save(); g.translate(0, H2); g.scale(H2 / 512, H2 / 512); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); g.fillStyle = "#a88a52"; g.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 1500; k++) { const v = R(); g.strokeStyle = v < 0.5 ? "rgba(74,54,24," + (0.12 + 0.3 * R()) + ")" : "rgba(228,202,140," + (0.12 + 0.34 * R()) + ")"; g.lineWidth = 1 + R() * 2.4; const x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + R() * 90, y + (R() - 0.5) * 9); g.stroke(); }
      for (const x of [70, 256, 442]) for (let y = 0; y < 512; y += 20) { g.fillStyle = "rgba(52,36,16,.55)"; g.fillRect(x - 9, y + 12, 18, 6); g.fillStyle = "#c2a262"; g.fillRect(x - 8, y, 16, 13); }
      g.restore();
      // 비단: 거의 흰 바탕에 고운 세로 올
      g.save(); g.translate(H2, H2); g.scale(H2 / 512, H2 / 512); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); g.fillStyle = "#ece8e0"; g.fillRect(0, 0, 512, 512);
      for (let x = 0; x < 512; x += 4) { g.fillStyle = "rgba(60,50,40," + (0.02 + 0.10 * R()) + ")"; g.fillRect(x, 0, 2, 512); }
      g.restore();
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LOW ? 2 : 8;
    const rc = cvs(16, 16, g => { g.fillStyle = "rgb(0,235,0)"; g.fillRect(0, 0, 16, 16); g.fillStyle = "rgb(0,96,0)"; g.fillRect(8, 0, 8, 8); g.fillStyle = "rgb(0,170,0)"; g.fillRect(8, 8, 8, 8); }), rt = new THREE.CanvasTexture(rc); rt.magFilter = THREE.NearestFilter; rt.generateMipmaps = false; rt.minFilter = THREE.NearestFilter;
    return H.lit(new THREE.MeshStandardMaterial({ map: t, roughnessMap: rt, vertexColors: true, roughness: 1, metalness: 0 }), 0.20, 0.14);
  }
  const mkUV = (rg, u, v) => { const r = MK_RG[rg], q = 0.006; return [r[0] + q + (r[2] - r[0] - 2 * q) * u, 1 - (r[1] + q + (r[3] - r[1] - 2 * q) * (1 - v))]; };
  function lathe(g, x, y, z, PF, seg, rot, rg, col, tilt = 0, rib = 0) {   // PF = [[높이, 반지름, 색(선택)]] 아래 → 위 또는 위 → 아래. 같은 높이·반지름 두 번 = 색 가름
    const v0 = g.v, n = PF.length, y0 = PF[0][0], y1 = PF[n - 1][0], dir = y1 < y0 ? 1 : -1;
    for (let j = 0; j < n; j++) { const [h, r] = PF[j], c = PF[j][2] || col, a = PF[Math.max(0, j - 1)], b = PF[Math.min(n - 1, j + 1)], dh = Math.abs(b[0] - a[0]), ny = Math.max(-6, Math.min(6, (b[1] - a[1]) * dir / Math.max(0.004, dh))), l = Math.hypot(1, ny);
      for (let i = 0; i <= seg; i++) { const an = rot + i / seg * Math.PI * 2, k = rib && j > 3 && j < 12 ? 1 - rib * (i % 2) : 1; g.p.push(x + Math.cos(an) * r + h * tilt, y + h, z + Math.sin(an) * r); g.n.push(Math.cos(an) / l, ny / l, Math.sin(an) / l); g.u.push(...mkUV(rg, i / seg, (h - Math.min(y0, y1)) / Math.abs(y1 - y0))); g.c.push(c[0] * k, c[1] * k, c[2] * k); } }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = v0 + j * (seg + 1) + i, b = a + seg + 1; if (dir > 0) g.i.push(a, a + 1, b, a + 1, b + 1, b); else g.i.push(a, b, a + 1, a + 1, b, b + 1); }
    g.v += n * (seg + 1);
  }
  function sackAt(g, x, y, z, rot, w, h, d, k, both) {   // 누운 자루(가운데 = 자루 가운데): 바깥(+z) 반쪽에 인쇄. both = 뒤 반쪽도(맨 위 층)
    const nu = LOW ? 3 : 7, nv = LOW ? 3 : 6, c = Math.cos(rot), s = Math.sin(rot), sg = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
    for (const sd of both ? [1, -1] : [1]) {
      const at = (u, v) => { const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 4.5)), 0.5), a = (v - 0.5) * Math.PI, lx = (u - 0.5) * w * sd, ly = sg(Math.sin(a), 0.62) * h / 2 * (0.22 + 0.78 * e), lz = sg(Math.cos(a), 0.55) * d / 2 * (0.80 + 0.20 * e) * sd; return [x + lx * c + lz * s, y + ly, z - lx * s + lz * c]; };
      const v0 = g.v, q = 0.02;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = at(u, v), a = at(Math.max(0, u - q), v), b = at(Math.min(1, u + q), v), e = at(u, Math.max(0, v - q)), f = at(u, Math.min(1, v + q)), n = norm(cross(sub(b, a), sub(f, e))), ao = (0.55 + 0.45 * Math.min(1, v * 1.8)) * k; g.p.push(...p); g.n.push(...(isFinite(n[0]) ? n : [0, 1, 0])); g.u.push(...mkUV("sack", u, v)); g.c.push(ao, ao, ao); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = v0 + j * (nu + 1) + i, b = a + 1, e = a + nu + 1; g.i.push(a, b, e + 1, a, e + 1, e); }
      g.v += (nu + 1) * (nv + 1);
    }
  }
  function marketDay(it, tree, poles, B, G, pos) {
    const g = new GB(), R = ISLE_SIM.rng(1225), hx = (h, k = 1) => hex(h).map(v => v * k), pl = B.get("planks", 0, 0), mt = B.get("metal", 0, 0), WD = hex("#c9a878"), ST = hex("#6e767a"), TR = hex("#1c1d1e");
    const rel = o => { const c = Math.cos(o.rot), s = Math.sin(o.rot); return (lx, lz) => [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; };
    const bx = (b, W, rot, lx, ly, lz, a, e, d, col, tl = 1.4) => { const q = W(lx, lz); box(b, q[0], G + ly, q[1], a, e, d, rot, tl, col, {}); };
    for (const o of it) {
      const W = rel(o), h0 = Math.round(o.x * 7 + o.z * 3);
      if (o.k === "saltstack") {   // 받침 널 + 가마니 여섯 층(앞뒤 두 줄, 엇갈려)
        for (const lz of [-0.62, 0, 0.62]) bx(pl, W, o.rot, 0, 0.045, lz, 1.46, 0.045, 0.05, WD.map(v => v * 0.72));
        for (let k = 0; k < 7; k++) bx(pl, W, o.rot, -1.3 + k * 0.433, 0.108, 0, 0.09, 0.016, 0.74, WD.map(v => v * (0.78 + 0.25 * hash(h0 + k))));
        for (let L = 0; L < 6; L++) { const n = L < 4 ? 5 : 4; for (let i = 0; i < n; i++) for (const sd of [1, -1]) { const e = hash(h0 + L * 13.7 + i * 3.1 + sd), lx = (i - (n - 1) / 2) * 0.585 + (L % 2 ? 0.03 : -0.03) + (e - 0.5) * 0.05, q = W(lx, sd * (0.36 + (hash(e * 91) - 0.5) * 0.04)); sackAt(g, q[0], G + 0.215 + L * 0.178, q[1], o.rot + (sd < 0 ? Math.PI : 0) + (e - 0.5) * 0.10, 0.61, 0.205, 0.74, 0.80 + 0.22 * hash(e * 37), i === 0 || i === n - 1 || L > 2); } }
      } else if (o.k === "jars") {   // 옹기전: 판석 위 크고 작은 독. 뚜껑은 옅은 색
        { const P = (lx, y, lz) => { const q = W(lx, lz); return [q[0], G + y, q[1]]; }, A = [[-1.46, 0.95], [1.46, 0.95], [1.46, -0.95], [-1.46, -0.95]];   // 멍석(가장자리 도톰)
          const quad = (V, n, uv, c) => { const v = g.v; V.forEach((q, i) => { g.p.push(...q); g.n.push(...n); g.u.push(...mkUV("straw", ...uv[i])); g.c.push(...c); }); g.i.push(v, v + 1, v + 2, v, v + 2, v + 3); g.v += 4; };
          quad(A.map(([x, z]) => P(x, 0.06, z)), [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.66, 0.58, 0.52]);
          A.forEach((e, i) => { const f = A[(i + 1) % 4], n = norm(sub(P(e[0] + f[0], 0, e[1] + f[1]), P(0, 0, 0))); quad([P(e[0], 0, e[1]), P(f[0], 0, f[1]), P(f[0], 0.06, f[1]), P(e[0], 0.06, e[1])], n, [[0, 0], [1, 0], [1, 0.08], [0, 0.08]], [0.5, 0.47, 0.42]); }); }
        const S1 = LOW ? 9 : 14, BD = LOW ? [[0, 0.60], [0.2, 0.86], [0.55, 1.0], [0.8, 0.9], [0.95, 0.70], [1.0, 0.77]] : [[0, 0.58], [0.05, 0.66], [0.2, 0.85], [0.4, 0.97], [0.58, 1.0], [0.75, 0.94], [0.88, 0.79], [0.94, 0.70], [0.955, 0.77], [1.0, 0.78]];
        const LD = LOW ? [[0.97, 0.80], [1.01, 0.82], [1.045, 0.4], [1.05, 0.02]] : [[0.965, 0.80], [0.975, 0.84], [1.005, 0.83], [1.025, 0.66], [1.035, 0.24], [1.065, 0.20], [1.075, 0.14], [1.075, 0.01]];
        o.j.forEach(([lx, lz, r, h], i) => { const q = W(lx, lz), e = hash(h0 + i * 5.3), k = 0.50 + 0.34 * e, c = [k, k * 1.02, k * 1.06], hh = h * 0.94; lathe(g, q[0], G + 0.06, q[1], BD.map(([y, s]) => [y * hh, s * r]), S1, e * 6, "jar", c); lathe(g, q[0], G + 0.06, q[1], LD.map(([y, s]) => [hh * (0.99 + (y - 0.97) * 0.8), s * r]), S1, e * 9, "jar", c.map(v => v * 1.35)); });
      } else {   // 손수레: 널 바닥 + 옆판 + 쇠테·바퀴살 + 손잡이, 짐 = 가마니와 짚단
        const w1 = WD.map(v => v * 0.86);
        for (let k = 0; k < 5; k++) bx(pl, W, o.rot, 0, 0.49, -0.40 + k * 0.2, 0.96, 0.02, 0.095, WD.map(v => v * (0.72 + 0.25 * hash(h0 + k))));
        for (const e of [-1, 1]) { for (let k = 0; k < 2; k++) bx(pl, W, o.rot, 0, 0.59 + k * 0.15, e * 0.51, 0.96, 0.062, 0.016, w1.map(v => v * (0.9 + 0.2 * hash(h0 + k + e)))); for (const lx of [-0.9, -0.3, 0.3, 0.9]) bx(pl, W, o.rot, lx, 0.65, e * 0.538, 0.028, 0.18, 0.014, w1.map(v => v * 0.72)); }
        bx(pl, W, o.rot, -0.96, 0.62, 0, 0.016, 0.11, 0.5, w1); bx(mt, W, o.rot, 0.0, 0.45, 0.36, 1.0, 0.02, 0.02, ST); bx(mt, W, o.rot, 0.0, 0.45, -0.36, 1.0, 0.02, 0.02, ST);
        for (const e of [-1, 1]) { bx(mt, W, o.rot, 1.42, 0.67, e * 0.36, 0.46, 0.017, 0.017, ST); bx(mt, W, o.rot, 0.96, 0.56, e * 0.36, 0.018, 0.12, 0.018, ST); bx(mt, W, o.rot, 0.82, 0.22, e * 0.30, 0.016, 0.24, 0.016, ST); }
        bx(mt, W, o.rot, 1.87, 0.67, 0, 0.017, 0.017, 0.36, ST); bx(mt, W, o.rot, 0.82, 0.02, 0, 0.016, 0.016, 0.31, ST); bx(mt, W, o.rot, -0.12, 0.33, 0, 0.018, 0.018, 0.60, ST);
        const N = LOW ? 12 : 24, cx = Math.cos(o.rot), sx = Math.sin(o.rot);
        for (const e of [-1, 1]) {   // 바퀴: 타이어 고리(단면 네모) + 살 여덟
          const P = (a, r, lz) => { const q = W(-0.12 + Math.cos(a) * r, e * 0.585 + lz); return [q[0], G + 0.33 + Math.sin(a) * r, q[1]]; }, v0 = mt.v, SEC = [[0.275, -0.022], [0.318, -0.030], [0.33, 0], [0.318, 0.030], [0.275, 0.022]];
          for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; SEC.forEach(([r, lz], j) => { const nr = j === 0 || j === 4 ? 0.1 : j === 2 ? 1 : 0.6, nz = (j - 2) / 2, l = Math.hypot(nr, nz), ca = Math.cos(a) * nr / l, sa = Math.sin(a) * nr / l, zz = nz / l; mt.p.push(...P(a, r, lz)); mt.n.push(ca * cx + zz * sx, sa, -ca * sx + zz * cx); mt.u.push(i / 4, j / 8); mt.c.push(...TR.map(v => v * (0.9 + 0.8 * hash(i)))); }); }
          for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = v0 + i * 5 + j, b = a + 5; mt.i.push(a, b, a + 1, a + 1, b, b + 1, a, a + 1, b, a + 1, b + 1, b); }
          mt.v += (N + 1) * 5;
          for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, q = W(-0.12, e * 0.585), dx = Math.cos(a) * 0.28, dy = Math.sin(a) * 0.28, n = 0.011; for (const zz of [1, -1]) { const v = mt.v, o2 = [-Math.sin(a) * n, Math.cos(a) * n]; for (const [u, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = u * dx + t * o2[0], ly = u * dy + t * o2[1]; mt.p.push(q[0] + lx * cx + zz * 0.008 * sx, G + 0.33 + ly, q[1] - lx * sx + zz * 0.008 * cx); mt.n.push(zz * sx, 0, zz * cx); mt.u.push(u, t); mt.c.push(...ST); } if (zz > 0) mt.i.push(v, v + 1, v + 2, v, v + 2, v + 3); else mt.i.push(v, v + 2, v + 1, v, v + 3, v + 2); mt.v += 4; } }
          bx(mt, W, o.rot, -0.12, 0.33, e * 0.585, 0.04, 0.04, 0.05, ST);
        }
        for (const [lx, ly, lz, r, sd] of [[-0.55, 0.615, 0.22, 0.05, 1], [0.12, 0.615, 0.23, -0.04, 1], [-0.52, 0.615, -0.22, 0.03, -1], [0.14, 0.615, -0.23, -0.06, -1], [-0.2, 0.79, 0.17, 0.12, 1], [-0.22, 0.79, -0.20, -0.08, -1]]) { const q = W(lx, lz); sackAt(g, q[0], G + ly, q[1], o.rot + (sd < 0 ? Math.PI : 0) + r, 0.62, 0.20, 0.46, 0.94, ly > 0.7); }
        for (const [lx, lz, r] of [[0.68, 0.18, 0.13], [0.70, -0.14, 0.14], [0.66, 0.03, 0.12]].slice(0, LOW ? 2 : 3)) {   // 세워 실은 짚단
          const q = W(lx, lz); lathe(g, q[0], G + 0.51, q[1], [[0, r * 0.9], [0.14, r * 1.04], [0.27, r * 0.80], [0.40, r * 1.08], [0.53, r * 1.18], [0.55, 0.01]], LOW ? 7 : 12, lx * 9, "straw", [0.66, 0.64, 0.62], 0.04); }
      }
    }
    // 청사초롱: 나무에서 전봇대까지 처진 줄(pos 에 선분) + 초롱(붉은 비단 위 · 푸른 비단 아래, 나무 테, 술)
    const ln = new GB(), seg = LOW ? 6 : 8, WOOD = hx("#3b2416"), RD = "#a82a20", BL = "#2f62a4", GD = hx("#c9a552"), pick = [];
    const cand = poles.map(p => ({ p, d: Math.hypot(p.x - tree.x, p.z - tree.z), a: Math.atan2(p.z - tree.z, p.x - tree.x) })).filter(q => q.d > 20 && q.d < 43).sort((u, v) => u.d - v.d);
    for (const q of cand) if (pick.length < 8 && pick.every(o => Math.abs(Math.atan2(Math.sin(o.a - q.a), Math.cos(o.a - q.a))) > 0.5)) pick.push(q);
    const PF = LOW ? [[0.27, 0.112, WOOD], [0.23, 0.116, hx(RD, 0.5)], [0.13, 0.168, hx(RD, 1.05)], [-0.02, 0.178, hx(RD, 1.15)], [-0.035, 0.178, GD], [-0.05, 0.176, hx(BL, 1.15)], [-0.15, 0.156, hx(BL)], [-0.23, 0.114, hx(BL, 0.45)], [-0.25, 0.02, WOOD]]
      : [[0.285, 0.02, WOOD], [0.265, 0.115, WOOD], [0.235, 0.118, WOOD], [0.235, 0.110, hx(RD, 0.62)], [0.17, 0.158, hx(RD, 0.92)], [0.07, 0.176, hx(RD, 1.2)], [-0.02, 0.177, hx(RD, 1.1)], [-0.02, 0.178, GD], [-0.045, 0.178, GD], [-0.045, 0.176, hx(BL, 1.2)], [-0.14, 0.160, hx(BL)], [-0.21, 0.112, hx(BL, 0.62)], [-0.21, 0.118, WOOD], [-0.24, 0.115, WOOD], [-0.26, 0.02, WOOD]];
    for (const { p, d, a } of pick) {
      const x0 = tree.x + Math.cos(a), z0 = tree.z + Math.sin(a), y0 = G + 6.5, y1 = G + 6.4, dy = 0.45 + d * 0.022, at = t => [x0 + (p.x - x0) * t, y0 + (y1 - y0) * t - dy * 4 * t * (1 - t), z0 + (p.z - z0) * t], n = LOW ? 12 : 22;
      for (let k = 0; k < n; k++) pos.push(...at(k / n), ...at((k + 1) / n));
      const gap = LOW ? 3.9 : 2.7; for (let s = 6.4 + R() * 0.8; s < d - 1.8; s += gap * (0.92 + 0.16 * R())) {
        const q = at(s / d), tl = (R() - 0.5) * 0.16, k = 0.88 + 0.24 * R(), y = q[1] - 0.33, rt = R() * 6.28; lathe(ln, q[0], y, q[2], PF.map(e => [e[0], e[1], e[2].map(v => v * k)]), seg, rt, "silk", WOOD, tl, 0.14); pos.push(...q, q[0], q[1] - 0.05, q[2]);
        const v1 = ln.u.length; box(ln, q[0] - 0.33 * tl, y - 0.36, q[2], 0.013, 0.10, 0.013, rt, 1, GD, { skip: "-y+y" }); for (let u = v1; u < ln.u.length; u += 2) { const e = mkUV("silk", 0.5, 0.5); ln.u[u] = e[0]; ln.u[u + 1] = e[1]; }   // 술
      }
    }
    return [g, ln];
  }
  // ───────── 큰 느티나무(장터 가운데) ─────────
  function bigTree(x, z, G) {
    const g = new GB(), lg = new GB(), R = ISLE_SIM.rng(777);
    // 12/23 섬 나무와 같은 방식(실제 껍질·잎 사진 무늬 한 장, 그리기 1번): 뿌리 쪽이 벌어진 굽은 줄기 + 갈라지는 가지 + 잎 뭉치 10개(어두운 속심 + 가지 카드). 뭉치 자리·크기(가림)는 예전 그대로
    const BARK = hex("#6b6258"), LU = H.LU;
    const tube = (a, b2, r0, r1, seg, flare = 0) => {   // a → b2 가늘어지는 원통(옆면만). flare = 밑동 뿌리 굴곡
      const d = sub(b2, a), L = Math.hypot(d[0], d[1], d[2]), ax = norm(d), t0 = Math.abs(ax[1]) < 0.9 ? norm(cross(ax, [0, 1, 0])) : [1, 0, 0], t1 = cross(ax, t0), v = lg.v, vv = R() * 5, tri = u => 1 - Math.abs(u * 2 - 1);
      for (const e of [0, 1]) for (let k = 0; k <= seg; k++) { const an = k / seg * Math.PI * 2, cs = Math.cos(an), sn = Math.sin(an), r = e ? r1 : r0 * (1 + flare * (0.5 + 0.5 * Math.cos(an * 5 + 0.7))), c0 = e ? b2 : a, nn = [t0[0] * cs + t1[0] * sn, t0[1] * cs + t1[1] * sn, t0[2] * cs + t1[2] * sn];
        lg.p.push(c0[0] + nn[0] * r, c0[1] + nn[1] * r, c0[2] + nn[2] * r); lg.n.push(...nn); lg.u.push(LU.bark[0] + tri((k / seg * (r0 > 0.25 ? 2 : 1)) % 1.0001) * (LU.bark[1] - LU.bark[0]) * Math.min(1, r0 / 0.25 + 0.3), vv + e * L * 0.3);
        const y = c0[1] + nn[1] * r - G, sh = (0.62 + 0.38 * Math.min(1, Math.max(0, (y - 0.85) / 1.4))) * (y > 5.5 ? 0.72 : 1); lg.c.push(BARK[0] * sh, BARK[1] * sh, BARK[2] * sh); }
      for (let k = 0; k < seg; k++) lg.i.push(v + k, v + k + 1, v + seg + 2 + k, v + k, v + seg + 2 + k, v + seg + 1 + k); lg.v += seg * 2 + 2;
    };
    const top = [x + 0.25, G + 4.9, z - 0.15], S1 = LOW ? 8 : 14;
    tube([x, G + 0.82, z], [x + 0.04, G + 1.5, z - 0.02], 0.70, 0.56, S1, LOW ? 0.1 : 0.32); tube([x + 0.04, G + 1.5, z - 0.02], [x + 0.1, G + 3.2, z - 0.05], 0.56, 0.48, S1); tube([x + 0.1, G + 3.2, z - 0.05], top, 0.48, 0.38, S1);
    // 잎 덩어리: [가운데 x, 높이, z, 반지름]. 뒤 셋은 틈을 메우는 작은 뭉치
    const CL = [[3.4, 7.2, 1.1, 2.2], [-3.3, 7.5, -0.9, 2.3], [0.8, 7.1, 3.5, 2.0], [-1.2, 7.4, -3.4, 2.1], [0.2, 9.5, 0.1, 2.5], [2.4, 8.8, -2.3, 1.7], [-2.2, 9.0, 2.1, 1.6], [2.9, 6.6, -1.9, 1.25], [-2.3, 6.4, 2.0, 1.25], [0.2, 7.6, 0.1, 1.9]], SQ = 0.84;
    CL.forEach(([bx, by, bz, br], ci) => {   // 굵은 가지(줄기 꼭대기 → 덩어리 아래쪽), 가운데서 한 번 꺾임 + 잔가지 둘
      if (ci === 9) return; const end = [x + bx * 0.8, G + by - br * 0.4, z + bz * 0.8], st = ci < 4 ? top : ci < 7 ? [x + bx * 0.35, G + 5.6, z + bz * 0.35] : [x + bx * 0.2, G + 5.0, z + bz * 0.2], r0 = ci < 4 ? 0.27 : ci < 7 ? 0.19 : 0.13, md = [0, 1, 2].map(k => (st[k] + end[k]) / 2 + (k === 1 ? 0.25 : (R() - 0.5) * 0.5));
      tube(st, md, r0, r0 * 0.68, LOW ? 5 : 8); tube(md, end, r0 * 0.68, r0 * 0.36, LOW ? 4 : 7);
      if (!LOW) for (const s of [1, -1]) tube(md, [end[0] + bz * 0.24 * s, end[1] + br * 0.35, end[2] - bx * 0.24 * s], r0 * 0.4, 0.03, 5);
    });
    tube([x, G + 4.4, z], [x + 0.2, G + 5.8, z + 0.1], 0.38, 0.22, LOW ? 6 : 9);
    const C0 = [x, G + 7.5, z], ico = new THREE.IcosahedronGeometry(1, LOW ? 0 : 1), IP = ico.attributes.position, sm = (a, b2, v) => { const q = Math.max(0, Math.min(1, (v - a) / (b2 - a))); return q * q * (3 - 2 * q); };
    const buried = (p, ci) => CL.some(([bx, by, bz, br], i) => i !== ci && Math.hypot(p[0] - x - bx, (p[1] - G - by) / SQ, p[2] - z - bz) < br * 0.72);
    CL.forEach(([bx, by, bz, br], ci) => {
      const cx = x + bx, cy = G + by, cz = z + bz, warm = 0.92 + 0.2 * R(), tone = 0.92 + 0.16 * R();
      const nor = q => [(q[0] - cx) / br * 0.75 + (q[0] - C0[0]) * 0.10, (q[1] - cy) / br * 0.8 + (q[1] - C0[1]) * 0.10 + 0.3, (q[2] - cz) / br * 0.75 + (q[2] - C0[2]) * 0.10];
      const col = kk => q => { const o = Math.hypot(q[0] - cx, (q[1] - cy) / SQ, q[2] - cz) / br, h = (q[1] - cy) / br, m = kk * tone * (0.42 + 0.60 * sm(0.45, 1.15, o)) * (0.70 + 0.38 * sm(-0.8, 0.8, h)) * (0.84 + 0.2 * sm(6, 10, q[1] - G)); return [0.140 * m * warm, 0.232 * m, 0.064 * m]; };
      // 속심: 틈으로만 보이는 어두운 잎 무더기(하늘이 덜 새게)
      const kr = br * (ci === 9 ? 0.85 : 0.60);
      for (let i = 0; i < IP.count; i += 3) { const v = lg.v, P = [0, 1, 2].map(k => { const px = IP.getX(i + k), py = IP.getY(i + k), pz = IP.getZ(i + k), j = 0.86 + 0.28 * hash(px * 3.1 + py * 5.7 + pz * 7.3 + ci); return [cx + px * kr * j, cy + py * kr * j * SQ, cz + pz * kr * j]; }), U = coreUV(kr * 0.55, kr * 0.55, i + ci * 31), cc = col(0.62);
        P.forEach((q, k) => { const n = norm(nor(q)), c = cc(q); lg.p.push(...q); lg.n.push(...n); lg.u.push(...U[k]); lg.c.push(...c); }); lg.i.push(v, v + 1, v + 2); lg.v += 3; }
      // 겉: 고르게 덮는 카드 + 셋 중 하나는 밖으로 솟아 윤곽을 깸, 밑은 아래에서 올려다본 잎
      const n = Math.round((LOW ? 26 : 74) * (br / 2.1) ** 1.6), m = LOW ? 5 : 14;
      for (let j = 0; j < n + m; j++) {
        const under = j >= n, jj = under ? j - n : j, yy = under ? -0.75 - 0.2 * R() : 1 - 1.75 * (j + 0.5) / n, ang = jj * 2.39996 + R() * 0.7, rr = Math.sqrt(Math.max(0, 1 - yy * yy)) * (under ? 0.4 + 1.1 * Math.sqrt((jj + 0.5) / m) : 1), d = [Math.cos(ang) * rr, yy, Math.sin(ang) * rr], out = !under && j % 3 === 2;
        const rad = br * (out ? 0.90 + R() * 0.20 : 0.76 + R() * 0.24), c = [cx + d[0] * rad, cy + d[1] * rad * SQ, cz + d[2] * rad]; if (buried(c, ci)) continue;
        const t = norm(cross([R() - 0.5, R() - 0.5, R() - 0.5], d)), f = norm(out ? t.map((q, i) => q + d[i] * (R() - 0.5) * 0.9) : d.map((q, i) => q + t[i] * (0.2 + R() * 0.7)));
        leafCard(lg, c, f, out ? d : cross(d, t), (LOW ? 0.92 : 0.56) * (0.75 + R() * 0.5) * (0.6 + br * 0.2), R() < 0.82 ? 0 : 1, col(0.88 + R() * 0.3), nor, out ? 0.4 : 0.26);
      }
    });
    ico.dispose();
    // 돌 단(0.9m)
    box(g, x, G + 0.43, z, 3.6, 0.45, 3.6, 0, TILE.concrete, hex("#d8d2c6"), { skip: "-y", ao: G });   // r1: 0.9m 돌 단(허리 엄폐)
    box(g, x, G + 0.91, z, 3.68, 0.04, 3.68, 0, TILE.concrete, hex("#ece6da"), { skip: "-y" });
    return { stone: g, leaf: lg };
  }

  // ───────── 마을 밖: 둘레 너머 먼 건물 덩어리(안개 속 윤곽) + 바깥 땅 ─────────
  function outskirts(world, G, B) {
    const g = new GB(), R = ISLE_SIM.rng(9191);
    // 12/23(여덟 번째 채점 '마을 뒤가 창문까지 똑같은 흰 상자'): 세 갈래 = 낮은 다세대(옥상 물탱크·계단실) · 상가(허리 띠) · 판상 아파트(옆벽은 창 없이 칠 띠). 한 덩이 그대로라 그리기 1번
    const pick = a => a[Math.floor(R() * a.length)], solid = { skip: "-y", unit: [0.02, 0.02] }, mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
    const body = (x, z, w, d, h, col, uw, uh, blank) => { const cy = G + h / 2 - 0.5, hy = h / 2 + 0.5, fl = Math.max(1, Math.round((h + 0.5) / uh)), n = q => Math.max(1, Math.round(q / uw));
      box(g, x, cy, z, w / 2, hy, d / 2, 0, 3, col, { skip: "-y+y-x+x", unit: blank === "z" ? [0.02, 0.02] : [n(w), fl] });
      box(g, x, cy, z, w / 2, hy, d / 2, 0, 3, col, { skip: "-y+y-z+z", unit: blank === "x" ? [0.02, 0.02] : [n(d), fl] });
      box(g, x, cy, z, w / 2, hy, d / 2, 0, 3, mul(col, 0.82), { skip: "-y-x+x-z+z", unit: [0.02, 0.02] });
      box(g, x, G + h + 0.35, z, w / 2 + 0.12, 0.35, d / 2 + 0.12, 0, 3, mul(col, 0.9), solid); };   // 옥상 난간 띠
    const tank = (x, z, top) => { const t = 0.55 + R() * 0.3; box(g, x, top + 0.9 + t, z, t, t, t, 0, 3, hex(pick(["#4a6f8c", "#a08c4e", "#858c90"])), solid); box(g, x, top + 0.5, z, t * 0.7, 0.5, t * 0.7, 0, 3, hex("#6a6c6c"), solid); };
    const low = (x, z, w, d) => { const h = 7 + Math.floor(R() * 4) * 2.9, col = hex(pick(["#94705f", "#836355", "#bfae92", "#c9c2b2", "#9fae9d", "#a99a86", "#b98f72"])); body(x, z, w, d, h, col, 2.7 + R() * 0.9, 2.9);
      box(g, x + (R() - 0.5) * w * 0.5, G + h + 1.4, z, 1.6, 1.4, 1.8, 0, 3, mul(col, 0.94), solid); if (R() < 0.75) tank(x + (R() < 0.5 ? -1 : 1) * w * 0.3, z + (R() - 0.5) * d * 0.4, G + h); };
    const shop = (x, z, w, d) => { const h = 16 + Math.floor(R() * 4) * 3.3, col = hex(pick(["#b8b6ae", "#8f9aa0", "#c2b49c", "#a8a49c", "#7f8a86"])); body(x, z, w, d, h, col, 2.4 + R() * 1.6, 3.3);
      box(g, x, G + 4.2, z, w / 2 + 0.18, 0.5, d / 2 + 0.18, 0, 3, hex(pick(["#9c4a38", "#3f6a72", "#7a6a48", "#54705a"])), solid); box(g, x + (R() - 0.5) * w * 0.4, G + h + 1.7, z, 2.2, 1.7, 2.0, 0, 3, mul(col, 0.88), solid); if (R() < 0.4) tank(x - w * 0.3, z, G + h); };
    const slab = (x, z, len, alongZ) => { const h = 27 + Math.floor(R() * 5) * 2.8, col = hex(pick(["#b9b3a5", "#a9aeac", "#bdae96", "#a2abb0"])), acc = hex(pick(["#7a96a4", "#a8715a", "#7f957c", "#a08a62"])), w = alongZ ? 11 : len, d = alongZ ? len : 11; body(x, z, w, d, h, col, 3.6, 2.8, alongZ ? "z" : "x");
      const e = len / 2 + 0.08; for (const s of [-1, 1]) { const o = alongZ ? [x, z + s * e, 2.1, 0.1] : [x + s * e, z, 0.1, 2.1]; box(g, o[0], G + h / 2, o[1], o[2], h / 2, o[3], 0, 3, acc, solid); }   // 옆벽 세로 칠 띠
      const k = Math.max(2, Math.round(len / 15)); for (let q = 0; q < k; q++) { const u = ((q + 0.5) / k - 0.5) * len; box(g, alongZ ? x : x + u, G + h + 1.6, alongZ ? z + u : z, 2.0, 1.6, 2.4, 0, 3, mul(col, 0.92), solid); } };   // 계단실 옥탑
    // 북쪽: 앞줄은 낮고 뒤로 갈수록 높게
    for (let x = -260; x <= 260;) { const w = 10 + R() * 9; if (R() < 0.72) low(x + w / 2, -148 - R() * 16, w, 9 + R() * 5); else shop(x + w / 2, -152 - R() * 14, w, 11 + R() * 4); x += w + 2 + R() * 7; }
    for (let x = -250; x <= 260;) { const len = 26 + R() * 16; if (R() < 0.62) { slab(x + len / 2, -205 - R() * 40, len, false); x += len + 8 + R() * 16; } else { shop(x + 8, -192 - R() * 25, 13 + R() * 6, 12); x += 22 + R() * 14; } }
    for (const sx of [-1, 1]) {
      for (let z = -140; z <= 110;) { const d = 10 + R() * 8; if (R() < 0.74) low(sx * (150 + R() * 14), z + d / 2, 9 + R() * 5, d); else shop(sx * (154 + R() * 12), z + d / 2, 11 + R() * 4, d); z += d + 2 + R() * 7; }
      for (let z = -130; z <= 100;) { const len = 24 + R() * 14; if (R() < 0.55) { slab(sx * (205 + R() * 35), z + len / 2, len, true); z += len + 8 + R() * 18; } else { shop(sx * (192 + R() * 24), z + 7, 12, 12 + R() * 6); z += 20 + R() * 16; } }
    }
    // 남쪽 바다 건너 방파제 + 등대 대신 붉은 등표(지어낸 것)
    box(g, 30, 0.6, 205, 120, 1.2, 4, 0, 3, hex("#a8a49a"), { skip: "-y", unit: [0.02, 0.02] });
    cyl(B.get("concrete", 0, 0), 150, 1.8, 205, 1.4, 7, 10, hex("#c8402e"), 2);
    return g;
  }

  let lastEnv = null;
  let lastRoof = null;
  function roofTex(world, G) {   // 지붕 높이(0~20m → 0~1) 위에서 본 그림: x -150~150, z -140~140
    const T = world.town, c = cvs(512, 512, (g) => {
      g.fillStyle = "#000"; g.fillRect(0, 0, 512, 512);
      const X = x => (x + 150) / 300 * 512, Z = z => (z + 140) / 280 * 512;
      const rect = (x, z, hw, hd, rot, h) => { const v = Math.max(0, Math.min(255, Math.round(h / 20 * 255))); g.fillStyle = `rgb(${v},${v},${v})`; const cb = Math.cos(rot), sb = Math.sin(rot); g.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, e], i) => { const px = X(x + a * hw * cb + e * hd * sb), pz = Z(z - a * hw * sb + e * hd * cb); i ? g.lineTo(px, pz) : g.moveTo(px, pz); }); g.closePath(); g.fill(); };
      for (const b of T.bl) { const rm = b.room, top = rm ? (rm.fy2 ? rm.top + 0.25 : rm.top + (b.pk || 0)) : G + b.h + (b.roof === "gable" ? b.pk || 0 : 0); rect(b.x, b.z, b.w / 2 + 0.3, b.d / 2 + 0.3, b.rot, top); }
      for (const o of T.it) { if (o.k === "fishshed") rect(o.x, o.z, 9.6, 5.6, 0, G + 4.7); else if (o.k === "pavilion") rect(o.x, o.z, o.hw + 0.6, o.hd + 0.6, 0, G + 3.7); }
    });
    const t = new THREE.CanvasTexture(c); t.flipY = false; return t;
  }
  // 12/25 약한 기기는 로딩 막대가 자주 움직이게 사이사이 쉼(yield). 가구·거리 모델이 짓는 도중에 오면 다 지어 붙은 뒤에 바꿈(H.onRoot)
  function build(world, opts, helpers) { const g = buildSteps(world, opts, helpers); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
  function* buildSteps(world, opts, helpers) {
    THREE = window.THREE; H = helpers; setLow(!!opts.mobile);
    const G = ISLE_SIM.TOWN.G, T = world.town, root = new THREE.Group(); root.userData.making = true;
    const later = H.onRoot || ((r, f) => { if (r.parent) f(); });
    const vid = H.VARIANTS[opts.variant] ? opts.variant : "day", V = H.VARIANTS[vid];
    // 마을: 해를 조금 높여(골목이 다 그늘에 묻히지 않게) · 안개는 조금 짙게(거리감)
    const sv = V.sun.slice(); if (sv[1] < 0.42) { const k = Math.hypot(sv[0], sv[2]); const t = Math.sqrt(1 - 0.42 * 0.42) / k; sv[0] *= t; sv[2] *= t; sv[1] = 0.42; }
    const sunDir = new THREE.Vector3(...sv).normalize();
    const fog = new THREE.FogExp2(V.fog[0], V.fog[1] * 1.15);
    H.ZONE_U.value = new THREE.Vector3(0, 0, 9999); H.WET_U.value = V.wet;
    const sky = H.makeSky(sunDir, V); root.add(sky); yield;
    root.add(H.farScene(world, V)); yield;
    const water = H.makeWater(world, sunDir, fog, V); root.add(water);
    const rain = V.rain ? H.makeRain(opts.mobile) : null; if (rain) root.add(rain);
    if (rain) {   // r1: 지붕 밑에는 비가 안 내림(지붕 높이 그림판으로 거름) + 사진기가 방 안이면 비를 숨김(update)
      rain.material.uniforms.uRoof = { value: (lastRoof && lastRoof.dispose(), lastRoof = roofTex(world, G)) };
      rain.material.vertexShader = rain.material.vertexShader.replace("uniform vec3 uCam;", "uniform vec3 uCam; uniform sampler2D uRoof;").replace("gl_Position =", "float rh = texture2D(uRoof, vec2((w.x + 150.0) / 300.0, (w.z + 140.0) / 280.0)).r * 20.0; if (rh > 0.05 && w.y < rh + 0.3) vA = 0.0;\n          gl_Position =");
      rain.material.needsUpdate = true;
    }
    yield; H.WEATHER_U.uHt.value = H.heightTexture(world); H.WEATHER_U.uHtMap.value = world.MAP; yield;
    const tier = opts.tex || (opts.mobile ? 512 : 1024);
    const M = makeMats(tier); yield;
    const signTex = signAtlas(ISLE_TOWN_SIGNS_DEF); M.sign.map = signTex; M.sign.needsUpdate = true; M.plaque.map = signTex; M.plaque.needsUpdate = true;
    M.vglass = H.lit(new THREE.MeshStandardMaterial({ vertexColors: true, color: "#55656e", roughness: 0.12, metalness: 0.3 }), 0.04, 0.3);   // 차 유리(환경 반사). 12/17: 꼭짓점 색(위가 밝은 하늘 비침 · 뒤 선팅 진하게)
    // r1: 환경 반사(Poly Haven CC0 HDRI 'small_harbor_01' 을 PMREM 으로). PC 256 · 폰 64 · 가장 낮은 단계는 끔. 마을 재질에만(섬·사람·총은 그대로)
    if (lastEnv) { lastEnv.dispose(); lastEnv = null; }
    if (opts.renderer && tier >= 512) {
      const img = new Image();
      img.onload = () => {
        const src = tier >= 1024 ? img : cvs(256, 128, g => g.drawImage(img, 0, 0, 256, 128));
        const et = new THREE.Texture(src); et.mapping = THREE.EquirectangularReflectionMapping; et.colorSpace = THREE.SRGBColorSpace; et.needsUpdate = true;
        const pm = new THREE.PMREMGenerator(opts.renderer), rt = pm.fromEquirectangular(et); pm.dispose(); et.dispose(); lastEnv = rt;
        const vk = { day: 1, dawn: 0.55, sunset: 0.8, rain: 0.7 }[vid] || 0.8;
        for (const [m, k] of [[M.glass, 0.75], [M.winatlas, 0.6], [M.vglass, 0.8], [M.shutter, 0.55], [M.metal, 0.5], [M.street, 0.35], [M.corrugated, 0.4], [M.plaster, 0.15], [M.brick, 0.12], [M.concrete, 0.15], [M.paintwood, 0.18], [M.rooftile, 0.15], [M.asphalt, 0.1], [M.pavers, 0.1], [M.cobble, 0.1], [M.yard, 0.1], [M.planks, 0.1]]) { m.envMap = rt.texture; m.envMapIntensity = k * vk; m.needsUpdate = true; }
      };
      img.src = "tex/town/env_harbor_1k.jpg?v=20261216";
    }
    const LOW = !!opts.mobile, QL = opts.qual != null ? opts.qual : LOW ? 1 : 2, trims = [];   // QL: 0 아주 낮음 · 1 낮음(폰) · 2 높음
    const D = opts.duel, qPad = (D && QL === 0) ? 10 : 24, nearD = (x, z, pad = qPad) => !D || Math.hypot(x - D.cx, z - D.cz) <= D.r + Math.min(pad, qPad);
    yield; loadFurn(); loadStreet(); const furn0 = FM.ready;   // 가구 모델로 지었는지(짓는 도중 도착하면 다 지은 뒤 다시 구움)
    const { B, inner, signs, glowG, poolG, coverG, coverHC, streetP, FB, farBox } = buildTownMeshes(world, opts, M, root, signTex);
    if (farBox && farBox.v && !(D && QL === 0)) { const fm = new THREE.Mesh(farBox.geo(), M.farwin); fm.castShadow = false; fm.receiveShadow = false; root.add(fm); }
    yield; const paint = buildGround(world, M, B); yield;
    const cardG = new GB();   // 5차: 화단 덤불·산울타리 잎 카드(M.cards, 그리기 1)
    // 12/24(12차 채점 '상가 앞이 빈 바닥 · 벽이 민 상자'): 담벼락 살림 = 화분 줄 · 빈 병 상자 · 엎어 둔 고무 대야 · 가스통 · 벽돌 더미.
    //  벽에서 0.5m 안, 허리 아래 높이의 그림만(판 계산·충돌·총알 그대로). 문·계단·다른 집 앞은 비움. 자리는 집 번호 해시로 고정(판 난수 안 씀)
    if (QL > 0) {
      const LL = (b, lx, lz) => { const c = Math.cos(b.rot), sn = Math.sin(b.rot); return [b.x + lx * c + lz * sn, b.z - lx * sn + lz * c]; };
      const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], put = window.ISLE_TOWN.wallKit = [];   // put: 자리 기록(바닥 그늘·시험)
      const inB = (x, z, m, me) => T.bl.some(o => { if (o === me) return false; const dx = x - o.x, dz = z - o.z, c = Math.cos(o.rot), sn = Math.sin(o.rot); return Math.abs(dx * c - dz * sn) < o.w / 2 + m && Math.abs(dx * sn + dz * c) < o.d / 2 + m; });
      const near = world.colliders.filter(c => c.room == null && c.y0 < G + 0.6 && c.y1 > G + 0.05 && (c.r || Math.max(c.hw, c.hd)) < 7);
      const blocked = (x, z) => near.some(c => { const dx = x - c.x, dz = z - c.z; if (c.r) return dx * dx + dz * dz < (c.r + 0.35) ** 2; const cc = Math.cos(c.rot || 0), sn = Math.sin(c.rot || 0); return Math.abs(dx * cc - dz * sn) < c.hw + 0.35 && Math.abs(dx * sn + dz * cc) < c.hd + 0.35; });
      const POT = ["#a8583a", "#8f4a34", "#6e6a64", "#b9b2a4", "#3f4a52"], CR = ["#c8a02c", "#2f6d4a", "#a83a2e", "#39618c"];
      for (const b of T.bl) {
        if (!nearD(b.x, b.z, 20)) continue;
        const hw = b.w / 2, hd = b.d / 2, R0 = hash(b.seed), dU = (R0 - 0.5) * (b.w - 2.2), shop = b.shop && !b.closed, ow = Math.min(b.w - 1, 4.6) / 2, room = b.kind === "room";
        const walls = room ? world.colliders.filter(c => c.tag === "wall" && c.room === b.room.i && c.y0 < G + 0.3) : null;
        const solid = (lx, lz) => { if (!room) return true; for (const o of [-0.75, -0.35, 0, 0.35, 0.75]) { const along = Math.abs(lz) > hd ? [lx + o, Math.sign(lz) * (hd - 0.1)] : [Math.sign(lx) * (hw - 0.1), lz + o], q = LL(b, ...along); if (!walls.some(w => (w.sh && w.sh.length ? w.sh : [w]).some(p => { const dx = q[0] - p.x, dz = q[1] - p.z, c = Math.cos(p.rot || 0), sn = Math.sin(p.rot || 0); return p.y0 < G + 0.4 && p.y1 > G + 1.9 && Math.abs(dx * c - dz * sn) < p.hw + 0.03 && Math.abs(dx * sn + dz * c) < p.hd + 0.03; }))) return false; } return true; };
        const sp = [];   // [lx, lz, 벽 따라 가는 축이 x 인가]
        for (const sd of [1, -1]) { if (sd < 0 && b.closed) continue; for (let k = 0, n = Math.max(2, Math.floor(b.w / 2.4)); k < n; k++) { const u = -hw + 0.7 + (b.w - 1.4) * (k + 0.5 * hash(b.seed + k * 7 + sd)) / n; if (sd > 0 && (shop ? (R0 >= 0.5 && Math.abs(u) < ow + 0.2) : Math.abs(u - dU) < 1.5)) continue; if (b.kind === "roof" && b.stair && sd < 0) continue; sp.push([u, sd * (hd + 0.26 + (sd > 0 && shop && Math.abs(u) < ow + 0.2 ? 0.14 : 0)), 1]); } }
        for (const sx of [1, -1]) if (!b.open || b.open[sx > 0 ? "r" : "l"]) for (let k = 0, n = Math.max(1, Math.floor(b.d / 3)); k < n; k++) sp.push([sx * (hw + 0.26), -hd + 1.5 + (b.d - 2.2) * (k + 0.5 * hash(b.seed + k * 11 + sx + 3)) / n, 0]);
        sp.forEach(([lx, lz, ax], i) => {
          const h = hash(b.seed * 1.7 + i * 5.3 + 2), q0 = LL(b, lx, lz); if (h > (LOW ? 0.3 : 0.8)) return;
          if (inB(q0[0], q0[1], 0.45, b) || blocked(q0[0], q0[1]) || !solid(lx, lz)) return;
          const kd = Math.floor(hash(b.seed + i * 3.9 + 17) * 8); put.push([+q0[0].toFixed(1), +q0[1].toFixed(1), kd, +(b.rot + (ax ? (lz > 0 ? 0 : Math.PI) : (lx > 0 ? 1 : -1) * Math.PI / 2)).toFixed(2)]);
          const r = k => hash(b.seed + i * 13 + k * 2.7), P = (u, o = 0) => LL(b, ax ? lx + u : lx + Math.sign(lx) * o, ax ? lz + Math.sign(lz) * o : lz + u), rot = b.rot + (ax ? 0 : Math.PI / 2);
          const cn = B.get("concrete", b.x, b.z, "trim"), mt = cn, c0 = cn.c.length, lf = B.get("leaf", 0, 0), seg = LOW ? 7 : 11;
          if (kd < 4) {   // 화분 줄
            const n = 2 + Math.floor(r(1) * 3); for (let j = 0; j < n; j++) { const u = (j - (n - 1) / 2) * 0.36 + (r(j + 2) - 0.5) * 0.08, q = P(u, (r(j + 5) - 0.5) * 0.08), rr = 0.1 + r(j + 9) * 0.05, ph = 0.17 + r(j + 12) * 0.13, c = hex(POT[Math.floor(r(j + 15) * 5)]);
              cyl(cn, q[0], G, q[1], rr * 0.86, ph * 0.8, seg, mul(c, 0.82), 1.4, { open: true }); cyl(cn, q[0], G + ph * 0.78, q[1], rr, ph * 0.22, seg, c, 1.4); cyl(lf, q[0], G + ph, q[1], rr * 0.84, 0.004, seg, hex("#2c2018"), 1);
              cardBush(cardG, q[0], G + ph + rr * (0.7 + r(j + 18) * 0.7), q[1], rr * (1.5 + r(j + 20) * 0.8), rr * (1.1 + r(j + 22) * 1.3), b.seed + i * 9 + j, 0.85 + 0.35 * r(j + 24)); }
          } else if (kd === 4) {   // 빈 병 상자 쌓기(플라스틱, 옆에 손잡이 구멍)
            const n = 1 + Math.floor(r(1) * 2.4), c = hex(CR[Math.floor(r(3) * 4)], 0.75); for (let w = 0; w < (r(4) < 0.5 ? 2 : 1); w++) for (let j = 0; j < Math.max(1, n - w); j++) { const q = P(w * 0.47 - 0.12, (r(j + 6) - 0.5) * 0.05), y = G + 0.14 + j * 0.285, k = 0.85 + 0.2 * r(j + w * 3 + 8), cc = mul(c, k), dk = mul(c, 0.42), rt = rot + (r(j + w + 10) - 0.5) * 0.12;
              box(mt, q[0], y, q[1], 0.215, 0.125, 0.155, rt, 1, cc, { skip: "-y+y" }); box(mt, q[0], y + 0.135, q[1], 0.225, 0.012, 0.165, rt, 1, cc, { skip: "-y+y" }); box(mt, q[0], y + 0.09, q[1], 0.205, 0.004, 0.145, rt, 1, dk, { skip: "-y" }); box(mt, q[0], y + 0.05, q[1], 0.075, 0.026, 0.158, rt, 1, dk, { skip: "-y+y-x+x" });
              if (!LOW) for (const yy of [-0.03, -0.085]) box(mt, q[0], y + yy, q[1], 0.2175, 0.007, 0.1575, rt, 1, dk, { skip: "-y+y" });
              if (!LOW && j === Math.max(1, n - w) - 1) for (let m = 0; m < 6; m++) if (r(m + 30) < 0.7) { const cq = Math.cos(rt), sq = Math.sin(rt), ox = (m % 3 - 1) * 0.13, oz = (m < 3 ? -1 : 1) * 0.07; cyl(mt, q[0] + ox * cq + oz * sq, y + 0.06, q[1] - ox * sq + oz * cq, 0.028, 0.1, 6, hex(m % 2 ? "#3c5a34" : "#5a3a20"), 1); } }
          } else if (kd === 5) {   // 엎어 둔 고무 대야 + 양동이
            const c = hex("#7d3a2e"), q = P(-0.1, 0.05), n = 1 + Math.floor(r(2) * 3); for (let j = 0; j < n; j++) { cyl(mt, q[0], G + j * 0.05, q[1], 0.27, 0.035, seg + 3, mul(c, 0.9), 1); } cyl(mt, q[0], G + n * 0.05 - 0.02, q[1], 0.235, 0.2, seg + 3, c, 1); cyl(mt, q[0], G + n * 0.05 + 0.18, q[1], 0.205, 0.012, seg + 3, mul(c, 0.75), 1);
            const p = P(0.33, -0.02); cyl(mt, p[0], G, p[1], 0.12, 0.25, seg, hex("#4d7590"), 1, { open: true }); cyl(mt, p[0], G + 0.24, p[1], 0.133, 0.022, seg, hex("#5d86a2"), 1); cyl(mt, p[0], G + 0.262, p[1], 0.11, 0.002, seg, hex("#1c2830"), 1);
          } else if (kd === 6) {   // 가스통(회색, 목 테) 한둘 + 벽 조절기
            for (let j = 0; j < (r(1) < 0.6 ? 2 : 1); j++) { const q = P(j * 0.36 - 0.18), c = hex(j ? "#6f777a" : "#7f8683", 0.9); cyl(mt, q[0], G + 0.02, q[1], 0.148, 0.05, seg, mul(c, 0.6), 1); cyl(mt, q[0], G + 0.07, q[1], 0.152, 0.52, seg, c, 1); cyl(mt, q[0], G + 0.59, q[1], 0.128, 0.05, seg, c, 1); cyl(mt, q[0], G + 0.64, q[1], 0.07, 0.03, seg, mul(c, 0.8), 1); cyl(mt, q[0], G + 0.67, q[1], 0.03, 0.09, 6, hex("#a08a4a"), 1); cyl(mt, q[0], G + 0.36, q[1], 0.1535, 0.03, seg, hex("#7c3a30"), 1, { open: true });
              for (const o of [-0.09, 0.09]) { const e = P(j * 0.36 - 0.18 + o); box(mt, e[0], G + 0.69, e[1], 0.01, 0.05, 0.045, rot, 1, mul(c, 0.8), {}); } }
          } else {   // 벽돌 더미
            { const bk = B.get("concrete", b.x, b.z, "trim"); for (let y = 0; y < 3; y++) for (let j = 0; j < 4 - y; j++) { const q = P((j - (3 - y) / 2) * 0.215 + (r(y * 4 + j) - 0.5) * 0.02); box(bk, q[0], G + 0.045 + y * 0.09, q[1], 0.1, 0.042, 0.15, rot + (r(y * 5 + j + 3) - 0.5) * 0.12, 1.4, hex(["#8e4a36", "#9c5640", "#7c4030"][(y + j) % 3]), { skip: "-y" }); } }
          }
          // 바닥·벽 쪽 때: 아래로 갈수록 어둡게 + 꼭짓점마다 조금씩 다르게
          for (let v = c0 / 3; v < cn.c.length / 3; v++) { const y = cn.p[v * 3 + 1] - G, k = (kd < 4 ? 1.25 : kd === 7 ? 1.7 : kd === 4 ? 3.4 : 2.4) * (0.6 + 0.4 * Math.min(1, y / 0.35)) * (0.86 + 0.14 * hash(v * 1.3 + cn.p[v * 3] * 7)); for (let m = 0; m < 3; m++) cn.c[v * 3 + m] *= k; }        });
      }
    }
    // r1: 마당 돌담 · 정자(묶음에 넣으므로 묶음→그물 앞에서)
    for (const p of T.it.filter(o => o.k === "swall" && nearD(o.x, o.z, 22))) {
      const g = B.get("brick", p.x, p.z), cap = B.get("concrete", p.x, p.z, "trim");
      box(g, p.x, G + 0.55, p.z, p.hw, 0.55, 0.4, p.rot, TILE.brick, hex("#e8dcd0"), { skip: "-y", ao: G });
      if (QL > 0) {   // 12/17: 화단 돌담 위 = 흙 + 낮은 꽃나무 덩이(0.3m 안, 잎 재질) — 돌담 테두리 갓돌
        const lf = B.get("leaf", 0, 0), c = Math.cos(p.rot), sn = Math.sin(p.rot), Rf = ISLE_SIM.rng(Math.round(p.x * 13 + p.z * 7) + 99);
        for (const sz of [-1, 1]) { const q = [p.x + sz * 0.34 * sn, p.z + sz * 0.34 * c]; box(cap, q[0], G + 1.15, q[1], p.hw + 0.06, 0.05, 0.08, p.rot, TILE.concrete, CONC[0], {}); }
        for (const sx of [-1, 1]) { const q = [p.x + sx * (p.hw - 0.02) * c, p.z - sx * (p.hw - 0.02) * sn]; box(cap, q[0], G + 1.15, q[1], 0.06, 0.05, 0.4, p.rot, TILE.concrete, CONC[0], {}); }
        box(lf, p.x, G + 1.13, p.z, p.hw - 0.06, 0.03, 0.27, p.rot, 1, hex("#3a2a1e"), { skip: "-y" });
        // 4차 비평 '줄 맞춘 장난감 브로콜리': 크기 0.7~1.3배 · 높이 ±0.1m · 옆으로 붙은 작은 덩이(높음만) — 고정 자리 해시(판 난수 안 씀). 폰은 덩이 절반
        const hs = Math.round(p.x * 31 + p.z * 17);
        for (let u = -p.hw + 0.22, k = 0; u < p.hw - 0.15; k++, u += (LOW ? 0.6 : 0.34) + hash(hs + k * 7.7) * 0.12) { const h1 = hash(hs + k * 3.1), h2 = hash(hs + k * 5.3 + 1), h3 = hash(hs + k * 9.7 + 2), sc = 0.7 + 0.6 * h1, r = (LOW ? 0.21 : 0.15) * sc, lz = (h2 - 0.5) * 0.18, x = p.x + u * c + lz * sn, z = p.z - u * sn + lz * c, gk = 0.78 + h3 * 0.4, yb = G + 1.16 + r * 0.42 + (h2 - 0.5) * 0.2;
          const gc = [0.075 * gk, (0.15 + 0.04 * h1) * gk, 0.055 * gk];
          void gc; cardBush(cardG, x, Math.max(G + 1.1 + r * 0.3, yb) + r * 0.25, z, r * 1.55, r * 1.05, hs + k, 0.85 + 0.3 * h3);
          if (!LOW) { const o = (h3 - 0.5) * 0.3 + (h3 < 0.5 ? -0.14 : 0.14), r2 = r * (0.6 + 0.25 * h2); cardBush(cardG, x + o * c, G + 1.15 + r2 * 0.8, z - o * sn, r2 * 1.5, r2 * 0.95, hs + k + 50, 0.8 + 0.2 * h2); }
          if (Rf() < 0.4 && !LOW) { const fc = hex(["#b8566a", "#d8b84a", "#e4e0d6", "#8a62a8"][Math.floor(Rf() * 4)]); for (let m = 0; m < 3; m++) blob(lf, x + (Rf() - 0.5) * r, Math.max(G + 1.1 + r * 0.3, yb) + r * 0.55, z + (Rf() - 0.5) * r, 0.045, 0.035, fc, Rf() * 9); } }
      } else box(cap, p.x, G + 1.13, p.z, p.hw + 0.06, 0.04, 0.46, p.rot, TILE.concrete, CONC[0], {});
    }
    // 12/17 BK '광장 랜드마크 실사': 마을 표지석(다듬은 화강암 비석 + 두 단 받침 + 위 모따기 + 앞면 새긴 글씨). 판 계산 모양(받침 1.18×0.52×0.2 · 판 1.0×0.2×1.25)과 같게
    const plq = new GB();
    for (const p of T.it.filter(o => o.k === "marker")) {
      const c = Math.cos(p.rot), sn = Math.sin(p.rot), W = (lx, y, lz) => [p.x + lx * c + lz * sn, y, p.z - lx * sn + lz * c], cg = B.get("concrete", 0, 0), GR = hex("#c6cacc", 1.7), DK = hex("#b6babc", 1.5);   // 4차: 거의 검게 나와 밝은 화강암 빛으로(콘크리트 결 × 1.7)
      box(cg, p.x, G + 0.06, p.z, 1.18, 0.06, 0.52, p.rot, TILE.concrete, DK, { skip: "-y", ao: G });
      box(cg, p.x, G + 0.16, p.z, 1.08, 0.04, 0.42, p.rot, TILE.concrete, GR, { skip: "-y" });
      box(cg, p.x, G + 0.75, p.z, 1.0, 0.55, 0.2, p.rot, 0.9, GR, { skip: "-y+y", vc: q => { const k = 0.78 + 0.22 * Math.min(1, (q[1] - G - 0.2) / 0.6); return [GR[0] * k, GR[1] * k, GR[2] * k]; } });
      const T0 = [[-1.0, -0.2], [1.0, -0.2], [1.0, 0.2], [-1.0, 0.2]], T1 = [[-0.86, -0.08], [0.86, -0.08], [0.86, 0.08], [-0.86, 0.08]], y0 = G + 1.3, y1 = G + 1.45;   // 5차: 모따기 키움   // 위 모따기(네 비탈 + 윗면)
      for (let k = 0; k < 4; k++) { const a0 = T0[k], a1 = T0[(k + 1) % 4], b0 = T1[k], b1 = T1[(k + 1) % 4]; face(cg, [W(a1[0], y0, a1[1]), W(a0[0], y0, a0[1]), W(b0[0], y1, b0[1]), W(b1[0], y1, b1[1])], 0.9, GR, {}); }
      face(cg, [W(-0.86, y1, 0.08), W(0.86, y1, 0.08), W(0.86, y1, -0.08), W(-0.86, y1, -0.08)], 0.9, GR, { ax: [c, -sn] });
      // 5차: 화강암 점무늬(밝고 어두운 알갱이, 바탕 투명 칸 0,320 256×192) — 앞·뒤·옆 면에 0.003m 띄워
      const SU = [[8 / 1024, 1 - 504 / 1024], [248 / 1024, 1 - 504 / 1024], [248 / 1024, 1 - 328 / 1024], [8 / 1024, 1 - 328 / 1024]];   // 6차: 옆 칸 번짐(노란 점) 막게 8px 안쪽
      for (const sd of [1, -1]) { const S2 = (lx, y) => W(sd * lx, y, sd * 0.203); plq.tri4([S2(-0.99, G + 0.21), S2(0.99, G + 0.21), S2(0.99, G + 1.29), S2(-0.99, G + 1.29)], [sd * sn, 0, sd * c], SU, [1, 1, 1]);
        const S3 = (lz, y) => W(sd * 1.003, y, -sd * lz); plq.tri4([S3(-0.19, G + 0.21), S3(0.19, G + 0.21), S3(0.19, G + 1.29), S3(-0.19, G + 1.29)], [sd * c, 0, -sd * sn], SU.map(([u, v], i) => [i === 1 || i === 2 ? 72 / 1024 : 8 / 1024, v]), [1, 1, 1]); }
      const pw = 0.84, ph = LOW ? 0.315 * 140 / 192 : 0.315, Q = (lx, ly) => W(lx, G + 0.83 + (LOW ? 0.315 - ph : 0) + ly, 0.204), vb = LOW ? 1 - 460 / 1024 : 1 - 512 / 1024;   // 5차: 폰은 아래 작은 글씨 줄을 잘라 냄(뭉개짐)
      plq.tri4([Q(-pw, -ph), Q(pw, -ph), Q(pw, ph), Q(-pw, ph)], [sn, 0, c], [[0.5, vb], [1, vb], [1, 1 - 320 / 1024], [0.5, 1 - 320 / 1024]], [1, 1, 1]);
    }
    // 12/17: 가로등 아래 빛(밝은 판)
    for (const p of T.it.filter(o => o.k === "lamp" && nearD(o.x, o.z, 24))) { const r = p.z > 110 ? Math.PI / 2 : p.x < 0 ? 0 : Math.PI, c = Math.cos(r), sn = Math.sin(r); box(glowG, p.x + 1.12 * c, G + 4.006, p.z - 1.12 * sn, 0.24, 0.003, 0.12, r, 1, hex("#fff2cc", 1.6), { skip: "+y" }); }
    for (const p of T.it.filter(o => o.k === "pavilion" && nearD(o.x, o.z, 24))) {
      const { x, z, hw, hd } = p, wd = B.get("planks", x, z), cc = B.get("concrete", x, z), pw = B.get("paintwood", x, z);
      box(cc, x, G + 0.22, z, hw, 0.22, hd, 0, TILE.concrete, CONC[1], { skip: "-y", ao: G });
      box(wd, x, G + 0.5, z, hw + 0.05, 0.05, hd + 0.05, 0, TILE.planks, hex("#c8a27a"), { skip: "-y" });
      for (const k of [0, 1]) box(cc, x, G + 0.12 + k * 0.2 - 0.1, z + hd + 0.35 - k * 0.2, 1.4, 0.1 + k * 0.1, 0.2, 0, TILE.concrete, CONC[0], { skip: "-y" });   // 디딤돌
      box(pw, x, G + 1.0, z - hd + 0.12, hw, 0.45, 0.12, 0, TILE.paintwood, hex("#8a4434", 1.3), { skip: "-y" });   // 뒤 난간벽
      box(pw, x, G + 1.47, z - hd + 0.12, hw + 0.04, 0.03, 0.16, 0, TILE.paintwood, hex("#3a2a20"), {});
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(pw, x + sx * (hw - 0.2), G + 0.55, z + sz * (hd - 0.2), 0.14, 2.9, 12, hex("#8a4032", 1.35), 1);
      box(pw, x, G + 3.35, z, hw + 0.1, 0.1, hd + 0.1, 0, TILE.paintwood, hex("#7a4a36", 1.3), { cols: { "-y": hex("#a87a58", 3.6) } });   // 도리(r2: 밑에서 보면 새까맣던 것 → 밝은 나무색)
      const rf = B.get("rooftile", x, z), eh = hw + 0.7, ed = hd + 0.7, y0 = G + 3.45, y1 = G + 4.5, rx = 1.3;
      const quads = [[[-eh, y0, ed], [eh, y0, ed], [rx, y1, 0], [-rx, y1, 0]], [[eh, y0, -ed], [-eh, y0, -ed], [-rx, y1, 0], [rx, y1, 0]]];
      for (const q of quads) face(rf, q.map(v => [x + v[0], v[1], z + v[2]]), TILE.rooftile, hex("#7a8a94"), { unit: [3, 2] });
      for (const sx of [-1, 1]) { const T3 = [[sx * eh, y0, sx * ed], [sx * eh, y0, -sx * ed], [sx * rx, y1, 0]].map(v => [x + v[0], v[1], z + v[2]]), n = norm(cross(sub(T3[1], T3[0]), sub(T3[2], T3[0]))), v = rf.v; for (const q of T3) { rf.p.push(...q); rf.n.push(...n); rf.u.push(q[2] / 2, q[1] / 2); rf.c.push(...hex("#7a8a94")); } rf.i.push(v, v + 1, v + 2); rf.v += 3; }
      box(B.get("infloor", x, z), x, G + 3.44, z, eh, 0.02, ed, 0, TILE.infloor, hex("#e8c8a0", 2.8), { skip: "+y+x-x+z-z" });   // 처마 밑(r2: 서까래 나무 + 꼭짓점 색 올림 — 그늘에서도 나뭇결이 보이게)
      for (let k = -3; k <= 3; k++) box(B.get("paintwood", x, z), x + k * eh / 3.5, G + 3.4, z, 0.06, 0.04, ed - 0.05, 0, TILE.paintwood, hex("#8a5a3a", 2.6), { skip: "+y" });   // 서까래
    }
    yield;
    { const m = new THREE.Mesh(paint.geo(), M.paint); m.receiveShadow = true; root.add(m); }
    if (signs.v) { const m = new THREE.Mesh(signs.geo(), M.sign); m.receiveShadow = true; m.castShadow = false; root.add(m); }
    if (plq.v) { const m = new THREE.Mesh(plq.geo(), M.plaque); m.receiveShadow = true; m.castShadow = false; root.add(m); }
    // r1: 밝은 등 · 빛 웅덩이(한 번씩 그림)
    if (glowG.v) { const m = new THREE.Mesh(glowG.geo(), M.glow); m.userData.cat = "glow"; root.add(m); }
    if (poolG.v) { const m = new THREE.Mesh(poolG.geo(), M.pool); m.renderOrder = 2; m.userData.cat = "pool"; root.add(m); }
    // r1: 건물 밑동 접지 그늘 띠(0.6m, 벽 쪽 진하고 바깥으로 옅어짐) — InstancedMesh 하나
    if (QL > 0) { const strips = [], inR = (r, x, z) => x > r[0] && x < r[1] && z > r[2] && z < r[3];
      for (const b of T.bl) { if (D && !nearD(b.x, b.z, 24)) continue; const cb = Math.cos(b.rot), sb = Math.sin(b.rot);
        for (const [nx, nz, len, off] of [[0, 1, b.w, b.d / 2], [0, -1, b.w, b.d / 2], [1, 0, b.d, b.w / 2], [-1, 0, b.d, b.w / 2]]) {
          const ox = nx * cb + nz * sb, oz = -nx * sb + nz * cb, mx = b.x + ox * (off + 0.3), mz = b.z + oz * (off + 0.3);
          const y = T.streets.some(r => inR(r, mx, mz)) ? G - 0.03 : inR(T.square, mx, mz) || inR(T.quay, mx, mz) ? G + 0.012 : G + 0.085;
          strips.push({ x: mx, z: mz, y, a: Math.atan2(ox, oz), len }); } }
      if (!(D && QL === 0)) {
        const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
        const sm = instancedList(g, M.contact, strips, (o, q) => { o.position.set(q.x, q.y, q.z); o.rotation.set(0, q.a, 0); o.scale.set(q.len + 0.2, 1, 0.6); }, false); sm.receiveShadow = false; sm.renderOrder = 1; sm.userData.cat = "contact"; root.add(sm);
      } }
    // 마을 밖 땅(먼 쪽은 안개) + 먼 건물 윤곽
    { const g = B.get("yard", 0, 0, "ground"), c = hex("#b0aca4"); for (const r of [[-700, -140, -700, 119], [140, 700, -700, 119], [-140, 140, -700, -130]]) face(g, [[r[0], G - 0.06, r[3]], [r[1], G - 0.06, r[3]], [r[1], G - 0.06, r[2]], [r[0], G - 0.06, r[2]]], 6, c, { ax: [1, 0] });
      if (!(D && QL === 0)) { const o = new THREE.Mesh(outskirts(world, G, B).geo(), M.farwin); o.castShadow = false; o.receiveShadow = false; root.add(o); } }
    // 방 안 살림(가까운 집만 그림, 결투장 약한 기기는 생략)
    const inMeshes = [], MIN = {};
    const mkInner = inner => { if (D && QL === 0) return; const cell = new Map(); for (const q of inner) { const k = Math.floor(q.x / 40) + "," + Math.floor(q.z / 40); (cell.get(k) || cell.set(k, []).get(k)).push(q); }
      for (const [, list] of cell) {
        const grp = new THREE.Group(); grp.visible = false; grp.userData.cat = "interior";
        for (const mat of ["planks", "paintwood", "metal", "fabric", "furn"]) {
          const dst = new GB(); for (const q of list) { const src = q.ins[mat], v0 = dst.v; for (let i = 0; i < src.p.length; i++) dst.p.push(src.p[i]); for (let i = 0; i < src.n.length; i++) dst.n.push(src.n[i]); for (let i = 0; i < src.u.length; i++) dst.u.push(src.u[i]); for (let i = 0; i < src.c.length; i++) dst.c.push(src.c[i]); for (const i of src.i) dst.i.push(i + v0); dst.v += src.v; }
          if (dst.v) { const m = new THREE.Mesh(dst.geo(), MIN[mat] || (MIN[mat] = mat === "furn" || mat === "fabric" ? M[mat] : inMat(M[mat]))); m.receiveShadow = true; m.userData.cat = "interior"; grp.add(m); }
        }
        root.add(grp); inMeshes.push({ grp, hs: list.map(q => [q.x, q.z]) });
      } };
    yield; mkInner(inner);
    // 12/16 비평 r4 '2층 가구 무늬가 틀림(분홍·초록 물방울 상자·새까만 상자)': 가구 모델이 늦게 오면 그 전에 구운 예전 상자 대신 방 안 살림만 다시 구움
    const reFurn = () => later(root, () => {   // 판이 이미 바뀌었으면 안 함
      const vis0 = inMeshes.map(q => q.grp.visible);
      for (const q of inMeshes.splice(0)) { root.remove(q.grp); q.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
      mkInner(buildTownMeshes(world, opts, M, new THREE.Group(), signTex, true).inner);
      void vis0;
      if (window.__isleWarm) setTimeout(window.__isleWarm, 0);   // 12/16 초반 렉: 늦게 온 가구 셰이더도 미리 번역
    });
    if (!furn0) { if (FM.ready) reFurn(); else FM.cbs.push(reFurn); }
    yield;
    const COVER_U = { uCamP: { value: new THREE.Vector2(0, 0) }, uIn: { value: 52 } };
    if (coverG.v) {   // 먼 엄폐 상자: 집 가운데가 방 안 살림 거리(uIn) 안이면 꼭짓점을 화면 밖으로(그 집 칸은 모델이 보임) → 둘 다 안 보이는 틈 없음
      const g = coverG.geo(); g.setAttribute("hc", new THREE.Float32BufferAttribute(coverHC, 2));
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
      m.onBeforeCompile = sh => { sh.uniforms.uCamP = COVER_U.uCamP; sh.uniforms.uIn = COVER_U.uIn;
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 hc; uniform vec2 uCamP; uniform float uIn;").replace("#include <project_vertex>", "#include <project_vertex>\n if (distance(uCamP, hc) < uIn) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);"); };
      m.customProgramCacheKey = () => "town-cover";
      const cm = new THREE.Mesh(g, m); cm.receiveShadow = true; cm.userData.cat = "cover"; root.add(cm);
    }
    // 소품
    const PG = propGeos(LOW, QL), it = T.it, by = k => D ? it.filter(o => o.k === k && nearD(o.x, o.z, k === "bigtree" || k === "pole" ? 28 : 20)) : it.filter(o => o.k === k);
    // r2(감독관 '폰 그리기 호출 여유 부족'): 되풀이 소품도 InstancedMesh 대신 재질 덩어리(core)에 구워 넣음 → 소품 종류가 늘어도 호출 수 그대로
    const _o = new THREE.Object3D(), _c = new THREE.Color(), _nm = new THREE.Matrix3(), _v = new THREE.Vector3();
    function bake(geo, mat, list, setup, tgt) {
      const g = tgt ? tgt[mat] : B.get(mat, 0, 0), P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, C = geo.attributes.color, I = geo.index;
      for (const itm of list) {
        _o.position.set(0, 0, 0); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1); _c.setRGB(1, 1, 1); const c = setup(_o, itm, _c) || _c; _o.updateMatrix(); _nm.getNormalMatrix(_o.matrix); const v0 = g.v;
        for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(_o.matrix); g.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); g.n.push(_v.x, _v.y, _v.z); g.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); g.c.push((C ? C.getX(i) : 1) * c.r, (C ? C.getY(i) : 1) * c.g, (C ? C.getZ(i) : 1) * c.b); }
        for (let i = 0; i < I.count; i++) g.i.push(v0 + I.getX(i)); g.v += P.count;
      }
    }
    yield; const sqBlobs = [];
    const rotY = (o, x, y, z, r) => { o.position.set(x, y, z); o.rotation.set(0, r || 0, 0); };
    const VEH_COL = ["#d6d6cf", "#56708c", "#8e4a40", "#c9c2ad", "#5f7561", "#8d8f8b"];   // 12/17: 바랜 흰·파랑·팥빛 빨강·크림·풀빛 초록·회색(선명한 장난감 색 대신)
    const CONT_COL = ["#e0603e", "#4a86c8", "#56aa76", "#f0b848", "#b0b6ba"];
    const CR = [[1, 1, 1], [0.86, 0.88, 0.92], [1.08, 0.98, 0.84], [0.80, 0.76, 0.72]];   // 바랜 회색 · 새 나무 · 묵은 갈색
    bake(PG.crate, "planks", by("crate"), (o, p, c) => { rotY(o, p.x, p.y, p.z, p.rot); o.scale.setScalar(p.s); const q = CR[Math.floor(hash(p.x * 1.3 + p.z * 2.7 + p.y) * 4) % 4]; return c.setRGB(q[0], q[1], q[2]); });
    { const pl = by("pallet"), list = []; for (const p of pl) for (let k = 0; k < Math.max(1, Math.min(4, p.n)); k++) list.push({ ...p, y: G + k * 0.15 });
      bake(PG.pallet, "planks", list, (o, p) => rotY(o, p.x, p.y, p.z, p.rot));
      bake(PG.load, "concrete", pl, (o, p, c) => { rotY(o, p.x, G + Math.max(1, Math.min(4, p.n)) * 0.15, p.z, p.rot); o.scale.set(1, (0.15 * p.n + 0.45 - Math.max(1, Math.min(4, p.n)) * 0.15) / 1, 1); return c.set(["#f2efe6", "#e6dcc6", "#e2e4e2"][p.n % 3]); }); }
    bake(PG.barrel, "metal", by("barrel"), (o, p, c) => { rotY(o, p.x, G, p.z, p.x); return c.set(["#4a6278", "#8a5546", "#55685a", "#a08a52"][(Math.abs(Math.round(p.x * 7 + p.z * 3))) % 4]); });
    bake(PG.jersey, "concrete", by("jersey"), (o, p) => rotY(o, p.x, G, p.z, p.rot));
    {   // 12/23 차: 구운 모델(tools/isle_veh_truck.py → models/island/truck[_lite].glb, tex/veh/truck_*) 전부를 한 덩어리로(그리기 +1, 대신 유리·금속 덩어리는 그만큼 가벼움). 자리·충돌은 그대로
      const tk = by("truck"), vn = by("van"), at = (o, p) => rotY(o, p.x, G, p.z, p.rot), lite = LOW || QL < 2;
      const list = tk.map((p, i) => ({ x: p.x, z: p.z, rot: p.rot, col: VEH_COL[p.col % 6], cargo: i % 3 === 0 })).concat(vn.map(p => ({ van: true, x: p.x, z: p.z, rot: p.rot, col: VEH_COL[(p.col + 2) % 6] })));
      const old = () => {   // 모델을 못 받으면 예전 코드 모양
        const V = vehGeos(!lite), t = { metal: new GB(), vglass: new GB() };
        bake(V.truckP, "metal", tk, (o, p, c) => { at(o, p); return c.set(VEH_COL[p.col % 6]); }, t); bake(V.truckF, "metal", tk, at, t); bake(V.truckG, "vglass", tk, at, t);
        bake(V.vanP, "metal", vn, (o, p, c) => { at(o, p); return c.set(VEH_COL[(p.col + 2) % 6]); }, t); bake(V.vanF, "metal", vn, at, t); bake(V.vanG, "vglass", vn, at, t);
        for (const k in t) if (t[k].v) { const m = new THREE.Mesh(t[k].geo(), M[k]); m.castShadow = !LOW; m.receiveShadow = true; m.userData.cat = "townveh"; root.add(m); }
      };
      { const near = p => !lite && (!D || Math.hypot(p.x - D.cx, p.z - D.cz) < D.r - 6), VH = lite ? null : vehTrim(true), VL = vehTrim(false);   // 결투장에서 싸움터 밖 차는 가벼운 띠
        if (VH) { bake(VH.truck, "leaf", tk.filter(near), at); bake(VH.van, "leaf", vn.filter(near), at); } bake(VL.truck, "leaf", tk.filter(p => !near(p)), at); bake(VL.van, "leaf", vn.filter(p => !near(p)), at); }
      const info = window.ISLE_TOWN.vehInfo = { truck: 0, van: 0, cargo: [0, 0], n: [tk.length, vn.length] };   // 시험용(차 한 대 삼각형)
      if (list.length) { if (window.ISLE_VEH && window.ISLE_VEH.town) window.ISLE_VEH.town(list, G, lite, m => { if (!m) return old(); m.userData.cat = "townveh"; m.castShadow = !LOW; root.add(m); const n = window.ISLE_VEH.townTri; if (n) { info.truck = n.truck; info.van = n.van; info.cargo[0] = n.cargo; } if (window.__isleWarm) setTimeout(window.__isleWarm, 0); }); else old(); }
    }
    yield; bake(PG.stall, "paintwood", by("stall"), (o, p) => rotY(o, p.x, G, p.z, p.rot));
    bake(PG.canopy, "awning", by("stall"), (o, p, c) => { rotY(o, p.x, G, p.z, p.rot); return c.set(["#96604f", "#6a8296", "#6d8570", "#ab9268", "#d2ccbe"][p.col % 5]); });
    if (QL > 0) bake(PG.stallGoods, "leaf", by("stall"), (o, p) => rotY(o, p.x, G, p.z, p.rot));   // 12/17: 바구니·물건 더미·소금 자루
    bake(PG.benchW, "planks", by("bench"), (o, p) => rotY(o, p.x, G, p.z, p.rot)); bake(PG.benchF, "metal", by("bench"), (o, p) => rotY(o, p.x, G, p.z, p.rot));
    for (const p of by("stool")) { if (QL < 2) {   // 5차: 폰(낮음)은 모델 대신 상자 다리 넷 + 앉는 판(원통 말고)
        const wg = B.get("leaf", 0, 0), c = Math.cos(p.rot), sn = Math.sin(p.rot), wc = hex("#d8d6d0"), sc = hex("#d8d6d0");   // 8차: 무늬 없는 밝은 회색(PC 모델 흰 회색과 같게)   // 6차: PC 모델(흰 회색 칠)과 같은 빛
        for (const [lx, lz] of [[-0.14, -0.14], [0.14, -0.14], [0.14, 0.14], [-0.14, 0.14]]) box(wg, p.x + lx * c + lz * sn, G + 0.27, p.z - lx * sn + lz * c, 0.022, 0.27, 0.022, p.rot, 1, wc, { skip: "-y+y" });
        box(wg, p.x, G + 0.56, p.z, 0.19, 0.02, 0.19, p.rot, 1, sc, {}); continue; }
      streetP.push({ key: "stool", x: p.x, y: G, z: p.z, rot: p.rot, w: 0.4, h: 0.58, d: 0.42, t: WHITE }); cyl(FB.metal, p.x, G, p.z, 0.18, 0.56, 8, hex("#9aa0a0"), 1); }
    yield; bake(PG.pole, "concrete", by("pole").map(p => ({ ...p, sd: ((T.poles || []).find(q => q.x === p.x && q.z === p.z) || {}).sd })), (o, p) => rotY(o, p.x, G, p.z, p.sd === "n" || p.sd === "s" ? Math.PI / 2 : 0));
    bake(PG.lamp, "metal", by("lamp"), (o, p) => rotY(o, p.x, G, p.z, p.z > 110 ? Math.PI / 2 : p.x < 0 ? 0 : Math.PI));
    { const cl = [], list = by("container"); for (const p of list) for (let k = 0; k < p.n; k++) cl.push({ ...p, y: G + k * 2.6, c2: (p.col + k * 2) % 5, sy: 1 });   // 12/16 비평 r4: 쌓은 사이 틈(0.06m)으로 총알이 막히던 것 → 틈 없이(이음은 끝 테가 보여 줌)
      { const uv = PG.container.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setXY(i, uv.getY(i), u); } }   // 골이 세로로 서게
      bake(PG.container, "corrugated", cl, (o, p, c) => { rotY(o, p.x, p.y, p.z, p.rot); o.scale.set(1, p.sy, 1); return c.set(CONT_COL[p.c2]); }); }
    yield; bake(PG.bin, "metal", by("bin"), (o, p, c) => { rotY(o, p.x, G, p.z, 0); return c.set("#3a6a4a"); });
    bake(PG.acu, "metal", by("acu"), (o, p, c) => { rotY(o, p.x, G, p.z, p.rot); return c.set(["#dcdbd0", "#d2d5d2", "#cfc8b8"][Math.floor(hash(p.x * 1.7 + p.z * 3.1) * 3) % 3]); });
    bake(PG.moto, "metal", by("moto"), (o, p, c) => { rotY(o, p.x, G, p.z, p.rot); return c.set(["#c8322a", "#2f5a8a", "#e8e8e4", "#2a2a2a", "#d8a030"][p.col % 5]); });
    bake(PG.planter, "concrete", by("planter"), (o, p) => rotY(o, p.x, G, p.z, p.rot));
    if (QL === 0) bake(PG.shrub, "leaf", by("planter"), (o, p) => rotY(o, p.x, G - 0.25, p.z, p.rot));
    else for (const p of by("planter")) {   // 12/24 '초록 덩어리 화분': 테두리 턱 + 흙 + 잎 카드 관목
      const c = Math.cos(p.rot), sn = Math.sin(p.rot), W = (lx, lz) => [p.x + lx * c + lz * sn, p.z - lx * sn + lz * c], cg = B.get("concrete", 0, 0), lf = B.get("leaf", 0, 0), hs = Math.round(p.x * 31 + p.z * 17);
      for (const s of [1, -1]) { const a = W(0, s * 0.42), b = W(s * 1.07, 0); box(cg, a[0], G + 0.73, a[1], 1.13, 0.045, 0.07, p.rot, TILE.concrete, CONC[0], { skip: "-y" }); box(cg, b[0], G + 0.73, b[1], 0.07, 0.045, 0.36, p.rot, TILE.concrete, CONC[0], { skip: "-y" }); }
      box(lf, p.x, G + 0.71, p.z, 1.02, 0.015, 0.36, p.rot, 1, hex("#33251a"), { skip: "-y" });
      for (let u = -0.86, k = 0; u < 0.95; u += LOW ? 0.42 : 0.3, k++) { const h1 = hash(hs + k * 3.3), h2 = hash(hs + k * 5.9), r = (LOW ? 0.24 : 0.2) * (0.8 + 0.5 * h1), q = W(u, (h2 - 0.5) * 0.22); cardBush(cardG, q[0], G + 0.74 + r * 0.75, q[1], r * 1.35, r * (0.95 + 0.5 * h2), hs + k * 7, 0.85 + 0.3 * h1); }
    }
    yield; if (QL > 0) squareLife(T, B, { G, QL, nearD, by, cardG, blobs: sqBlobs });
    // r1: 마당 산울타리 화분(1.8m) · 돌담(1.1m) · 정자 · 포구 그물 더미 · 먼 크레인
    { const hl = by("hedge");
      bake(PG.planter, "concrete", hl, (o, p) => { rotY(o, p.x, G, p.z, p.rot); o.scale.set(p.hw / 1.1, 0.6 / 0.7, 0.55 / 0.45); });
      bake(PG.shrub, "leaf", hl, (o, p) => { rotY(o, p.x, G + 0.32, p.z, p.rot); o.scale.set(p.hw / 1.0, 1.05, 1.45); });
      bake(PG.hedgeCore, "leaf", hl, (o, p) => { rotY(o, p.x, G + 0.6, p.z, p.rot); o.scale.set(p.hw - 0.05, 1.18, 0.5); });
      if (QL > 0) {   // 6차 감독 '카드 사이 검은 세로 틈 = 창살 · 고른 세로 띠 = 판자 울타리': 속 덤불 겉면 자체를 잎 무늬(잎 아틀라스 가운데 빽빽한 곳)로 0.55m 칸마다 덮고,
        // 그 위에 카드 묶음을 들쭉날쭉(간격 ±40% · 돌림 · 기울기 ±15° · 높이 · 윗선, 고정 해시)으로 얹음. 색은 회양목(어둡고 채도 낮음), 아래 어둡게
        const LC = (y, k) => { const b = (0.40 + 0.42 * Math.min(1, Math.max(0, (y - G - 0.6) / 1.2))) * k; return [0.120 * b, 0.200 * b, 0.064 * b]; };
        const cs = LOW ? 0.55 : 0.32;
        for (const p of hl) { const c = Math.cos(p.rot), sn = Math.sin(p.rot), hs = Math.round(p.x * 31 + p.z * 17), W = (lx, y, lz) => [p.x + lx * c + lz * sn, y, p.z - lx * sn + lz * c], hx = p.hw - 0.02, hz = 0.53, y0 = G + 0.6, y1 = G + 1.8;
          const UVc = n => coreUV(cs * 1.1, cs * 1.1, hs + n * 1.37);
          let n = 0; const nu = Math.max(2, Math.round(2 * hx / cs)), nv = Math.round(1.2 / cs), nd = Math.round(1.06 / cs);   // 잎 크기가 커 보이지 않게 PC 는 칸 0.32m
          for (const sd of [1, -1]) for (let a = 0; a < nu; a++) for (let v = 0; v < nv; v++) { const u0 = -hx + 2 * hx * a / nu, u1 = -hx + 2 * hx * (a + 1) / nu, ya = y0 + (y1 - y0) * v / nv, yb = y0 + (y1 - y0) * (v + 1) / nv, L1 = sd > 0 ? [u0, u1] : [u1, u0];
            cardG.tri4([W(L1[0], ya, sd * hz), W(L1[1], ya, sd * hz), W(L1[1], yb, sd * hz), W(L1[0], yb, sd * hz)], [sd * sn, 0.3, sd * c], UVc(n++), [LC(ya, 1), LC(ya, 1), LC(yb, 1), LC(yb, 1)]); }
          for (const sd of [1, -1]) for (let v = 0; v < nv; v++) for (let d = 0; d < nd; d++) { const z0 = -hz + 2 * hz * d / nd, z1 = -hz + 2 * hz * (d + 1) / nd, ya = y0 + (y1 - y0) * v / nv, yb = y0 + (y1 - y0) * (v + 1) / nv, L1 = sd > 0 ? [z1, z0] : [z0, z1];
            cardG.tri4([W(sd * hx, ya, L1[0]), W(sd * hx, ya, L1[1]), W(sd * hx, yb, L1[1]), W(sd * hx, yb, L1[0])], [sd * c, 0.3, -sd * sn], UVc(n++), [LC(ya, 1), LC(ya, 1), LC(yb, 1), LC(yb, 1)]); }
          for (let a = 0; a < nu; a++) for (let d = 0; d < nd; d++) { const u0 = -hx + 2 * hx * a / nu, u1 = -hx + 2 * hx * (a + 1) / nu, z0 = -hz + 2 * hz * d / nd, z1 = -hz + 2 * hz * (d + 1) / nd, tc = LC(y1, 1.05);
            cardG.tri4([W(u0, y1, z1), W(u1, y1, z1), W(u1, y1, z0), W(u0, y1, z0)], [0, 1, 0], UVc(n++), tc); }
          // 겉 카드 묶음(들쭉날쭉)
          // 12/23 새 잎: 윗선 세 줄 + 옆면(PC 다섯 줄, 폰 세 줄)에 낮게 붙은 카드 → 다듬었지만 잎이 삐져나온 회양목. 속 덤불·겉면이 틈을 막아 가림은 그대로
          for (const [lz, yr] of [[0.26, 1.80], [-0.26, 1.80], [0, 1.83]]) for (let u = -hx + 0.1, k = 0; u <= hx - 0.06; k++) { const s0 = hs + lz * 53 + k * 3.7, h1 = hash(s0), h2 = hash(s0 + 1.9), h3 = hash(s0 + 4.2), r = (LOW ? 0.25 : 0.19) * (0.8 + 0.45 * h2), q = W(u, 0, lz + (h3 - 0.5) * 0.16);
            cardBush(cardG, q[0], G + yr + (h1 - 0.5) * 0.10, q[2], r * 1.25, r * 0.75, s0, 0.86 + 0.18 * h3); u += (LOW ? 0.42 : 0.26) * (0.7 + 0.6 * h1); }
          const face = (lx, y, lz, fx, fz, s0) => { const h1 = hash(s0), h2 = hash(s0 + 2.3), h3 = hash(s0 + 5.1), f = norm([(fx * c + fz * sn) + (h1 - 0.5) * 0.9, 0.1 + h2 * 0.5, (-fx * sn + fz * c) + (h3 - 0.5) * 0.9]);
            leafCard(cardG, W(lx, y, lz), f, norm([h2 - 0.5, 1, h1 - 0.5]), (LOW ? 0.2 : 0.17) * (0.72 + 0.72 * h3), h1 < 0.8 ? 1 : 0, q => LC(q[1], 1.02 + 0.3 * h2), () => [fx * c + fz * sn, 0.45, -fx * sn + fz * c], 0.3); };
          const st = LOW ? 0.29 : 0.22, nr = LOW ? 4 : 5, bump = s0 => 0.01 + 0.075 * hash(s0 + 7.7) * hash(s0 + 1.3);   // bump: 튀어나온 정도가 송이마다 다름(자로 자른 앞면을 깸)
          // 네모 윤곽 덮기(9차 채점 '초록 상자'): 앞뒤·옆 윗모서리 줄과 세로 모서리 줄에 밖으로 기운 잎 송이
          for (const sd of [1, -1]) { for (let u = -hx, k = 0; u <= hx; u += st * 0.8, k++) { const s0 = hs + sd * 61 + k * 2.9; face(u + (hash(s0) - 0.5) * 0.14, y1 - 0.03 + (hash(s0 + 3) - 0.5) * 0.12, sd * (hz + bump(s0)), 0, sd, s0); }
            for (let d = -hz, k = 0; d <= hz; d += st * 0.8, k++) { const s0 = hs + sd * 71 + k * 3.3; face(sd * (hx + bump(s0)), y1 - 0.03 + (hash(s0 + 3) - 0.5) * 0.12, d, sd, 0, s0); }
            for (const e of [1, -1]) for (let y = y0 + 0.08, k = 0; y < y1; y += st * 0.8, k++) { const s0 = hs + sd * 81 + e * 7 + k * 4.1; face(e * (hx - 0.02 + bump(s0)), y, sd * (hz - 0.02 + bump(s0 + 2)), e * 0.7, sd * 0.7, s0); } }
          for (const sd of [1, -1]) for (let v = 0; v < nr; v++) { const y = y0 + 0.06 + (y1 - y0 - 0.12) * (v + 0.5) / nr;
            for (let u = -hx + st * (v % 2 ? 0.2 : 0.7), k = 0; u < hx; u += st, k++) face(u + (hash(hs + v * 9 + k) - 0.5) * 0.12, y + (hash(hs + v * 5 + k * 3) - 0.5) * 0.14, sd * (hz + bump(hs + v * 11 + k * 1.7)), 0, sd, hs + sd * 40 + v * 17 + k * 2.3);
            for (let d = -hz + st * 0.5, k = 0; d < hz; d += st, k++) face(sd * (hx + bump(hs + v * 8 + k * 2.9)), y + (hash(hs + v * 3 + k * 7) - 0.5) * 0.14, d, sd, 0, hs + sd * 90 + v * 13 + k * 3.1); } } } }
    yield; if (cardG.v) { const m = new THREE.Mesh(cardG.geo(), M.cards); m.receiveShadow = true; m.castShadow = !LOW; if (!LOW) m.customDepthMaterial = leafDepth(M); root.add(m); }   // 12/16 비평 r4: 잎 뭉치 사이 틈으로 보이는데 총알은 막히던 것 → 충돌 상자(1.8m) 크기의 속 덤불
    // 12/24 BK '배경 소품을 더 정교하게': 그물·통발 더미·뭍에 올린 배는 Blender 로 구운 소품(island-world.js kitApply)으로 바뀜. 받기 전·결투장·낮은 화질은 아래 예전 모양(같은 자리·크기)
    const kitOn = !D && QL > 0 && !!H.kitApply, kitAdds = [], kitOld = (type, geo, mat, k, set, setup, tint) => {
      const list = by(k); if (!kitOn || !list.length) { bake(geo, mat, list, set); return null; }
      const tg = { [mat]: new GB() }, g = new THREE.Group(), m = (bake(geo, mat, list, set, tg), new THREE.Mesh(tg[mat].geo(), M[mat])); m.castShadow = m.receiveShadow = true; g.add(m); root.add(g); kitAdds.push({ old: g, type, list, setup, tint }); return g; };
    const netOld = kitOld("net", PG.net, "leaf", "net", (o, p, c) => { rotY(o, p.x, G, p.z, p.rot); return c.set(["#ffffff", "#9ab8ff", "#ffc8a0"][Math.abs(Math.round(p.x)) % 3]); }, (o, p) => { rotY(o, p.x, G - 0.01, p.z, p.rot); o.scale.set(1.36, 1.06, 0.95); }, p => [[1, 1, 1], [0.86, 0.95, 1.12], [1.12, 1.0, 0.86]][Math.abs(Math.round(p.x)) % 3]);   // r3: 무늬 없는 무광(잎 재질), 색은 꼭짓점에
    if (!D) bake(PG.crane, "metal", [[-70, 250, 0.1], [10, 262, -0.05], [95, 245, 0.15]].map(([x, z, r]) => ({ x, z, r })), (o, p) => { o.position.set(p.x, -0.5, p.z); o.rotation.set(0, p.r, 0); });
    // 포구: 계류 기둥 · 폐타이어 · 배 (결투장 마당 모드에선 먼 포구 생략)
    const quayLines = [];   // r3: 돛대 줄·계류 밧줄([점, 점, 처짐])
    if (!D) { const zq = T.quay[3], bl = [], tl = []; for (let x = -128; x <= 128; x += 8) { bl.push({ x, z: zq - 0.5 }); if (x % 16 === 0) tl.push({ x: x + 8, z: zq + 0.08 }); }   // r2: 계류 기둥 8m 마다(노란 머리)
      kitOld("creel", PG.creel, "metal", "creel", (o, p) => rotY(o, p.x, G, p.z, p.rot), (o, p) => rotY(o, p.x, G, p.z, p.rot), p => { const k = 0.9 + 0.2 * hash(p.x * 1.7 + p.z); return [k, k, k]; });   // r2: 통발 더미 · 뭍에 올린 작은 배
      kitOld("dinghy", PG.dinghy, "paintwood", "dryboat", (o, p, c) => { rotY(o, p.x, G, p.z, p.rot); return c.set(["#e8e8e4", "#3a6aa0", "#c8402e", "#3a8a6a"][p.c % 4]); }, (o, p) => { rotY(o, p.x, G, p.z, p.rot + Math.PI / 2); o.scale.set(1.05, 0.92, 1.12); }, p => [[1, 1, 1], [0.92, 0.97, 1.06], [1.08, 0.98, 0.92], [0.95, 1.03, 0.95]][p.c % 4]);
      bake(PG.bollard, "metal", bl, (o, p) => rotY(o, p.x, G, p.z, 0));
      bake(PG.tire, "metal", tl, (o, p) => { o.position.set(p.x, G - 0.55, p.z + 0.12); o.rotation.set(0, 0, 0); });
      const R = ISLE_SIM.rng(55), boats = []; for (let k = 0; k < 7; k++) boats.push({ x: -120 + k * 38 + R() * 12, z: zq + 4 + R() * 6, rot: Math.PI / 2 + (R() - 0.5) * 0.4, c: k });
      for (const [x, c] of [[-24, 0], [-14, 3], [12, 1], [26, 4], [-60, 5]]) boats.push({ x, z: zq + 2.3, rot: Math.PI / 2 + 0.03, c });   // r3: 둑에 바짝 맨 배(밧줄로 계류 기둥에)
      for (const bt of boats) { const c = Math.cos(bt.rot), sn = Math.sin(bt.rot), W = (lx, ly, lz) => [bt.x + lx * c + lz * sn, ly + 0.25, bt.z - lx * sn + lz * c], top = W(0, 5.85, 2.1);
        for (const e of [W(0, 0.3, -3.5), W(0, 0.3, 3.4), W(0.95, 0.3, 2.1), W(-0.95, 0.3, 2.1)]) quayLines.push([top, e]);
        if (bt.z < zq + 3) { const bq = bl.reduce((a, q) => Math.abs(q.x - bt.x - 3) < Math.abs(a.x - bt.x - 3) ? q : a, bl[0]); quayLines.push([W(0, 0.45, -3.3), [bq.x, G + 0.5, bq.z], 0.25]); } }
      bake(PG.boat, "paintwood", boats, (o, p, c) => { o.position.set(p.x, 0.25, p.z); o.rotation.set(0, p.rot, 0); return c.set(["#e8e8e4", "#3a6aa0", "#c8402e", "#e8e8e4", "#3a8a6a", "#e8d8b0", "#e8e8e4"][p.c % 7]); }); }
    // r2(비평 '옥상이 맨바닥'): 계단실(충돌, 문·차양) · 물탱크(충돌, 받침) — 모든 화질. 높음은 실외기 둘 · 장독 무리 · 빨랫줄(그림만, 난간 모서리)
    const roofLines = [], L0 = (b, lx, lz) => { const c = Math.cos(b.rot), sn = Math.sin(b.rot); return [b.x + lx * c + lz * sn, b.z - lx * sn + lz * c]; };
    const acUnit = (b, p, y, rot, g) => { box(g, p[0], y + 0.3, p[1], 0.38, 0.3, 0.16, rot, 1, hex("#e6e8e6"), { skip: "-y" }); const c = Math.cos(rot), sn = Math.sin(rot); fanFace(g, p[0] + 0.165 * sn - 0.08 * c, y + 0.3, p[1] + 0.165 * c + 0.08 * sn, rot, 0.21); box(g, p[0] + 0.166 * sn + 0.25 * c, y + 0.3, p[1] + 0.166 * c - 0.25 * sn, 0.06, 0.22, 0.004, rot, 1, hex("#c8ccc8"), { skip: "-z" });
      for (const sx of [-1, 1]) box(g, p[0] + sx * 0.3 * c, y + 0.025, p[1] - sx * 0.3 * sn, 0.04, 0.025, 0.2, rot, 1, hex("#7a7e80"), { skip: "-y" }); };   // r3: 둥근 팬·망살·받침 다리
    for (const b of T.bl) {
      if (!b.roofKit || (D && !nearD(b.x, b.z, 24))) continue;
      const top = G + b.h, hw = b.w / 2, hd = b.d / 2, k = b.roofKit, R = ISLE_SIM.rng(b.seed + 77), sg = Math.sign(k.hut[0]) || 1;
      const hq = L0(b, k.hut[0], k.hut[1]), cc = CONC[(b.tint + 2) % CONC.length];
      box(B.get("concrete", 0, 0), hq[0], top + 1.15, hq[1], 0.9, 1.15, 0.8, b.rot, TILE.concrete, cc, { skip: "-y", ao: top });
      box(B.get("concrete", 0, 0), hq[0], top + 2.36, hq[1], 1.0, 0.06, 0.9, b.rot, TILE.concrete, CONC[1], {});
      { const dq = L0(b, k.hut[0] - sg * 0.91, k.hut[1] - 0.05); box(B.get("paintwood", 0, 0), dq[0], top + 1.0, dq[1], 0.02, 1.0, 0.42, b.rot, TILE.paintwood, FRAME[(b.tint + 2) % FRAME.length], { skip: "-y" }); }
      const tq = L0(b, k.tank[0], k.tank[1]), tc = hex(R() < 0.5 ? "#4f7fb0" : "#e8e4da");
      for (const [ox, oz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) box(B.get("metal", 0, 0), tq[0] + ox, top + 0.15, tq[1] + oz, 0.05, 0.15, 0.05, 0, 1, hex("#5a5e62"), { skip: "-y" });
      { const mg0 = B.get("metal", 0, 0), dk = k => [tc[0] * k, tc[1] * k, tc[2] * k];   // r3(비평): 물탱크 = 몸통 + 아래 때(어두운 띠) + 둘레 테 둘 + 뚜껑(낮은 원뿔대) + 맨홀 뚜껑 + 옆 쇠 사다리
        cyl(mg0, tq[0], top + 0.3, tq[1], 0.625, 0.32, 14, dk(0.55), 2, { open: true }); cyl(mg0, tq[0], top + 0.62, tq[1], 0.62, 0.98, 14, tc, 2, { open: true });
        for (const hy of [0.75, 1.25]) cyl(mg0, tq[0], top + hy, tq[1], 0.635, 0.05, 14, dk(0.82), 1, { open: true });
        cyl(mg0, tq[0], top + 1.6, tq[1], 0.64, 0.05, 14, dk(0.75), 1); cyl(mg0, tq[0], top + 1.65, tq[1], 0.45, 0.07, 14, dk(0.85), 1); cyl(mg0, tq[0], top + 1.72, tq[1], 0.2, 0.07, 10, dk(0.6), 1);
        const la = Math.atan2(hq[1] - tq[1], hq[0] - tq[0]), lc = Math.cos(la), ls = Math.sin(la), lr = 0.66, lx0 = tq[0] + lc * lr, lz0 = tq[1] + ls * lr, ry = -la + Math.PI / 2;
        for (const sd of [-0.18, 0.18]) box(mg0, lx0 - ls * sd, top + 0.95, lz0 + lc * sd, 0.015, 0.95, 0.015, ry, 1, hex("#4a4e52"), { skip: "-y" });
        for (let k = 0; k < 6; k++) box(mg0, lx0, top + 0.25 + k * 0.28, lz0, 0.18, 0.012, 0.012, ry, 1, hex("#5a5e62"), {}); }
      if (QL < 2) continue;
      const mg = B.get("metal", 0, 0);
      for (const lz of [-0.6, 0.9]) { const q = L0(b, -sg * (hw - 0.45), lz); acUnit({ x: b.x, z: b.z }, q, top, b.rot + (sg > 0 ? Math.PI / 2 : -Math.PI / 2), mg); }
      { const cx = -sg * (hw - 0.75), cz = -hd + 0.8; for (let i = 0; i < 6; i++) { const q = L0(b, cx + sg * (i % 3) * 0.55, cz + Math.floor(i / 3) * 0.55), r = i % 3 === 1 ? 0.24 : 0.2, h = i % 3 === 1 ? 0.62 : 0.48;   // 장독(배 부른 항아리: 원통 셋 + 뚜껑)
        const col = hex(["#5a3826", "#4a2e20", "#62402a"][i % 3]); cyl(mg, q[0], top, q[1], r * 0.8, h * 0.25, 10, col, 1, { open: true }); cyl(mg, q[0], top + h * 0.25, q[1], r, h * 0.5, 10, col, 1, { open: true }); cyl(mg, q[0], top + h * 0.75, q[1], r * 0.82, h * 0.25, 10, col, 1); cyl(mg, q[0], top + h, q[1], r * 0.86, 0.05, 10, hex("#3a2418"), 1); } }
      { const a = L0(b, sg * (hw - 0.4), -hd + 1.0), e = L0(b, sg * (hw - 0.4), hd - 2.3); roofLines.push([a, e, top + 1.75]);   // 빨랫줄: 옆 난간을 따라(가운데 시야를 가리지 않게)
        const cg = B.get("awning", 0, 0), n = 3 + Math.floor(R() * 2), ang = Math.atan2(e[1] - a[1], e[0] - a[0]);
        for (let i = 0; i < n; i++) { const t = (i + 0.8) / (n + 1), x = a[0] + (e[0] - a[0]) * t, z = a[1] + (e[1] - a[1]) * t, y = top + 1.75 - 0.12 * 4 * t * (1 - t); box(cg, x, y - 0.26, z, 0.22, 0.26, 0.01, -ang, 1, hex(["#f2f2ee", "#8ab0d8", "#e8a0a0", "#f0d890"][Math.floor(R() * 4)]), { unit: [1, 1] }); }
        for (const q of [a, e]) box(mg, q[0], top + 0.9, q[1], 0.025, 0.9, 0.025, 0, 1, hex("#7a7e82"), { skip: "-y" }); }
    }
    // 어시장 지붕(기둥 + 골함석)
    for (const p of by("fishshed")) {
      const g = new GB(), rg = new GB();
      for (const sx of [-1, -1 / 3, 1 / 3, 1]) for (const sz of [-1, 1]) cyl(g, p.x + sx * 9, G - 0.2, p.z + sz * 5, 0.2, 4.7, 8, CONC[2], TILE.concrete);
      box(rg, p.x, G + 4.55, p.z, 9.6, 0.15, 5.6, 0, TILE.corrugated, hex("#8a9aa0"), {});
      appendGB(B.get("concrete", 0, 0), g); appendGB(B.get("corrugated", 0, 0), rg);   // r2: 묶음에 합침
    }
    // 느티나무
    yield; for (const p of by("bigtree")) { const t = bigTree(p.x, p.z, G); appendGB(B.get("concrete", 0, 0), t.stone); const b = new THREE.Mesh(t.leaf.geo(), M.cards); b.castShadow = true; b.receiveShadow = true; b.customDepthMaterial = leafDepth(M); root.add(b); }
    // 전깃줄(전봇대 사이) + 빨랫줄: 선 한 묶음
    { const pos = [], poles = (T.poles || []).filter(p => nearD(p.x, p.z, 28)), top = G + 8.4;
      const sag = (a, b2, y0, dy, n) => { for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, s0 = 4 * t0 * (1 - t0), s1 = 4 * t1 * (1 - t1); pos.push(a[0] + (b2[0] - a[0]) * t0, y0 - dy * s0, a[1] + (b2[1] - a[1]) * t0, a[0] + (b2[0] - a[0]) * t1, y0 - dy * s1, a[1] + (b2[1] - a[1]) * t1); } };
      for (let i = 0; i < poles.length; i++) { let best = -1, bd = 26; for (let j = 0; j < poles.length; j++) { if (j === i) continue; const d = Math.hypot(poles[j].x - poles[i].x, poles[j].z - poles[i].z); if (d < bd && (poles[j].x > poles[i].x + 0.5 || (Math.abs(poles[j].x - poles[i].x) <= 0.5 && poles[j].z > poles[i].z))) { bd = d; best = j; } } if (best < 0) continue; const a = poles[i], b2 = poles[best]; for (const off of [-0.9, 0.3, 0.9]) { const ns = a.sd === "n" || a.sd === "s", ox = ns ? 0 : off, oz = ns ? off : 0; sag([a.x + ox, a.z + oz], [b2.x + ox, b2.z + oz], top + 0.1, 0.6 + bd * 0.02, 8); } }
      for (const l of by("line")) sag([l.x0, l.z0], [l.x1, l.z1], G + 2.3, 0.3, 8);
      for (const [a, e, y] of roofLines) sag(a, e, y, 0.12, 6);
      // 12/25 '마당이 텅 비어 보임'(결투장): 장날 물건 세 쌍 + 느티나무 → 둘레 전봇대로 청사초롱 줄(사람 키 위 5m 안팎, 그림만). 재질 하나, 그리기 +2
      if (D) { const tr = by("bigtree")[0], its = it.filter(o => o.k === "saltstack" || o.k === "jars" || o.k === "cart"); if (tr && its.length) { const mm = marketMat(); marketDay(its, tr, QL > 0 ? T.poles || [] : [], B, G, pos).forEach((g, i) => { if (!g.v) return; const m = new THREE.Mesh(g.geo(), mm); m.castShadow = !i; m.receiveShadow = !i; m.userData.cat = "market"; root.add(m); }); } }
      for (const [a, e, sg] of quayLines) for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6, s0 = (sg || 0) * 4 * t0 * (1 - t0), s1 = (sg || 0) * 4 * t1 * (1 - t1); pos.push(a[0] + (e[0] - a[0]) * t0, a[1] + (e[1] - a[1]) * t0 - s0, a[2] + (e[2] - a[2]) * t0, a[0] + (e[0] - a[0]) * t1, a[1] + (e[1] - a[1]) * t1 - s1, a[2] + (e[2] - a[2]) * t1); }
      const netPos = [];
      for (const p of by("net")) { const c = Math.cos(p.rot || 0), sn = Math.sin(p.rot || 0); const at = netOld ? netPos : pos; for (const q of PG.netLines) at.push(p.x + q[0] * c + q[2] * sn, G + q[1], p.z - q[0] * sn + q[2] * c); }   // r3: 그물코
      if (!D) { const zq = T.quay[3]; for (let x = -128; x < 128; x += 8) { if (x % 32 === 0) continue; const a = [x, G + 0.42, zq - 0.5], e = [x + 8, G + 0.42, zq - 0.5]; for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6; pos.push(a[0] + 8 * t0, a[1] - 0.22 * 4 * t0 * (1 - t0), a[2], a[0] + 8 * t1, a[1] - 0.22 * 4 * t1 * (1 - t1), a[2]); } } }   // 계류 기둥 사이 처진 밧줄(가끔 끊김)
      if (!(D && QL === 0)) {
        const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: "#1c1e20", transparent: true, opacity: 0.85 })); lines.userData.cat = "wires"; root.add(lines);
        if (netPos.length) { const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.Float32BufferAttribute(netPos, 3)); netOld.add(new THREE.LineSegments(g2, lines.material)); }   // 예전 그물 더미의 코(새 그물이 오면 같이 빠짐)
      }
      // 빨래(빨랫줄에 몇 장)
      //  12/24: 흰·하늘·분홍·노랑 네모 상자 → 섬 마을과 같은 천(수건·셔츠·바지 × 물 빠진 여섯 색, island-world.js clothGeo). 온 장터 한 덩어리, 그리기 호출 +1
      const cl = [], R = ISLE_SIM.rng(31), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), q = new THREE.Quaternion(), mx = new THREE.Matrix4(); let ord = 0;
      if (QL > 0) for (const l of by("line")) { const n = 3 + Math.floor(R() * 4), a = Math.atan2(l.z1 - l.z0, l.x1 - l.x0);
        for (let k = 0; k < n; k++) { const t = (k + 0.7) / (n + 1), dye = Math.floor(R() * 5); ord++; at.set(l.x0 + (l.x1 - l.x0) * t, G + 2.3 - 0.3 * 4 * t * (1 - t), l.z0 + (l.z1 - l.z0) * t); q.setFromAxisAngle(up, -a + (dye % 2 ? Math.PI : 0)); cl.push(H.clothGeo((ord + dye) % 3, (dye + ord) % 6).clone().applyMatrix4(mx.compose(at, q, one))); } }
      if (kitAdds.length) H.kitApply(root, opts, [], kitAdds);
      if (cl.length) { const m = new THREE.Mesh(window.THREE_EXT.BufferGeometryUtils.mergeGeometries(cl, false), H.clothMat()); m.castShadow = !LOW; m.receiveShadow = true; m.userData.cat = "laundry"; root.add(m); } }
    // 바닥 접지 그림자(차·컨테이너·좌판 밑)
    if (QL > 0) { const blobs = []; for (const o of it) { if (D && !nearD(o.x, o.z, 20)) continue; if (o.k === "truck") blobs.push([o.x, o.z, 1.2, 2.6, o.rot]); else if (o.k === "van") blobs.push([o.x, o.z, 1.2, 2.7, o.rot]); else if (o.k === "container") blobs.push([o.x, o.z, 1.6, 3.4, o.rot]); else if (o.k === "stall") blobs.push([o.x, o.z, 1.7, 0.9, o.rot]); } for (const w of window.ISLE_TOWN.wallKit || []) blobs.push([w[0], w[1], w[2] < 4 || w[2] === 5 ? 0.78 : 0.56, 0.42, w[3]]);   // 담벼락 살림 밑
      for (const w of sqBlobs) blobs.push(w);
      const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({ map: H.blobTex(), color: "#0c0d0e", transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const bm = instancedList(g, mat, blobs, (o, b) => { o.position.set(b[0], G + 0.02, b[1]); o.rotation.set(0, b[4], 0); o.scale.set(b[2] * 2, 1, b[3] * 2); }, false); bm.receiveShadow = false; root.add(bm); }
    if (QL > 0) {
      const sm = new THREE.MeshStandardMaterial({ map: once("scuff", scuffTex), vertexColors: true, roughness: 0.92, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const me = new THREE.Mesh(scuffs(world, (x, z) => !D || nearD(x, z, 20)).geo(), sm); me.receiveShadow = true; me.renderOrder = 0; me.userData.cat = "scuff"; root.add(me); }
    // r2(비평 '포구가 텅 빔 · 같은 무늬'): 물웅덩이(하늘 비침) — 포구·거리, 한 번에 그림. 아주 낮음은 없음
    if (QL > 0 && !D) { const R = ISLE_SIM.rng(4711), pl = [];
      for (let k = 0; k < 22; k++) { const x = T.quay[0] + 6 + R() * (T.quay[1] - T.quay[0] - 12), z = T.quay[2] + 1.5 + R() * (T.quay[3] - T.quay[2] - 3); if (!S().blockedAt(world, x, z, 1.4)) pl.push([x, G + 0.006, z, 2 + R() * 2.5, 1.4 + R() * 1.6, R() * 3]); }
      for (const st of T.streets) for (let k = 0; k < 3; k++) { const x = st[0] + 1 + R() * (st[1] - st[0] - 2), z = st[2] + 1 + R() * (st[3] - st[2] - 2); if (!S().blockedAt(world, x, z, 1.2)) pl.push([x, G - 0.034, z, 1.6 + R() * 2.2, 1.1 + R() * 1.4, R() * 3]); }
      const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
      const pm = instancedList(g, M.puddle, pl, (o, q) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[5], 0); o.scale.set(q[3], 1, q[4]); }, false); pm.receiveShadow = false; pm.renderOrder = 1; pm.userData.cat = "puddle"; root.add(pm); }
    // 묶음 → 그물(r2: core·ground 는 재질마다 하나, trim 은 칸마다). trim 층은 거리로 숨김, ground 는 그림자 안 드리움
    const NOSH = { glass: 1, inwall: 1, infloor: 1, vglass: 1 }, LOWNOSH = QL === 0 ? { awning: 1, metal: 1, paintwood: 1, shutter: 1, leaf: 1, planks: 1 } : { awning: 1, leaf: 1 };   // 그림자: 벽·지붕·소품(r2: 소품도 재질 덩어리라 호출 1번씩). 아주 낮음은 벽·지붕만
    for (const [, b] of B.all()) {
      if (!b.g.v) continue; yield;
      const mesh = new THREE.Mesh(b.g.geo(), M[b.mat]);
      mesh.receiveShadow = true;
      mesh.castShadow = b.layer === "core" && !NOSH[b.mat] && !(LOW && LOWNOSH[b.mat]);
      mesh.userData.cat = "town-" + b.layer;
      if (b.layer === "trim") { mesh.castShadow = !LOW && (b.mat === "paintwood" || b.mat === "concrete"); trims.push({ mesh, cx: B.X0 + (b.ci + 0.5) * B.CW, cz: B.Z0 + (b.cj + 0.5) * B.CH }); }
      root.add(mesh);
    }
    // 12/17: 거리 소품 모델(CC0) 한 덩어리. 아직 안 왔으면 대신 그림 묶음을 두었다가, 오면 바꾸고 셰이더 미리 번역
    if (streetP.length) {
      const mkStreet = () => { const g = new GB(); for (const q of streetP) bakeModel(g, q.key, q.x, q.y, q.z, q.rot, q.w, q.h, q.d, q.t, SM.m); const m = new THREE.Mesh(g.geo(), M.street); m.castShadow = !LOW; m.receiveShadow = true; m.userData.cat = "street"; return m; };
      if (SM.ready) root.add(mkStreet());
      else {
        const fb = new THREE.Group(); fb.userData.cat = "street-fb"; for (const k in FB) if (FB[k].v) { const m = new THREE.Mesh(FB[k].geo(), M[k]); m.receiveShadow = true; m.castShadow = !LOW; fb.add(m); } root.add(fb);
        SM.cbs.push(() => later(root, () => { root.remove(fb); fb.traverse(o => { if (o.geometry) o.geometry.dispose(); }); const m = mkStreet(); root.add(m); m.updateMatrixWorld(true); m.matrixAutoUpdate = false; if (window.__isleWarm) setTimeout(window.__isleWarm, 0); }));
      }
    }
    yield; const zone = H.makeZoneWall(world); root.add(zone.wall, zone.band); yield;
    // 사진기 위치로 거리 고르기(0.25초마다): 방 안 살림 · 잔 장식
    const camXZ = { x: 0, z: 0, t: -1 }, DQ = { k: 1 };
    let warmed = false;
    function update(t, st) {
      if (opts.camera) { camXZ.x = opts.camera.position.x; camXZ.z = opts.camera.position.z; }
      if (t - camXZ.t > 0.25 || t < camXZ.t) {
        camXZ.t = t;
        const IN = QL === 0 ? 40 : LOW ? 52 : 64, TR = MENU.on ? 1e9 : (QL === 0 ? 55 : LOW ? 70 : 140) * Math.max(0.6, DQ.k);   // r2: 방 안 살림(엄폐가 되는 것 포함)은 화질과 거의 같은 거리까지(재질 덩어리라 호출 적음)
        for (const q of inMeshes) q.grp.visible = !MENU.on && q.hs.some(h => Math.hypot(h[0] - camXZ.x, h[1] - camXZ.z) < IN);
        COVER_U.uCamP.value.set(camXZ.x, camXZ.z); COVER_U.uIn.value = MENU.on ? 0 : IN;
        for (const q of trims) { const dx = Math.max(0, Math.abs(camXZ.x - q.cx) - B.CW / 2), dz = Math.max(0, Math.abs(camXZ.z - q.cz) - B.CH / 2); q.mesh.visible = Math.hypot(dx, dz) < TR; }
      }
      if (!warmed) { warmed = true; if (root.parent) root.parent.traverse(o => { if (o.isDirectionalLight && o.castShadow) o.color.set(V.light.sun); }); }
      sky.material.uniforms.uTime.value = t; water.material.uniforms.uTime.value = t;
      let inside = false;
      if (opts.camera) { const cp = opts.camera.position, ri = S().roomAt(world, cp.x, cp.z, 0.1); inside = ri >= 0 && cp.y < (world.rooms[ri].up ? world.rooms[ri].up.ceil : world.rooms[ri].ceil) + 0.4; }
      if (rain) { rain.material.uniforms.uTime.value = t; if (opts.camera) { rain.material.uniforms.uCam.value.copy(opts.camera.position); rain.visible = !inside; } }
      // r2(비평 '방 안이 납작'): 사진기가 방 안이면 반구광 아래(바닥 쪽) 색을 따뜻하고 밝게(0.4초에 걸쳐) → 천장·벽 윗면이 바닥 반사광을 받는 느낌
      if (LT.hemi) { const k = LT.k += ((inside ? 1 : 0) - LT.k) * Math.min(1, Math.max(0, t - (LT.t || t)) * 5); LT.t = t;
        LT.hemi.groundColor.copy(LT.g0).lerp(WARM, k * 0.85); LT.hemi.intensity = LT.i0 * (1 + 0.22 * k); }
      zone.update(t, st.zone);
    }
    root.updateMatrixWorld(true);
    root.traverse(o => { o.matrixAutoUpdate = false; });
    root.matrixWorldAutoUpdate = false;
    const MENU = { on: false };
    function setMenu(b) { MENU.on = !!b; camXZ.t = -1; water.material.uniforms.uCalm.value = b ? 1 : 0; }
    function setDist(k) { DQ.k = k; camXZ.t = -1; }
    const LT = { hemi: null, g0: null, i0: 1, k: 0, t: 0 }, WARM = new THREE.Color("#d8b48c");
    function setLights(o) { LT.hemi = o.hemi; LT.g0 = o.hemi.groundColor.clone(); LT.i0 = o.hemi.intensity; LT.k = 0; }
    const crowns = { CS: 16, near() { return []; } };
    // 마을 빛: 적 테두리 조금 밝게(그늘진 골목에서도 보이게), 반구광 조금 올림
    // 12/23: 골목 그늘의 아스팔트가 남색으로 물들던 것 → 하늘빛·채움빛의 푸른 기를 절반 덜어 냄(밝기는 그대로: 휘도에 맞춤)
    const calm = (h, k) => { const c = new THREE.Color(h), l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; return "#" + c.lerp(new THREE.Color(l * 1.03, l, l * 0.95), k).getHexString(); };
    const look = { ...V.light, sky: calm(V.light.sky, 0.6), fill: calm(V.light.fill, 0.6), hemiI: V.light.hemiI * 1.24, rimK: V.light.rimK * 1.25, fillI: V.light.fillI * 1.1 };
    setTimeout(() => { root.userData.making = false; }, 0);
    return { root, sunDir, fog, update, pickupMesh: H.pickupMesh, sky, water, terrain: null, setDist, setMenu, setLights, crowns, setClear() {}, variant: vid, look, rain, town: true };
  }
  var ISLE_TOWN_SIGNS_DEF = ["소금상회", "갯마을 슈퍼", "바다 철물", "포구 식당", "등대 다방", "갈매기 이발", "파도 세탁", "물결 문구", "해초 약방", "조개 국수", "모래 사진관", "어부 수선", "소라 분식", "썰물 철공", "돛단배 여관", "해풍 정미소", "닻 전파사", "그물 공방", "새벽 빵집", "밀물 꽃집"];
  return { build, buildSteps };
})();
