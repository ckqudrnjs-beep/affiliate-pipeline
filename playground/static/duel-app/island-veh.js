// 에잇섬 탈것 그리기·소리(12/13 BK '1.7배 넓히고 차·오토바이'). 움직임·맞음은 island-sim.js(방장) 이 정하고, 여기선 모양만.
// 모델: models/island/jeep.glb · moto.glb (운영자가 Meshy 로 만든 것, LICENSE.md). 파일은 한 덩어리 → 불러올 때 바퀴 자리 삼각형을 떼어 따로 돌림.
// 그리기 호출을 아끼려고 종류마다 몸통 1 + 바퀴 1~2 개를 InstancedMesh 로(차 14대 = 5번). 200m 밖·부서진 뒤 오래된 것은 안 그림.
(function () {
  "use strict";
  const V = window.ISLE_VEH = { ready: false, load, build, update, clear, engine, stopEngine, partsFor: () => null };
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
    return { body: bodyGeo, mat, wheelGeos, wheelAt, R: S.wheels.map(w => w.R * sc), front: S.wheels.map(w => !!w.front), tri: { body: body.length / 3, wheels: sets.map(s => s.length / 3) } };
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
      const wheels = shapes.map(j => { const w = new THREE.InstancedMesh(t.wheelGeos[j], t.mat, n * per); w.castShadow = false; w.frustumCulled = false; w.count = 0; w.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(w); return w; });
      kinds[kind] = { t, body, wheels };
    }
    scene.add(root);
    R = { root, kinds, st, pose: st.vehicles.map(v => ({ pitch: 0, roll: 0, steer: 0, smokeT: 0 })) };
  }
  function clear(scene) { if (R) { scene.remove(R.root); R.root.traverse(o => { if (o.isInstancedMesh) o.dispose && o.dispose(); }); R = null; } }
  const WHEEL_MAP = { jeep: [0, 0, 0, 0], moto: [0, 1] };   // 바퀴 자리 → 모양 번호
  // 매 그림: 자리·기울기·바퀴 돌림·부서진 색. puff(x,y,z,col,n,size,up) 로 연기
  function update(st, dt, cam, puff, mobile) {
    if (!R || R.st !== st || !st.vehicles) return;
    const S = window.ISLE_SIM, w = st.world, maxD = mobile ? 110 : 170;
    for (const k in R.kinds) { const K = R.kinds[k]; K.body.count = 0; K.wheels.forEach(m => { m.count = 0; }); K.n = 0; }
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
        const tp = onDeck ? 0 : Math.atan2(hF - hB, hd * 2), tr = onDeck ? 0 : Math.atan2(hR - hL, hw * 2) * (v.kind === "moto" ? 0 : 1);
        const k = Math.min(1, dt * 8);
        P.pitch += (Math.max(-0.5, Math.min(0.5, tp)) - P.pitch) * k; P.roll += (Math.max(-0.4, Math.min(0.4, tr)) - P.roll) * k;
        // 오토바이는 꺾을 때 안쪽으로 눕힘
        if (v.kind === "moto") P.roll += (-v.steer * Math.min(1, Math.abs(v.v) / 14) * 0.32 * Math.sign(v.v || 1) - P.roll) * k * 0.5;
        P.steer += (v.steer - P.steer) * Math.min(1, dt * 10);
      }
      // 부서진 차: 검게 + 연기(처음 20초 짙게, 그 뒤 옅게)
      if (!v.alive) {
        P.smokeT -= dt;
        if (P.smokeT <= 0 && d < 160 && puff) { const age = st.time - (v.deadT || 0); P.smokeT = age < 20 ? 0.18 : 0.7; puff(v.x + (Math.random() - 0.5) * 0.8, v.y + 1.0, v.z + (Math.random() - 0.5) * 0.8, age < 6 ? "#3a3a3a" : "#7d7d7d", 1, age < 20 ? 1.4 : 0.9, 1.6); }
      } else if (v.hp < SPEC_HP(v) * 0.35 && d < 120 && puff) {   // 많이 다친 차: 엷은 연기
        P.smokeT -= dt; if (P.smokeT <= 0) { P.smokeT = 0.35; puff(v.x + fx * D.hd * 0.6, v.y + D.bodyH, v.z + fz * D.hd * 0.6, "#8a8a8a", 1, 0.7, 1.2); }
      }
      if (d > maxD) return;
      const n = K.n++;
      _e.set(P.pitch, v.yaw, P.roll, "YXZ"); _q.setFromEuler(_e);
      _m.compose(_p.set(v.x, v.y, v.z), _q, _s);
      K.body.setMatrixAt(n, _m);
      K.body.setColorAt(n, v.alive ? _c.setRGB(1, 1, 1) : _c.setRGB(0.22, 0.2, 0.19));
      // 바퀴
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
      });
    });
    for (const k in R.kinds) {
      const K = R.kinds[k]; K.body.count = K.n; K.body.instanceMatrix.needsUpdate = true; if (K.body.instanceColor) K.body.instanceColor.needsUpdate = true;
      K.wheels.forEach(m => { m.instanceMatrix.needsUpdate = true; });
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
  function voice(c) {
    const o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null;
    o1.type = "sawtooth"; o2.type = "square"; f.type = "lowpass"; f.frequency.value = 420; f.Q.value = 2.5; g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); if (pan) { g.connect(pan); pan.connect(c.destination); } else g.connect(c.destination);
    o1.start(); o2.start();
    return { o1, o2, f, g, pan, rpm: 0 };
  }
  // 내 차(가장 크게) + 가장 가까운 다른 움직이는 차 하나
  function engine(st, me, cam, camYaw, dt) {
    const A = window.FPS_AUDIO; if (A && A.isEnabled && !A.isEnabled()) { stopEngine(); return; }
    if (!st || !st.vehicles) return;
    const mine = me && me.veh >= 0 ? st.vehicles[me.veh] : null;
    let other = null, od = 70;
    for (const v of st.vehicles) { if (v === mine || !v.alive || v.seats[0] < 0) continue; const d = Math.hypot(v.x - cam.x, v.z - cam.z); if (d < od) { od = d; other = v; } }
    if (!mine && !other) { if (voices) for (const vc of voices) vc.g.gain.setTargetAtTime(0, AC.currentTime, 0.1); return; }
    const c = ctx(); if (!c || c.state !== "running") return;
    if (!voices) voices = [voice(c), voice(c)];
    const set = (vc, v, vol, pan) => {
      const t = c.currentTime;
      if (!v) { vc.g.gain.setTargetAtTime(0, t, 0.1); return; }
      const D = window.ISLE_SIM.VEH[v.kind], thr = v.seats[0] >= 0 ? Math.abs(st.fighters[v.seats[0]].input.mz || 0) : 0;
      const sp = Math.abs(v.v) / D.maxV, target = 0.18 + sp * 0.7 + thr * 0.12;
      vc.rpm += (target - vc.rpm) * Math.min(1, dt * 4);
      const base = v.kind === "moto" ? 68 : 42;
      vc.o1.frequency.setTargetAtTime(base * (1 + vc.rpm * 2.2), t, 0.05);
      vc.o2.frequency.setTargetAtTime(base * 0.5 * (1 + vc.rpm * 2.2), t, 0.05);
      vc.f.frequency.setTargetAtTime(260 + vc.rpm * 900, t, 0.05);
      vc.g.gain.setTargetAtTime(vol * (0.5 + vc.rpm * 0.6), t, 0.08);
      if (vc.pan) vc.pan.pan.setTargetAtTime(pan, t, 0.1);
    };
    set(voices[0], mine, 0.05, 0);
    if (other) { const a = Math.atan2(-(other.x - cam.x), -(other.z - cam.z)) - camYaw; set(voices[1], other, 0.045 * Math.max(0, 1 - od / 70), -Math.sin(a) * 0.8); } else set(voices[1], null);
  }
  function stopEngine() { if (voices && AC) for (const vc of voices) vc.g.gain.setTargetAtTime(0, AC.currentTime, 0.05); }
  V.info = () => T && { jeep: T.jeep && T.jeep.tri, moto: T.moto && T.moto.tri, wheelAt: T.jeep && T.jeep.wheelAt.map(p => p.toArray().map(x => +x.toFixed(2))) };
})();
