/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬 밀물전 맵(12/27) 그리기: 모래언덕 마을 · 절벽 계단마을 · 멈춘 조선소. island-world.js 가 world.tide 이면 여기로 넘김.
// 벽·바닥·층계는 충돌체(world.colliders)의 재질 이름 c.m 을 보고 그대로 그림 → 보이는 모양 = 막히는 모양. 소품은 world.arena.items.
// 물 높이는 world.sea(island-sim.js setSea). 무늬: tex/tide(Poly Haven CC0) + tex/town.
window.ISLE_TIDE = (() => {
  "use strict";
  let THREE, T, mobile, tier;
  const cache = {}, SEA = { value: 0 }, HTX = { value: null }, HTR = { value: null };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };

  // ───────── 맵마다 다른 빛·재질 ─────────
  const LOOK = {
    dune: {
      day: { sun: [-0.60, 0.50, 0.46], fog: ["#dccdb2", 0.0042], sky: { hor: [0.93, 0.85, 0.70], zen: [0.14, 0.40, 0.78], band: [0.93, 0.86, 0.74], below: [0.80, 0.76, 0.66] }, light: { sun: "#ffd7a0", sunI: 4.7, sky: "#a9cdee", gnd: "#b08d5e", hemiI: 1.0, exp: 0.86 } },
      dawn: { fog: ["#d3c0c0", 0.0046], light: { gnd: "#a58a78" } }, sunset: { fog: ["#dcb08a", 0.0044], light: { gnd: "#a07a58", hemiI: 1.35 } },
      houses: ["#ffffff", "#f3dcc0", "#fbe9d2", "#e9c7a2", "#fff2e0"], paint: ["#6d9c9b", "#7d9a72", "#b98a4e", "#5d86a3"], shell: "#ffffff",
    },
    cliff: {
      day: { sun: [-0.46, 0.66, 0.60], fog: ["#c9d9e2", 0.0034], sky: { hor: [0.80, 0.89, 0.95], zen: [0.10, 0.36, 0.76], band: [0.88, 0.93, 0.95], below: [0.62, 0.74, 0.80] }, light: { sun: "#ffe0b4", sunI: 4.5, sky: "#b2d3f0", gnd: "#a09880", hemiI: 1.08, exp: 0.9 } },
      dawn: { fog: ["#c6c4d2", 0.004], light: { hemiI: 1.7 } }, sunset: { fog: ["#d9b196", 0.004], light: { hemiI: 1.35 } },
      up: 1.3, houses: ["#ffffff"], paint: ["#5f8ca0", "#6f9a86", "#b87f58", "#8a80a0", "#b89c62"], shell: "#ffffff",
    },
    yard: {
      day: { sun: [0.52, 0.60, 0.50], fog: ["#c4cdd0", 0.0040], sky: { hor: [0.82, 0.87, 0.89], zen: [0.22, 0.42, 0.66], band: [0.90, 0.91, 0.88], below: [0.66, 0.72, 0.74] }, light: { sun: "#ffdba6", sunI: 4.5, sky: "#b4cde2", gnd: "#8a7f70", hemiI: 1.36, exp: 0.95 } },
      dawn: { fog: ["#bfc0cc", 0.0044], light: { hemiI: 1.75 } }, sunset: { fog: ["#d8ab88", 0.0044], light: { hemiI: 2.0 } },
      up: 2.8, houses: ["#ffffff"], paint: ["#5d8186", "#8a6a48", "#6d7a5c"], shell: "#ffffff",
    },
  };
  // 재질: [무늬 묶음, 어디, 타일 m, 색, 올림빛, 낡음, 쇠]
  const MAT = {
    adobe: ["adobe", 1, 1.7, "#ffffff", 0.07, 0], adobe2: ["adobe", 1, 1.5, "#e2bd94", 0.07, 0], stone: ["ashlar", 1, 2.3, "#efe0c6", 0.07, 0], rubble: ["rubble", 1, 2.4, "#ffe9c8", 0.07, 0], white: ["plaster", 0, 2.4, "#ffffff", 0.07, 1],
    planks: ["drift", 1, 1.7, "#ffffff", 0.09, 0], crate: ["drift", 1, 1.15, "#ffe6c2", 0.1, 0], cobble: ["cobble", 0, 2.0, "#ffffff", 0.07, 0], sand: ["sand", 1, 2.8, "#ffffff", 0.05, 0], brick: ["brick", 0, 2.2, "#f0d2ac", 0.07, 1],
    tin: ["corrugated", 0, 2.4, "#d8cbb8", 0.07, 1, 0.35], sack: ["sack", 1, 0.7, "#ffffff", 0.08, 0], tank: ["planks", 0, 1.8, "#d9ae7c", 0.09, 0], reed: ["reed", 1, 1.8, "#ffffff", 0.1, 0], rock: ["rock", 1, 2.6, "#ffffff", 0.06, 0], concrete: ["concrete", 0, 2.6, "#ffffff", 0.07, 1],
    contain: ["contain", 1, 2.4, "#ffffff", 0.07, 0, 0.15], hull: ["paintm", 1, 3.0, "#ffffff", 0.09, 0, 0.08], rust: ["rust", 1, 2.4, "#ffffff", 0.08, 0, 0.35], paintm: ["paintm", 1, 2.4, "#ffffff", 0.07, 0, 0.3], slate: ["slate", 0, 2.0, "#ffffff", 0.07, 0], rooftile: ["rooftile", 0, 1.8, "#ffffff", 0.07, 0], pavers: ["pavers", 0, 2.0, "#ffffff", 0.07, 0],
  };
  function tex(name, kind, srgb) {
    const sz = kind === "r" ? "512" : tier >= 1024 ? "1k" : "512", key = name + kind + tier; if (cache[key]) return cache[key];
    const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = tier >= 1024 ? 8 : 2; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.userData._shared = true;
    const img = new Image(); img.onload = () => { if (tier < 512) { const c = document.createElement("canvas"); c.width = c.height = 256; c.getContext("2d").drawImage(img, 0, 0, 256, 256); t.image = c; } else t.image = img; t.needsUpdate = true; };
    img.src = "tex/tide/" + name + "_" + kind + "_" + sz + ".jpg?v=20261227"; return (cache[key] = t);
  }
  // 물에 젖는 자리: 지금 물 높이 바로 위는 짙고 반들, 물에 잠겼던 높이까지는 옅은 자국. 땅 가까이는 흙먼지
  function wetWall(H, mat, mud, du) {   // du = 밑동 흙먼지 세기(쇠붙이·목재 더미는 옅게: 반쯤 비쳐 보이던 것)
    const isSand = du === 0.381;
    return H.patch(mat, mud ? "tidemud5" : isSand ? "tidesand1" : "tidewet6", sh => {
      sh.uniforms.uSeaY = SEA; sh.uniforms.uDu = { value: du }; sh.uniforms.uHx = HTX; sh.uniforms.uHr = HTR;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vTp;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vTp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vTp; uniform float uSeaY, uDu; uniform sampler2D uHx; uniform vec4 uHr; float tWet = 0.0;
        float tH(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float tN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(tH(i),tH(i+vec2(1,0)),f.x), mix(tH(i+vec2(0,1)),tH(i+vec2(1,1)),f.x), f.y); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
        { float u = vTp.x + vTp.z, nz = tN(vec2(u * 1.7, vTp.y * 0.8)), ed = uSeaY + 0.16 + nz * 0.26;
          tWet = 1.0 - smoothstep(ed - 0.10, ed + 0.10, vTp.y);
          float g = texture2D(uHx, (vTp.xz - uHr.xy) / uHr.zw).r, hg = vTp.y - g, big = tN(vTp.xz * 0.23 + vTp.y * 0.31) * 0.6 + tN(vec2(u * 0.9, vTp.y * 0.7)) * 0.4;
          diffuseColor.rgb *= 0.86 + 0.26 * big;
          ${mud ? `{   // 흙벽: 색을 가라앉히고 · 바른 흙이 벗겨진 자리 · 빗물이 흘러내린 세로 줄 · 덧바른 자국
            float lu = dot(diffuseColor.rgb, vec3(0.30, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lu) * vec3(1.10, 0.99, 0.84), 0.42);
            vec2 q = vec2(u, vTp.y); float up = step(0.7, abs(normalize(cross(dFdx(vTp), dFdy(vTp))).y)); if (up > 0.5) q = vTp.xz * 0.8; float f1 = -0.3 * up + tN(q * 0.55 + 3.1) * 0.55 + tN(q * 1.9) * 0.3 + tN(q * 6.5 + 1.7 * vec2(tN(q * 13.0), tN(q * 13.0 + 5.3))) * 0.15;
            float fl = smoothstep(0.655, 0.675, f1), rim = smoothstep(0.615, 0.655, f1) * (1.0 - fl);
            float br = max(smoothstep(0.44, 0.5, abs(fract(vTp.y * 7.4) - 0.5)), smoothstep(0.455, 0.5, abs(fract(u * 3.1 + floor(vTp.y * 7.4) * 0.5) - 0.5)));
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.74, 0.62, 0.50) * (1.0 - 0.42 * br) * (0.86 + 0.3 * tH(floor(vec2(u * 3.1 + floor(vTp.y * 7.4) * 0.5, vTp.y * 7.4)))), fl * step(0.2, hg));
            diffuseColor.rgb *= 1.0 + 0.10 * rim;
            float st = tN(vec2(u * 5.5, vTp.y * 0.35)); diffuseColor.rgb *= 1.0 - 0.20 * (1.0 - up) * smoothstep(0.62, 0.86, st) * smoothstep(0.2, 2.5, hg);
            float pt = smoothstep(0.56, 0.60, tN(q * vec2(0.42, 0.62) + 11.7)); diffuseColor.rgb *= 1.0 + 0.09 * pt; }` : ""}
          float dust = smoothstep(0.75 + nz * 0.5, 0.0, hg) * step(-0.3, hg);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.40, 0.25) * (0.7 + 0.5 * nz), dust * uDu);
          diffuseColor.rgb *= 1.0 - 0.16 * smoothstep(0.35, 0.0, hg) * step(-0.3, hg);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.47, 0.44), tWet); }`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = max(roughnessFactor, 0.62); roughnessFactor = mix(roughnessFactor, 0.32, tWet);\n float tDn = smoothstep(0.7, 0.95, -normalize(cross(dFdx(vTp), dFdy(vTp))).y); roughnessFactor = mix(roughnessFactor, 1.0, tDn);")
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n metalnessFactor *= 1.0 - tDn;")
        .replace("#include <aomap_fragment>", "#include <aomap_fragment>" + (mud ? "\n reflectedLight.directSpecular = min(reflectedLight.directSpecular, mix(vec3(0.06), vec3(1.0), tWet));"   : isSand ? "\n reflectedLight.indirectDiffuse *= vec3(1.18, 0.92, 0.68);" : ""))   // 낮은 해가 흙지붕을 새빨갛게 태우던 것 / 그늘 모래가 민트빛이던 것
          // 천장 밑면에 하늘빛이 비쳐 반짝이던 것;
    });
  }
  function mats(H, up) {
    const M = {};
    const get = k => {
      if (M[k]) return M[k]; const d = MAT[k]; let m;
      if (d) {
        const tt = d[1] ? tex : (n, kd, s) => T.loadTownTex(n, kd, tier, s), arm = tt(d[0], "r", false);
        m = new THREE.MeshStandardMaterial({ map: tt(d[0], "d", true), normalMap: tt(d[0], "n", false), roughnessMap: arm, vertexColors: true, roughness: 1, metalness: d[6] || 0 }); m.color.set(d[3]);
        if (k === "adobe" || k === "adobe2") m.normalScale.set(0.9, 0.9);
        H.lit(m, d[4] * up, 0.14); wetWall(H, m, k === "adobe" || k === "adobe2", k === "rust" || k === "paintm" || k === "hull" || k === "contain" ? 0.1 : (k === "planks" || k === "crate") && up > 2 ? 0.14 : d[0] === "sand" ? 0.381 : 0.38);
      } else if (k === "contact") { const t = T.stripTex(); t.flipY = false; t.needsUpdate = true;   /* 진한 쪽이 벽에 붙게 */ m = new THREE.MeshBasicMaterial({ map: t, color: "#1c130a", transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }); }
      else if (k === "shcore") m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
      else if (k === "metal") m = H.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.5 }), 0.08, 0.2);
      else if (k === "cloth") { m = new THREE.MeshStandardMaterial({ map: tex("sack", "d", true), normalMap: tex("sack", "n", false), vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }); H.lit(m, 0.16, 0.2); }
      else if (k === "grass") m = H.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 0.1, 0.2);
      else if (k === "paint") m = H.lit(new THREE.MeshStandardMaterial({ map: T.loadTownTex("concrete", "d", tier, true), vertexColors: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }), 0.09, 0.12);
      else if (k === "decal") m = H.lit(new THREE.MeshStandardMaterial({ map: H.own(window.ISLE_TIDE2.decalTex()), vertexColors: true, transparent: true, depthWrite: false, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }), 0.05, 0.1);
      else if (k === "sign") m = H.lit(new THREE.MeshStandardMaterial({ map: H.own(window.ISLE_TIDE2.signTex(CUR.tide)), vertexColors: true, roughness: 0.6 }), 0.1, 0.12);
      else if (k === "farw") m = H.lit(new THREE.MeshStandardMaterial({ map: H.own(window.ISLE_TIDE2.winTex()), vertexColors: true, roughness: 0.85 }), 0.1, 0.12);
      else if (k === "glow") m = new THREE.MeshBasicMaterial({ vertexColors: true });
      else m = H.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 }), 0.09, 0.14);   // matte: 단색 조각
      return (M[k] = m);
    };
    return get;
  }

  function joints(w, c) {   // [낮은 쪽 이음, 높은 쪽 이음(2 = 옆 조각이 나를 다 덮음), 위에 판, 밑에 판]
    const X = c.hw >= c.hd, a = X ? c.x - c.hw : c.z - c.hd, b = X ? c.x + c.hw : c.z + c.hd, J = [0, 0, 0, 0, 0], cv = J.cv = [[], []];
    for (const i of window.ISLE_SIM.collidersNear(w, c.x, c.z).concat(window.ISLE_SIM.collidersNear(w, X ? a : c.x, X ? c.z : a), window.ISLE_SIM.collidersNear(w, X ? b : c.x, X ? c.z : b))) {
      const o = w.colliders[i]; if (o === c || o.t !== "box" || o.rot || o.rp || o.hid || !o.m) continue;
      if (Math.abs(X ? o.z - c.z : o.x - c.x) < 0.02 && Math.abs((X ? o.hd : o.hw) - (X ? c.hd : c.hw)) < 0.01 && o.y0 < c.y1 - 0.02 && o.y1 > c.y0 + 0.02) { const lo = X ? o.x - o.hw : o.z - o.hd, hi = X ? o.x + o.hw : o.z + o.hd; const v = o.y0 <= c.y0 + 0.01 && o.y1 >= c.y1 - 0.01 ? 2 : 1; if (Math.abs(hi - a) < 0.02) cv[0].push([o.y0, o.y1]); if (Math.abs(lo - b) < 0.02) cv[1].push([o.y0, o.y1]); if (Math.abs(hi - a) < 0.02) J[0] = Math.max(J[0], v); if (Math.abs(lo - b) < 0.02) J[1] = Math.max(J[1], v); }
      if (o.sl && Math.min(o.hw, o.hd) > 0.5 && Math.abs(o.x - c.x) < o.hw + 0.02 && Math.abs(o.z - c.z) < o.hd + 0.02) { if (Math.abs(o.y0 - c.y1) < 0.03) J[2] = 1; if (Math.abs(o.y1 - c.y0) < 0.03) J[3] = 1; if (Math.abs(o.y1 - c.y1) < 0.015) J[4] = 1; }
    }
    // 끝 면에서 옆 조각에 안 덮이는 높이만 남김
    J.open = cv.map(L => { L.sort((p, q) => p[0] - q[0]); const O = []; let y = c.y0; for (const [p, q] of L) { if (p > y + 0.01) O.push([y, Math.min(p, c.y1)]); y = Math.max(y, q); } if (y < c.y1 - 0.01) O.push([y, c.y1]); return O; });
    if (!J.open[0].length) J[0] = 2; if (!J.open[1].length) J[1] = 2; return J;
  }
  // 그림자 전용 속심(화면엔 안 보임): 벽 두께 가운데의 얇은 판을 이웃 벽·천장 속까지 늘려, 벽 모서리와 이음매로 햇빛이 새지 않게 함(12/27 감독 3차)
  function shCore(g, w, c, J) {
    const X = c.hw >= c.hd, th = Math.min(c.hw, c.hd) * 0.4, y = (c.y0 + c.y1) / 2, L = X ? c.hw : c.hd, e = [0.02, 0.02];
    for (const k of [0, 1]) { if (J[k]) { e[k] = -0.12; continue; } const q = (k ? 1 : -1) * (L + 0.08), px = X ? c.x + q : c.x, pz = X ? c.z : c.z + q; for (const i of window.ISLE_SIM.collidersNear(w, px, pz)) { const o = w.colliders[i]; if (o !== c && o.t === "box" && !o.rot && !o.rp && !o.hid && o.y0 <= y && o.y1 >= y && Math.abs(px - o.x) <= o.hw && Math.abs(pz - o.z) <= o.hd) { e[k] = -0.15; break; } } }
    const l = L - (e[0] + e[1]) / 2, o = (e[0] - e[1]) / 2, y0 = c.y0 - 0.1, y1 = c.y1 + (J[2] ? 0.08 : J[4] ? -0.03 : -0.07); if (y1 - y0 < 0.1) return;
    T.box(g, X ? c.x + o : c.x, (y0 + y1) / 2, X ? c.z : c.z + o, X ? l : th, (y1 - y0) / 2, X ? th : l, 0, 1, [1, 1, 1]);
  }
  // ───────── 상자(윗모서리를 다듬은) ─────────
  function softBox(g, cx, cy, cz, hx, hy, hz, rot, tile, col, o) {
    const b = o.bev; if (!b || hy < b * 1.5) return T.box(g, cx, cy, cz, hx, hy, hz, rot, tile, col, o);
    const c = Math.cos(rot || 0), s = Math.sin(rot || 0), W = (lx, ly, lz) => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c], sk = o.skip || "", ax = [c, -s], O = Object.assign({ ax }, o);
    const F = (key, P) => { if (!sk.includes(key)) T.face(g, P, tile, col, O); }, t = hy - b, X = hx - b, Z = hz - b, xs = sk.includes("+x") ? hx : X, xm = sk.includes("-x") ? hx : X, zs = sk.includes("+z") ? hz : Z, zm = sk.includes("-z") ? hz : Z;
    F("+z", [W(-hx, -hy, hz), W(hx, -hy, hz), W(hx, t, hz), W(-hx, t, hz)]); F("-z", [W(hx, -hy, -hz), W(-hx, -hy, -hz), W(-hx, t, -hz), W(hx, t, -hz)]);
    F("+x", [W(hx, -hy, hz), W(hx, -hy, -hz), W(hx, t, -hz), W(hx, t, hz)]); F("-x", [W(-hx, -hy, -hz), W(-hx, -hy, hz), W(-hx, t, hz), W(-hx, t, -hz)]);
    F("+z", [W(-hx, t, hz), W(hx, t, hz), W(xs, hy, zs), W(-xm, hy, zs)]); F("-z", [W(hx, t, -hz), W(-hx, t, -hz), W(-xm, hy, -zm), W(xs, hy, -zm)]);
    F("+x", [W(hx, t, hz), W(hx, t, -hz), W(xs, hy, -zm), W(xs, hy, zs)]); F("-x", [W(-hx, t, -hz), W(-hx, t, hz), W(-xm, hy, zs), W(-xm, hy, -zm)]);
    F("+y", [W(-xm, hy, zs), W(xs, hy, zs), W(xs, hy, -zm), W(-xm, hy, -zm)]); F("-y", [W(-hx, -hy, -hz), W(hx, -hy, -hz), W(hx, -hy, hz), W(-hx, -hy, hz)]);
  }

  function build(world, opts, H) {
    THREE = window.THREE; T = window.ISLE_ARENA.kit(THREE); mobile = !!opts.mobile; tier = opts.tex || (mobile ? 512 : 1024);
    if (window.ISLE_TIDE2) window.ISLE_TIDE2.init(THREE, T, mobile, world.tide, pillow);
    const S = window.ISLE_SIM, A = world.arena, id = world.tide, L = LOOK[id] || LOOK.dune, root = (A._shW = null, new THREE.Group()), hx = T.hex, tint = T.tint, def = S.DUEL_MAPS[id];
    let vid = H.VARIANTS[opts.variant] ? opts.variant : "day"; if (vid === "rain" && !L.rain) vid = "day";
    const V0 = H.VARIANTS[vid], X = L[vid] || {}, V = Object.assign({}, V0, X, { sky: Object.assign({}, V0.sky, X.sky), light: Object.assign({}, V0.light, X.light), water: Object.assign({}, V0.water, X.water) });
    H.WET_U.value = 0; H.ZONE_U.value = new THREE.Vector3(0, 0, 9999); H.WEATHER_U.uHt.value = H.heightTexture(world); H.WEATHER_U.uHtMap.value = world.MAP;
    const sunDir = new THREE.Vector3(...V.sun).normalize(), fog = new THREE.FogExp2(V.fog[0], V.fog[1]), sky = H.makeSky(sunDir, V); root.add(sky);
    root.add(H.farScene(world, V, { mobile }));
    const hf = world.hf, gh = (x, z) => S.heightAt(world, x, z);
    {   // 1m 땅 높이 무늬(물가 선·젖은 자국이 땅과 맞게)
      const d = new Uint16Array(hf.nx * hf.nz), HF = THREE.DataUtils.toHalfFloat; for (let i = 0; i < d.length; i++) d[i] = HF(hf.H[i]);
      const t = new THREE.DataTexture(d, hf.nx, hf.nz, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; H.own(t); HTX.value = t;
      HTR.value = new THREE.Vector4(hf.x0 - hf.r / 2, hf.z0 - hf.r / 2, hf.nx * hf.r, hf.nz * hf.r);
    }
    SEA.value = world.sea || 0;
    const get = mats(H, L.up || 1), B = {}, gb = k => (B[k] || (B[k] = new T.GB())), R = S.rng(4210 + id.length * 7);

    // ── 땅 ──
    const terrain = ground(world, H, L, get, def); root.add(terrain.near); root.add(terrain.far);

    // ── 충돌체 그리기 ──
    const cast0 = !mobile;
    const roofs0 = world.colliders.filter(c => c.t === "box" && c.sl && !c.rp && !c.hid && Math.min(c.hw, c.hd) > 1.2), roofs = roofs0.map(r => ({ y1: r.y1, a: r.x - r.hw, b: r.x + r.hw, d: r.z - r.hd, e: r.z + r.hd })), home = c => { let b = null, A = 0; for (const r of roofs) if (c.x > r.a - 0.5 && c.x < r.b + 0.5 && c.z > r.d - 0.5 && c.z < r.e + 0.5 && r.y1 > (c.hy0 != null ? c.hy0 : c.y0) + 0.5) { const q = (r.b - r.a) * (r.e - r.d); if (q > A + 0.5) { A = q; b = r; } } return b ? [(b.a + b.b) / 2, (b.d + b.e) / 2] : [c.x, c.z]; };   // 한 집의 벽 조각은 지붕 가운데로 색을 골라 모두 같은 색
    for (let ch = 1; ch;) { ch = 0; for (let i = 0; i < roofs.length; i++) for (let j = roofs.length - 1; j > i; j--) { const p = roofs[i], q = roofs[j]; if (Math.abs(p.y1 - q.y1) < 0.01 && p.a < q.b + 0.05 && q.a < p.b + 0.05 && p.d < q.e + 0.05 && q.d < p.e + 0.05) { p.a = Math.min(p.a, q.a); p.b = Math.max(p.b, q.b); p.d = Math.min(p.d, q.d); p.e = Math.max(p.e, q.e); roofs.splice(j, 1); ch = 1; } } }   // 계단 구멍으로 나뉜 지붕 조각을 한 집으로(창 위 조각만 색이 다르던 것)
    const houseCol = (x, z) => { const q = L.houses; return hx(q[Math.floor(hash(Math.round(x / 9), Math.round(z / 11)) * q.length)]); };
    const covered = (x, z, y) => { for (const c of world.colliders) if (c.nb && c.sl && !c.rp && Math.abs(x - c.x) < c.hw + 0.02 && Math.abs(z - c.z) < c.hd + 0.02 && c.y0 > y - 0.2 && c.y0 < y + 4) return true; return false; };
    for (const c of world.colliders) {
      if (c.hid || c.vd || !c.m || c.m === "none") continue;
      if (c.t === "cyl") { cylC(gb, c, R); continue; }
      const m = c.m, d = MAT[m] || [0, 0, 2]; let col = c.col ? hx(c.col) : m === "adobe" ? houseCol(...home(c)) : [1, 1, 1];
      const hm = Math.min(c.hw, c.hd) < 0.5 ? home(c) : [c.x, c.z], kv = 0.95 + hash(hm[0] * 0.7, hm[1] * 0.9) * 0.08; if (m !== "adobe") col = tint(col, kv);
      const g = gb(m), rot = c.rot || 0, hy = (c.y1 - c.y0) / 2, cy = (c.y0 + c.y1) / 2, gy = gh(c.x, c.z), tile = c.tile || d[2];
      if (c.rp) { ramp(g, gb, c, col, tile); continue; }
      if (m === "sack") { sacks(gb("sack"), c, R); continue; }
      if (m === "crate") { crateC(gb, c, col, tile); continue; }
      const ceil = c.sl && m === "concrete" && id === "cliff" && c.y0 > gy + 1.5, skip = (c.y0 < gy - 0.05 || ceil ? "-y" : "") + (c.skip || "");
      if (ceil) T.box(gb("white"), c.x, c.y0 + 0.004, c.z, c.hw, 0.004, c.hd, rot, 2.4, [1, 0.98, 0.94], { skip: "+y+x-x+z-z" });   // 집 천장은 흰 회칠
      const mud = m === "adobe" || m === "adobe2" || m === "white", thin = Math.min(c.hw, c.hd) < 0.5;
      // 벽 조각 이음매: 맞닿기만 하면 틈으로 빛나는 옆면이 실선처럼 보여, 덮이는 쪽 끝 면을 빼고 1cm 겹친 뒤 3mm 앞으로, 위는 천장 속·밑은 땅속으로 조금 넣음(12/27 감독)
      const ins = c.sl && !thin && !rot ? 0.016 : 0;   // 바닥판 옆면이 벽 바깥면과 겹쳐 깜빡이지 않게
      let ex = 0, ez = 0, ox = 0, oz = 0, up = c.sl && m === "paintm" ? 0.006 : 0, dn = 0, sk = skip, seam = false, bev = mud && !c.sl ? 0.05 : m === "stone" ? 0.04 : 0;
      if (thin && !rot && hy > 0.15) {
        const J = joints(world, c), X = c.hw >= c.hd, p = J[0] > 1 ? 1 : 0, q = J[1] > 1 ? 1 : 0, sg = ["-", "+"]; seam = !!(J[0] || J[1]);
        for (const k of [0, 1]) if (J[k]) sk += sg[k] + (X ? "x" : "z");
        if (X) { ex = (p + q) * 0.006; ox = (q - p) * 0.006; } else { ez = (p + q) * 0.006; oz = (q - p) * 0.006; }
        up = J[2] ? 0.06 : J[4] ? -0.02 : 0; if (Math.abs(c.y0 - gy) < 0.06 || J[3]) dn = 0.06; if (J[2] || J[4]) bev = 0;
        for (const k of [0, 1]) if (J[k] === 1) for (const [a, b] of J.open[k]) {   // 반만 덮인 끝: 드러난 높이만 그림
          const e = (k ? 1 : -1) * (X ? c.hw : c.hd), D = X ? c.hd : c.hw, tp = b > c.y1 - 0.01, y1 = tp ? c.y1 + up - bev : b + 0.004, y0 = a < c.y0 + 0.01 ? a - dn : a - 0.004, W = (d, y) => X ? [c.x + e, y, c.z + d] : [c.x + d, y, c.z + e], sd = (k ? 1 : -1) * (X ? -1 : 1), F = (d0, d1, ya, yb) => T.face(g, [W(-sd * d0, ya), W(sd * d0, ya), W(sd * d1, yb), W(-sd * d1, yb)], tile, col, {});
          F(D, D, y0, y1); if (tp && bev) F(D, D - bev, y1, c.y1);
        }
        if (cast0) shCore(gb("shcore"), world, c, J);
      } else if (cast0 && !c.sl && hy > 0.3 && Math.min(c.hw, c.hd) > 0.12) { const q = Math.min(0.1, Math.min(c.hw, c.hd) * 0.4); T.box(gb("shcore"), c.x, cy - 0.18, c.z, c.hw - q, hy + 0.12, c.hd - q, rot, 1, [1, 1, 1]); }   // 두꺼운 벽 밑동의 빛 줄
      softBox(g, c.x + ox, cy + (up - dn) / 2, c.z + oz, c.hw + ex - ins, hy + (up + dn) / 2, c.hd + ez - ins, rot, tile, col, { skip: sk, bev, uo: seam || mud || m === "white" ? 0 : hash(c.x, c.z) * 3, y0: 0 });
      if (m === "stone" && !c.sl && up <= 0 && c.y1 - gy > 0.8) T.box(gb("stone"), c.x, c.y1 + 0.035, c.z, c.hw + 0.05, 0.05, c.hd + 0.05, rot, 1.1, tint(col, 1.06), { skip: "" });
      // 벽 밑 그늘 + 쌓인 모래
      if (c.y0 <= gy + 0.06 && c.y1 > gy + 0.7 && !rot) {
        const y = gy + 0.02, fl = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => Math.abs(gh(c.x + a * (c.hw + 0.4) * 1, c.z + b * (c.hd + 0.4)) - gy) < 0.04);
        if (fl) { T.contactBox(gb("contact"), c.x, c.z, c.hw, c.hd, y, 0.5);
}}
    }
    // ── 소품 ──
    const boats = []; for (const it of A.items) { const f = ITEM[it.k]; if (f) f({ gb, it, L, R, S, world, covered, gh, root, get, boats, H, T }); }
    palms(world, H, root); greens(world, H, root, id, gh, R); if (id === "dune" || id === "yard") tufts(world, gb, gh, R);
    const D2 = window.ISLE_TIDE2; if (D2) {   // 12/27 꾸밈(island-tide2.js): 벽·바닥·살림·먼 마을
      const vfar = [], vine = D2.dress({ world, id, gb, gh, R: S.rng(99 + id.length), root, H, covered, mk: terrain.mk, L, fh: terrain.fh, vfar, sandC: [0.92, 0.9, 0.86] }), D = new THREE.Object3D(), cl = new THREE.Color(), put = (g, m, L, f, sh) => { if (!L.length) return; const I = new THREE.InstancedMesh(g, m, L.length); L.forEach((t, i) => { f(t, i, I); D.updateMatrix(); I.setMatrixAt(i, D.matrix); }); I.castShadow = sh && !mobile; I.receiveShadow = sh; I.computeBoundingSphere(); root.add(I); };
      if (vine && vine.length) put(H.bush(33, mobile || vine.length > 260), H.leafMat(), vine, (t, i, I) => { D.position.set(t[0], t[1], t[2]); D.rotation.set(0, t[6] || 0, 0); D.scale.set(t[3], t[4], t[5]); I.setColorAt(i, cl.setRGB(...t[7])); }, true);
      const pl = vfar.filter(v => v[0] === "palm"), tr = vfar.filter(v => v[0] === "tree");
      put(H.palm(0.05, 5, true), H.palmMat(), pl, (t, i, I) => { D.position.set(t[1], t[2], t[3]); D.rotation.set(0, t[1], 0); D.scale.setScalar(t[4] / 7.2); I.setColorAt(i, cl.setRGB(0.9, 0.9, 0.85)); });
      put(H.tree(true), H.leafMat(), tr, (t, i, I) => { D.position.set(t[1], t[2], t[3]); D.rotation.set(0, t[1], 0); D.scale.setScalar(t[4]); const h = hash(t[1], t[3]); I.setColorAt(i, cl.setRGB(0.3 + h * 0.14, 0.45 + h * 0.07, 0.19 + h * 0.05)); });
    }
    // ── 묶어서 올리기 ──
    const cast = !mobile;
    if (cast) {   // 지붕·바닥판 속 가림판(그림자에만): 그림자는 뒷면으로 찍혀, 천장 바로 밑 벽에 햇빛이 톱니처럼 새던 것(12/27 감독 3차)
      const P = []; for (const c of world.colliders) if (c.sl && !c.rp && !c.hid && c.t === "box" && !c.rot && c.y1 - c.y0 > 0.15 && c.y1 - c.y0 < 1) { const y = c.y1 - Math.min(0.1, (c.y1 - c.y0) * 0.4), a = c.x - c.hw + 0.01, b = c.x + c.hw - 0.01, d = c.z - c.hd + 0.01, e = c.z + c.hd - 0.01; P.push(a, y, d, a, y, e, b, y, e, a, y, d, b, y, e, b, y, d); }
      if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); me.castShadow = true; me.matrixAutoUpdate = false; root.add(me); }
    }
    MAT.sandlit = MAT.sand;
    const afloat = [];   // 먼바다 배: 물높이를 따라 뜬다(밀물에 잠기거나 썰물에 떠 보이지 않게)
    for (const k in B) { if (!B[k].v) continue; if (k[0] === "~") { const me = new THREE.Mesh(B[k].geo(), get(k.slice(1))); root.add(me); afloat.push(me); continue; } const me = new THREE.Mesh(B[k].geo(), get(k)); me.name = k; me.castShadow = cast && k !== "decal" && k !== "sign" && k !== "farw" && k !== "contact" && k !== "grass" && k !== "sandlit" && k !== "glow"; me.receiveShadow = k !== "contact" && k !== "glow"; me.matrixAutoUpdate = false; if (k === "contact") me.renderOrder = 1; if (k === "decal") me.renderOrder = 2; root.add(me); }
    // ── 바다 ──
    const water = H.makeWater(world, sunDir, fog, V), wm = water.material;
    wm.uniforms.uSeaY = SEA; wm.uniforms.uHx = HTX; wm.uniforms.uHr = HTR;
    wm.fragmentShader = wm.fragmentShader.replace("uniform vec4 uMixC;", "uniform vec4 uMixC; uniform float uSeaY; uniform sampler2D uHx; uniform vec4 uHr;")
      .replace(/vec2 ht = texture2D\(uH[^\n]*\n[^\n]*\n/, "vec2 tq = (vW.xz - uHr.xy) / uHr.zw; float th = texture2D(uHx, clamp(tq, 0.003, 0.997)).r; float outS = max(max(abs(tq.x - 0.5), abs(tq.y - 0.5)) - 0.5, 0.0) * 8.0; th = mix(th, mix(th, -10.0, smoothstep(-1.0, -3.0, th)), clamp(outS, 0.0, 1.0)) - uSeaY;\n");
    root.add(water);
    root.updateMatrixWorld(true);
    let bt = 0;
    function update(t) {
      sky.material.uniforms.uTime.value = t; H.SEA_T.value = t; SEA.value = world.sea; water.position.y = world.sea + 0.015 * Math.sin(t * 0.9);
      for (const m of afloat) m.position.y = world.sea + 0.03 * Math.sin(t * 0.5);
      for (const b of boats) { const c = b.c, up = c.y0 - c.fl.y0, k = clamp(up * 3, 0, 1); b.m.position.y = b.y + up + k * (Math.sin(t * 1.1 + b.ph) * 0.05); b.m.rotation.x = k * Math.sin(t * 0.83 + b.ph * 2) * 0.035; b.m.rotation.z = k * Math.sin(t * 0.7 + b.ph) * 0.02; }
      bt = t;
    }
    update(0);
    return { root, sunDir, fog, update, pickupMesh: H.pickupMesh, sky, water, terrain: null, setDist: () => {}, setMenu: () => {}, crowns: { near: () => [] }, setClear: () => {}, variant: vid, look: V.light, rain: null, arena: id, tide: true };
  }

  // ───────── 땅 ─────────
  function ground(world, H, L, get, def) {
    const hf = world.hf, S = window.ISLE_SIM, nx = hf.nx, nz = hf.nz, P = new Float32Array(nx * nz * 3), Nn = new Float32Array(nx * nz * 3), C = new Float32Array(nx * nz * 3), K = new Float32Array(nx * nz * 2), U = new Float32Array(nx * nz * 2), GA = def.grass ? new Float32Array(nx * nz) : null, I = [];
    const at = (i, j) => hf.H[clamp(j, 0, nz - 1) * nx + clamp(i, 0, nx - 1)], NZ = S.makeNoise(77), steps = world.colliders.filter(c => c.rp && c.st && c.m !== "planks");   // 돌계단 밑은 땅을 조금 내려 모래가 디딤돌 위로 비어져 나오지 않게
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = hf.x0 + i * hf.r, z = hf.z0 + j * hf.r, h = hf.H[k]; P[k * 3] = x; P[k * 3 + 1] = h - (steps.length && steps.some(c => Math.abs(x - c.x) < c.hw - 0.55 && Math.abs(z - c.z) < c.hd - 0.2) ? 0.45 : 0); P[k * 3 + 2] = z; U[k * 2] = x; U[k * 2 + 1] = z;
      let dx = (at(i + 1, j) - at(i - 1, j)) / 2, dz = (at(i, j + 1) - at(i, j - 1)) / 2; if (Math.abs(dx) > 1.4) dx = 0; if (Math.abs(dz) > 1.4) dz = 0;
      const l = Math.hypot(dx, 1, dz); Nn[k * 3] = -dx / l; Nn[k * 3 + 1] = 1 / l; Nn[k * 3 + 2] = -dz / l;
      const pt = def.paint ? def.paint(x, z, h) : [0, 1], n1 = NZ.n2(x * 0.06, z * 0.06), n2 = NZ.n2(x * 0.31, z * 0.31), q = 1 + n1 * 0.07 + n2 * 0.05;
      const gr = (pt[2] || 0) * ss(-0.55, 0.15, n2 + n1 * 0.6 + (pt[2] || 0) * 0.7 - 0.35), gv = GA ? 0 : gr; if (GA) GA[k] = pt[2] || 0; C[k * 3] = q * (1 - gv * 0.55); C[k * 3 + 1] = q * (1 - n1 * 0.02) * (1 - gv * 0.33); C[k * 3 + 2] = q * (1 - n1 * 0.05) * (1 - gv * 0.62); K[k * 2] = pt[0]; K[k * 2 + 1] = pt[1];
      if (i < nx - 1 && j < nz - 1) { const a = k, b = k + 1, c = k + nx, d = c + 1; I.push(a, c, b, b, c, d); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(Nn, 3)); g.setAttribute("color", new THREE.BufferAttribute(C, 3)); g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); g.setAttribute("aK", new THREE.BufferAttribute(K, 2)); if (GA) g.setAttribute("aG", new THREE.BufferAttribute(GA, 1)); g.setIndex(I); g.computeBoundingSphere();
    const q = def.gmat || ["sand", "rock"], td = k => MAT[k][1] ? tex : (n, kd, s) => T.loadTownTex(n, kd, tier, s), a = MAT[q[0]], b = MAT[q[1]];
    const m = new THREE.MeshStandardMaterial({ map: td(q[0])(a[0], "d", true), normalMap: td(q[0])(a[0], "n", false), vertexColors: true, roughness: 0.96 }); if (def.gcol) m.color.set(def.gcol);
    H.lit(m, 0.05, 0.1); const D2 = window.ISLE_TIDE2, id = world.tide, mk = D2 && D2.mask(world, def, mobile), tc = D2 && D2.TEXC[id]; if (mk) H.own(mk.t);
    H.patch(m, "tideground2" + (mk || id === "dune" ? id : "") + (mobile ? 0 : 1), sh => {
      if (mk) { sh.uniforms.uMk = { value: mk.t }; sh.uniforms.uMr = { value: mk.r }; sh.uniforms.uTc = { value: 1 / tc[2] }; sh.uniforms.uMapC = { value: tc[1] ? tex(tc[0], "d", true) : T.loadTownTex(tc[0], "d", tier, true) }; }
      sh.uniforms.uTb = { value: new THREE.Vector3(...(def.btint || [1.16, 1.0, 0.8])) }; sh.uniforms.uSeaY = SEA; sh.uniforms.uMapB = { value: td(q[1])(b[0], "d", true) }; sh.uniforms.uNorB = { value: td(q[1])(b[0], "n", false) }; sh.uniforms.uTl = { value: new THREE.Vector2(1 / a[2], 1 / b[2]) }; sh.uniforms.uHx = HTX; sh.uniforms.uHr = HTR;
      if (GA) { const t = sh.uniforms.uGr = { value: null }, im = new THREE.Texture(); im.wrapS = im.wrapT = THREE.RepeatWrapping; im.colorSpace = THREE.SRGBColorSpace; im.anisotropy = mobile ? 2 : 8; const el = new Image(); el.onload = () => { im.image = el; im.needsUpdate = true; }; el.src = "tex/gnd_grass_c_512.jpg?v=20261222"; H.own(im); t.value = im; }   // 12/28 진짜 풀밭(전: 콘크리트 판에 초록만 칠함)
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aK; varying vec2 vK; varying vec3 vTp; uniform vec2 uTl;" + (GA ? " attribute float aG; varying float vG;" : "")).replace("#include <uv_vertex>", "#include <uv_vertex>\n vMapUv = uv * uTl.x; vNormalMapUv = vMapUv; vK = aK;" + (GA ? " vG = aG;" : "")).replace("#include <begin_vertex>", "#include <begin_vertex>\n vTp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
        varying vec2 vK; varying vec3 vTp; uniform float uSeaY; uniform sampler2D uMapB, uNorB; uniform vec2 uTl; uniform vec3 uTb; float tWet = 0.0, tB = 0.0; ${GA ? "varying float vG; uniform sampler2D uGr; float gG = 0.0;" : ""}
        float tH(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float tN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(tH(i),tH(i+vec2(1,0)),f.x), mix(tH(i+vec2(0,1)),tH(i+vec2(1,1)),f.x), f.y); }
        vec2 rip(vec2 p){ vec2 d = normalize(vec2(0.86, 0.5)); float w = tN(p * 0.35) * 5.0 + tN(p * 1.1) * 1.6, ph = dot(p, d) * 15.0 + w; return d * cos(ph) * (0.5 + 0.5 * tN(p * 0.5 + 9.0)); }
        ${mk ? D2.GLSL.head : ""}`)
        .replace("#include <map_fragment>", `
        { vec4 A = texture2D(map, vMapUv), A2 = texture2D(map, vMapUv * 0.27 + 0.37), Bc = texture2D(uMapB, vTp.xz * uTl.y);
          float n1 = tN(vTp.xz * 0.9), n2 = tN(vTp.xz * 3.1); tB = smoothstep(0.35, 0.65, vK.x + (n1 * 0.7 + n2 * 0.3 - 0.5) * 0.7 * step(0.02, vK.x) * step(vK.x, 0.98));
          vec3 s = mix(A.rgb, A2.rgb, 0.45); s *= 0.93 + 0.14 * n1;
          diffuseColor.rgb *= mix(s, Bc.rgb * uTb, tB);
          float ed = uSeaY + 0.14 + n1 * 0.18; tWet = 1.0 - smoothstep(ed - 0.10, ed + 0.14, vTp.y);
          ${mk ? D2.glsl(id, mobile) : ""}
          ${GA && mk ? `{ vec2 p = vTp.xz; float e = tN(p * 0.45) * 0.5 + n1 * 0.3 + n2 * 0.2; gG = smoothstep(0.42, 0.60, vG + (e - 0.5) * 0.75 * step(0.01, vG));   // 풀밭: 가장자리는 들쭉날쭉, 군데군데 마른 풀과 흙
            vec3 t1 = texture2D(uGr, p * 0.42).rgb, t2 = texture2D(uGr, p.yx * 0.131 + 0.3).rgb; float dry = smoothstep(0.35, 0.8, tN(p * 0.16 + 21.0) * 0.7 + n1 * 0.3), bare = smoothstep(0.70, 0.84, tN(p * 0.38 + 63.0) * 0.8 + n2 * 0.2);
            vec3 gc = mix(mix(vec3(0.150, 0.205, 0.062), vec3(0.290, 0.265, 0.110), dry), vec3(0.205, 0.198, 0.092), bare) * t1 * (0.45 + 1.15 * t2) * 1.9;
            diffuseColor.rgb = mix(diffuseColor.rgb, gc * mix(1.0, 0.55, smoothstep(0.02, 0.62, mk.r)), gG); gRough = mix(gRough, 0.96, step(0.5, gG)); gBump *= 1.0 - gG; }` : ""}
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.56, 0.52, 0.48), tWet); }`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n" + (mk ? " if (gRough >= 0.0) roughnessFactor = gRough;" : "") + " roughnessFactor = mix(roughnessFactor, 0.30, tWet * 0.8);")
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { float fd = 1.0 - smoothstep(9.0, 30.0, length(vViewPosition)); vec2 r = rip(vTp.xz) * 0.24 * vK.y * (1.0 - tB) * fd * (1.0 - tWet * 0.7);
          vec3 nb = texture2D(uNorB, vTp.xz * uTl.y).xyz * 2.0 - 1.0; r = mix(r, nb.xy * 0.8 * vec2(1.0, -1.0), tB);${mk ? " r *= 1.0 - 0.75 * smoothstep(0.2, 0.7, mk.b) * (1.0 - tB); r += gBump * fd; if (gRough >= 0.0) r *= smoothstep(0.03, 0.4, gRough);" : ""}
          normal = normalize(normal - (viewMatrix * vec4(r.x, 0.0, r.y, 0.0)).xyz); }`)
        .replace("#include <aomap_fragment>", "#include <aomap_fragment>\n reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.42, 0.40, 0.36));" + (id === "dune" ? "\n reflectedLight.indirectDiffuse *= vec3(1.18, 0.92, 0.68);" : ""));   // 고인 물에 비친 해가 불붙은 낙서처럼 타지 않게
    });
    const near = new THREE.Mesh(g, m); near.receiveShadow = true; near.castShadow = false; near.matrixAutoUpdate = false;
    // 바깥 언덕: 6m 칸
    const st = 6, ext = def.ext || 330, n = Math.ceil(ext / st), W = 2 * n + 1, p2 = new Float32Array(W * W * 3), c2 = new Float32Array(W * W * 3), u2 = new Float32Array(W * W * 2), k2 = new Float32Array(W * W * 2), G2 = GA ? new Float32Array(W * W) : null, I2 = [];
    const bx0 = hf.x0, bx1 = hf.x0 + (nx - 1) * hf.r, bz0 = hf.z0, bz1 = hf.z0 + (nz - 1) * hf.r, inside = (x, z) => x > bx0 + 3 && x < bx1 - 3 && z > bz0 + 3 && z < bz1 - 3;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, x = (i - n) * st, z = (j - n) * st, d = Math.max(bx0 - x, x - bx1, bz0 - z, z - bz1, 0), base = def.ground(clamp(x, bx0, bx1), clamp(z, bz0, bz1)), y = inside(x, z) ? def.ground(x, z) - 1.2 : (def.far ? def.far(x, z, base, d, NZ) : base) - (d <= 0 ? 0.25 : 0.0);
      p2.set([x, y, z], k * 3); const q = 1 + NZ.n2(x * 0.03, z * 0.03) * 0.09; const pt = def.paint ? def.paint(clamp(x, bx0, bx1), clamp(z, bz0, bz1), y) : [0, 1], gr = GA ? 0 : (pt[2] || 0) * ss(-0.5, 2, y); if (GA) G2[k] = (pt[2] || 0) * ss(-0.5, 2, y); c2.set([q * (1 - gr * 0.55), q * (1 - gr * 0.33), q * 0.98 * (1 - gr * 0.62)], k * 3); u2.set([x, z], k * 2); k2.set([pt[0], pt[1]], k * 2);
      if (i < W - 1 && j < W - 1 && !(inside(x, z) && inside(x + st, z + st))) I2.push(k, k + W, k + 1, k + 1, k + W, k + W + 1);
    }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.BufferAttribute(p2, 3)); g2.setAttribute("color", new THREE.BufferAttribute(c2, 3)); g2.setAttribute("uv", new THREE.BufferAttribute(u2, 2)); g2.setAttribute("aK", new THREE.BufferAttribute(k2, 2)); if (GA) g2.setAttribute("aG", new THREE.BufferAttribute(G2, 1)); g2.setIndex(I2); g2.computeVertexNormals(); g2.computeBoundingSphere();
    const far = new THREE.Mesh(g2, m); far.matrixAutoUpdate = false; far.receiveShadow = false;
    return { near, far, mk, fh: (x, z) => { const d = Math.max(bx0 - x, x - bx1, bz0 - z, z - bz1, 0), b = def.ground(clamp(x, bx0, bx1), clamp(z, bz0, bz1)); return d > 0 && def.far ? def.far(x, z, b, d, NZ) : b; } };
  }

  // ───────── 충돌체 모양들 ─────────
  function ramp(g, gb, c, col, tile) {
    const r = c.rp, ax = r[0] ? 0 : 1, sg = r[0] + r[1], along = ax ? c.hd : c.hw, wide = ax ? c.hw : c.hd, thin = !!c.tn;
    const P = (t, w, y) => ax ? [c.x + w * wide, y, c.z + t * sg * along] : [c.x + t * sg * along, y, c.z + w * wide];   // t -1(낮은 쪽)~1
    const quad = (a, b, d, e, C, G) => { // 앞면이 밖을 보게: 법선이 원하는 쪽이 아니면 뒤집음
      T.face(G || g, [a, b, d, e], tile, C || col, {}); };
    const flip = (ax ? -1 : 1) * sg;   // 감는 방향
    const Q = (a, b, d, e, C, G) => flip > 0 ? quad(a, b, d, e, C, G) : quad(b, a, e, d, C, G);
    if (c.st) {
      const n = c.st, base = c.y0, wd = c.m === "planks";
      for (let i = 0; i < n; i++) { const t0 = -1 + 2 * i / n, t1 = t0 + 2 / n, h0 = lerp(r[2], r[3], i / n), h1 = lerp(r[2], r[3], (i + 1) / n), b = wd ? Math.max(base, h0 - 0.05) : base, nose = wd ? 0.03 / along : 0;
        Q(P(t0 - nose, 1, h1), P(t1, 1, h1), P(t1, -1, h1), P(t0 - nose, -1, h1), tint2(col, 0.94 + 0.1 * hash(i, c.x)));                       // 디딤
        Q(P(t0, 1, h0 - (wd ? 0.05 : 0)), P(t0, 1, h1), P(t0, -1, h1), P(t0, -1, h0 - (wd ? 0.05 : 0)), tint2(col, 0.72));   // 챌면
        for (const w of [1, -1]) { const a = P(t0, w, b), d = P(t1, w, b), e = P(t1, w, h1), f = P(t0, w, h1); w > 0 ? Q(a, d, e, f, tint2(col, 0.86)) : Q(d, a, f, e, tint2(col, 0.86)); } }
      if (c.m === "paintm") {   // 쇠 계단: 옆은 비스듬한 보와 세로 살을 댄 철판, 디딤 앞날은 닳은 노란 띠, 발밑은 녹
        const rs = (r[3] - r[2]) / n, dk = tint2(col, 0.62), gR = gb("rust"), up = t => lerp(r[2], r[3], (t + 1) / 2), bx = (t, w, y0, y1, ht, hw, G, C) => { const p = P(t, w, 0); T.box(G, p[0], (y0 + y1) / 2, p[2], ax ? hw : ht, (y1 - y0) / 2, ax ? ht : hw, 0, 1.4, C, {}); };
        for (let i = 0; i < n; i++) if (hash(i, c.z * 3) > 0.12) { const t = -1 + 2 * i / n, k = 0.62 + 0.3 * hash(i, c.x); bx(t + 0.03 / along, 0, up(t) + rs - 0.005, up(t) + rs + 0.004, 0.032, wide * 0.94, gb("paintm"), [0.95 * k, 0.72 * k, 0.16 * k]); }
        for (const w of [1, -1]) { const o = w * (1 + 0.03 / wide), h = 0.24, ba = -1 + 2 * h / (r[3] - r[2]), B0 = t => Math.max(base, up(t) - h);
          for (const [p, q] of [[-1, ba], [ba, 1]]) { const A = P(p, o, B0(p)), D = P(q, o, B0(q)), E = P(q, o, up(q)), F = P(p, o, up(p)), lo = [P(p, w, B0(p)), P(q, w, B0(q))], hi = [P(p, w, up(p)), P(q, w, up(q))]; w > 0 ? Q(A, D, E, F, dk) : Q(D, A, F, E, dk); w > 0 ? Q(F, E, hi[1], hi[0], tint2(col, 0.8)) : Q(E, F, hi[0], hi[1], tint2(col, 0.8)); if (p > -1) w > 0 ? Q(D, A, lo[0], lo[1], tint2(col, 0.4)) : Q(A, D, lo[1], lo[0], tint2(col, 0.4)); }
          const m = Math.max(2, Math.round(along * 2 / 0.95)); for (let i = 1; i <= m; i++) { const t = -1 + 2 * i / m - 0.03 / along, y = up(t) - h; if (y > base + 0.5) bx(t, w * (1 + 0.018 / wide), base, y, 0.03, 0.02, gb("paintm"), dk); }
          bx(0, w * (1 + 0.012 / wide), base, Math.max(base, gy0(c)) + 0.1, along, 0.015, gR, [0.85, 0.8, 0.78]); }
      }
      if (!wd) { Q(P(1, 1, base), P(1, -1, base), P(1, -1, r[3]), P(1, 1, r[3]), tint2(col, 0.8)); return; }
      // 나무 계단: 양 옆널(계단을 받치는 비스듬한 널)과 밑널
      const sh = (r[3] - r[2]) / n, yl = t => lerp(r[2], r[3], (t + 1) / 2), o = 1 + 0.045 / wide, top = t => Math.min(yl(t) + sh + 0.03, r[3] + 0.01), dp = Math.max(0.26, sh + 0.13), bot = t => Math.max(base, yl(t) - dp), te = -1 + 2 * dp / (r[3] - r[2]), T3 = [-1, te, 1 - 2 * (sh + 0.02) / (r[3] - r[2]), 1], dk = tint2(col, 0.7);
      for (let i = 0; i < 3; i++) { const a = T3[i], b = T3[i + 1]; for (const w of [1, -1]) { const x = P(a, w * o, bot(a)), y = P(b, w * o, bot(b)), z = P(b, w * o, top(b)), v = P(a, w * o, top(a)), in0 = w * (1 - 0.01 / wide); w > 0 ? Q(x, y, z, v, dk) : Q(y, x, v, z, dk); { const x = P(a, in0, Math.max(base, yl(a) - 0.05)), y = P(b, in0, yl(b) - 0.05), z = P(b, in0, top(b)), v = P(a, in0, top(a)); w > 0 ? Q(y, x, v, z, dk) : Q(x, y, z, v, dk); } const p = P(a, Math.max(w * o, in0), top(a)), q = P(b, Math.max(w * o, in0), top(b)), s = P(b, Math.min(w * o, in0), top(b)), u = P(a, Math.min(w * o, in0), top(a)); Q(p, q, s, u, tint2(col, 0.9)); }
        if (i && thin) Q(P(a, -o, bot(a)), P(b, -o, bot(b)), P(b, o, bot(b)), P(a, o, bot(a)), tint2(col, 0.55)); }
      if (!thin) {   // 계단 밑은 몸도 총알도 막히므로 세로 널로 막아 보임: 널마다 색을 조금씩 다르게
        const m = Math.max(3, Math.round((1 - te) * along / 0.24)); for (let i = 0; i < m; i++) { const a = te + (1 - te) * i / m, b = te + (1 - te) * (i + 1) / m, k = tint2(col, 1.15 + 0.35 * hash(i * 1.7, c.z)); for (const w of [1, -1]) { const p = P(a, w, base), q = P(b, w, base), s = P(b, w, bot(b) + 0.08), u = P(a, w, bot(a) + 0.08); w > 0 ? Q(q, s, u, p, k) : Q(s, q, p, u, k); } }
        const e = Math.max(3, Math.round(wide * 2 / 0.24)); for (let i = 0; i < e; i++) { const a = 1 - 2 * i / e, b = 1 - 2 * (i + 1) / e; Q(P(1, a, base), P(1, b, base), P(1, b, r[3] - dp), P(1, a, r[3] - dp), tint2(col, 1.1 + 0.35 * hash(i * 2.3, c.x))); }
      }
      for (const w of [1, -1]) { const p = P(-1, Math.max(w, w * o), base), q = P(-1, Math.min(w, w * o), base), h = top(-1); Q(p, P(-1, Math.max(w, w * o), h), P(-1, Math.min(w, w * o), h), q, dk); }
      const k = P(1, o, r[3] - dp - 0.02), l = P(1, -o, r[3] - dp - 0.02); Q(k, l, P(1, -o, r[3] + 0.01), P(1, o, r[3] + 0.01), tint2(col, 0.8));
      return;
    }
    const th = 0.14, lo0 = thin ? r[2] - th : c.y0, hi0 = thin ? r[3] - th : c.y0, sand = c.m === "sand", G = sand ? gb("sandlit") : g, S = sand ? gb("planks") : g, SC = sand ? [0.92, 0.8, 0.64] : col;   // 무너져 든 모래: 옆은 흘러내리지 않게 널로 막음
    if (sand) {   // 모래 윗면: 가운데가 조금 볼록하고 울퉁불퉁, 아래쪽은 바닥으로 번짐(발목 높이)
      const t0 = -1 - 1.0 / along, nt = mobile ? 10 : 22, nw = mobile ? 4 : 8, ht = (t, w) => { const e = Math.max(0, (-1 - t) / (-1 - t0)), sp = 1 + 0.35 * e, q = Math.min(1, Math.abs(w)), b = (0.075 + 0.035 * Math.sin(t * 7 + w * 2.3 + c.x) + 0.02 * Math.sin(t * 17 - w * 5)) * (1 - q * q * q * q * (e ? 1 : 0.45)); return (t < -1 ? r[2] : lerp(r[2], r[3], (t + 1) / 2)) + b * (1 - e) * sp - 0.03 * e; }, S0 = (t, w) => P(t, w * (t < -1 ? 1 + 0.3 * Math.sin((-1 - t) / (-1 - t0) * 2.6) : 1), ht(t, w)), N0 = (t, w) => { const a = S0(t + 0.02, w), b = S0(t - 0.02, w), d = S0(t, w + 0.03), e = S0(t, w - 0.03), m = T.cross(T.sub(a, b), T.sub(d, e)), l = Math.hypot(...m) * (m[1] < 0 ? -1 : 1) || 1; return m.map(v => v / l); };
      for (let i = 0; i < nt; i++) for (let j = 0; j < nw; j++) { const a = lerp(t0, 1, i / nt), b = lerp(t0, 1, (i + 1) / nt), d = -1 + 2 * j / nw, e = d + 2 / nw, V = flip > 0 ? [[a, e], [b, e], [b, d], [a, d]] : [[b, e], [a, e], [a, d], [b, d]], v0 = G.v, L = V.map(q => S0(...q)); G.tri4(L, [0, 1, 0], L.map(p => [p[0] / tile, p[2] / tile]), col); V.forEach((q, k) => { const m = N0(...q); for (let z = 0; z < 3; z++) G.n[(v0 + k) * 3 + z] = m[z]; }); }
    } else Q(P(-1, 1, r[2]), P(1, 1, r[3]), P(1, -1, r[3]), P(-1, -1, r[2]), col, G);
    for (const w of [1, -1]) { const a = P(-1, w, lo0), d = P(1, w, hi0), e = P(1, w, r[3]), f = P(-1, w, r[2]); const h = sand ? 0.13 : 0; e[1] += h; f[1] += h; w > 0 ? Q(d, e, f, a, tint2(SC, 0.84), S) : Q(e, d, a, f, tint2(SC, 0.84), S); if (sand) { const o = w * 0.035 / wide, a1 = P(-1, w - o, lo0), d1 = P(1, w - o, hi0), e1 = P(1, w - o, r[3] + h), f1 = P(-1, w - o, r[2] + h); w > 0 ? (Q(e1, d1, a1, f1, SC, S), Q(f, e, e1, f1, SC, S)) : (Q(d1, e1, f1, a1, SC, S), Q(f1, e1, e, f, SC, S)); for (let q = 0; q < 4; q++) { const t = -0.55 + q * 0.5, p = P(t, w * (1 + 0.045 / wide), 0), y = lerp(r[2], r[3], (t + 1) / 2); T.box(S, p[0], (lo0 + y + 0.2) / 2, p[2], 0.05, (y + 0.2 - lo0) / 2, 0.05, 0, 1, tint2(SC, 0.75)); } } }
    Q(P(1, 1, hi0), P(1, -1, hi0), P(1, -1, r[3]), P(1, 1, r[3]), tint2(SC, 0.8), S); if (thin) { Q(P(-1, -1, lo0), P(-1, 1, lo0), P(-1, 1, r[2]), P(-1, -1, r[2]), tint2(col, 0.8), G); Q(P(-1, -1, lo0), P(1, -1, hi0), P(1, 1, hi0), P(-1, 1, lo0), tint2(col, 0.6), G); }
  }
  const gy0 = c => window.ISLE_SIM.heightAt(CUR, c.x, c.z);
  const tint2 = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  function sacks(g, c, R) {   // 쌓은 자루
    const lw = 0.72, lh = 0.24, ld = 0.42, H0 = c.y1 - c.y0, rows = Math.max(1, Math.round(H0 / lh)), h = H0 / rows, long = c.hw >= c.hd, A = long ? c.hw : c.hd, D = long ? c.hd : c.hw, nd = Math.max(1, Math.round(D * 2 / ld)), n = Math.max(1, Math.round(A * 2 / lw));
    for (let r = 0; r < rows; r++) for (let q = 0; q < nd; q++) { const mid = nd > 2 && r < rows - 1 && q > 0 && q < nd - 1, N = r % 2 && n > 1 ? n + 1 : n; for (let i = 0; i < N; i++) { if (mid && i > 0 && i < N - 1) continue;   /* 속은 안 보이니 양 끝만 채움 */
      let a0 = (i - (r % 2 && n > 1 ? 0.5 : 0)) / n * 2 - 1, a1 = a0 + 2 / n; a0 = Math.max(-1, a0); a1 = Math.min(1, a1); const a = (a0 + a1) / 2 * A, w = (a1 - a0) / 2 * A - 0.008, d = -D + (q + 0.5) * 2 * D / nd, dd = D / nd - 0.005, y = c.y0 + (r + 0.5) * h, k = 0.86 + R() * 0.24, col = [k, k * (0.96 + R() * 0.05), k * 0.94];
      const lx = long ? a : d, lz = long ? d : a, cs = Math.cos(c.rot || 0), sn = Math.sin(c.rot || 0); pillow(g, c.x + lx * cs + lz * sn, y, c.z - lx * sn + lz * cs, long ? w : dd, h / 2, long ? dd : w, c.rot || 0, col, long);
    } }
  }
  function beam(g, x, y, z, a, h, b, col, u0) {   // x 로 누운 각목: 나뭇결이 길이를 따라가고 끝은 짙은 나이테 면
    const n = [[0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], w = 1.5; n.forEach((N, q) => { const s = N[1] || N[2], P = N[1] ? [[-a, s * h, s * b], [a, s * h, s * b], [a, s * h, -s * b], [-a, s * h, -s * b]] : [[-s * a, -h, s * b], [s * a, -h, s * b], [s * a, h, s * b], [-s * a, h, s * b]]; g.tri4(P.map(p => [x + p[0], y + p[1], z + p[2]]), N, P.map(p => [(N[1] ? p[2] : p[1]) / w + u0 + q * 0.21, p[0] / w + u0 * 1.7]), tint2(col, N[1] < 0 ? 0.6 : 1)); });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const k = 1 - i * 0.3, e = x + s * (a + i * 0.0015); g.tri4([[e, y - h * k, z + s * b * k], [e, y - h * k, z - s * b * k], [e, y + h * k, z - s * b * k], [e, y + h * k, z + s * b * k]], [s, 0, 0], [[u0, 0], [u0 + 0.04, 0], [u0 + 0.04, 0.04], [u0, 0.04]], tint2(col, [0.62, 0.72, 0.58][i])); }
  }
  function pillow(g, x, y, z, hx, hy, hz, rot, col, long) {   // 통통한 자루: 옆이 볼록한 8각 단면
    const c = Math.cos(rot), s = Math.sin(rot), W = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c], L = long ? hx : hz, D = long ? hz : hx, pr = [[0.62, -1], [1, -0.45], [1, 0.45], [0.62, 1], [-0.62, 1], [-1, 0.45], [-1, -0.45], [-0.62, -1]], ts = mobile ? [[-1, 0.62], [-0.72, 1], [0.72, 1], [1, 0.62]] : [[-1, 0.55], [-0.82, 0.93], [-0.4, 1.02], [0.4, 1.02], [0.82, 0.93], [1, 0.55]];
    const pt = (t, k, i) => { const p = pr[i % 8], a = t * L, b = p[1] * hy * k, d = p[0] * D * (k > 1 ? 1 : k); return long ? W(a, b, d) : W(d, b, a); }, v0 = g.v;
    for (let q = 0; q < ts.length; q++) for (let i = 0; i <= 8; i++) { const P = pt(ts[q][0], ts[q][1], i), p = pr[i % 8], e = q === 0 ? -0.8 : q === ts.length - 1 ? 0.8 : ts[q][0] * 0.25, na = long ? [e, p[1], p[0]] : [p[0], p[1], e], l = Math.hypot(...na), n = [na[0] / l, na[1] / l, na[2] / l]; g.p.push(...P); g.n.push(n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c); g.u.push(ts[q][0] * L / 0.7, i / 8 * 1.6); const k = (0.72 + 0.28 * (p[1] * 0.5 + 0.5)) * (q === 0 || q === ts.length - 1 ? 0.86 : 1); g.c.push(col[0] * k, col[1] * k, col[2] * k); g.v++; }
    const f = long ? 1 : -1; for (let q = 0; q < ts.length - 1; q++) for (let i = 0; i < 8; i++) { const a = v0 + q * 9 + i, b = a + 1, d = a + 9, e = d + 1; f > 0 ? g.i.push(a, d, b, b, d, e) : g.i.push(a, b, d, b, e, d); }
    for (const q of [0, ts.length - 1]) { const o = v0 + q * 9, up = (q === 0) === (f > 0); for (let i = 1; i < 7; i++) up ? g.i.push(o, o + i, o + i + 1) : g.i.push(o, o + i + 1, o + i); }
  }
  function crateC(gb, c, col, tile) {   // 나무 궤짝: 판자 + 테두리 각목
    const g = gb("crate"), hy = (c.y1 - c.y0) / 2, cy = (c.y0 + c.y1) / 2, rot = c.rot || 0, cs = Math.cos(rot), sn = Math.sin(rot), W = (a, b) => [c.x + a * cs + b * sn, c.z - a * sn + b * cs], b = Math.min(0.055, c.hw * 0.12), e = 0.018, t2 = tint2(col, 0.8);
    T.box(g, c.x, cy, c.z, c.hw - e, hy - e, c.hd - e, rot, 0.9, col, { skip: "-y" });
    for (const a of [-1, 1]) for (const d of [-1, 1]) { const p = W(a * (c.hw - b), d * (c.hd - b)); T.box(g, p[0], cy, p[1], b, hy, b, rot, 0.6, t2, { skip: "-y" }); }
    for (const y of [c.y0 + b, c.y1 - b]) { for (const d of [-1, 1]) { let p = W(0, d * (c.hd - b)); T.box(g, p[0], y, p[1], c.hw - b * 2, b, b, rot, 0.6, t2); p = W(d * (c.hw - b), 0); T.box(g, p[0], y, p[1], b, b, c.hd - b * 2, rot, 0.6, t2); } }
    if (c.y0 <= window.ISLE_SIM.heightAt(CUR, c.x, c.z) + 0.05) { const h = Math.max(c.hw, c.hd) * (Math.abs(cs) + Math.abs(sn)) * 0.5 + 0.12; T.contactBox(gb("contact"), c.x, c.z, h * 0.95, h * 0.95, c.y0 + 0.02, 0.35); }
  }
  let CUR = null;
  function cylC(gb, c, R) {
    const h = c.y1 - c.y0, n = mobile ? 14 : 22;
    if (c.m === "tank") {   // 나무 물통: 배부른 통 + 쇠테 + 갈대 지붕
      const g = gb("tank"), rs = [[0, 0.93], [0.25, 0.99], [0.5, 1], [0.75, 0.99], [1, 0.93]]; for (let i = 0; i < 4; i++) T.cyl(g, c.x, c.y0 + rs[i][0] * h, c.z, c.r * rs[i][1], h * 0.25, n, [1, 0.97, 0.92], 1.4, { rTop: c.r * rs[i + 1][1], openTop: true, uMul: 6 });
      for (const t of [0.12, 0.36, 0.64, 0.88]) T.cyl(gb("metal"), c.x, c.y0 + t * h - 0.04, c.z, c.r * 1.012, 0.08, n, T.hex("#5b4a3c"), 1, { openTop: true });
      T.cyl(gb("reed"), c.x, c.y1, c.z, c.r * 1.22, 0.95, n, [1, 0.95, 0.85], 1.6, { rTop: 0.05, uMul: 7 }); T.cyl(gb("matte"), c.x, c.y1 - 0.02, c.z, c.r * 1.2, 0.03, n, T.hex("#4b3826"), 1, { capBot: true });
      return;
    }
    T.cyl(gb(c.m), c.x, c.y0, c.z, c.r, h, n, c.col ? T.hex(c.col) : [1, 1, 1], (MAT[c.m] || [0, 0, 1])[2], { uMul: Math.max(2, Math.round(c.r * 6.28 / (MAT[c.m] || [0, 0, 1])[2])) });
  }

  // ───────── 소품 ─────────
  const ITEM = {
    door({ gb, it }) { const g = gb("planks"), w = it.w / 2 + 0.22, th = it.th / 2 + 0.035, col = T.hex("#a98d70"), a = it.ax; if (it.open || it.w > 3 || it.y1 - it.y0 > 3) return; T.box(g, it.x, it.y1 + 0.072, it.z, a ? th : w, 0.09, a ? w : th, 0, 1.2, col); T.box(g, it.x, it.y0 + 0.012, it.z, a ? th - 0.03 : it.w / 2, 0.02, a ? it.w / 2 : th - 0.03, 0, 1.2, tint2(col, 0.8), { skip: "-y" }); },
    window({ gb, it, L, covered, world }) {
      const g = gb("planks"), a = it.ax, th = it.th / 2, w = it.w / 2, h = (it.y1 - it.y0), col = T.hex("#a98d70"); T.box(g, it.x, it.y1 + 0.052, it.z, a ? th + 0.03 : w + 0.16, 0.07, a ? w + 0.16 : th + 0.03, 0, 1.2, col); T.box(g, it.x, it.y0 - 0.03, it.z, a ? th + 0.07 : w + 0.1, 0.035, a ? w + 0.1 : th + 0.07, 0, 1.2, col);
      const o = th + 1.0, s1 = covered(it.x + (a ? o : 0), it.z + (a ? 0 : o), it.y0 + 0.5), s2 = covered(it.x - (a ? o : 0), it.z - (a ? 0 : o), it.y0 + 0.5); if (s1 === s2) return; const n = s1 ? -1 : 1, pc = tint2(T.hex(L.paint[Math.floor(hash(Math.round(it.x / 8), Math.round(it.z / 8)) * L.paint.length)]), 1.35), q = Math.min(w * 0.52, 0.5);
      for (const e of [-1, 1]) { const u = e * (w + q + 0.05), y = it.y0 + h / 2, off = n * (th + 0.035), px = it.x + (a ? off : u), pz = it.z + (a ? u : off);
        // 덧문 뒤가 모두 벽이고 다른 덧문과 안 겹칠 때만 단다
        const A = world.arena, bk = v => { const x = a ? it.x : it.x + v, z = a ? it.z + v : it.z; return world.colliders.some(c => c.t === "box" && c.dr == null && !c.hid && !c.sl && !c.rot && Math.abs(x - c.x) <= c.hw + 0.03 && Math.abs(z - c.z) <= c.hd + 0.03 && c.y0 < y - h * 0.3 && c.y1 > y + h * 0.3); }; if (e === -1) (A._sh = A._shW === world && A._sh || []), (A._shW = world); if (![-0.95, 0, 0.95].every(v => bk(u + v * q)) || A._sh.some(t => t[3] === !!a && Math.abs(a ? t[0] - px : t[1] - pz) < 0.12 && Math.abs(a ? t[1] - pz : t[0] - px) < t[2] + q && Math.abs(t[4] - it.y0) < 1.5)) continue; A._sh.push([px, pz, q, !!a, it.y0, n]); T.box(g, px, y, pz, a ? 0.022 : q, h / 2, a ? q : 0.022, 0, 0.8, pc); for (const v of [-0.32, 0.32]) T.box(g, px + (a ? n * 0.03 : 0), y + v * h, pz + (a ? 0 : n * 0.03), a ? 0.014 : q * 0.94, 0.035, a ? q * 0.94 : 0.014, 0, 0.8, tint2(pc, 0.78)); }
    },
    vigas({ gb, it }) { const n = Math.round(it.w / 1.25), g = gb("planks"); for (let i = 0; i <= n; i++) logEnd(g, it.x - it.w / 2 + it.w * i / n, it.y, it.z, 0, it.n, i); },
    vigas1({ gb, it }) { const n = Math.round(it.w / 1.25), g = gb("planks"); for (let i = 0; i <= n; i++) logEnd(g, it.x, it.y, it.z - it.w / 2 + it.w * i / n, it.n, 0, i); },
    rug({ gb, it }) { const g = gb("cloth"), pal = ["#a8503c", "#d9b27a", "#7b3f38", "#e2c999", "#8c5a3e"].map(T.hex), c = Math.cos(it.rot), s = Math.sin(it.rot), W = (a, b) => [it.x + a * c + b * s, it.y + 0.016, it.z - a * s + b * c], xs = [-1.5, -1.32, -1.2, -0.72, -0.6, 0.6, 0.72, 1.2, 1.32, 1.5]; for (let i = 0; i < 9; i++) { const k = tint2(pal[[0, 1, 2, 3, 0, 3, 2, 1, 0][i]], 1.25); T.face(g, [W(xs[i], 0.85), W(xs[i + 1], 0.85), W(xs[i + 1], -0.85), W(xs[i], -0.85)], 0.5, k); } },
    jars({ gb, it, R }) { const g = gb("matte"), P = [[0, 0.13], [0.06, 0.17], [0.16, 0.226], [0.28, 0.27], [0.39, 0.281], [0.5, 0.26], [0.59, 0.208], [0.66, 0.15], [0.74, 0.12], [0.8, 0.165]]; for (const [x, z, s, c] of [[0, 0, 1, "#b5764b"], [0.52, 0.12, 0.72, "#c78d5e"], [-0.42, 0.22, 0.55, "#a96b45"]]) for (let i = 0; i < P.length - 1; i++) T.cyl(g, it.x + x, it.y - 0.035 + P[i][0] * s, it.z + z, P[i][1] * s, (P[i + 1][0] - P[i][0]) * s, 18, tint2(T.hex(c), 0.8 + 0.25 * P[i][0]), 1, { rTop: P[i + 1][1] * s, openTop: true });
      for (const [x, z, s, c] of [[0, 0, 1, "#b5764b"], [0.52, 0.12, 0.72, "#c78d5e"], [-0.42, 0.22, 0.55, "#a96b45"]]) { const cx = it.x + x, cz = it.z + z, y = it.y - 0.035, C = T.hex(c), n = 18, Q = (t, r, h) => [cx + Math.cos(t) * r * s, y + h * s, cz + Math.sin(t) * r * s];   // 목 안쪽 면과 어두운 속
        for (let i = 0; i < n; i++) { const A = i / n * 6.2832, B = (i + 1) / n * 6.2832; T.face(g, [Q(B, 0.165, 0.8), Q(A, 0.165, 0.8), Q(A, 0.138, 0.815), Q(B, 0.138, 0.815)], 1, C); T.face(g, [Q(B, 0.138, 0.815), Q(A, 0.138, 0.815), Q(A, 0.1, 0.7), Q(B, 0.1, 0.7)], 1, tint2(C, 0.6)); T.face(g, [Q(B, 0.1, 0.7), Q(A, 0.1, 0.7), Q(A, 0.001, 0.66), Q(B, 0.001, 0.66)], 1, tint2(C, 0.1)); } }
      for (const [x, z, s] of [[0, 0, 1], [0.52, 0.12, 0.72], [-0.42, 0.22, 0.55]]) {   // 항아리마다 밑동 그늘 + 그림자가 밑동에서 바로 시작되게 하는 속심
        const cx = it.x + x, cz = it.z + z, y = it.y + 0.012, r0 = 0.13 * s;
        for (const [a, b, h] of [[r0, r0 + 0.3 * s, 0], [r0, r0 + 0.2 * s, 0.002], [r0, r0 + 0.12 * s, 0.004]]) for (let i = 0; i < 12; i++) { const A = i / 12 * 6.283, B = (i + 1) / 12 * 6.283, Q = (t, r) => [cx + Math.cos(t) * r, y + h, cz + Math.sin(t) * r]; gb("contact").tri4([Q(B, a), Q(A, a), Q(A, b), Q(B, b)], [0, 1, 0], [[1, 0], [0, 0], [0, 1], [1, 1]], [1, 1, 1]); }
        if (!mobile) T.cyl(gb("shcore"), cx, it.y - 0.25, cz, 0.17 * s, 0.25 + 0.3 * s, 10, [1, 1, 1], 1, { rTop: 0.22 * s });
      } },
    bowdeck({ gb, it }) { const g = gb("rust"), P = y => [[-it.w1, y, it.z1], [it.w1, y, it.z1], [it.w0, y, it.z0], [-it.w0, y, it.z0]]; T.face(g, P(it.y1), 2.4, [1, 1, 1], { ax: [1, 0] }); T.face(g, P(it.y0).reverse(), 2.4, [0.7, 0.7, 0.7], { ax: [1, 0] }); },   // 뱃머리 갑판(삼각형 한 장)
    salt({ gb, it }) { const g = gb("matte"), n = 16, c = T.hex("#efeae0"), x = it.x - it.sd * 1.9, z = it.z + 0.2; for (let i = 0; i < n; i++) { const a0 = i / n * 6.283, a1 = (i + 1) / n * 6.283, r0 = 0.82 + 0.16 * hash(i, 3), r1 = 0.82 + 0.16 * hash((i + 1) % n, 3), P = (a, r, y) => [x + Math.cos(a) * r, it.y + y, z + Math.sin(a) * r]; T.face(g, [P(a1, r1, 0.01), P(a0, r0, 0.01), P(a0, r0 * 0.42, 0.36), P(a1, r1 * 0.42, 0.36)], 1, tint2(c, 0.8 + 0.12 * hash(i, 5))); T.face(g, [P(a1, r1 * 0.42, 0.36), P(a0, r0 * 0.42, 0.36), P(0, 0, 0.46), P(0, 0, 0.46)], 1, tint2(c, 0.9 + 0.1 * hash(i, 8))); } },
    awning({ gb, it, L }) {   // 갈대 차양 + 기둥 둘
      const g = gb("reed"), w = it.w / 2, d = it.d, y = it.y - 0.6, dy = 0.45, x = it.x, z = it.z, f = it.dir ? [Math.sign(-x) || 1, 0] : [0, -1], P = (a, b, yy) => it.dir ? [x + f[0] * b, yy, z + a] : [x + a, yy, z + f[1] * b], col = [1, 0.96, 0.88], Q = p => T.face(g, p, 1.6, col, { ax: it.dir ? [0, 1] : [1, 0] });
      const top = [P(-w, 0, y + dy), P(w, 0, y + dy), P(w, d, y), P(-w, d, y)], bot = top.map(p => [p[0], p[1] - 0.09, p[2]]), up = p => { const n = T.cross(T.sub(p[1], p[0]), T.sub(p[2], p[0])); return n[1] > 0 ? p : [p[1], p[0], p[3], p[2]]; }; Q(up(top)); const mx = (s, t, k) => bot[0][k] * (1 - s) * (1 - t) + bot[1][k] * s * (1 - t) + bot[2][k] * s * t + bot[3][k] * (1 - s) * t, at = (s, t) => [mx(s, t, 0), mx(s, t, 1), mx(s, t, 2)]; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const u = up([at(i / 6, j / 3), at((i + 1) / 6, j / 3), at((i + 1) / 6, (j + 1) / 3), at(i / 6, (j + 1) / 3)]); T.face(g, [u[1], u[0], u[3], u[2]], 1.6, tint2(col, 0.86 + 0.1 * hash(i, 4)), { ax: it.dir ? [0, 1] : [1, 0] }); }
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, q = [bot[i], bot[j], top[j], top[i]]; T.face(gb("cloth"), q, 1, T.hex("#c9ab7c"), {}); }
      for (const a of [-w + 0.1, w - 0.1]) { const p = P(a, d - 0.12, 0), gy = window.ISLE_SIM.heightAt(CUR, p[0], p[2]); T.rod(gb("planks"), p[0], gy, p[2], p[0], y - 0.05, p[2], 0.05, T.hex("#b19673")); }
    },
    sail({ gb, it }) {   // 골목 위 그늘 천: 네 귀를 묶고 가운데가 처짐
      const g = gb("cloth"), p = it.p, n = mobile ? 4 : 7, col = tint2(T.hex(it.col || "#d9c39a"), 1.3), at = (u, v) => { const o = [0, 1, 2].map(k => lerp(lerp(p[0][k], p[1][k], u), lerp(p[3][k], p[2][k], u), v)); const e = 4 * u * (1 - u), f = 4 * v * (1 - v); o[1] -= (it.sag || 0.5) * (0.35 * (e + f) + 0.3 * e * f); return o; };
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [at(i / n, j / n), at((i + 1) / n, j / n), at((i + 1) / n, (j + 1) / n), at(i / n, (j + 1) / n)], st = it.col2 && i % 2 ? tint2(T.hex(it.col2), 1.3) : col; T.face(g, T.cross(T.sub(q[1], q[0]), T.sub(q[2], q[0]))[1] > 0 ? q : [q[1], q[0], q[3], q[2]], 0.55, st, { ax: [1, 0] }); }
    },
    laundry({ gb, it, R }) {   // 옥상 빨랫줄: 장대 둘 + 늘어진 천
      const a = it.a, b = it.b, g = gb("cloth"), w = gb("planks"), c = T.hex("#8f7657"); for (const p of [a, b]) T.rod(w, p[0], it.y, p[2], p[0], p[1] + 0.1, p[2], 0.035, c);
      const P = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 0.9 * t * (1 - t), lerp(a[2], b[2], t)], pal = ["#e9e1cf", "#b9674a", "#d8bf92", "#7f9a96", "#cdbfa4", "#a5583f"].map(T.hex); for (let i = 0; i < 14; i++) T.rod(gb("matte"), ...P(i / 14), ...P((i + 1) / 14), 0.007, T.hex("#6b5a44"));
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = (b[2] - a[2]) / L, nz = -(b[0] - a[0]) / L; let t = 0.05, i = 0;
      while (t < 0.93) { const ww = 0.09 + R() * 0.07, h = 0.75 + R() * 0.6, k = tint2(pal[i++ % 6], 1.25), N = 4; for (let j = 0; j < N; j++) for (let m = 0; m < 3; m++) { const q = (u, v) => { const p = P(t + ww * u), o = (Math.sin(u * 9 + i) * 0.05 + 0.1) * v * v; return [p[0] + nx * o, p[1] - h * v, p[2] + nz * o]; }; g.tri4([q(j / N, (m + 1) / 3), q((j + 1) / N, (m + 1) / 3), q((j + 1) / N, m / 3), q(j / N, m / 3)], [nx, 0.1, nz], [[j * 0.3, m * 0.4 + 0.4], [j * 0.3 + 0.3, m * 0.4 + 0.4], [j * 0.3 + 0.3, m * 0.4], [j * 0.3, m * 0.4]], k); } t += ww + 0.02 + R() * 0.03; }
    },
    baskets({ gb, it, R }) {   // 갈대 바구니 셋
      const g = gb("reed"); for (const [x, z, r, h, c] of [[0, 0, 0.3, 0.42, "#d6b27a"], [0.5, 0.18, 0.24, 0.3, "#c79c62"], [-0.12, 0.52, 0.2, 0.5, "#e0c594"]]) { T.cyl(g, it.x + x, it.y, it.z + z, r * 0.78, h, 14, T.hex(c), 0.5, { rTop: r, openTop: true }); T.cyl(g, it.x + x, it.y + h - 0.04, it.z + z, r + 0.015, 0.05, 14, tint2(T.hex(c), 0.8), 0.5, { rTop: r + 0.015, openTop: true }); window.ISLE_TIDE2.heap(gb("matte"), it.x + x, it.y + h * 0.7, it.z + z, r * 0.86, T.hex(["#8a6a3e", "#8f4a36", "#7a6a48"][Math.floor(R() * 3)]), R, mobile); }
    },
    ladder({ gb, it }) { const g = gb("planks"), c = T.hex("#a98d70"); for (const s of [-0.24, 0.24]) T.rod(g, it.x + it.n * 0.75, it.y, it.z + s, it.x + it.n * 0.06, it.y + it.h + 0.7, it.z + s * 0.9, 0.035, c); for (let i = 1; i < 12; i++) { const t = i / 12, x = it.x + it.n * lerp(0.75, 0.06, t); T.rod(g, x, it.y + (it.h + 0.7) * t, it.z - 0.24, x, it.y + (it.h + 0.7) * t, it.z + 0.24, 0.02, T.hex("#8f7657")); } },
    flags({ gb, it }) { const g = gb("cloth"), a = it.a, b = it.b, n = it.n || 12, pal = (it.pal || ["#b5553f", "#d6a24e", "#6f9a97", "#e6dcc4"]).map(T.hex), P = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - (it.sag || 0.7) * 4 * t * (1 - t), lerp(a[2], b[2], t)]; for (let i = 0; i < n; i++) { const p = P(i / n), q = P((i + 1) / n), r = P((i + 0.12) / n), s = P((i + 0.62) / n); T.rod(gb("matte"), ...p, ...q, 0.008, T.hex("#6b5a44")); const c = tint2(pal[i % pal.length], 1.3), h = 0.26; g.tri4([[r[0], r[1] - h, r[2]], [s[0], s[1] - h * 0.9, s[2]], s, r], T.norm([-(s[2] - r[2]), 0.2, s[0] - r[0]]), [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]], c); } },
    arch({ gb, it }) { const g = gb("planks"), z = it.z, y = it.y + 3.05; T.box(g, it.x, y, z, 0.3, 0.11, it.w / 2 + 0.35, 0, 1.2, T.hex("#a08464")); },
    cart({ gb, it }) {   // 짐수레
      const g = gb("planks"), c = Math.cos(it.rot), s = Math.sin(it.rot), W = (a, b) => [it.x + a * c + b * s, it.z - a * s + b * c], B0 = (a, y, b, x1, y1, z1, k) => { const p = W(a, b); T.box(g, p[0], it.y + y, p[1], x1, y1, z1, it.rot, 1, tint2([1, 0.93, 0.82], k || 1)); };
      B0(0, 0.62, 0, 1.2, 0.05, 0.6); B0(0, 0.9, 0.62, 1.2, 0.24, 0.03, 0.9); B0(0, 0.9, -0.62, 1.2, 0.24, 0.03, 0.9); B0(-1.2, 0.9, 0, 0.03, 0.24, 0.6, 0.85); B0(1.2, 0.8, 0, 0.03, 0.14, 0.6, 0.85); B0(1.95, 0.6, 0.38, 0.8, 0.035, 0.035, 0.8); B0(1.95, 0.6, -0.38, 0.8, 0.035, 0.035, 0.8); B0(2.7, 0.3, 0, 0.04, 0.3, 0.04, 0.8);
      for (const b of [-0.72, 0.72]) wheel(gb, W(-0.1, b), it.y + 0.55, it.rot, 0.55); for (const [a, b, r] of [[-0.6, 0.1, 0.3], [0.15, -0.12, 0.34], [0.75, 0.15, 0.27]]) { const p = W(a, b); pillow(gb("sack"), p[0], it.y + 0.67 + r * 0.7, p[1], r * 1.3, r * 0.72, r, it.rot + a, [0.95, 0.9, 0.82], true); }
    },
    palm() {}, wellroof({ gb, it }) { const g = gb("reed"), y = it.y + 2.9; for (const s of [-1, 1]) { const q = [[it.x - 2.1, y, it.z + s * 1.5], [it.x + 2.1, y, it.z + s * 1.5], [it.x + 2.1, y + 0.95, it.z], [it.x - 2.1, y + 0.95, it.z]], o = s > 0 ? q : [q[1], q[0], q[3], q[2]]; T.face(g, o, 1.5, [1, 0.95, 0.86], { ax: [1, 0] }); T.face(g, [o[1], o[0], o[3], o[2]].map(p => [p[0], p[1] - 0.08, p[2]]), 1.5, [0.6, 0.55, 0.48], { ax: [1, 0] }); } const w = gb("planks"), c = T.hex("#a08464"); T.box(w, it.x, y - 0.02, it.z, 1.95, 0.07, 0.07, 0, 1, c); T.rod(w, it.x - 1.7, y - 0.55, it.z, it.x + 1.7, y - 0.55, it.z, 0.09, c); T.box(w, it.x, y + 0.98, it.z, 2.15, 0.05, 0.08, 0, 1, c); for (const e of [-1, 1]) T.box(w, it.x + e * 1.72, y + 0.42, it.z, 0.05, 0.45, 0.05, 0, 1, c); },
    bucket({ gb, it }) { T.cyl(gb("crate"), it.x, it.y - 1.05, it.z, 0.16, 0.3, 12, [0.8, 0.7, 0.58], 0.6, { rTop: 0.2, openTop: true, capBot: true }); T.rod(gb("matte"), it.x, it.y - 0.75, it.z, it.x, it.y + 0.35, it.z, 0.014, T.hex("#8b7452")); },
    lamp({ gb, it, S }) { const y = window.ISLE_SIM.heightAt(CUR, it.x, it.z), g = gb("planks"), c = T.hex("#8f7657"); T.rod(g, it.x, y, it.z, it.x, y + 3.2, it.z, 0.08, c); T.rod(g, it.x, y + 3.05, it.z, it.x + 0.6, y + 3.12, it.z, 0.045, c); T.rod(g, it.x, y + 2.6, it.z, it.x + 0.42, y + 3.08, it.z, 0.03, c); const m = gb("metal"), k = T.hex("#3f3a35"), x = it.x + 0.56; T.cyl(m, x, y + 2.52, it.z, 0.1, 0.05, 8, k, 1, { capBot: true }); T.cyl(gb("glow"), x, y + 2.57, it.z, 0.07, 0.24, 8, T.hex("#ffd79a"), 1); T.cyl(m, x, y + 2.81, it.z, 0.14, 0.1, 8, k, 1, { rTop: 0.03, capBot: true }); T.rod(m, x, y + 2.9, it.z, x, y + 3.1, it.z, 0.01, k); },
    nets({ gb, it }) { window.ISLE_TIDE2.nets(gb, it, window.ISLE_SIM.heightAt(CUR, it.x, it.z)); },
    boat({ it, root, get, boats, world }) { const m = boatMesh(it, get); m.position.set(it.x, it.y, it.z); m.rotation.order = "YXZ"; m.rotation.y = it.rot; root.add(m); if (!it.fix) boats.push({ m, c: world.colliders[it.c], y: it.y, ph: it.x }); },
    drum({ gb, it }) {   // 옥상 물통(플라스틱): 받침 + 배부른 통 + 뚜껑
      const g = gb("matte"), c = T.hex(it.c ? "#e0b23c" : "#3d7fae"), n = mobile ? 12 : 20, x = it.x, z = it.z, y = it.y + 0.22; for (const a of [-0.32, 0.32]) T.box(gb("concrete"), x + a, it.y + 0.11, z, 0.1, 0.11, 0.42, 0, 1, [1, 1, 1], { skip: "-y" });
      const P = [[0, 0.47], [0.06, 0.53], [0.3, 0.545], [0.34, 0.565], [0.4, 0.565], [0.44, 0.545], [0.7, 0.545], [0.74, 0.565], [0.8, 0.565], [0.84, 0.545], [1.02, 0.52], [1.12, 0.36], [1.16, 0.2]]; for (let i = 0; i < P.length - 1; i++) T.cyl(g, x, y + P[i][0], z, P[i][1], P[i + 1][0] - P[i][0], n, tint2(c, 0.82 + 0.2 * i / 12), 1, { rTop: P[i + 1][1], openTop: true });
      T.cyl(g, x, y + 1.15, z, 0.23, 0.07, n, tint2(c, 0.7), 1, {}); T.rod(gb("metal"), x + 0.54, y + 0.1, z, x + 0.54, it.y + 0.03, z + 0.3, 0.022, T.hex("#8d9294")); },
    pole({ gb, it, world }) {   // 콘크리트 전봇대 + 전선
      const g = gb("concrete"), m = gb("metal"), k = T.hex("#4a4d50"), top = it.y + it.h, A = world.arena.items.filter(o => o.k === "pole" && (o.x > 0) === (it.x > 0)), i = A.indexOf(it); T.cyl(g, it.x, it.y - 0.3, it.z, 0.14, it.h + 0.3, 10, [0.92, 0.91, 0.88], 1.6, { rTop: 0.09, uMul: 1 });
      const o = A[i + 1], dx = o ? o.x - it.x : 1, dz = o ? o.z - it.z : 0, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; for (const y of [top - 0.35, top - 0.85]) { T.rod(m, it.x - nx * 0.75, y, it.z - nz * 0.75, it.x + nx * 0.75, y, it.z + nz * 0.75, 0.04, k); for (const s of [-0.65, 0, 0.65]) T.cyl(gb("matte"), it.x + nx * s, y + 0.03, it.z + nz * s, 0.045, 0.13, 7, T.hex("#e9e6dc"), 1, { rTop: 0.03 }); }
      T.cyl(m, it.x + 0.24, top - 1.75, it.z, 0.16, 0.55, 10, T.hex("#8f9799"), 1, { capBot: true }); if (!o) return;
      for (const s of [-0.65, 0.65]) { const N = 10, P = t => [lerp(it.x + nx * s, o.x + nx * s, t), lerp(top - 0.2, o.y + o.h - 0.2, t) - l * 0.05 * 4 * t * (1 - t), lerp(it.z + nz * s, o.z + nz * s, t)]; for (let q = 0; q < N; q++) T.rod(gb("matte"), ...P(q / N), ...P((q + 1) / N), mobile ? 0.02 : 0.012, T.hex("#23262a")); } },
    lighthouse({ gb, it }) {   // 등대: 흰 몸통 + 붉은 띠 + 난간 + 등불 방
      const w = gb("white"), m = gb("matte"), M = gb("metal"), n = mobile ? 18 : 28, x = it.x, z = it.z, y = it.y, H0 = it.h, R0 = it.r, R1 = R0 * 0.72, at = t => lerp(R0, R1, t), um = 8, red = T.hex("#b23a2e"), wh = [0.97, 0.96, 0.93];
      for (const [a, b, c] of [[0, 0.3, wh], [0.3, 0.44, red], [0.44, 0.72, wh], [0.72, 0.86, red], [0.86, 1, wh]]) T.cyl(w, x, y - (a ? 0 : 0.6) + a * H0, z, at(a), (b - a) * H0 + (a ? 0 : 0.6), n, c, 2.2, { rTop: at(b), openTop: true, uMul: um }); T.cyl(gb("stone"), x, y - 0.6, z, R0 + 0.22, 1.35, n, [1, 1, 1], 2, { uMul: 7 });
      for (const [a, t] of [[0.5, 0.22], [2.2, 0.55], [1.2, 0.62], [3.0, 0.24]]) { const r = at(t) + 0.02, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; T.box(m, px, y + t * H0, pz, 0.3, 0.5, 0.05, a, 1, T.hex("#2f4550")); T.box(m, px, y + t * H0 - 0.55, pz, 0.38, 0.05, 0.12, a, 1, T.hex("#d9d5cb")); }
      T.box(m, x, y + 1.05, z + R0 + 0.0, 0.55, 1.05, 0.12, 0, 1, T.hex("#2f6f7d"));
      const g0 = y + H0; T.cyl(gb("concrete"), x, g0 - 0.25, z, R1 + 0.15, 0.25, n, [1, 1, 1], 1.5, { rTop: R1 + 0.75, capBot: true }); T.cyl(gb("concrete"), x, g0, z, R1 + 0.75, 0.12, n, [1, 1, 1], 1.5, {}); const rr = R1 + 0.68; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, b = (i + 1) / 16 * 6.283; T.rod(M, x + Math.sin(a) * rr, g0 + 0.1, z + Math.cos(a) * rr, x + Math.sin(a) * rr, g0 + 1.1, z + Math.cos(a) * rr, 0.025, T.hex("#e8e6df")); for (const h of [0.6, 1.1]) T.rod(M, x + Math.sin(a) * rr, g0 + h, z + Math.cos(a) * rr, x + Math.sin(b) * rr, g0 + h, z + Math.cos(b) * rr, 0.022, T.hex("#e8e6df")); }
      const lr = R1 * 0.62; T.cyl(w, x, g0 + 0.12, z, lr, 0.55, n, wh, 2, { openTop: true }); T.cyl(M, x, g0 + 0.67, z, lr * 0.97, 1.35, n, T.hex("#8fb3bd"), 1, { openTop: true }); T.cyl(gb("glow"), x, g0 + 0.9, z, lr * 0.99, 0.7, n, T.hex("#f7e6b4"), 1, { openTop: true }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; T.rod(M, x + Math.sin(a) * lr, g0 + 0.6, z + Math.cos(a) * lr, x + Math.sin(a) * lr, g0 + 2.05, z + Math.cos(a) * lr, 0.04, red); }
      T.cyl(m, x, g0 + 2.02, z, lr + 0.22, 0.12, n, red, 1, { capBot: true, openTop: true }); T.cyl(m, x, g0 + 2.14, z, lr + 0.22, 0.5, n, red, 1, { rTop: lr * 0.55, openTop: true }); T.cyl(m, x, g0 + 2.64, z, lr * 0.55, 0.28, n, red, 1, { rTop: 0.1 }); T.rod(M, x, g0 + 2.9, z, x, g0 + 3.8, z, 0.03, T.hex("#50565a")); },
    mast({ gb, it }) { const m = gb("metal"), c = T.hex("#d9d6cc"), k = T.hex("#3c4348"), y = it.y; T.rod(m, it.x, y, it.z, it.x, y + 3.6, it.z, 0.09, c); T.box(m, it.x, y + 1.9, it.z, 1.0, 0.05, 0.05, 0, 1, c); T.box(m, it.x, y + 2.7, it.z + 0.12, 0.75, 0.08, 0.09, 0.3, 1, k); T.cyl(m, it.x, y + 2.45, it.z + 0.12, 0.12, 0.2, 10, k, 1, {}); for (const s of [-0.9, 0.9]) { T.cyl(gb("matte"), it.x + s, y + 1.96, it.z, 0.07, 0.16, 8, T.hex(s < 0 ? "#a93a30" : "#2f7d57"), 1, {}); T.rod(gb("matte"), it.x + s, y + 1.95, it.z, it.x, y + 3.5, it.z, 0.008, k); } T.rod(m, it.x, y + 3.6, it.z, it.x, y + 4.7, it.z, 0.02, k); },
    plates({ gb, it }) { const g = gb("rust"); for (let i = 0; i < 9; i++) T.box(g, it.x + (hash(i, 1) - 0.5) * 0.14, it.y + 0.055 + i * 0.075, it.z + (hash(i, 2) - 0.5) * 0.1, 1.55 - hash(i, 3) * 0.12, 0.0365, 0.85 - hash(i, 4) * 0.08, (hash(i, 5) - 0.5) * 0.06, 2.4, tint2([1, 1, 1], 0.8 + hash(i, 6) * 0.35)); for (const a of [-1, 1]) T.box(gb("planks"), it.x + a, it.y + 0.01, it.z, 0.07, 0.02, 0.8, 0, 1, [0.8, 0.75, 0.7]); },
    pipes({ gb, it }) {   // 눕혀 쌓은 강관
      const g = gb("rust"), ax = it.a > it.b, L = ax ? it.a : it.b, W = ax ? it.b : it.a, r = W / 3.02, n = mobile ? 10 : 24, P = (l, w, y) => ax ? [it.x + l, y, it.z + w] : [it.x + w, y, it.z + l];
      const tube = (w, y, k, o) => { const col = tint2([1, 1, 1], k), dk = [0.012, 0.011, 0.010]; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, C = (l, t, q) => P(l + o, w + Math.cos(t) * q, y + Math.sin(t) * q), Q = [C(-L, a, r), C(L, a, r), C(L, b, r), C(-L, b, r)], c0 = P(0, w, y), m = T.cross(T.sub(Q[1], Q[0]), T.sub(Q[2], Q[0])), out = T.sub(Q[0], P(-L + o, w, y)); const dt = m[0] * out[0] + m[1] * out[1] + m[2] * out[2]; const v0 = g.v, UV = [[-L, a], [L, a], [L, b], [-L, b]].map(([l, t]) => [(l + o) / 1.6, t * 0.32 + w]), od = dt > 0 ? [0, 1, 2, 3] : [1, 0, 3, 2], Nr = t => { const c1 = C(0, t, 1), z0 = P(o, w, y); return T.sub(c1, z0); }; g.tri4(od.map(k => Q[k]), [0, 1, 0], od.map(k => UV[k]), col); od.forEach((k, q) => { const n3 = Nr(k === 0 || k === 1 ? a : b); for (let j = 0; j < 3; j++) g.n[(v0 + q) * 3 + j] = n3[j]; });   // 둥글게 이어지는 면
          for (const e of [-1, 1]) { const R0 = [C(e * L, a, r), C(e * L, b, r), C(e * L, b, r * 0.86), C(e * L, a, r * 0.86)], dn = [C(e * (L - 0.02), a, r * 0.86), C(e * (L - 0.02), b, r * 0.86), P(e * (L - 0.02) + o, w, y), P(e * (L - 0.02) + o, w, y)]; for (const [q, c, gg] of [[R0, tint2(col, 0.8), g], [dn, dk, gb("matte")]]) { const mm = T.cross(T.sub(q[1], q[0]), T.sub(q[2], q[0])), s = ax ? mm[0] : mm[2]; T.face(gg, s * e > 0 ? q : [q[1], q[0], q[3], q[2]], 1, c, {}); } } } };
      for (const w of [-2, 0, 2]) tube(w * r * 0.99, it.y + r, 0.9 + 0.1 * w * 0.3, (hash(w, it.x) - 0.5) * 0.12); for (const w of [-1, 1]) tube(w * r * 0.99, it.y + r * 2.73, 1.05, (hash(w, it.z) - 0.5) * 0.14); tube(0, it.y + r * 4.46, 0.95, 0.05); },
    pots({ gb, it }) {   // 화분 몇 개(꽃·상추)
      for (let i = 0; i < it.n; i++) { const h0 = hash(i, it.x), x = it.x + (i - (it.n - 1) / 2) * 0.52, z = it.z + (hash(i, it.z) - 0.5) * 0.1, r = 0.15 + h0 * 0.07, h = 0.24 + hash(it.x, i) * 0.12, box = h0 > 0.72, pc = T.hex(["#b5623f", "#c9c4b8", "#8d5a44", "#5f7f8f"][Math.floor(hash(i * 3, it.x) * 4)]); if (box) T.box(gb("matte"), x, it.y + 0.13, z, 0.23, 0.13, 0.16, 0, 1, T.hex("#e8e4da"), { skip: "-y" }); else { T.cyl(gb("matte"), x, it.y, z, r * 0.72, h, 12, pc, 1, { rTop: r, openTop: true }); T.cyl(gb("matte"), x, it.y + h - 0.04, z, r + 0.015, 0.045, 12, tint2(pc, 0.9), 1, { openTop: true }); } T.cyl(gb("matte"), x, it.y + (box ? 0.2 : h - 0.06), z, r * 0.9, 0.012, 10, T.hex("#3d2c1e"), 1, {});
        if (window.ISLE_TIDE2) continue; const g = gb("grass"), top = it.y + (box ? 0.25 : h - 0.04), n = mobile ? 7 : 15, fl = T.hex(["#d8402f", "#e8a52f", "#e6e0ea", "#c74a86", "#5b8f3f"][Math.floor(hash(it.x * 2, i) * 5)]); for (let q = 0; q < n; q++) { const a = q * 2.4, l = 0.16 + hash(q, i + it.x) * 0.2, o = 0.05 + hash(q, i * 7) * 0.13, bx = x + Math.cos(a) * 0.03, bz = z + Math.sin(a) * 0.03, tx = x + Math.cos(a) * o * 1.6, tz = z + Math.sin(a) * o * 1.6, w = 0.032, px = -Math.sin(a) * w, pz = Math.cos(a) * w, k = 0.8 + 0.5 * hash(q, 9), gc = [0.20 * k, 0.33 * k, 0.12 * k]; g.tri4([[bx - px * 0.4, top - 0.03, bz - pz * 0.4], [bx + px * 0.4, top - 0.03, bz + pz * 0.4], [tx + px, top + l, tz + pz], [tx - px, top + l, tz - pz]], T.norm([Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5]), [[0, 0], [1, 0], [1, 1], [0, 1]], gc); if (q % 3 === 0) { const s = 0.035; g.tri4([[tx - s, top + l + 0.01, tz - s], [tx + s, top + l + 0.012, tz - s], [tx + s, top + l + 0.025, tz + s], [tx - s, top + l + 0.02, tz + s]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], fl); } } } },
    stall({ gb, it, R }) {   // 좌판: 널 상 + 생선 궤짝 + 줄무늬 차양
      const d = it.dir, W = (a, y, b) => d ? [it.x + b, it.y + y, it.z + a] : [it.x + a, it.y + y, it.z + b], B0 = (g, a, y, b, hx, hy, hz, c, t) => { const p = W(a, y, b); T.box(gb(g), p[0], p[1], p[2], d ? hz : hx, hy, d ? hx : hz, 0, t || 1, c); }, wd = [1, 0.93, 0.82];
      B0("planks", 0, 0.86, 0, 1.3, 0.035, 0.55, wd); for (const a of [-1.2, 1.2]) for (const b of [-0.45, 0.45]) B0("planks", a, 0.42, b, 0.04, 0.42, 0.04, tint2(wd, 0.75)); for (let i = 0; i < 10; i++) for (const s of [-1, 1]) B0("planks", -1.13 + i * 0.251, 0.42, s * 0.49, 0.121, 0.4, 0.015, tint2(wd, 0.72 + 0.2 * hash(i, it.x + s))); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) B0("planks", e * 1.24, 0.42, -0.36 + i * 0.24, 0.015, 0.4, 0.115, tint2(wd, 0.72 + 0.2 * hash(i, it.z + e)));   /* 앞뒤·옆 널막이: 몸과 총알이 막히는 모양대로 */
      for (const a of [-0.85, 0, 0.85]) { const kind = (it.c + Math.round(a * 2) + 5) % 3; B0("crate", a, 0.94, -0.2, 0.36, 0.02, 0.27, wd); for (const e of [-0.27, 0.27]) B0("crate", a, 0.985, -0.2 + e, 0.36, 0.065, 0.015, wd); for (const e of [-0.36, 0.36]) B0("crate", a + e, 0.985, -0.2, 0.015, 0.065, 0.27, wd);
        for (let i = 0; i < (mobile ? 6 : 12); i++) { const p = W(a + ((i % 4) - 1.5) * 0.17 + (R() - 0.5) * 0.04, 1.0 + R() * 0.02, -0.2 + (Math.floor(i / 4) - 1) * 0.17); if (kind === 0) pillow(gb("matte"), p[0], p[1], p[2], d ? 0.028 : 0.1, 0.028, d ? 0.1 : 0.028, R() * 0.3, tint2(T.hex(["#8fa3ad", "#b9c6cc", "#6f8792"][i % 3]), 1), !d); else window.ISLE_TIDE2.ball(gb("matte"), p[0], p[1] + 0.03, p[2], 0.062, T.hex(kind === 1 ? ["#c07a35", "#c9893c"][i % 2] : ["#93392c", "#5e7a3c"][i % 2]), mobile); } }
      for (const a of [-1.35, 1.35]) for (const b of [-0.6, 0.6]) { const p = W(a, 0, b), q = W(a, b < 0 ? 2.35 : 2.1, b); T.rod(gb("metal"), ...p, ...q, 0.022, T.hex("#c9ccca")); }
      const n = 8, col = [["#d2553f", "#f3efe4"], ["#2f7f93", "#f3efe4"], ["#d9a53a", "#f3efe4"]][it.c].map(T.hex); for (let i = 0; i < n; i++) { const a = -1.5 + 3 * i / n, b = a + 3 / n, P = [W(a, 2.42, -0.75), W(b, 2.42, -0.75), W(b, 2.05, 0.85), W(a, 2.05, 0.85)], up = T.cross(T.sub(P[1], P[0]), T.sub(P[2], P[0]))[1] > 0; T.face(gb("cloth"), up ? P : [P[1], P[0], P[3], P[2]], 0.6, tint2(col[i % 2], 1.25), {}); const F = [W(a, 1.88, 0.86), W(b, 1.88, 0.86), W(b, 2.05, 0.85), W(a, 2.05, 0.85)]; T.face(gb("cloth"), F, 0.6, tint2(col[i % 2], 1.15), {}); } },
    bench({ gb, it }) { const d = it.dir, g = gb("planks"), B0 = (a, y, b, hx, hy, hz, c) => T.box(g, it.x + (d ? b : a), it.y + y, it.z + (d ? a : b), d ? hz : hx, hy, d ? hx : hz, 0, 1, c); for (const b of [-0.16, 0, 0.16]) B0(0, 0.43, b, 0.85, 0.025, 0.07, [1, 0.94, 0.85]); for (const a of [-0.65, 0.65]) { B0(a, 0.2, -0.15, 0.04, 0.2, 0.04, [0.7, 0.64, 0.56]); B0(a, 0.2, 0.15, 0.04, 0.2, 0.04, [0.7, 0.64, 0.56]); B0(a, 0.37, 0, 0.035, 0.035, 0.2, [0.75, 0.68, 0.6]); } },
    barrels({ gb, it }) { const m = gb("rust"), g = gb("paintm"); [[0, 0], [0.64, 0.1], [0.28, 0.6]].forEach(([a, b], i) => { const x = it.x + a, z = it.z + b, c = [1, 1, 1], G0 = i === 1 ? m : g, k = i === 1 ? [1, 1, 1] : T.hex(["#4f86a8", "", "#c05a3e"][i]), n = mobile ? 12 : 20; for (const [y, r, h, r1] of [[0, 0.3, 0.03, 0.3], [0.03, 0.285, 0.27, 0.285], [0.3, 0.3, 0.03, 0.3], [0.33, 0.285, 0.24, 0.285], [0.57, 0.3, 0.03, 0.3], [0.6, 0.285, 0.27, 0.285], [0.87, 0.3, 0.03, 0.3]]) T.cyl(G0, x, it.y + y, z, r, h, n, tint2(k, 0.75 + y * 0.35), 1.2, { rTop: r1, openTop: true, uMul: 2 }); T.cyl(G0, x, it.y + 0.86, z, 0.285, 0.01, n, tint2(k, 0.9), 1.2, {}); T.cyl(gb("metal"), x + 0.14, it.y + 0.87, z, 0.035, 0.025, 8, T.hex("#777"), 1, {}); T.contactBox(gb("contact"), x, z, 0.24, 0.24, it.y + 0.02, 0.22); }); },
    spool({ gb, it }) { const g = gb("planks"), n = mobile ? 14 : 24, c = [1, 0.92, 0.8]; for (const y of [0, 0.9]) T.cyl(g, it.x, it.y + y, it.z, 0.8, 0.09, n, c, 1.1, { capBot: true, uMul: 4 }); T.cyl(gb("matte"), it.x, it.y + 0.09, it.z, 0.52, 0.81, n, T.hex("#26282b"), 1, { openTop: true }); for (let i = 0; i < 6; i++) T.cyl(gb("matte"), it.x, it.y + 0.13 + i * 0.13, it.z, 0.545, 0.05, n, T.hex("#1d1f22"), 1, { openTop: true }); T.cyl(gb("metal"), it.x, it.y + 0.99, it.z, 0.12, 0.02, 12, T.hex("#4a4d50"), 1, {}); T.contactBox(gb("contact"), it.x, it.z, 0.7, 0.7, it.y + 0.02, 0.3); },
    tires({ gb, it }) { const g = gb("matte"), n = mobile ? 12 : 20; for (let i = 0; i < 4; i++) { const x = it.x + (hash(i, 1) - 0.5) * 0.1, z = it.z + (hash(i, 2) - 0.5) * 0.1, y = it.y + i * 0.22, k = T.hex("#2a2b2d"); for (const [h0, r0, h1, r1] of [[0, 0.33, 0.04, 0.4], [0.04, 0.4, 0.17, 0.4], [0.17, 0.4, 0.21, 0.33]]) T.cyl(g, x, y + h0, z, r0, h1 - h0, n, tint2(k, 0.8 + i * 0.12), 1, { rTop: r1, openTop: true }); for (let q = 0; q < n; q++) { const a = q / n * 6.283, b = (q + 1) / n * 6.283, P = (t, r, yy) => [x + Math.cos(t) * r, yy, z + Math.sin(t) * r]; T.face(g, [P(b, 0.33, y + 0.21), P(a, 0.33, y + 0.21), P(a, 0.21, y + 0.19), P(b, 0.21, y + 0.19)], 1, tint2(k, 0.9), {}); if (i === 3) T.face(g, [P(b, 0.21, y + 0.19), P(a, 0.21, y + 0.19), P(a, 0.21, y - 0.2), P(b, 0.21, y - 0.2)], 1, tint2(k, 0.35), {}); } } },
    gas({ gb, it }) { for (const [a, c] of [[-0.22, "#3c7d56"], [0.22, "#8a3a32"]]) { const x = it.x + a, g = gb("paintm"), k = T.hex(c), n = mobile ? 10 : 16; T.cyl(g, x, it.y, it.z, 0.15, 1.12, n, k, 1.5, { openTop: true, uMul: 1 }); T.cyl(g, x, it.y + 1.12, it.z, 0.15, 0.14, n, k, 1.5, { rTop: 0.06, openTop: true }); T.cyl(gb("metal"), x, it.y + 1.26, it.z, 0.045, 0.13, 8, T.hex("#b08d3e"), 1, {}); } T.rod(gb("metal"), it.x - 0.42, it.y + 0.8, it.z + 0.16, it.x + 0.42, it.y + 0.8, it.z + 0.16, 0.012, T.hex("#55595b")); },
    mark({ gb, it }) { const dx = it.b[0] - it.a[0], dz = it.b[1] - it.a[1], L = Math.hypot(dx, dz), n = Math.round(L / 1.6), nx = -dz / L * it.w, nz = dx / L * it.w; for (let i = 0; i < n; i++) { if (hash(i, L + it.a[0]) < 0.22) continue; const a = (i + hash(i, 3) * 0.12) / n, b = (i + 0.9 + hash(i, 4) * 0.1) / n, P = (t, s) => [it.a[0] + dx * t + nx * s, it.y + 0.018, it.a[1] + dz * t + nz * s], q = [P(a, -1), P(b, -1), P(b, 1), P(a, 1)], k = 0.6 + hash(i, 8) * 0.3; T.face(gb("paint"), T.cross(T.sub(q[1], q[0]), T.sub(q[2], q[0]))[1] > 0 ? q : [q[1], q[0], q[3], q[2]], 2.6, [0.86 * k, 0.66 * k, 0.22 * k], { ax: [1, 0] }); } },
    scaf({ gb, it }) {   // 비계: 강관 기둥·가로대·발판·엇대
      const m = gb("metal"), c = T.hex("#9ba2a4"), c2 = T.hex("#a8937a"), n = 3, xs = [it.x - it.sd * 0.55, it.x + it.sd * 0.6], z = i => lerp(it.z0, it.z1, i / n), H0 = it.top - it.y; for (let i = 0; i <= n; i++) for (const x of xs) T.rod(m, x, it.y, z(i), x, it.top + 0.5, z(i), 0.03, c); for (let y = 2; y < H0 + 0.2; y += 2.25) { for (const x of xs) T.rod(m, x, it.y + y, it.z0 - 0.3, x, it.y + y, it.z1 + 0.3, 0.026, c2); for (let i = 0; i <= n; i++) T.rod(m, xs[0], it.y + y, z(i), xs[1], it.y + y, z(i), 0.024, c); for (const a of [-0.32, 0, 0.32]) T.box(gb("planks"), it.x + a, it.y + y + 0.05, (it.z0 + it.z1) / 2, 0.15, 0.022, (it.z1 - it.z0) / 2 + 0.25, 0, 1.4, [1, 0.94, 0.84]); }
      for (let i = 0; i < n; i++) T.rod(gb("planks"), xs[1], it.y + (i % 2 ? 0.3 : 4.3), z(i), xs[1], it.y + (i % 2 ? 4.3 : 0.3), z(i + 1), 0.02, c2); },
    cont({ gb, it }) {   // 컨테이너 모서리 기둥·문짝 손잡이
      const al = it.al, g = gb("paintm"), c = tint2(T.hex(it.col), 0.62), hx = al ? 3.03 : 1.22, hz = al ? 1.22 : 3.03, y = it.y; for (const a of [-1, 1]) { for (const b of [-1, 1]) { T.box(g, it.x + a * (hx - 0.07), y + 1.3, it.z + b * (hz - 0.07), 0.085, 1.304, 0.085, 0, 2, c); for (const e of [0.052, 2.548]) T.box(gb("metal"), it.x + a * (hx - 0.08), y + e, it.z + b * (hz - 0.08), 0.1, 0.07, 0.1, 0, 1, T.hex("#6a6e70")); } for (const e of [0.062, 2.538]) { T.box(g, it.x, y + e, it.z + a * (hz - 0.06), hx, 0.07, 0.075, 0, 2, c); T.box(g, it.x + a * (hx - 0.06), y + e, it.z, 0.075, 0.07, hz, 0, 2, c); } }
      const s = hash(it.x, it.z) < 0.5 ? -1 : 1; for (const q of [-0.85, -0.3, 0.3, 0.85]) { const p = al ? [it.x + s * (hx + 0.045), it.z + q] : [it.x + q, it.z + s * (hz + 0.045)]; T.rod(gb("metal"), p[0], y + 0.14, p[1], p[0], y + 2.46, p[1], 0.02, T.hex("#aab0b1")); T.box(gb("metal"), p[0] + (al ? s * 0.02 : 0.1), y + 1.05, p[1] + (al ? 0.1 : s * 0.02), al ? 0.012 : 0.13, 0.025, al ? 0.13 : 0.012, 0, 1, T.hex("#aab0b1")); } },
    stack({ gb, it }) {   // 엄폐물: 0 각목 더미(받침목·묶음 띠) · 1 H빔 더미. 막힘 상자와 같은 크기
      const n = it.kd ? 3 : 5, pit = it.h / n, R = (i, j) => hash(i + it.x, j + it.z); for (let l = 0; l < n; l++) { const y = it.y + l * pit;
        if (it.kd) { for (const q of [-0.5, 0.5]) { const z = it.z + q * it.b, w = it.b * 0.46, c = tint2([1, 0.95, 0.92], 0.8 + R(l, q) * 0.4), g = gb("rust"), L = it.a - R(l, q + 3) * 0.12; for (const e of [0.05, pit - 0.03]) T.box(g, it.x, y + e + 0.012, z, L, 0.014, w, 0, 2.2, c); T.box(g, it.x, y + pit / 2, z, L, pit / 2 - 0.02, 0.014, 0, 2.2, tint2(c, 0.85)); } for (const e of [-0.62, 0.62]) T.box(gb("planks"), it.x + e * it.a, y + 0.018, it.z, 0.05, 0.018, it.b, 0, 1, [0.8, 0.72, 0.62]); }
        else { for (let i = 0; i < 4; i++) { const L = it.a - R(l, i) * 0.12, o = (R(i, l + 7) - 0.5) * 0.08; beam(gb("planks"), it.x + o, y + 0.035 + (pit - 0.035) / 2, it.z + (i - 1.5) * it.b * 0.5, L, (pit - 0.035) / 2 - 0.004, it.b * 0.25 - 0.009, tint2([1.12, 0.96, 0.76], 0.76 + R(l * 5, i) * 0.42), R(i * 3, l) * 5); } for (const e of [-0.7, 0, 0.7]) T.box(gb("planks"), it.x + e * it.a, y + 0.018, it.z, 0.045, 0.018, it.b - 0.01, 0, 1, [0.7, 0.62, 0.52]); } }
      if (!it.kd) for (const e of [-0.45, 0.45]) for (const s of [-1, 1]) T.box(gb("metal"), it.x + e * it.a, it.y + it.h / 2, it.z + s * (it.b + 0.004), 0.018, it.h / 2, 0.003, 0, 1, T.hex("#4a5054")); if (!it.kd) for (const e of [-0.45, 0.45]) T.box(gb("metal"), it.x + e * it.a, it.y + it.h + 0.002, it.z, 0.018, 0.003, it.b, 0, 1, T.hex("#4a5054")); },
    hazard({ gb, it }) {   // 콘크리트 막이 윗단의 노랑·검정 빗금(벗겨짐)
      const g = gb("paint"), ax = it.a > it.b, L = ax ? it.a : it.b, D = (ax ? it.b : it.a) + 0.006, w = 0.2, n = Math.floor(L * 2 / w), h = 0.22; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { if (hash(i + s, it.x) < 0.1) continue; const u0 = -L + i * 2 * L / n, u1 = u0 + 2 * L / n, sk = w * 0.9, P = (u, y) => ax ? [it.x + clamp(u, -L, L), y, it.z + s * D] : [it.x + s * D, y, it.z + clamp(u, -L, L)], q = [P(u0, it.y), P(u1, it.y), P(u1 + sk, it.y + h), P(u0 + sk, it.y + h)], m = T.cross(T.sub(q[1], q[0]), T.sub(q[2], q[0])), k = 0.75 + hash(i, it.z) * 0.35; T.face(g, (ax ? m[2] : m[0]) * s > 0 ? q : [q[1], q[0], q[3], q[2]], 2.6, i % 2 ? [0.9 * k, 0.62 * k, 0.12 * k] : [0.06, 0.06, 0.065], {}); } },
    shelf({ gb, it, R }) {   // 벽 선반: 널 셋 + 단지·상자·책
      const g = gb("planks"), c = [1, 0.92, 0.8]; T.box(g, it.x, it.y + 0.85, it.z - 0.17, 0.86, 0.83, 0.012, 0, 1.2, tint2(c, 0.6)); for (const a of [-0.87, 0.87]) T.box(g, it.x + a, it.y + 0.85, it.z, 0.03, 0.85, 0.18, 0, 1.2, tint2(c, 0.85)); for (const y of [0.12, 0.62, 1.12, 1.66]) T.box(g, it.x, it.y + y, it.z, 0.88, 0.022, 0.19, 0, 1.2, c);
      for (const y of [0.142, 0.642, 1.142]) { let a = -0.76; while (a < 0.74) { const q = R(), k = 0.8 + R() * 0.4; if (q < 0.42) { const s = 0.08 + R() * 0.05; T.cyl(gb("matte"), it.x + a, it.y + y, it.z, s, s * 1.9, 10, tint2(T.hex(["#8a5a3c", "#c7b594", "#5f7a80", "#a6563f"][Math.floor(R() * 4)]), k), 1, { rTop: s * 0.7 }); a += s * 2 + 0.05; } else if (q < 0.72) { T.box(gb("crate"), it.x + a + 0.06, it.y + y + 0.09, it.z, 0.12, 0.09, 0.13, 0, 0.6, tint2([1, 0.95, 0.88], k)); a += 0.3; } else if (q < 0.9) { for (let i = 0; i < 4; i++) { const h = 0.1 + R() * 0.035; T.box(gb("matte"), it.x + a, it.y + y + h, it.z, 0.018, h, 0.09, 0, 1, T.hex(["#7a3b35", "#35506a", "#6d6a3f", "#b8a988"][Math.floor(R() * 4)])); a += 0.042; } a += 0.06; } else a += 0.2; } } },
    truss({ gb, it }) { const g = gb("rust"), y = it.y; T.box(g, it.x, y - 0.08, it.z, it.w / 2, 0.07, 0.06, 0, 2, [0.9, 0.9, 0.9]); T.box(g, it.x, y - 0.75, it.z, it.w / 2, 0.05, 0.05, 0, 2, [0.9, 0.9, 0.9]); const n = 10; for (let i = 0; i < n; i++) { const a = it.x - it.w / 2 + it.w * i / n, b = a + it.w / n; T.rod(g, a, i % 2 ? y - 0.1 : y - 0.75, it.z, b, i % 2 ? y - 0.75 : y - 0.1, it.z, 0.03, [0.85, 0.85, 0.85]); }
      const lx = it.x + 4.4 * it.sd; T.rod(gb("metal"), lx, y - 0.7, it.z, lx, y - 1.25, it.z, 0.012, T.hex("#333")); T.cyl(gb("metal"), lx, y - 1.5, it.z, 0.3, 0.26, 14, T.hex("#58707a"), 1, { rTop: 0.07, openTop: true }); T.cyl(gb("glow"), lx, y - 1.52, it.z, 0.25, 0.03, 14, T.hex("#fff0c4"), 1, { capBot: true }); },
    cage({ gb, it }) { T.cyl(gb("glow"), it.x, it.y - 0.2, it.z, 0.09, 0.14, 10, T.hex("#ffe6b0"), 1, { capBot: true }); T.cyl(gb("metal"), it.x, it.y - 0.06, it.z, 0.14, 0.06, 12, T.hex("#50585c"), 1, {}); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; T.rod(gb("metal"), it.x + Math.cos(a) * 0.13, it.y - 0.05, it.z + Math.sin(a) * 0.13, it.x + Math.cos(a) * 0.07, it.y - 0.27, it.z + Math.sin(a) * 0.07, 0.008, T.hex("#50585c")); } },
    rib({ gb, it }) { const g = gb("rust"), h = (it.y1 - it.y0) / 2, y = it.y0 + h, k = it.sd, c = [1, 0.95, 0.92]; if (it.top) { let p = [it.x, it.y0 - 0.1, it.z]; for (let i = 1; i <= 5; i++) { const t = i / 5, q = [it.x + k * t * t * 0.5, it.y0 + (it.y1 - it.y0) * t, it.z]; T.rod(g, ...p, ...q, 0.055, c); p = q; } return; } T.box(g, it.x - k * 0.11, y, it.z, 0.11, h, 0.018, 0, 2, c); T.box(g, it.x - k * 0.22, y, it.z, 0.014, h, 0.075, 0, 2, tint2(c, 0.9)); },
    mach({ gb, it }) {   // 공작 기계: 받침·윗판·조작반·손잡이 바퀴·모터
      window.ISLE_TIDE2.mach(gb, it); },
    bollard({ gb, it }) { const g = gb("rust"); T.cyl(g, it.x, it.y - 0.05, it.z, 0.3, 0.09, 14, [0.8, 0.8, 0.8], 1, {}); T.cyl(g, it.x, it.y, it.z, 0.17, 0.42, 14, [0.75, 0.75, 0.75], 1, { rTop: 0.15, openTop: true }); T.cyl(g, it.x, it.y + 0.42, it.z, 0.15, 0.08, 14, [0.75, 0.75, 0.75], 1, { rTop: 0.27, openTop: true }); T.cyl(g, it.x, it.y + 0.5, it.z, 0.27, 0.06, 14, [0.8, 0.8, 0.8], 1, { rTop: 0.2 }); },
    hook({ gb, it }) {   // 크레인 갈고리: 이동대 + 쇠줄 + 도르래 + 갈고리 + 매달린 철판
      const m = gb("metal"), k = T.hex("#3a3f42"), y = it.y2; T.box(gb("paintm"), it.x, it.y - 0.45, it.z, 0.9, 0.25, 0.95, 0, 2, T.hex("#c9c4b6")); for (const s of [-0.18, 0.18]) T.rod(m, it.x + s, it.y - 0.6, it.z, it.x + s, y + 0.55, it.z, 0.022, k); T.box(gb("paintm"), it.x, y + 0.3, it.z, 0.32, 0.32, 0.16, 0, 1, T.hex("#e0a84a")); let p = [it.x, y - 0.02, it.z]; for (let i = 0; i < 9; i++) { const a = 1.57 - i * 0.55, q = [it.x + Math.cos(a) * 0.2, y - 0.28 + Math.sin(a) * 0.22, it.z]; if (i) T.rod(m, ...p, ...q, 0.045, k); p = q; }
      const by = y - 2.1; for (const [a, b] of [[-1.7, -0.6], [1.7, -0.6], [-1.7, 0.6], [1.7, 0.6]]) T.rod(gb("matte"), it.x, y - 0.45, it.z, it.x + a, by + 0.1, it.z + b, 0.018, k); T.box(gb("rust"), it.x, by, it.z, 1.9, 0.08, 0.8, 0.0, 2.4, [1, 1, 1]); },
  };
  function logEnd(g, x, y, z, nx, nz, i) { const l = 0.32 + hash(i, x + z) * 0.16, r = 0.075; T.rod(g, x, y, z, x + nx * l, y - 0.01, z + nz * l, r, T.hex("#9b8062")); const e = [x + nx * l, y - 0.01, z + nz * l], t = nx ? [0, 1] : [1, 0], s = nx || nz, P = (a, b) => [e[0] + t[0] * a * r, e[1] + b * r, e[2] + t[1] * a * r], q = [P(-1, 0), P(0, -1), P(1, 0), P(0, 1)]; T.face(g, (nx ? -s : s) > 0 ? q : q.slice().reverse(), 0.5, T.hex("#c2a47c"), { unit: [0.1, 0.1] }); }
  function wheel(gb, p, y, rot, r) { const g = gb("planks"), n = 14, c = Math.cos(rot), s = Math.sin(rot), at = (a, k, o) => [p[0] + Math.cos(a) * k * c + o * s, y + Math.sin(a) * k, p[1] - Math.cos(a) * k * s + o * c], col = [0.82, 0.72, 0.6]; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, w = 0.045; T.face(g, [at(a, r, -w), at(a, r, w), at(b, r, w), at(b, r, -w)].reverse(), 0.6, col); T.face(g, [at(a, r - 0.09, w), at(b, r - 0.09, w), at(b, r, w), at(a, r, w)].reverse(), 0.6, col); T.face(g, [at(a, r - 0.09, -w), at(a, r, -w), at(b, r, -w), at(b, r - 0.09, -w)].reverse(), 0.6, col); T.face(g, [at(a, r - 0.09, -w), at(b, r - 0.09, -w), at(b, r - 0.09, w), at(a, r - 0.09, w)].reverse(), 0.6, tint2(col, 0.7)); } for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; T.rod(g, ...at(a, 0.06, 0), ...at(a, r - 0.07, 0), 0.026, col); } T.rod(g, ...at(0, 0, -0.09), ...at(0, 0, 0.09), 0.09, tint2(col, 0.8)); }
  // 나무 배: 용골에서 뱃전까지 휜 옆판 + 갑판
  function boatMesh(it, get) {
    const g = new T.GB(), g2 = new T.GB(), L = it.len / 2, W = it.wid / 2, n = mobile ? 10 : 16, hull = T.hex(it.kind ? "#8fb0ad" : "#d8b48a"), band = T.hex(it.kind ? "#e4d3a6" : "#5f8d91"), st = i => { const t = -1 + 2 * i / n, a = Math.abs(t), w = W * Math.pow(Math.max(0, 1 - Math.pow(a, 2.6)), 0.62), k = a * a * a * a; return { x: t * L, ix: i === 0 ? -L + 0.32 : i === n ? L - 0.32 : t * L, w: i === 0 || i === n ? 0 : w, kl: 0.0 + 0.22 * k, h: 0.62 + 0.42 * k }; };
    const prof = s => [[0, s.kl], [s.w * 0.62, s.kl + 0.08], [s.w * 0.92, lerp(s.kl, s.h, 0.5)], [s.w, lerp(s.kl, s.h, 0.8)], [s.w * 1.02, s.h]];
    for (let i = 0; i < n; i++) { const a = st(i), b = st(i + 1), pa = prof(a), pb = prof(b); for (const sd of [1, -1]) { for (let q = 0; q < 4; q++) { const P = [[a.x, pa[q][1], sd * pa[q][0]], [b.x, pb[q][1], sd * pb[q][0]], [b.x, pb[q + 1][1], sd * pb[q + 1][0]], [a.x, pa[q + 1][1], sd * pa[q + 1][0]]]; T.face(g, sd > 0 ? P : [P[1], P[0], P[3], P[2]], 0.9, tint2(q === 3 ? band : hull, q === 0 ? 0.55 : q === 1 ? 0.8 : 1), { ax: [0, 1] }); }
      { const P = [[a.x, a.h, sd * a.w * 1.05], [b.x, b.h, sd * b.w * 1.05], [b.ix, b.h, sd * Math.max(0, b.w - 0.1)], [a.ix, a.h, sd * Math.max(0, a.w - 0.1)]]; T.face(g, sd > 0 ? P : [P[1], P[0], P[3], P[2]], 0.9, T.hex("#b7986f"), { ax: [1, 0] }); const Q = [[a.ix, 0.56, sd * Math.max(0, a.w - 0.1)], [b.ix, 0.56, sd * Math.max(0, b.w - 0.1)], [b.ix, b.h, sd * Math.max(0, b.w - 0.1)], [a.ix, a.h, sd * Math.max(0, a.w - 0.1)]]; T.face(g, sd > 0 ? [Q[1], Q[0], Q[3], Q[2]] : Q, 0.9, tint2(hull, 0.7), {}); } }
      const P = [[a.x, 0.58, Math.max(0, a.w - 0.08)], [b.x, 0.58, Math.max(0, b.w - 0.08)], [b.x, 0.58, -Math.max(0, b.w - 0.08)], [a.x, 0.58, -Math.max(0, a.w - 0.08)]]; if (a.w > 0.1 || b.w > 0.1) T.face(g, P, 1.1, tint2([1, 0.92, 0.8], i % 2 ? 0.92 : 1), { ax: [0, 1] }); }
    for (const q of [-1, 1]) T.box(g, q * L, 0.66, 0, 0.045, 0.45, 0.045, 0, 0.8, T.hex("#8d7555"));   // 이물·고물 기둥(양 끝 판이 만나는 자리)
    // 갑판 위: 덮개문·밧줄 타래·이물 말뚝·노
    T.box(g, -L * 0.15, 0.63, 0, 0.42, 0.05, W * 0.45, 0, 0.8, T.hex("#a78f6d")); T.box(g, L * 0.74, 0.72, 0, 0.05, 0.16, 0.05, 0, 0.8, T.hex("#8d7555")); for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283, r = 0.2 - k * 0.03; T.rod(g2, L * 0.4 + Math.cos(a) * r, 0.61 + k * 0.045, 0.1 + Math.sin(a) * r, L * 0.4 + Math.cos(b) * r, 0.61 + k * 0.045, 0.1 + Math.sin(b) * r, 0.024, T.hex("#b59b70")); }
    T.rod(g2, -L * 0.7, 0.62, -W * 0.35, L * 0.3, 0.64, -W * 0.5, 0.025, T.hex("#9c805b")); T.box(g2, -L * 0.78, 0.625, -W * 0.33, 0.24, 0.012, 0.07, 0.1, 1, T.hex("#9c805b"));
    const G = new THREE.Group(), a = new THREE.Mesh(g.geo(), get("planks")), b = new THREE.Mesh(g2.geo(), get("matte")); a.castShadow = !mobile; a.receiveShadow = b.receiveShadow = true; G.add(a, b); return G;
  }
  function palms(world, H, root) {
    const L = world.arena.items.filter(i => i.k === "palm"); if (!L.length) return; const m = H.palmMat(), g = H.palm(0.04, 11, false);
    for (const it of L) { const me = new THREE.Mesh(g, m); me.position.set(it.x, it.y - 0.3, it.z); me.scale.setScalar((it.h || 7) / 7.2); me.rotation.y = it.x * 1.7; me.castShadow = !mobile; me.receiveShadow = true; root.add(me); }
  }
  function greens(world, H, root, id, gh, R) {   // 나무·덤불(인스턴스 묶음)
    const Tr = world.arena.items.filter(i => i.k === "tree").map(i => [i.x, i.y + 0.42, i.z, i.s, 1]), Bu = []; if (id === "cliff") {
      for (let q = 0; q < 400 && Tr.length < (mobile ? 24 : 46); q++) { const x = (R() - 0.5) * 124, z = -42 - R() * 26, y = gh(x, z); if (y < 12 || Tr.some(t => Math.hypot(t[0] - x, t[2] - z) < 4.2)) continue; Tr.push([x, y - 0.1, z, 0.8 + R() * 0.5, R() < 0.3 ? 1 : 0]); }
      for (let q = 0; q < 500 && Bu.length < (mobile ? 40 : 90); q++) { const s = R() < 0.55, x = s ? (R() - 0.5) * 118 : (R() < 0.5 ? -1 : 1) * (57.5 + R() * 4), z = s ? -38.6 - R() * 9 : -34 + R() * 52, y = gh(x, z); if (y < 3) continue; Bu.push([x, y - 0.12, z, 0.55 + R() * 0.7]); } }
    if (id === "yard") for (let q = 0; q < 300 && Bu.length < (mobile ? 24 : 54); q++) { const s = R() < 0.7, x = s ? (R() - 0.5) * 112 : (R() < 0.5 ? -1 : 1) * (55 + R() * 1.4), z = s ? -35.6 - R() * 12 : -30 + R() * 60, y = gh(x, z); if (y < 2.2) continue; Bu.push([x, y - 0.12, z, 0.4 + R() * 0.7]); }
    const F = world.hf, dm = window.ISLE_SIM.DUEL_MAPS[id], NF = window.ISLE_SIM.makeNoise(77); if (id === "yard") for (let q = 0; q < 300 && Tr.length < (mobile ? 16 : 34); q++) { const x = (R() - 0.5) * 118, z = F.z0 - 4 - R() * 34, y = dm.far(x, z, dm.ground(clamp(x, F.x0, F.x0 + (F.nx - 1) * F.r), F.z0), F.z0 - z, NF) - 0.35; if (y < 3 || Tr.some(t => Math.hypot(t[0] - x, t[2] - z) < 4.6)) continue; Tr.push([x, y - 0.1, z, 0.75 + R() * 0.6, 2]); }   // 민둥 언덕에 숲(12/27 감독 '비어 보임')
    if (!Tr.length && !Bu.length) return; const m = H.leafMat(), D = new THREE.Object3D(), cl = new THREE.Color();
    for (const [L, g] of [[Tr, () => H.tree(mobile)], [Bu, () => H.bush(21, mobile)]]) { if (!L.length) continue; const I = new THREE.InstancedMesh(g(), m, L.length); L.forEach((t, i) => { D.position.set(t[0], t[1], t[2]); D.rotation.set(0, hash(t[0], t[2]) * 6.283, 0); D.scale.setScalar(t[3]); D.updateMatrix(); I.setMatrixAt(i, D.matrix); const h = hash(t[2], t[0]); I.setColorAt(i, L === Bu ? cl.setRGB(0.9 + h * 0.2, 0.95 + h * 0.08, 0.82 + (1 - h) * 0.15) : t[4] === 2 ? cl.setRGB(0.17 + h * 0.08, 0.3 + h * 0.07, 0.11 + h * 0.04) : t[4] ? cl.setRGB(1, 0.66 + h * 0.1, 0.74 + h * 0.08) : cl.setRGB(0.34 + h * 0.14, 0.47 + h * 0.06, 0.2 + h * 0.05)); }); I.castShadow = !mobile; I.receiveShadow = true; I.computeBoundingSphere(); root.add(I); }
  }
  function tufts(world, gb, gh, R) {   // 모래언덕 마른풀 · 조선소 뒤 풀밭의 풀포기
    const yd = world.tide === "yard", dm = window.ISLE_SIM.DUEL_MAPS.yard;
    const g = gb("grass"), n = yd ? (mobile ? 170 : 760) : mobile ? 90 : 210; let k = 0;
    for (let q = 0; q < n * 8 && k < n; q++) { const x = (R() - 0.5) * (yd ? 116 : 136), z = yd ? -34 - R() * R() * 24 : -52 + R() * 98, h = gh(x, z), sl = Math.abs(gh(x + 0.5, z) - h) + Math.abs(gh(x, z + 0.5) - h); if (yd ? sl > 0.5 || h < 2.2 || dm.paint(x, z, h)[2] < 0.55 : sl > 0.5 || (h < (z > 30 ? 2.6 : 4.9)) || (z > -20 && z < 20 && Math.abs(x) < 52) || window.ISLE_SIM.collidersNear(world, x, z).some(i => { const c = world.colliders[i]; return Math.abs(c.x - x) < (c.hw || c.r) + 0.4 && Math.abs(c.z - z) < (c.hd || c.r) + 0.4; })) continue; if (!yd && hash(Math.floor(x / 7), Math.floor(z / 7)) < 0.45) continue; k++;
      const m = 7 + Math.floor(R() * 7), s = yd ? 0.13 + R() * R() * 0.3 : 0.35 + R() * 0.45; for (let i = 0; i < m; i++) { const a = R() * 6.283, r = R() * (yd ? 0.2 : 0.12), l = s * (0.7 + R() * 0.6), o = 0.25 + R() * 0.5, bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r, w = yd ? 0.007 : 0.012, px = -Math.sin(a) * w, pz = Math.cos(a) * w, mx = bx + Math.cos(a) * l * o * 0.4, mz = bz + Math.sin(a) * l * o * 0.4, tx = bx + Math.cos(a) * l * o, tz = bz + Math.sin(a) * l * o, c0 = T.hex(yd ? "#3f4a22" : "#8a7a48"), c1 = T.hex(yd ? (R() < 0.6 ? "#7f8f45" : "#a89a58") : R() < 0.5 ? "#c4b070" : "#a9a566"); g.tri4([[bx - px, h - 0.03, bz - pz], [bx + px, h - 0.03, bz + pz], [mx + px, h + l * 0.62, mz + pz], [mx - px, h + l * 0.62, mz - pz]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [c0, c0, c1, c1]); g.tri4([[mx - px, h + l * 0.62, mz - pz], [mx + px, h + l * 0.62, mz + pz], [tx, h + l * 0.95, tz], [tx, h + l * 0.95, tz]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [c1, c1, c1, c1]); } }
  }

  const build0 = build;
  return { build: (w, o, H) => { CUR = w; return build0(w, o, H); }, LOOK };
})();
