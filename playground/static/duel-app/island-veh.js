// 에잇섬 탈것 그리기·소리(12/13 BK '1.7배 넓히고 차·오토바이'). 움직임·맞음은 island-sim.js(방장) 이 정하고, 여기선 모양만.
// 모델: models/island/jeep.glb · moto.glb (운영자가 Meshy 로 만든 것, LICENSE.md). 파일은 한 덩어리 → 불러올 때 바퀴 자리 삼각형을 떼어 따로 돌림.
// 그리기 호출을 아끼려고 종류마다 몸통 1 + 바퀴 1~2 개를 InstancedMesh 로(차 14대 = 5번). 200m 밖·부서진 뒤 오래된 것은 안 그림.
(function () {
  "use strict";
  const V = window.ISLE_VEH = { cut: null, ready: false, load, build, update, clear, engine, stopEngine, partsFor: () => null };
  V.root = () => R && R.root;
  V.pose = i => (R && R.pose && R.pose[i]) || null;   // 그려진 기울기(탄 사람 자리를 차에 붙일 때 씀)
  const SPEC = {
    // 바퀴(내보낸 파일 좌표, 길이 1 기준): 지프는 x 축으로 도는 바퀴 4개(같은 모양 하나를 네 자리에), 오토바이는 z 축으로 도는 바퀴 2개
    jeep: { file: "models/island/jeep.glb?v=20261213_1", len: 3.6, rotY: Math.PI, axis: "x",
      wheels: [{ c: [0.2, -0.175, -0.204], R: 0.123 }, { c: [-0.2, -0.175, -0.204], R: 0.123 }, { c: [0.2, -0.175, 0.326], R: 0.123, front: true }, { c: [-0.2, -0.175, 0.326], R: 0.123, front: true }] },
    moto: { file: "models/island/moto.glb?v=20261213_1", len: 2.1, rotY: Math.PI / 2, axis: "z",
      wheels: [{ c: [-0.32, -0.18, 0], R: 0.145 }, { c: [0.347, -0.167, 0], R: 0.16, front: true }] },
  };
  let T = null;   // 종류별 { body, wheelGeos[], wheelAt[], R[], front[] }
  function toFloat(geo) {   // 양자화 좌표 → 실수(크기를 바꾸면 범위를 넘으므로)
    const g = new THREE.BufferGeometry();
    for (const name of ["position", "normal", "uv"]) {
      const a = geo.getAttribute(name); if (!a) continue;
      const out = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent ? a.getComponent(i, k) : [a.getX(i), a.getY(i), a.getZ(i)][k];
      g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
    }
    if (geo.index) g.setIndex(Array.from(geo.index.array));
    return g;
  }
  function prep(kind, gltf) {
    const S = SPEC[kind];
    let mesh = null; gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    if (!mesh) return null;
    const geo = toFloat(mesh.geometry); geo.applyMatrix4(mesh.matrixWorld);
    const P = geo.attributes.position.array, idx = geo.index.array;
    // 바퀴 삼각형 고르기(무게중심이 바퀴 원통 안)
    const sets = S.wheels.map(() => []), body = [];
    for (let t = 0; t < idx.length; t += 3) {
      let cx = 0, cy = 0, cz = 0;
      for (let k = 0; k < 3; k++) { const i = idx[t + k] * 3; cx += P[i]; cy += P[i + 1]; cz += P[i + 2]; }
      cx /= 3; cy /= 3; cz /= 3;
      let w = -1;
      S.wheels.forEach((wh, j) => {
        if (w >= 0) return;
        if (S.axis === "x") { if (Math.sign(cx) !== Math.sign(wh.c[0]) || Math.abs(cx) < 0.14) return; if (Math.hypot(cy - wh.c[1], cz - wh.c[2]) < wh.R * 1.06) w = j; }
        else { const r = Math.hypot(cx - wh.c[0], cy - wh.c[1]); if (Math.abs(cz) < 0.085 && r < wh.R * 1.06 && r > wh.R * 0.5) w = j; }
      });
      (w >= 0 ? sets[w] : body).push(idx[t], idx[t + 1], idx[t + 2]);
    }
    const sub = (list, center) => {
      const g = new THREE.BufferGeometry(), n = list.length;
      for (const name of ["position", "normal", "uv"]) {
        const a = geo.getAttribute(name); if (!a) continue;
        const s = a.itemSize, out = new Float32Array(n * s);
        for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) out[i * s + k] = a.array[list[i] * s + k];
        g.setAttribute(name, new THREE.BufferAttribute(out, s));
      }
      if (center) g.translate(-center[0], -center[1], -center[2]);
      return g;
    };
    // 크기·방향: 길이 → m, 앞 = -z, 바닥 = 0
    const bb = new THREE.Box3().setFromBufferAttribute(geo.attributes.position);
    const sc = S.len / (S.axis === "x" ? bb.max.z - bb.min.z : bb.max.x - bb.min.x);
    const place = g => { g.scale(sc, sc, sc); g.rotateY(S.rotY); return g; };
    const bodyGeo = place(sub(body)); const yMin = -bb.min.y * sc; bodyGeo.translate(0, yMin, 0); bodyGeo.computeBoundingSphere();
    const wheelGeos = [], wheelAt = [];
    S.wheels.forEach((wh, j) => {
      const g = place(sub(sets[j], wh.c)); g.computeBoundingSphere(); wheelGeos.push(g);
      const p = new THREE.Vector3(wh.c[0] * sc, wh.c[1] * sc + yMin, wh.c[2] * sc).applyAxisAngle(new THREE.Vector3(0, 1, 0), S.rotY);
      wheelAt.push(p);
    });
    const mat = mesh.material.clone();
    mat.roughness = 0.82; mat.metalness = 0; mat.envMapIntensity = 0.6;
    if (mat.map) { mat.map.anisotropy = 4; }
    const steer = kind === "moto" ? splitBar(bodyGeo) : null;
    return { body: bodyGeo, steer, mat, wheelGeos, wheelAt, R: S.wheels.map(w => w.R * sc), front: S.wheels.map(w => !!w.front), tri: { body: body.length / 3, wheels: sets.map(s => s.length / 3) } };
  }
  function load() {
    if (V._p) return V._p;
    V._p = new Promise(res => {
      const L = window.THREE_EXT && window.THREE_EXT.GLTFLoader; if (!L) return res(false);
      const out = {}; let left = 2;
      for (const kind of ["jeep", "moto"]) new L().load(SPEC[kind].file, g => { try { out[kind] = prep(kind, g); } catch (e) { console.warn("veh", kind, e); } if (--left === 0) { T = out; V.ready = !!(out.jeep && out.moto); res(V.ready); } }, undefined, () => { if (--left === 0) { T = out; V.ready = !!(out.jeep && out.moto); res(V.ready); } });
    });
    return V._p;
  }
  // 12/22 1인칭 운전 손: 오토바이 핸들 뭉치(핸들·거울·전조등·앞갈퀴)만 따로 떼어 내 오토바이에서만 꺾이게 그림.
  // 이어진 덩이 중 통째로 조향축 앞(z < -0.19)에 있는 것 = 핸들 뭉치
  const BAR = { z: -0.19, px: 0.01, pz: -0.36, k: 0.34 };   // k = 조향 1 일 때 꺾임(라디안). 앞바퀴와 비슷하게
  V.BAR = BAR;
  function splitBar(geo) {
    const P = geo.attributes.position.array, n = P.length / 3, id = new Int32Array(n), key = new Map(), par = [];
    const find = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
    for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 2500) + "," + Math.round(P[i * 3 + 1] * 2500) + "," + Math.round(P[i * 3 + 2] * 2500); let v = key.get(k); if (v === undefined) { v = par.length; par.push(v); key.set(k, v); } id[i] = v; }
    for (let i = 0; i < n; i += 3) { const a = find(id[i]); par[find(id[i + 1])] = a; par[find(id[i + 2])] = a; }
    const mz = new Float32Array(par.length).fill(-9); for (let i = 0; i < n; i++) { const a = find(id[i]); mz[a] = Math.max(mz[a], P[i * 3 + 2]); }
    const bar = [], rest = []; for (let i = 0; i < n; i++) (mz[find(id[i])] < BAR.z ? bar : rest).push(i);
    const pick = (list, dx, dz) => { const g = new THREE.BufferGeometry(); for (const name in geo.attributes) { const a = geo.attributes[name], s = a.itemSize, out = new Float32Array(list.length * s); for (let i = 0; i < list.length; i++) for (let k = 0; k < s; k++) out[i * s + k] = a.array[list[i] * s + k]; g.setAttribute(name, new THREE.BufferAttribute(out, s)); } g.translate(dx, 0, dz); return g; };
    return bar.length && rest.length ? { bar: pick(bar, -BAR.px, -BAR.pz), rest: pick(rest, 0, 0) } : null;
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
      // 12/14 BK: 1인칭 운전 때 내 지프는 앞유리 틀·거울·철봉(높이 h 위)을 잘라 그림(시야를 안 가리게). 다른 차는 그대로
      const cutMat = t.mat.clone(); cutMat.clippingPlanes = [new THREE.Plane()];
      const cutMesh = new THREE.Mesh(t.steer ? t.steer.rest : t.body, cutMat); cutMesh.matrixAutoUpdate = false; cutMesh.visible = false; cutMesh.frustumCulled = false; root.add(cutMesh);
      let barMesh = null;
      if (t.steer) { barMesh = new THREE.Mesh(t.steer.bar, t.mat); barMesh.matrixAutoUpdate = false; barMesh.visible = false; barMesh.frustumCulled = false; barMesh.castShadow = cutMesh.castShadow = !opt.mobile; root.add(barMesh); }
      kinds[kind] = { t, body, wheels, cutMesh, barMesh };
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
    for (const k in R.kinds) { const K = R.kinds[k]; K.body.count = 0; K.wheels.forEach(m => { m.count = 0; }); K.n = 0; K.cutMesh.visible = false; if (K.barMesh) K.barMesh.visible = false; }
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
        K.cutMesh.material.clippingPlanes[0].set(_p.set(0, -1, 0), V.cut.h).applyMatrix4(_m);   // 차 기준 높이 h 아래만 남김
        if (K.barMesh) { const b = K.barMesh; b.matrix.copy(_m).multiply(_w.makeRotationY(P.steer * BAR.k).setPosition(BAR.px, 0, BAR.pz)); b.matrixWorldNeedsUpdate = true; b.visible = true; }   // 내 오토바이 핸들은 조향대로 꺾임
      } else {
        const n = K.n++;
        K.body.setMatrixAt(n, _m);
        K.body.setColorAt(n, v.alive ? _c.setRGB(1, 1, 1) : _c.setRGB(0.22, 0.2, 0.19));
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
    const unlock = () => { if (AC && AC.state === "suspended") AC.resume().catch(() => {}); };
    addEventListener("pointerdown", unlock); addEventListener("keydown", unlock); addEventListener("touchstart", unlock);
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
  V.clunk = (kind, dist = 0) => { const c = ctx(); if (!c || c.state !== "running" || dist > 40) return; const t = c.currentTime, v = 0.22 / (1 + dist / 5);
    const o = c.createOscillator(), g = c.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(kind === "moto" ? 260 : 150, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.09); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.15);
    const s = noiseSrc(c), f = c.createBiquadFilter(), g2 = c.createGain(); f.type = "bandpass"; f.frequency.value = kind === "moto" ? 1800 : 900; f.Q.value = 2; g2.gain.setValueAtTime(v * 0.9, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.07); s.connect(f); f.connect(g2); g2.connect(c.destination); s.stop(t + 0.1); };
  function stopEngine() { if (AC) silence(AC.currentTime); }
  V.info = () => T && { jeep: T.jeep && T.jeep.tri, moto: T.moto && T.moto.tri, wheelAt: T.jeep && T.jeep.wheelAt.map(p => p.toArray().map(x => +x.toFixed(2))) };
})();
