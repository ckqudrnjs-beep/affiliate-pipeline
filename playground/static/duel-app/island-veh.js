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
      const wheels = shapes.map(j => { const w = new THREE.InstancedMesh(t.wheelGeos[j], t.mat, n * per); w.castShadow = false; w.frustumCulled = false; w.count = 0; w.instanceMatrix.setUsage(THREE.DynamicDrawUsage); w.setColorAt(0, _c.set(1, 1, 1)); root.add(w); return w; });   // 바퀴도 색(부서지면 몸통처럼 검게)
      // 12/14 BK: 1인칭 운전 때 내 지프는 앞유리 틀·거울·철봉(높이 h 위)을 잘라 그림(시야를 안 가리게). 다른 차는 그대로
      const cutMat = t.mat.clone(); cutMat.clippingPlanes = [new THREE.Plane()];
      const cutMesh = new THREE.Mesh(t.body, cutMat); cutMesh.matrixAutoUpdate = false; cutMesh.visible = false; cutMesh.frustumCulled = false; root.add(cutMesh);
      kinds[kind] = { t, body, wheels, cutMesh };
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
    for (const k in R.kinds) { const K = R.kinds[k]; K.body.count = 0; K.wheels.forEach(m => { m.count = 0; }); K.n = 0; K.cutMesh.visible = false; }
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
      _e.set(P.pitch, v.yaw, P.roll, "YXZ"); _q.setFromEuler(_e);
      _m.compose(_p.set(v.x, v.y, v.z), _q, _s);
      if (V.cut && V.cut.id === v.id && v.alive) {
        K.cutMesh.matrix.copy(_m); K.cutMesh.matrixWorldNeedsUpdate = true; K.cutMesh.visible = true;
        K.cutMesh.material.clippingPlanes[0].set(_p.set(0, -1, 0), V.cut.h).applyMatrix4(_m);   // 차 기준 높이 h 아래만 남김
      } else {
        const n = K.n++;
        K.body.setMatrixAt(n, _m);
        K.body.setColorAt(n, v.alive ? _c.setRGB(1, 1, 1) : _c.setRGB(0.22, 0.2, 0.19));
      }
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
      const braking = inp && ((inp.mz || 0) * -Math.sign(v.v || 0) < -0.3 || inp.jump) && Math.abs(v.v) > 5;
      if (thr > 0.5 && vc.thr0 <= 0.5) vc.blip = 1; vc.thr0 = thr; vc.blip = Math.max(0, vc.blip - dt * 3);
      let pitch, fire, cut, g;
      if (v.kind === "jeep") {
        // 4단: 단 안에서 회전수가 올라가다 다음 단에서 뚝 떨어짐(가속 중 단 바뀜 = 0.15초 힘 빠짐)
        const gear = Math.min(3, Math.floor(sp * 4.2)), inG = Math.min(1, sp * 4.2 - gear);
        if (gear > vc.gear && thr > 0.3) vc.dip = 0.16; vc.gear = gear; vc.dip = Math.max(0, vc.dip - dt);
        const target = sp < 0.03 ? 0.05 + thr * 0.25 : 0.25 + inG * 0.6 + gear * 0.06 + thr * 0.08;
        vc.rpm += (target - vc.rpm) * Math.min(1, dt * (vc.dip > 0 ? 9 : 4));
        pitch = 34 * (1 + vc.rpm * 1.9); fire = pitch * 0.5; cut = 220 + vc.rpm * 700 + thr * 150;
        g = vol * (0.65 + vc.rpm * 0.45 + thr * 0.15) * (vc.dip > 0 ? 0.55 : 1);
        vc.lfoG.gain.setTargetAtTime(0.32 - vc.rpm * 0.15, t, 0.05);
      } else {
        const target = sp < 0.03 ? 0.04 + thr * 0.35 : 0.2 + sp * 0.8 + thr * 0.12;
        vc.rpm += (target - vc.rpm) * Math.min(1, dt * 6);
        const r = Math.min(1.3, vc.rpm + vc.blip * 0.35);
        pitch = 70 * (1 + r * 2.8); fire = 9 + r * 50; cut = 600 + r * 2600;
        g = vol * (0.55 + r * 0.5);
        vc.lfoG.gain.setTargetAtTime(r < 0.3 ? 0.5 : 0.5 - (r - 0.3) * 0.35, t, 0.05);   // 공회전은 또렷이 툭툭, 높으면 이어짐
      }
      for (const o of vc.osc) o.frequency.setTargetAtTime(pitch * o.k, t, 0.04);
      vc.lfo.frequency.setTargetAtTime(fire, t, 0.04);
      vc.f.frequency.setTargetAtTime(cut, t, 0.05);
      vc.out.gain.setTargetAtTime(g, t, 0.08);
      vc.tg.gain.setTargetAtTime(Math.min(1, sp * 1.3) * 0.9 * (v.kind === "moto" ? 0.6 : 1), t, 0.1); vc.tf.frequency.setTargetAtTime(400 + sp * 900, t, 0.1);
      vc.sg.gain.setTargetAtTime(braking ? Math.min(1, Math.abs(v.v) / 14) * 0.8 : 0, t, 0.05);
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
