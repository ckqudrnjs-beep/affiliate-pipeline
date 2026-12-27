// 에잇섬 문 그림(12/28 BK '맵에서 문이 있으면 열거나 총으로 부술 수 있나?'): 여닫고 부서지는 나무 문짝.
// 규칙·자리는 island-sim.js 의 world.doors(판 계산), 여기는 그 각(D.a)대로 그리기만 함.
// 같은 크기 문짝은 한 묶음(InstancedMesh)이라 문이 54개라도 그리기 호출은 크기마다 하나.
window.ISLE_DOOR = (() => {
  "use strict";
  // 칠 색: 맵 종류마다 전에 그려 두던 열린 문짝과 같은 계열
  const COL = { hut: ["#8a5a42", "#5f7d8c", "#7c8a5c", "#94704a"], town: ["#56799a", "#8f4e42", "#5f8468", "#b39463"], tide: ["#b9c4b4", "#8fb3bd", "#c28d74", "#a9b98f", "#d8c08c"] };
  const HOLES = 48, BITS = 40;
  function build(world, o) {
    const THREE = window.THREE, W3 = o.world3d, S = window.ISLE_SIM, doors = (world.doors || []).filter(d => !d.off);
    if (!doors.length) return null;
    const root = new THREE.Group(), low = o.qual === 0, TW = W3.trimM(), tb = W3.trimBox, white = new THREE.Color("#ffffff"), iron = new THREE.Color("#4a4c4e");
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), e3 = new THREE.Euler(0, 0, 0, "YXZ");
    const hash = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
    const part = (g, geo, x, y, z, rz) => { const m = new THREE.Mesh(geo, TW); m.position.set(x, y, z); if (rz) m.rotation.z = rz; g.add(m); };
    const geoOf = g => { const t = W3.mergeByMat(g) || g; let out = null; t.traverse(c => { if (!out && c.isMesh) { c.updateMatrixWorld(true); out = c.geometry.clone().applyMatrix4(c.matrixWorld); } }); return out; };
    // 문짝: 돌쩌귀(x=0)에서 -x 쪽으로 w. 세로 널 + 안쪽 가로 띠장 셋·빗댄 버팀 + 무쇠 돌쩌귀 띠 + 양쪽 손잡이
    function leafGeo(w, h) {
      const g = new THREE.Group(), lw = w - 0.02, lh = h - 0.035, cx = -w / 2, cy = h / 2 + 0.005, yl = lh / 2 - 0.24, sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
      const led = (c, x, y) => c.copy(white).multiplyScalar(0.8 + 0.18 * sm(-0.05, 0.05, y));
      part(g, tb(lw, lh, 0.048, (c, x, y) => c.copy(white).multiplyScalar(0.8 + 0.2 * sm(-lh / 2, -lh / 2 + 0.6, y)), "door"), cx, cy, 0);
      for (const y of [-yl, 0, yl]) part(g, tb(lw - 0.06, 0.12, 0.022, led), cx, cy + y, -0.035);
      if (!low) for (const y of [-yl / 2, yl / 2]) { const bx = lw - 0.18, by = yl - 0.13; part(g, tb(Math.hypot(bx, by), 0.1, 0.018, led), cx, cy + y, -0.033, Math.atan2(by, bx)); }
      for (const y of [-lh * 0.34, lh * 0.34]) part(g, tb(0.42, 0.06, 0.01, iron), -0.22, cy + y, 0.029);
      for (const z of [0.05, -0.055]) { part(g, tb(0.028, 0.17, 0.026, iron), -w + 0.13, cy - 0.03, z); if (!low) part(g, tb(0.06, 0.24, 0.008, iron), -w + 0.13, cy - 0.03, z > 0 ? 0.027 : -0.029); }
      return geoOf(g);
    }
    // 찢긴 널을 만드는 연장: 앞에서 본 네모(slab)와 옆면(edge)을 쌓음. uvOf(x, y) = 무늬 자리
    function torn(T2, dy, uvOf) {
      const P = [], N = [], U = [], C = [];
      const tri = (a, b, c, n, k) => { for (const v of [a, b, c]) { P.push(v[0], v[1] + dy, v[2]); N.push(...n); U.push(...uvOf(v[0], v[1])); C.push(k, k, k); } };
      const quad = (a, b, c, d, n, k) => { tri(a, b, c, n, k); tri(a, c, d, n, k); };
      return {
        slab(x0, y0, x1, y1, x2, y2, x3, y3, k) {   // 앞에서 보아 왼아래·오른아래·오른위·왼위
          quad([x0, y0, T2], [x1, y1, T2], [x2, y2, T2], [x3, y3, T2], [0, 0, 1], k); quad([x1, y1, -T2], [x0, y0, -T2], [x3, y3, -T2], [x2, y2, -T2], [0, 0, -1], k); },
        edge(xa, ya, xb, yb) { const dx = xb - xa, ey = yb - ya, l = Math.hypot(dx, ey) || 1; quad([xa, ya, T2], [xb, yb, T2], [xb, yb, -T2], [xa, ya, -T2], [-ey / l, dx / l, 0], 0.62); },   // 진행 방향 왼쪽이 바깥
        geo() { const g = new THREE.BufferGeometry(); for (const [nm, A, k] of [["position", P, 3], ["normal", N, 3], ["uv", U, 2], ["color", C, 3]]) g.setAttribute(nm, new THREE.Float32BufferAttribute(A, k)); return g; }
      };
    }
    // 날아가는 널 조각: 가운데가 0. 위는 길게 뾰족하고 아래는 들쭉날쭉
    function bitGeo() {
      const w = 0.13, t = torn(0.02, 0, (x, y) => [0.86 + x / 0.24 * 0.17, y / 1.5 + 0.5]), X = [-0.5, -0.28, -0.06, 0.2, 0.5], up = [0.13, 0.22, 0.34, 0.2, 0.26], lo = [-0.31, -0.24, -0.29, -0.2, -0.27];
      for (let q = 0; q < 4; q++) { const a = X[q] * w, b = X[q + 1] * w; t.slab(a, lo[q], b, lo[q + 1], b, up[q + 1], a, up[q], 0.9); t.edge(a, up[q], b, up[q + 1]); t.edge(b, lo[q + 1], a, lo[q]); }
      t.edge(-w / 2, lo[0], -w / 2, up[0]); t.edge(w / 2, up[4], w / 2, lo[4]); return t.geo();
    }
    // 부서진 뒤 돌쩌귀에 남는 조각: 돌쩌귀 쪽 널 하나는 위아래로 온전하고, 옆 널은 결 따라 길고 뾰족하게 찢겨 아래·위만 남음
    function stubGeo(w, h) {
      const lw = w - 0.02, lh = h - 0.035, { slab, edge, geo } = torn(0.024, 0.005, (x, y) => [0.004 + 0.492 * Math.min(1, Math.max(0, (x + 0.01 + lw) / lw)), Math.min(1, Math.max(0, y / lh))]);
      const xr = -0.01, xm = -0.118, xl = -0.232;
      slab(xm, 0, xr, 0, xr, lh, xm, lh, 0.86); edge(xr, lh, xr, 0); edge(xm, 0, xm, lh); edge(xm, lh, xr, lh);
      // 옆 널: 찢긴 끝(자리 0=왼쪽 끝 … 1=온전한 널 쪽, 높이)
      const lo = [[0, 0.27], [0.14, 0.385], [0.3, 0.3], [0.46, 0.35], [0.62, 0.325], [0.82, 0.47], [1, 0.395]].filter((v, i) => !low || i % 2 === 0), up = [[0, 0.79], [0.2, 0.715], [0.34, 0.775], [0.55, 0.655], [0.7, 0.745], [0.88, 0.7], [1, 0.735]].filter((v, i) => !low || i % 2 === 0), X = t => xl + (xm - xl) * t;
      for (const [L, top] of [[lo, 0], [up, 1]]) { for (let q = 0; q < L.length - 1; q++) { const a = L[q], b = L[q + 1], xa = X(a[0]), xb = X(b[0]), ya = a[1] * lh, yb = b[1] * lh; if (top) { slab(xa, ya, xb, yb, xb, lh, xa, lh, 0.84); edge(xb, yb, xa, ya); edge(xa, lh, xb, lh); } else { slab(xa, 0, xb, 0, xb, yb, xa, ya, 0.8); edge(xa, ya, xb, yb); } } const y = L[0][1] * lh; if (top) edge(xl, y, xl, lh); else edge(xl, 0, xl, y); }
      const G = new THREE.Group(); part(G, geo(), 0, 0, 0); for (const y of [0.16, 0.84]) part(G, tb(0.2, 0.06, 0.01, iron), -0.11, lh * y + 0.005, 0.029);
      return geoOf(G);
    }
    const mirror = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) if (u.getX(i) < 0.5) u.setX(i, 0.5 - u.getX(i)); return g; };   // 칠 벗겨진 무늬가 문마다 같아 보이지 않게 반은 좌우로 뒤집음
    const inst = (geo, n, name) => { const m = new THREE.InstancedMesh(geo, TW, n); m.name = name; m.castShadow = !low; m.receiveShadow = !low; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; root.add(m); return m; };
    const sets = new Map(), vis = [];
    for (const D of doors) { const k = D.w.toFixed(2) + "x" + (D.y1 - D.y0).toFixed(2) + (low || hash(D.hx, D.hz) < 0.5 ? "" : "m"); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(D); }
    const col = new THREE.Color();
    for (const [key, L] of sets) {
      const D0 = L[0], h = D0.y1 - D0.y0, mr = key.endsWith("m") ? mirror : g => g, leaf = inst(mr(leafGeo(D0.w, h)), L.length, "doors"), stub = inst(mr(stubGeo(D0.w, h)), L.length, "doorStubs"); stub.visible = false;
      L.forEach((D, i) => { const P = COL[D.kind] || COL.hut; col.set(P[Math.floor(hash(Math.round(D.hx * 3), Math.round(D.hz * 3)) * P.length)]).multiplyScalar(0.9 + 0.2 * hash(D.hz, D.hx)); leaf.setColorAt(i, col); stub.setColorAt(i, col); vis[D.i] = { D, leaf, stub, i, a: 99, br: -1, col: col.clone(), kick: 0, holes: 0 }; });
    }
    // 총알 자국: 문짝에 붙어 같이 돎. 검은 구멍 + 결 따라 위아래로 뜯긴 옅은 속살
    function holeGeo() {
      const P = [], N = [], C = [], tri = (a, b, c, k) => { for (const v of [a, b, c]) { P.push(v[0], v[1], k ? 0.0006 : 0); N.push(0, 0, 1); const q = k ? [0.012, 0.009, 0.007] : [0.34, 0.25, 0.145]; C.push(q[0], q[1], q[2]); } };
      for (const [n, rx, ry, k] of [[10, 0.019, 0.034, 0], [8, 0.0125, 0.0135, 1]]) for (let i = 0; i < n; i++) { const w = j => { const t = j % n / n * 6.2832, z = k ? 1 : j % 2 ? 0.62 : 1.12; return [Math.cos(t) * rx * z, Math.sin(t) * ry * z]; }; tri([0, 0], w(i), w(i + 1), k); }
      const g = new THREE.BufferGeometry(); for (const [nm, A] of [["position", P], ["normal", N], ["color", C]]) g.setAttribute(nm, new THREE.Float32BufferAttribute(A, 3)); return g;
    }
    const hm = new THREE.InstancedMesh(holeGeo(), new THREE.MeshLambertMaterial({ color: "#ffffff", vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 }), HOLES), holes = []; hm.receiveShadow = !low; hm.frustumCulled = false; hm.visible = false; root.add(hm);
    for (let i = 0; i < HOLES; i++) hm.setMatrixAt(i, m4.makeScale(0, 0, 0));
    // 부서진 널 조각: 날아가 땅에 눕고 6초 뒤 작아져 사라짐
    const bm = inst(bitGeo(), BITS, "doorBits"), bits = []; bm.visible = false; let bitN = 0;
    for (let i = 0; i < BITS; i++) { bm.setMatrixAt(i, m4.makeScale(0, 0, 0)); bm.setColorAt(i, white); }
    const mat = (D, a) => m4.compose(p.set(D.hx, D.y0, D.hz), q.setFromAxisAngle(up, D.r0 + a), s1);
    function sync() {
      for (const v of vis) { if (!v) continue; const D = v.D, k = v.kick > 0.001 ? Math.sin(v.kick * 40) * 0.02 * v.kick : 0, a = D.a + k;
        if (v.br !== D.br) {
          v.br = D.br; v.a = 99; v.stub.setMatrixAt(v.i, D.br ? mat(D, Math.abs(D.a) > 0.12 ? D.a : 0.12) : m4.makeScale(0, 0, 0)); v.stub.instanceMatrix.needsUpdate = true; if (D.br) v.stub.visible = true;
          for (let i = 0; i < holes.length; i++) if (holes[i] && holes[i].v === v) { holes[i] = null; hm.setMatrixAt(i, m4.makeScale(0, 0, 0)); hm.instanceMatrix.needsUpdate = true; }
          if (!D.br && v.stub.visible) v.stub.visible = vis.some(o2 => o2 && o2.stub === v.stub && o2.D.br);
        }
        if (Math.abs(v.a - a) < 1e-4) continue;
        v.a = a; v.leaf.setMatrixAt(v.i, D.br ? m4.makeScale(0, 0, 0) : mat(D, a)); v.leaf.instanceMatrix.needsUpdate = true;
        if (!D.br) for (let i = 0; i < holes.length; i++) if (holes[i] && holes[i].v === v) putHole(i);
      }
    }
    const pl = new THREE.Matrix4();
    function putHole(i) { const h = holes[i]; pl.makeRotationFromEuler(e3.set(0, h.s > 0 ? 0 : Math.PI, h.r)).scale(p.set(h.k, h.k * (1.7 - h.k * 0.7), 1)).setPosition(h.x, h.y, h.s * (h.s > 0 ? 0.0255 : 0.0275)); mat(h.v.D, h.v.D.a); hm.setMatrixAt(i, m4.multiply(pl)); hm.instanceMatrix.needsUpdate = true; }
    let holeN = 0;
    const at = (x, z, y) => { for (const v of vis) { if (!v || v.D.br) continue; const D = v.D; if (y < D.y0 - 0.1 || y > D.y1 + 0.1) continue; const r = D.r0 + D.a, dx = x - D.hx, dz = z - D.hz, lx = dx * Math.cos(r) - dz * Math.sin(r), lz = dx * Math.sin(r) + dz * Math.cos(r); if (lx < 0.06 && lx > -D.w - 0.06 && Math.abs(lz) < 0.12) return { v, lx, lz }; } return null; };
    const api = {
      root, sync,
      // 총알이 맞은 자리(x,y,z)와 쏜 자리(ox,oz): 구멍 + 문짝 떨림
      hit(x, y, z, ox, oz) { const h = at(x, z, y); if (!h) return false; const D = h.v.D, r = D.r0 + D.a, s = (ox - D.hx) * Math.sin(r) + (oz - D.hz) * Math.cos(r) > 0 ? 1 : -1; h.v.kick = 1; const i = holeN++ % HOLES; holes[i] = { v: h.v, x: Math.min(-0.03, Math.max(-D.w + 0.03, h.lx)), y: y - D.y0, s, r: (Math.random() - 0.5) * 0.7, k: 0.8 + Math.random() * 0.45 }; hm.visible = true; putHole(i); return true; },
      doorAt(x, y, z) { const h = at(x, z, y); return h ? h.v.D.i : -1; },
      smash(i, dx, dz) { const v = vis[i]; if (!v) return null; const D = v.D, n = low ? 5 : 9, l = Math.hypot(dx, dz) || 1, ax = l > 0.01 && (dx || dz) ? dx / l : D.nx, az = dx || dz ? dz / l : D.nz, r = D.r0 + D.a;
        for (let k = 0; k < n; k++) { const j = bitN++ % BITS, u = (k + 0.5) / n * D.w, sp = 1.6 + Math.random() * 2.6;
          bits[j] = { x: D.hx - Math.cos(r) * u, y: D.y0 + 0.35 + Math.random() * (D.y1 - D.y0 - 0.6), z: D.hz + Math.sin(r) * u, vx: ax * sp + (Math.random() - 0.5) * 1.4, vy: 0.6 + Math.random() * 2.2, vz: az * sp + (Math.random() - 0.5) * 1.4, rx: Math.random() * 0.6, ry: r, rz: Math.random() * 6.28, wx: (Math.random() - 0.5) * 9, wz: (Math.random() - 0.5) * 9, s: 0.65 + Math.random() * 0.7, t: 0, g: 0 };
          bm.setColorAt(j, v.col); }
        if (bm.instanceColor) bm.instanceColor.needsUpdate = true; bm.visible = true; sync(); return D; },
      clear() { for (let i = 0; i < BITS; i++) { bits[i] = null; bm.setMatrixAt(i, m4.makeScale(0, 0, 0)); } bm.instanceMatrix.needsUpdate = true; bm.visible = false; for (let i = 0; i < HOLES; i++) { holes[i] = null; hm.setMatrixAt(i, m4.makeScale(0, 0, 0)); } hm.instanceMatrix.needsUpdate = true; hm.visible = false; sync(); },
      tick(dt) {
        for (const v of vis) if (v && v.kick > 0) v.kick = Math.max(0, v.kick - dt * 4);
        sync(); let any = false;
        for (let i = 0; i < BITS; i++) { const b = bits[i]; if (!b) continue; any = true; b.t += dt;
          if (!b.g) { b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.wx * dt; b.rz += b.wz * dt;
            const gy = S.groundAt(world, b.x, b.z, b.y + 0.5); const hh = 0.03 + Math.abs(Math.cos(b.rx) * Math.cos(b.rz)) * 0.2 * b.s; if (b.y < gy + hh && b.vy < 0) { if (b.vy < -2.4) { b.vy *= -0.25; b.vx *= 0.45; b.vz *= 0.45; b.wx *= 0.5; b.wz *= 0.5; b.y = gy + hh; } else { b.g = 1; b.gy = gy + 0.024; b.ty = Math.PI * (Math.floor(b.rx / Math.PI) + 0.5); } } }
          else if (b.g < 9) { const w = Math.min(1, dt * 16); b.g += dt; b.y += (b.gy - b.y) * w; b.rx += (b.ty - b.rx) * w; if (b.g > 1.35) { b.y = b.gy; b.rx = b.ty; b.g = 9; } }   // 툭 쓰러져 눕기까지 0.2초 남짓
          const k = b.t > 6 ? Math.max(0, 1 - (b.t - 6) / 0.7) : 1; if (k <= 0) { bits[i] = null; bm.setMatrixAt(i, m4.makeScale(0, 0, 0)); continue; }
          bm.setMatrixAt(i, m4.compose(p.set(b.x, b.y, b.z), q.setFromEuler(e3.set(b.rx, b.ry, b.rz)), s1.set(k, b.s * k, k))); s1.set(1, 1, 1); }
        if (any) bm.instanceMatrix.needsUpdate = true; else bm.visible = false;
      },
      draw: () => ({ sets: sets.size, doors: doors.length, holes: holes.filter(Boolean).length, bits: bits.filter(Boolean).length })
    };
    sync(); return api;
  }
  return { build };
})();
