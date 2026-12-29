/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// Steam-Grade PBR Arena Textures, Procedural IBL Environment Map,
// 8 Detailed 3D Weapons with 1st-Person Tactical Forearms, & 3 Sculpted 3D Operator Skins
window.GAME_ASSETS = (() => {
  // Shared Low-Poly Compressed Geometries & Micro-Texture Cache (Zero runtime GC lag)
  const GEO_CACHE = {};
  function getGeo(key, factory) {
    if (!GEO_CACHE[key]) GEO_CACHE[key] = factory();
    return GEO_CACHE[key];
  }

  // Smooth Rounded-Bevel Box Geometry Helper (eliminates harsh blocky edges, cached in GEO_CACHE)
  function createSmoothBox(w, h, d, r = 0.012, segs = 3) {
    const rad = Math.min(r, w * 0.22, h * 0.22, d * 0.22);
    const iw = Math.max(0.004, w - rad * 2);
    const ih = Math.max(0.004, h - rad * 2);
    const id = Math.max(0.004, d - rad * 2);
    const key = `sbox_${Math.round(w * 1000)}_${Math.round(h * 1000)}_${Math.round(d * 1000)}_${Math.round(rad * 1000)}_${segs}`;
    return getGeo(key, () => {
      const shape = new THREE.Shape();
      const hw = iw * 0.5;
      const hh = ih * 0.5;
      shape.moveTo(-hw, -hh);
      shape.lineTo(hw, -hh);
      shape.lineTo(hw, hh);
      shape.lineTo(-hw, hh);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: id,
        bevelEnabled: true,
        bevelThickness: rad,
        bevelSize: rad,
        bevelSegments: segs,
        curveSegments: segs
      });
      geo.center();
      geo.computeVertexNormals();
      return geo;
    });
  }

  let MICRO_MAPS = null;
  function getMicroMaps() {
    if (MICRO_MAPS) return MICRO_MAPS;
    const brushedMetal = makeCanvasTex(128, (ctx, s) => {
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y++) {
        const v = 112 + Math.floor(((Math.sin(y * 1.7) + Math.cos(y * 4.3)) * 0.5 + 1) * 18);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, y, s, 1);
      }
      for (let i = 0; i < 180; i++) {
        const x = (i * 53) % s;
        const y = (i * 29) % s;
        const w = 14 + (i % 24);
        const v = i % 2 === 0 ? 155 : 95;
        ctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
        ctx.fillRect(x, y, w, 1);
      }
    }, 2, true);

    const carbonWeave = makeCanvasTex(64, (ctx, s) => {
      ctx.fillStyle = "#5a5a5a";
      ctx.fillRect(0, 0, s, s);
      const step = 8;
      for (let y = 0; y < s; y += step) {
        for (let x = 0; x < s; x += step) {
          const even = ((x + y) / step) % 2 === 0;
          ctx.fillStyle = even ? "#a8a8a8" : "#3a3a3a";
          ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
        }
      }
    }, 4, true);

    MICRO_MAPS = { brushedMetal, carbonWeave };
    return MICRO_MAPS;
  }

  function makeCanvasTex(size, drawFn, repeat = 1, isData = false) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = isData ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = 2;
    return tex;
  }

  // Lightweight Equirectangular Sky + Rim Lights -> PMREM Environment Map
  function createEnvironmentMap(renderer) {
    if (!renderer || typeof THREE.PMREMGenerator !== "function") return null;

    const w = 256;
    const h = 128;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");

    // 1. Sky Dome & Arena Ground Bounce Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0.0, "#0369a1");   // Crisp deep zenith
    skyGrad.addColorStop(0.24, "#38bdf8");  // Upper atmospheric sky
    skyGrad.addColorStop(0.45, "#bae6fd");  // Bright horizon scatter
    skyGrad.addColorStop(0.495, "#f8fafc"); // Horizon bloom seam
    skyGrad.addColorStop(0.515, "#64748b"); // Arena perimeter bounce
    skyGrad.addColorStop(0.70, "#334155");  // Mid ground bounce
    skyGrad.addColorStop(1.0, "#0f172a");   // Nadir dark steel
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Distant Tactical Arena Skyline & Gantry Silhouettes along Horizon
    const horizonY = Math.floor(h * 0.5);
    ctx.fillStyle = "rgba(15, 23, 42, 0.34)";
    for (let x = 0; x < w; x += 32) {
      const bh = 10 + ((Math.sin(x * 0.07) * 0.5 + 0.5) * 26);
      ctx.fillRect(x, horizonY - bh, 26, bh);
    }

    // 3. Key Solar Disc & Specular Halo (matches directional sun angle)
    const sunX = w * 0.28;
    const sunY = h * 0.20;
    const sunHalo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
    sunHalo.addColorStop(0.0, "rgba(255, 255, 255, 1.0)");
    sunHalo.addColorStop(0.14, "rgba(254, 249, 195, 0.92)");
    sunHalo.addColorStop(0.42, "rgba(186, 230, 253, 0.35)");
    sunHalo.addColorStop(1.0, "rgba(186, 230, 253, 0.0)");
    ctx.fillStyle = sunHalo;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);

    // 4. Arena Stadium Softbox / Floodlight Panels for Crisp Weapon & Armor Rim Reflections
    const lights = [
      { x: w * 0.72, y: h * 0.24, rw: 120, rh: 24, col: "rgba(56, 189, 248, 0.92)" },  // Cool cyan floodlight
      { x: w * 0.86, y: h * 0.36, rw: 96, rh: 14, col: "rgba(251, 113, 133, 0.78)" },  // Warm coral accent strip
      { x: w * 0.12, y: h * 0.36, rw: 110, rh: 14, col: "rgba(224, 242, 254, 0.85)" }, // Fill softbox
      { x: w * 0.50, y: h * 0.14, rw: 180, rh: 18, col: "rgba(255, 255, 255, 0.88)" }  // Overhead gantry strip
    ];
    for (const lt of lights) {
      const g = ctx.createRadialGradient(lt.x, lt.y, 4, lt.x, lt.y, lt.rw * 0.85);
      g.addColorStop(0, lt.col);
      g.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(lt.x - lt.rw, lt.y - lt.rh * 2, lt.rw * 2, lt.rh * 4);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(lt.x - lt.rw * 0.35, lt.y - lt.rh * 0.25, lt.rw * 0.7, lt.rh * 0.5);
    }

    // 5. Subtle Lower Hemisphere Grid Bounce Lines
    ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
    ctx.lineWidth = 2;
    for (let y = horizonY + 18; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const equiTex = new THREE.CanvasTexture(c);
    equiTex.mapping = THREE.EquirectangularReflectionMapping;
    equiTex.colorSpace = THREE.SRGBColorSpace;
    equiTex.needsUpdate = true;

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromEquirectangular(equiTex);

    equiTex.dispose();
    pmrem.dispose();
    return envRT.texture;
  }

  function createTextures() {
    // 5락실 12/6 화면 퀄리티: 무늬 없는 흰 판 → 공상과학 패널(이음새·볼트·때·얼룩). 밝은 색 바탕이라 맵 색이 곱해짐.
    let sd = 11;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    function grime(ctx, s, n, a) {
      for (let k = 0; k < n; k++) {
        const x = rnd() * s, y = rnd() * s, r = 6 + rnd() * 40;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(30,34,48,${a * rnd()})`); g.addColorStop(1, "rgba(30,34,48,0)");
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      const img = ctx.getImageData(0, 0, s, s), d = img.data;
      for (let q = 0; q < d.length; q += 4) { const v = (rnd() - 0.5) * 14; d[q] += v; d[q + 1] += v; d[q + 2] += v; }
      ctx.putImageData(img, 0, 0);
    }
    function bolt(ctx, x, y) { ctx.fillStyle = "rgba(60,66,84,0.55)"; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(x - 1.5, y - 2, 2, 1); }
    const floor = makeCanvasTex(512, (ctx, s) => {
      ctx.fillStyle = "#e9edf3"; ctx.fillRect(0, 0, s, s);
      // 큰 판 2x2, 가운데 판은 살짝 다른 톤
      for (const [x, y, t] of [[0, 0, "#e3e8ef"], [s / 2, 0, "#eef1f6"], [0, s / 2, "#edf0f5"], [s / 2, s / 2, "#e1e6ee"]]) { ctx.fillStyle = t; ctx.fillRect(x + 3, y + 3, s / 2 - 6, s / 2 - 6); }
      ctx.strokeStyle = "rgba(40,48,66,0.55)"; ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, s - 4, s - 4);
      ctx.beginPath(); ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s); ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(s / 2 + 4, 4); ctx.lineTo(s / 2 + 4, s / 2 - 4); ctx.moveTo(4, s / 2 + 4); ctx.lineTo(s / 2 - 4, s / 2 + 4); ctx.stroke();
      // 미끄럼 방지 홈(한 판)
      ctx.fillStyle = "rgba(60,70,92,0.16)";
      for (let y = s / 2 + 24; y < s - 20; y += 14) ctx.fillRect(s / 2 + 20, y, s / 2 - 40, 4);
      for (const [x, y] of [[14, 14], [s / 2 - 14, 14], [14, s / 2 - 14], [s / 2 - 14, s / 2 - 14], [s / 2 + 14, 14], [s - 14, 14], [s / 2 + 14, s / 2 - 14], [s - 14, s / 2 - 14], [14, s / 2 + 14], [s / 2 - 14, s - 14], [s - 14, s - 14]]) bolt(ctx, x, y);
      grime(ctx, s, 60, 0.18);
    }, 13, false);

    const metal = makeCanvasTex(256, (ctx, s) => {
      ctx.fillStyle = "#d3d9e2"; ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = "rgba(40,48,66,0.5)"; ctx.lineWidth = 3; ctx.strokeRect(2, 2, s - 4, s - 4);
      ctx.strokeRect(18, 18, s - 36, s - 36);
      ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(20, 20, s - 40, 3);
      // 통풍구
      ctx.fillStyle = "rgba(30,36,52,0.45)";
      for (let y = s * 0.62; y < s * 0.82; y += 9) ctx.fillRect(s * 0.3, y, s * 0.4, 4);
      for (const [x, y] of [[10, 10], [s - 10, 10], [10, s - 10], [s - 10, s - 10]]) bolt(ctx, x, y);
      grime(ctx, s, 26, 0.2);
    }, 1, false);

    const concrete = makeCanvasTex(512, (ctx, s) => {
      ctx.fillStyle = "#dfe4ec"; ctx.fillRect(0, 0, s, s);
      // 세로 판 4장 + 아래쪽 때
      for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? "#e6eaf1" : "#d9dfe8"; ctx.fillRect(k * s / 4 + 3, 0, s / 4 - 6, s); }
      ctx.fillStyle = "rgba(40,48,66,0.55)";
      for (let k = 0; k <= 4; k++) ctx.fillRect(k * s / 4 - 2, 0, 4, s);
      ctx.fillRect(0, s * 0.32, s, 4); ctx.fillRect(0, s * 0.78, s, 3);
      // 경고 줄무늬 띠
      ctx.save(); ctx.beginPath(); ctx.rect(0, s * 0.86, s, s * 0.07); ctx.clip();
      ctx.fillStyle = "#2a2f3c"; ctx.fillRect(0, s * 0.86, s, s * 0.07);
      ctx.fillStyle = "#f5c542";
      for (let x = -s; x < s * 2; x += 36) { ctx.beginPath(); ctx.moveTo(x, s * 0.93); ctx.lineTo(x + 18, s * 0.93); ctx.lineTo(x + 18 + 36, s * 0.86); ctx.lineTo(x + 36, s * 0.86); ctx.fill(); }
      ctx.restore();
      const g = ctx.createLinearGradient(0, s * 0.6, 0, s); g.addColorStop(0, "rgba(30,34,48,0)"); g.addColorStop(1, "rgba(30,34,48,0.35)");
      ctx.fillStyle = g; ctx.fillRect(0, s * 0.6, s, s * 0.4);
      for (let k = 0; k < 4; k++) for (const y of [s * 0.05, s * 0.29, s * 0.36, s * 0.74]) { bolt(ctx, k * s / 4 + 14, y); bolt(ctx, (k + 1) * s / 4 - 14, y); }
      grime(ctx, s, 70, 0.22);
    }, 4, false);

    // 4. Clean Tactical Ramp Surface
    const hazard = makeCanvasTex(256, (ctx, s) => {
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = "#facc15";
      for (let y = 16; y < s; y += 64) {
        ctx.fillRect(18, y, s - 36, 10);
      }
      ctx.fillStyle = "#475569";
      ctx.fillRect(0, 0, 10, s);
      ctx.fillRect(s - 10, 0, 10, s);
    }, 2, false);

    return {
      floor,
      floorBump: null,
      floorRoughness: null,
      metal,
      metalBump: null,
      metalRoughness: null,
      concrete,
      concreteBump: null,
      concreteRoughness: null,
      hazard,
      hazardBump: null
    };
  }

  // Reusable 1st-Person Tactical Forearm + Armored Gloved Hand Helper
  function addTacticalArm(group, handPos, elbowPos, mats, opts = {}) {
    const isLeft = !!opts.isLeft;
    const scale = opts.scale || 1.0;
    const fingerSpread = opts.fingerSpread || 1.0;
    const hideFingers = !!opts.hideFingers;

    const dir = new THREE.Vector3().subVectors(handPos, elbowPos);
    const len = Math.max(0.14, dir.length());
    const forward = dir.clone().normalize();
    const upHint = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(upHint, forward);
    if (right.lengthSq() < 1e-5) right.set(1, 0, 0);
    right.normalize();
    const up = new THREE.Vector3().crossVectors(forward, right).normalize();

    const basis = new THREE.Matrix4().makeBasis(right, up, forward);
    const armRoot = new THREE.Group();
    armRoot.position.copy(elbowPos);
    armRoot.quaternion.setFromRotationMatrix(basis);

    // Tapered Ballistic Sleeve Forearm (elbow z=0 -> wrist z=len-0.05)
    const sleeveLen = Math.max(0.10, len - 0.045);
    const sleeve = new THREE.Mesh(
      getGeo(`arm_slv_${Math.round(sleeveLen * 100)}_${scale}`, () => {
        const g = new THREE.CylinderGeometry(0.036 * scale, 0.046 * scale, sleeveLen, 12);
        g.rotateX(Math.PI / 2);
        return g;
      }),
      mats.sleeveMat
    );
    sleeve.position.set(0, 0, sleeveLen * 0.5);
    armRoot.add(sleeve);

    // Armored Carbon Forearm Bracer Plate (top/outer shell)
    const bracerLen = sleeveLen * 0.68;
    const bracer = new THREE.Mesh(
      getGeo(`arm_brc_${Math.round(bracerLen * 100)}_${scale}`, () =>
        new THREE.BoxGeometry(0.058 * scale, 0.022 * scale, bracerLen)
      ),
      mats.bracerMat
    );
    bracer.position.set(isLeft ? -0.008 * scale : 0.008 * scale, 0.026 * scale, sleeveLen * 0.56);
    armRoot.add(bracer);

    // Tactical Wrist Cuff + Team/Weapon Accent LED Strip
    const cuff = new THREE.Mesh(
      getGeo(`arm_cuff_${scale}`, () => {
        const g = new THREE.CylinderGeometry(0.039 * scale, 0.041 * scale, 0.036 * scale, 12);
        g.rotateX(Math.PI / 2);
        return g;
      }),
      mats.gloveMat
    );
    cuff.position.set(0, 0, sleeveLen - 0.01);
    const wristLed = new THREE.Mesh(
      getGeo(`arm_led_${scale}`, () => new THREE.BoxGeometry(0.034 * scale, 0.006 * scale, 0.014 * scale)),
      mats.glowMat
    );
    wristLed.position.set(0, 0.037 * scale, sleeveLen - 0.012);
    armRoot.add(cuff, wristLed);

    // Gloved Hand & Knuckle Armor at z = len
    const handGroup = new THREE.Group();
    handGroup.position.set(0, 0, len);

    const palm = new THREE.Mesh(
      getGeo(`arm_palm_${scale}`, () => new THREE.BoxGeometry(0.056 * scale, 0.044 * scale, 0.072 * scale)),
      mats.gloveMat
    );
    palm.position.set(0, 0.0, -0.012 * scale);

    const knuckleGuard = new THREE.Mesh(
      getGeo(`arm_knk_${scale}`, () => new THREE.BoxGeometry(0.058 * scale, 0.016 * scale, 0.036 * scale)),
      mats.bracerMat
    );
    knuckleGuard.position.set(0, 0.022 * scale, 0.006 * scale);

    const thumb = new THREE.Mesh(
      getGeo(`arm_thb_${scale}`, () => new THREE.CapsuleGeometry(0.011 * scale, 0.028 * scale, 4, 8)),
      mats.gloveMat
    );
    thumb.position.set(isLeft ? 0.030 * scale : -0.030 * scale, 0.012 * scale, 0.008 * scale);
    thumb.rotation.x = Math.PI * 0.38;
    thumb.rotation.z = isLeft ? -0.42 : 0.42;

    handGroup.add(palm, knuckleGuard, thumb);

    if (!hideFingers) {
      const fGeo = getGeo(`arm_fng_${scale}`, () => new THREE.CapsuleGeometry(0.009 * scale, 0.028 * scale, 4, 6));
      for (let i = 0; i < 4; i++) {
        const finger = new THREE.Mesh(fGeo, mats.gloveMat);
        const offsetX = (-0.020 + i * 0.0135) * scale * fingerSpread;
        finger.position.set(offsetX, -0.014 * scale, 0.026 * scale);
        finger.rotation.x = Math.PI * 0.56;
        handGroup.add(finger);
      }
    }

    armRoot.add(handGroup);
    group.add(armRoot);
    return armRoot;
  }

  function createWeaponModel(weaponId, accentHex) {
    const g = new THREE.Group();
    const micro = getMicroMaps();

    const darkMetal = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.82,
      roughness: 0.24,
      bumpMap: micro.brushedMetal,
      bumpScale: 0.004
    });
    const gunMetal = new THREE.MeshStandardMaterial({   // 12/6: 밝은 은색이 하얗게 떠서 짙은 총기 금속으로
      color: 0x2f3747,
      metalness: 0.78,
      roughness: 0.34,
      bumpMap: micro.brushedMetal,
      bumpScale: 0.005
    });
    const chromeMetal = new THREE.MeshStandardMaterial({
      color: 0x7c879a,
      metalness: 0.9,
      roughness: 0.18
    });
    const gripMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.16,
      roughness: 0.68,
      bumpMap: micro.carbonWeave,
      bumpScale: 0.006
    });
    // 12/6 BK '유치한 느낌이 들지 않게': 형광 줄무늬 → 무기 색을 짙은 회색에 섞은 도장(빛 거의 없음)
    const mutedAccent = new THREE.Color(0x2b3038).lerp(new THREE.Color(accentHex), 0.16);
    const glowMat = new THREE.MeshStandardMaterial({
      color: mutedAccent,
      roughness: 0.55,
      metalness: 0.35
    });
    // 조준기 점·가늠쇠: 실제처럼 작은 붉은 점만 은은히
    const sightMat = new THREE.MeshStandardMaterial({ color: 0xb8342a, emissive: 0xb8342a, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.1 });
    // 조준경 렌즈: 짙은 코팅 유리
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x14202c, emissive: 0x0a1622, emissiveIntensity: 0.3, roughness: 0.06, metalness: 0.9 });
    // 놋쇠·강철 마감
    const brassMat = new THREE.MeshStandardMaterial({ color: 0x6e5c3e, metalness: 0.8, roughness: 0.38 });
    const steelEdgeMat = new THREE.MeshStandardMaterial({ color: 0xaab2bb, metalness: 0.95, roughness: 0.14 });

    // Shared 1st-Person Operator Arm & Glove Materials
    const armMats = {
      sleeveMat: new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.74,
        metalness: 0.15,
        bumpMap: micro.carbonWeave,
        bumpScale: 0.004
      }),
      bracerMat: new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.68,
        roughness: 0.26,
        bumpMap: micro.brushedMetal,
        bumpScale: 0.004
      }),
      gloveMat: gripMat,
      glowMat: gripMat   // 손목 LED 없앰(장갑과 같은 천)
    };

    if (weaponId === "katana" || weaponId === "blade") {
      // Unified Katana Assembly (Handle, Tsuba, Habaki & Curved ExtrudeGeometry Blade aligned on one axis!)
      const katanaRoot = new THREE.Group();
      katanaRoot.rotation.x = 0.52; // Crisp forward-angled tactical hold

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.24, 12), gripMat);
      handle.position.set(0, -0.12, 0);

      const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.017, 0.025, 12), gunMetal);
      pommel.position.set(0, -0.245, 0);

      const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 16), gunMetal);
      tsuba.position.set(0, 0.006, 0);

      const tsubaRim = new THREE.Mesh(new THREE.TorusGeometry(0.051, 0.004, 6, 16), brassMat);
      tsubaRim.rotation.x = Math.PI / 2;
      tsubaRim.position.set(0, 0.006, 0);

      const habaki = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.036, 0.036), gunMetal);
      habaki.position.set(0, 0.028, 0);

      // Curved Japanese Katana Blade Profile via ExtrudeGeometry
      const bShape = new THREE.Shape();
      bShape.moveTo(0, 0.03);
      bShape.lineTo(0.032, 0.03);
      bShape.quadraticCurveTo(0.044, 0.36, 0.016, 0.68);
      bShape.lineTo(-0.008, 0.72); // Sharp kissaki tip
      bShape.quadraticCurveTo(0.016, 0.36, 0, 0.03);
      const bGeo = new THREE.ExtrudeGeometry(bShape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 });
      bGeo.rotateY(Math.PI / 2);
      bGeo.translate(-0.004, 0, 0.016);
      const blade = new THREE.Mesh(bGeo, chromeMetal);

      const edgeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.64, 0.006), steelEdgeMat);
      edgeStrip.position.set(0, 0.36, -0.014);
      edgeStrip.rotation.x = 0.025;

      katanaRoot.add(handle, pommel, tsuba, tsubaRim, habaki, blade, edgeStrip);
      g.add(katanaRoot);

      // Right gloved grip & tactical forearm holding the tsuka cleanly
      addTacticalArm(
        g,
        new THREE.Vector3(0.006, -0.03, 0.04),
        new THREE.Vector3(0.155, -0.215, 0.42),
        armMats,
        { isLeft: false, scale: 1.0 }
      );

      return { group: g, muzzlePos: new THREE.Vector3(0, 0.25, -0.45) };
    }

    if (weaponId === "fist") {
      const gauntlet = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.14, 8, 16), darkMetal);
      gauntlet.rotation.x = Math.PI / 2;

      const cuffArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.070, 0.07, 12), gunMetal);
      cuffArmor.rotation.x = Math.PI / 2;
      cuffArmor.position.set(0, 0.0, 0.08);

      const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.076, 0.056), gunMetal);
      knuckle.position.set(0, 0.01, -0.115);

      const knuckleGlow = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.014, 0.018), glowMat);
      knuckleGlow.position.set(0, 0.036, -0.138);

      const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.007, 8, 18), gunMetal);
      coreRing.rotation.x = Math.PI / 2;
      coreRing.position.set(0, 0.068, -0.045);

      const core = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), lensMat);
      core.position.set(0, 0.042, -0.045);

      // Piston struts along the side of the gauntlet
      for (const sx of [-0.068, 0.068]) {
        const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 8), chromeMetal);
        piston.rotation.x = Math.PI / 2;
        piston.position.set(sx, 0.015, -0.02);
        g.add(piston);
      }

      g.add(gauntlet, cuffArmor, knuckle, knuckleGlow, coreRing, core);

      // Armored forearm extending behind the power gauntlet
      addTacticalArm(
        g,
        new THREE.Vector3(0.005, -0.008, 0.105),
        new THREE.Vector3(0.14, -0.20, 0.46),
        armMats,
        { isLeft: false, scale: 1.06, hideFingers: true }
      );

      return { group: g, muzzlePos: new THREE.Vector3(0, 0, -0.2) };
    }

    if (weaponId === "bow") {
      // Recurve bow: 짙은 호두나무 + 실제 활시위 색 (12/6 주황·형광 → 차분하게)
      const bowWood = new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: 0.62, metalness: 0.05 });
      const bowCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.38, 0.14),
        new THREE.Vector3(0, -0.26, 0.045),
        new THREE.Vector3(0, -0.11, -0.02),
        new THREE.Vector3(0, 0.0, -0.03),
        new THREE.Vector3(0, 0.11, -0.02),
        new THREE.Vector3(0, 0.26, 0.045),
        new THREE.Vector3(0, 0.38, 0.14)
      ]);
      const bowLimb = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 28, 0.014, 8, false), bowWood);

      // Center grip wrap + silver limb tips
      const gripWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.14, 10), gripMat);
      gripWrap.position.set(0, 0, -0.028);

      const tipTop = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.045, 8), chromeMetal);
      tipTop.position.set(0, 0.395, 0.155);
      tipTop.rotation.x = 0.72;
      const tipBot = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.045, 8), chromeMetal);
      tipBot.position.set(0, -0.395, 0.155);
      tipBot.rotation.x = Math.PI - 0.72;

      const stringMat = new THREE.MeshStandardMaterial({ color: 0x8a857a, roughness: 0.8, metalness: 0 });
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.76, 6), stringMat);
      string.position.set(0, 0, 0.14);

      const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.56, 8), bowWood);
      arrow.rotation.x = Math.PI / 2;
      arrow.position.set(0, 0.018, -0.14);

      const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.052, 4), chromeMetal);
      arrowHead.rotation.x = -Math.PI / 2;
      arrowHead.position.set(0, 0.018, -0.44);

      const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.004, 0.06), stringMat);
      fletch.position.set(0, 0.018, 0.10);

      g.add(bowLimb, gripWrap, tipTop, tipBot, string, arrow, arrowHead, fletch);

      // Left bow-hand & forearm holding the riser
      addTacticalArm(
        g,
        new THREE.Vector3(-0.008, -0.025, -0.02),
        new THREE.Vector3(-0.24, -0.24, 0.40),
        armMats,
        { isLeft: true, scale: 0.98 }
      );
      // Right draw-hand & forearm at the string nock
      addTacticalArm(
        g,
        new THREE.Vector3(0.032, 0.012, 0.135),
        new THREE.Vector3(0.24, -0.19, 0.48),
        armMats,
        { isLeft: false, scale: 0.98 }
      );

      return { group: g, muzzlePos: new THREE.Vector3(0, 0.02, -0.44) };
    }

    if (weaponId === "icegun") {
      // Sculpted Cryo-Crystal Ice Gun (jagged translucent ice shards + frost core)
      const iceCrystalMat = new THREE.MeshStandardMaterial({
        color: 0x9db8c6,
        emissive: 0x0e2f40,
        emissiveIntensity: 0.14,
        transparent: true,
        opacity: 0.66,
        roughness: 0.08,
        metalness: 0.18,
        flatShading: false
      });
      const frostBodyMat = new THREE.MeshStandardMaterial({ color: 0x353d48, roughness: 0.5, metalness: 0.35 });

      // Sleek frost-white cryo chassis & grip
      const chassis = new THREE.Mesh(createSmoothBox(0.074, 0.078, 0.38, 0.014, 3), frostBodyMat);
      chassis.position.set(0, 0.0, -0.04);
      const grip = new THREE.Mesh(createSmoothBox(0.046, 0.125, 0.060, 0.010, 3), darkMetal);
      grip.position.set(0, -0.088, 0.085);
      grip.rotation.x = 0.26;

      // Glowing frozen energy core inside translucent crystal chamber
      const coreRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 16), glowMat);
      coreRod.rotation.x = Math.PI / 2;
      coreRod.position.set(0, 0.042, -0.04);

      // Smooth Translucent Ice Crystal Shards crowning the top, sides, and muzzle
      const mainCrystal = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.34, 14), iceCrystalMat);
      mainCrystal.rotation.x = -Math.PI / 2;
      mainCrystal.position.set(0, 0.052, -0.22);

      const shardTop1 = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.13, 12), iceCrystalMat);
      shardTop1.position.set(0, 0.095, -0.02);
      shardTop1.rotation.x = -0.38;

      const shardTop2 = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.11, 12), iceCrystalMat);
      shardTop2.position.set(0, 0.088, -0.14);
      shardTop2.rotation.x = -0.52;

      const shardL = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.18, 12), iceCrystalMat);
      shardL.rotation.x = -Math.PI / 2;
      shardL.rotation.z = 0.22;
      shardL.position.set(-0.045, 0.022, -0.19);

      const shardR = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.18, 12), iceCrystalMat);
      shardR.rotation.x = -Math.PI / 2;
      shardR.rotation.z = -0.22;
      shardR.position.set(0.045, 0.022, -0.19);

      const frostStock = new THREE.Mesh(createSmoothBox(0.044, 0.095, 0.16, 0.012, 3), frostBodyMat);
      frostStock.position.set(0, -0.012, 0.22);

      g.add(chassis, grip, coreRod, mainCrystal, shardTop1, shardTop2, shardL, shardR, frostStock);

      addTacticalArm(
        g,
        new THREE.Vector3(0.006, -0.088, 0.095),
        new THREE.Vector3(0.155, -0.245, 0.48),
        armMats,
        { isLeft: false, scale: 0.96 }
      );
      addTacticalArm(
        g,
        new THREE.Vector3(-0.008, -0.040, -0.16),
        new THREE.Vector3(-0.245, -0.255, 0.30),
        armMats,
        { isLeft: true, scale: 0.96 }
      );

      return { group: g, muzzlePos: new THREE.Vector3(0, 0.052, -0.40) };
    }

    if (weaponId === "frag") {
      // Realistic LatheGeometry Tactical M67 Fragmentation Grenade (curved body + fuse + spoon + pull pin)
      const pts = [
        new THREE.Vector2(0.0, -0.085),
        new THREE.Vector2(0.042, -0.078),
        new THREE.Vector2(0.068, -0.045),
        new THREE.Vector2(0.076, 0.0),
        new THREE.Vector2(0.068, 0.048),
        new THREE.Vector2(0.042, 0.075),
        new THREE.Vector2(0.024, 0.085),
        new THREE.Vector2(0.024, 0.112),
        new THREE.Vector2(0.0, 0.112)
      ];
      // 12/6 BK '수류탄 중앙부 색상이 너무 비비드': 실제 세열 수류탄처럼 무광 올리브 도장 + 이음매는 어두운 금속
      const oliveMat = new THREE.MeshStandardMaterial({ color: 0x48503a, metalness: 0.12, roughness: 0.78, bumpMap: micro.brushedMetal, bumpScale: 0.003 });
      const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), oliveMat);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.025, 22), gunMetal);
      collar.position.set(0, 0.095, 0);
      const spoonMat = new THREE.MeshStandardMaterial({ color: 0x5d636b, metalness: 0.6, roughness: 0.5 });
      const spoon = new THREE.Mesh(createSmoothBox(0.015, 0.105, 0.024, 0.004, 2), spoonMat);
      spoon.position.set(0.044, 0.048, 0);
      spoon.rotation.z = -0.28;
      const pinRing = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0032, 12, 24), spoonMat);
      pinRing.position.set(-0.036, 0.102, 0.014);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.0765, 0.0022, 8, 28), new THREE.MeshStandardMaterial({ color: 0x2a2e26, metalness: 0.4, roughness: 0.6 }));
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.01;

      g.add(body, collar, spoon, pinRing, band);

      // Right gloved hand cradling the frag core
      addTacticalArm(
        g,
        new THREE.Vector3(0.018, -0.052, 0.032),
        new THREE.Vector3(0.16, -0.24, 0.44),
        armMats,
        { isLeft: false, scale: 1.0, fingerSpread: 1.2 }
      );

      return { group: g, muzzlePos: new THREE.Vector3(0, 0, -0.2) };
    }

    // Firearms: pulse, ak47, m4, sniper, shotgun, pistol, revolver, uzi
    const isSniper = weaponId === "sniper";
    const isShotgun = weaponId === "shotgun";
    const isPistol = weaponId === "pistol";
    const isRevolver = weaponId === "revolver";
    const isHandgun = isPistol || isRevolver;
    const isUzi = weaponId === "uzi";
    const isAk = weaponId === "ak47";
    const isM4 = weaponId === "m4";
    const isIce = weaponId === "icegun";

    const recLen = isSniper ? 0.56 : (isHandgun || isUzi) ? 0.24 : (isAk ? 0.44 : 0.42);

    // 실사풍 총 모델이 있으면 그걸 쓰고 손·팔만 코드로 붙임 (냉동총은 코드 모델 유지)
    const GUN_LEN = { pulse: 0.78, ak47: 0.86, m4: 0.72, uzi: 0.46, sniper: 1.12, shotgun: 0.80, pistol: 0.25, revolver: 0.30 };
    // 손잡이 위치: 개머리 끝에서 총 길이의 몇 % 앞인지(모델마다 다름)
    const GUN_GRIP = { pulse: 0.50, ak47: 0.36, m4: 0.40, uzi: 0.48, sniper: 0.34, shotgun: 0.12, pistol: 0.18, revolver: 0.20 };
    if (GUN_LEN[weaponId] && GUN_MODELS && GUN_MODELS[weaponId]) {
      const L = GUN_LEN[weaponId], frac = GUN_GRIP[weaponId];
      const gm = cloneGunModel(weaponId, L);
      const top = 0.07, h = gm.box.max.y - gm.box.min.y;
      const hand = weaponId === "pistol" || weaponId === "revolver" || weaponId === "uzi";
      const handZ = hand ? 0.06 : 0.08;
      const rear = Math.min(hand ? 0.16 : 0.30, handZ + frac * L);
      gm.obj.position.set(0, top - gm.box.max.y, rear - L / 2);
      g.add(gm.obj);
      const muzzleZ = rear - L;
      const gripZ = rear - frac * L, gripY = top - Math.min(0.12, h * 0.55);
      addTacticalArm(g, new THREE.Vector3(0.006, gripY, gripZ), new THREE.Vector3(0.155, -0.245, gripZ + 0.40), armMats, { isLeft: false, scale: 0.96 });
      if (hand) addTacticalArm(g, new THREE.Vector3(-0.014, gripY - 0.025, gripZ - 0.008), new THREE.Vector3(-0.225, -0.265, gripZ + 0.34), armMats, { isLeft: true, scale: 0.94 });
      else addTacticalArm(g, new THREE.Vector3(-0.008, top - Math.min(0.09, h * 0.45), muzzleZ + L * 0.30), new THREE.Vector3(-0.245, -0.255, 0.30), armMats, { isLeft: true, scale: 0.96 });
      return { group: g, muzzlePos: new THREE.Vector3(0, top - 0.035, muzzleZ - 0.02) };
    }

    // Sculpted Beveled Receiver + Curved Ergonomic Grip
    const recShape = new THREE.Shape();
    recShape.moveTo(-recLen * 0.5, -0.04);
    recShape.lineTo(recLen * 0.5, -0.04);
    recShape.lineTo(recLen * 0.5, 0.035);
    recShape.lineTo(recLen * 0.35, 0.052);
    recShape.lineTo(-recLen * 0.45, 0.052);
    recShape.lineTo(-recLen * 0.5, 0.02);
    recShape.closePath();
    const recGeo = new THREE.ExtrudeGeometry(recShape, { depth: 0.068, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.007, bevelSegments: 2 });
    recGeo.rotateY(Math.PI / 2);
    recGeo.translate(-0.034, 0, 0);
    const receiver = new THREE.Mesh(recGeo, darkMetal);
    const lowerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.028, recLen * 0.86), gunMetal);
    lowerFrame.position.set(0, -0.042, 0.01);

    const upperRail = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.020, recLen * 0.92), gunMetal);
    upperRail.position.y = 0.054;

    // Picatinny rail notches along top
    const notchCount = isSniper ? 10 : (isPistol || isUzi) ? 4 : 7;
    const notchGeo = new THREE.BoxGeometry(0.054, 0.008, 0.014);
    for (let i = 0; i < notchCount; i++) {
      const z = -recLen * 0.40 + (i / Math.max(1, notchCount - 1)) * (recLen * 0.80);
      const notch = new THREE.Mesh(notchGeo, darkMetal);
      notch.position.set(0, 0.065, z);
      g.add(notch);
    }

    // Ejection port / bolt carrier accent
    const bolt = new THREE.Mesh(createSmoothBox(0.012, 0.024, 0.085, 0.004, 2), chromeMetal);
    bolt.position.set(0.036, 0.015, 0.01);

    // Ergonomic Pistol Grip + Trigger Guard
    const gripZ = recLen * 0.22;
    const grip = new THREE.Mesh(createSmoothBox(0.046, 0.125, 0.062, 0.010, 3), gripMat);
    grip.position.set(0, -0.092, gripZ);
    grip.rotation.x = 0.26;

    const trigGuard = new THREE.Mesh(createSmoothBox(0.022, 0.034, 0.068, 0.006, 2), darkMetal);
    trigGuard.position.set(0, -0.062, gripZ - 0.055);
    const trigger = new THREE.Mesh(createSmoothBox(0.008, 0.024, 0.010, 0.002, 2), chromeMetal);
    trigger.position.set(0, -0.056, gripZ - 0.052);
    trigger.rotation.x = 0.32;

    // Barrel, Shroud & Compensator Muzzle Brake
    const barrelLen = isSniper ? 0.54 : isShotgun ? 0.38 : isRevolver ? 0.20 : (isPistol || isUzi) ? 0.15 : (isAk ? 0.34 : 0.29);
    const barrelZ = -(recLen / 2 + barrelLen / 2 - 0.04);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, barrelLen, 22), chromeMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, barrelZ);

    if (!isHandgun) {
      const hgMat = isAk ? new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.62, metalness: 0.08 }) : darkMetal;
      const handguard = new THREE.Mesh(
        createSmoothBox(0.064, 0.068, barrelLen * 0.65, 0.012, 3),
        hgMat
      );
      handguard.position.set(0, 0.008, -(recLen / 2 + barrelLen * 0.25));
      g.add(handguard);
    }

    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.055, 22), darkMetal);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.02, -(recLen / 2 + barrelLen - 0.02));

    const muzzleBand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 22), gunMetal);
    muzzleBand.rotation.x = Math.PI / 2;
    muzzleBand.position.set(0, 0.02, -(recLen / 2 + barrelLen - 0.035));

    const energyStrip = new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.014, recLen * 0.72), glowMat);
    energyStrip.position.set(0, 0.022, -0.02);

    g.add(
      receiver,
      lowerFrame,
      upperRail,
      bolt,
      grip,
      trigGuard,
      trigger,
      barrel,
      muzzle,
      muzzleBand,
      energyStrip
    );

    // Magazines & Stocks
    if (isUzi) {
      const extMag = new THREE.Mesh(createSmoothBox(0.034, 0.185, 0.044, 0.006, 2), gunMetal);
      extMag.position.set(0, -0.15, 0.04);
      const magGlow = new THREE.Mesh(createSmoothBox(0.036, 0.12, 0.010, 0.003, 2), glowMat);
      magGlow.position.set(0, -0.145, 0.04);
      const foldStock = new THREE.Mesh(createSmoothBox(0.014, 0.052, 0.14, 0.004, 2), gunMetal);
      foldStock.position.set(0.036, 0.005, recLen / 2 + 0.05);
      g.add(extMag, magGlow, foldStock);
    } else if (isRevolver) {
      // 6-Chamber Revolving Cylinder Drum + Wood Grip + Ribbed Barrel
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.068, 20), chromeMetal);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(0, 0.015, -0.02);
      const topRib = new THREE.Mesh(createSmoothBox(0.024, 0.018, 0.22, 0.005, 2), darkMetal);
      topRib.position.set(0, 0.042, -0.11);
      g.add(drum, topRib);
    } else if (isAk) {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.62, metalness: 0.08 });
      const stock = new THREE.Mesh(createSmoothBox(0.052, 0.088, 0.20, 0.012, 3), woodMat);
      stock.position.set(0, -0.018, recLen / 2 + 0.09);
      stock.rotation.x = 0.08;
      // Iconic curved banana magazine (2-segment curve)
      const magTop = new THREE.Mesh(createSmoothBox(0.040, 0.095, 0.064, 0.008, 2), darkMetal);
      magTop.position.set(0, -0.085, -0.04);
      magTop.rotation.x = -0.14;
      const magBot = new THREE.Mesh(createSmoothBox(0.038, 0.095, 0.060, 0.008, 2), woodMat);
      magBot.position.set(0, -0.165, -0.065);
      magBot.rotation.x = -0.36;
      const frontPost = new THREE.Mesh(createSmoothBox(0.016, 0.032, 0.016, 0.004, 2), darkMetal);
      frontPost.position.set(0, 0.045, -(recLen / 2 + barrelLen - 0.05));
      g.add(stock, magTop, magBot, frontPost);
    } else if (!isHandgun) {
      const stock = new THREE.Mesh(createSmoothBox(0.056, 0.082, 0.18, 0.012, 3), gripMat);
      stock.position.set(0, -0.012, recLen / 2 + 0.08);
      const buttPad = new THREE.Mesh(createSmoothBox(0.058, 0.095, 0.024, 0.008, 2), darkMetal);
      buttPad.position.set(0, -0.016, recLen / 2 + 0.175);
      const mag = new THREE.Mesh(createSmoothBox(0.042, 0.15, 0.066, 0.008, 2), gunMetal);
      mag.position.set(0, -0.11, -0.04);
      mag.rotation.x = -0.18;
      const magBase = new THREE.Mesh(createSmoothBox(0.046, 0.018, 0.072, 0.005, 2), darkMetal);
      magBase.position.set(0, -0.182, -0.027);
      magBase.rotation.x = -0.18;
      g.add(stock, buttPad, mag, magBase);
    } else {
      // Pistol under-barrel tactical laser module & glowing iron sights
      const laser = new THREE.Mesh(createSmoothBox(0.032, 0.026, 0.085, 0.006, 2), darkMetal);
      laser.position.set(0, -0.022, -0.11);
      const rearSight = new THREE.Mesh(createSmoothBox(0.038, 0.016, 0.016, 0.004, 2), darkMetal);
      rearSight.position.set(0, 0.072, 0.085);
      const frontDot = new THREE.Mesh(createSmoothBox(0.008, 0.016, 0.012, 0.002, 2), sightMat);
      frontDot.position.set(0, 0.072, -0.105);
      g.add(laser, rearSight, frontDot);
    }

    // Signature Weapon Optics & Attachments
    if (isIce) {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.042, 0.22, 16),
        new THREE.MeshStandardMaterial({
          color: 0x7f9fb0,
          emissive: 0x0b2635,
          emissiveIntensity: 0.12,
          transparent: true,
          opacity: 0.58,
          roughness: 0.08,
          metalness: 0.15
        })
      );
      tank.rotation.x = Math.PI / 2;
      tank.position.set(0, 0.088, -0.04);

      const coreRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.20, 10), glowMat);
      coreRod.rotation.x = Math.PI / 2;
      coreRod.position.copy(tank.position);

      for (const cz of [-0.145, 0.065]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.022, 16), gunMetal);
        cap.rotation.x = Math.PI / 2;
        cap.position.set(0, 0.088, cz);
        g.add(cap);
      }
      g.add(tank, coreRod);
    } else if (isSniper) {
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.25, 16), darkMetal);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(0, 0.106, -0.02);

      const bellFront = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.065, 16), gunMetal);
      bellFront.rotation.x = Math.PI / 2;
      bellFront.position.set(0, 0.106, -0.16);

      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.024, 12), gunMetal);
      turret.position.set(0, 0.132, -0.02);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.021, 14), lensMat);
      lens.position.set(0, 0.106, 0.106);

      // Cheek rest
      const cheekRest = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.026, 0.12), gripMat);
      cheekRest.position.set(0, 0.038, recLen / 2 + 0.06);

      g.add(scope, bellFront, turret, lens, cheekRest);
    } else if (isShotgun) {
      const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 12), gunMetal);
      magTube.rotation.x = Math.PI / 2;
      magTube.position.set(0, -0.018, -(recLen / 2 + 0.15));

      const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.18, 12), gripMat);
      pump.rotation.x = Math.PI / 2;
      pump.position.set(0, -0.022, -0.26);

      // Side shell saddle (짙은 붉은 탄피 — 형광 대신)
      const shellMat = new THREE.MeshStandardMaterial({ color: 0x6a2520, roughness: 0.55, metalness: 0.1 });
      for (let i = 0; i < 4; i++) {
        const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.048, 8), shellMat);
        shell.position.set(-0.042, 0.005, -0.05 + i * 0.026);
        g.add(shell);
      }
      g.add(magTube, pump);
    } else if (!isHandgun && !isUzi && !isAk) {
      const holo = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.042, 0.072), darkMetal);
      holo.position.set(0, 0.090, -0.02);
      const holoWindow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.034, 0.026),
        new THREE.MeshBasicMaterial({ color: 0x9fb3bf, transparent: true, opacity: 0.12, side: THREE.DoubleSide })
      );
      holoWindow.position.set(0, 0.094, -0.02);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 8, 8), sightMat);
      dot.position.set(0, 0.094, -0.02);
      g.add(holo, holoWindow, dot);
    }

    // 1st-Person Tactical Forearms & Gloved Grips
    // Right trigger hand + forearm
    addTacticalArm(
      g,
      new THREE.Vector3(0.006, -0.088, gripZ + 0.01),
      new THREE.Vector3(0.155, -0.245, gripZ + 0.40),
      armMats,
      { isLeft: false, scale: 0.96 }
    );

    // Left support hand + forearm
    if (isHandgun || isUzi) {
      // Modern cupped two-hand pistol / SMG support grip
      addTacticalArm(
        g,
        new THREE.Vector3(-0.014, -0.118, gripZ - 0.008),
        new THREE.Vector3(-0.225, -0.265, gripZ + 0.34),
        armMats,
        { isLeft: true, scale: 0.94 }
      );
    } else {
      // Forend / pump / handguard support grip
      const supportZ = isShotgun ? -0.25 : -0.175;
      addTacticalArm(
        g,
        new THREE.Vector3(-0.008, -0.044, supportZ),
        new THREE.Vector3(-0.245, -0.255, 0.30),
        armMats,
        { isLeft: true, scale: 0.96 }
      );
    }

    return { group: g, muzzlePos: new THREE.Vector3(0, 0.02, -(recLen / 2 + barrelLen + 0.03)) };
  }

  // Sculpted 3D Tactical Operator with 3 Selectable Skins + Ice Freeze Cube
  function createOperatorMesh(team, skin = "ninja") {
    const group = new THREE.Group();
    const bodyPivot = new THREE.Group();
    group.add(bodyPivot);

    const micro = getMicroMaps();
    const suitCol = team === "ally" ? 0x0284c7 : 0xe11d48;
    const armorCol = skin === "vanguard" ? 0x334155 : skin === "phantom" ? 0x1e1b4b : 0x1e293b;
    const glowCol = team === "ally" ? 0x38bdf8 : 0xfb4966;

    const suitMat = new THREE.MeshStandardMaterial({
      color: suitCol,
      roughness: 0.44,
      metalness: 0.25,
      bumpMap: micro.carbonWeave,
      bumpScale: 0.004
    });
    const armorMat = new THREE.MeshStandardMaterial({
      color: armorCol,
      roughness: 0.24,
      metalness: 0.72,
      bumpMap: micro.brushedMetal,
      bumpScale: 0.004
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.62,
      metalness: 0.22
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: glowCol,
      emissive: glowCol,
      emissiveIntensity: 1.55,
      roughness: 0.2,
      metalness: 0.1
    });

    // Sculpted Capsule Torso + Tactical Chest Rig (Compressed vertices + hitbox userData)
    const torso = new THREE.Mesh(getGeo("op_torso", () => new THREE.CapsuleGeometry(0.22, 0.38, 4, 10)), suitMat);
    torso.position.y = 1.15;
    torso.scale.set(skin === "vanguard" ? 1.28 : 1.12, 1, 0.78);
    torso.userData.part = "body";

    const vest = new THREE.Mesh(getGeo("op_vest", () => new THREE.CapsuleGeometry(0.24, 0.22, 4, 10)), armorMat);
    vest.position.set(0, 1.22, 0.01);
    vest.scale.set(skin === "vanguard" ? 1.25 : 1.08, 1, 0.82);
    vest.userData.part = "body";

    const chestPlate = new THREE.Mesh(getGeo("op_chest", () => new THREE.BoxGeometry(0.28, 0.24, 0.08)), armorMat);
    chestPlate.position.set(0, 1.24, 0.16);
    chestPlate.userData.part = "body";

    const coreRing = new THREE.Mesh(getGeo("op_corering", () => new THREE.TorusGeometry(0.068, 0.012, 6, 14)), darkMat);
    coreRing.position.set(0, 1.24, 0.202);
    coreRing.userData.part = "body";

    const core = new THREE.Mesh(getGeo("op_core", () => new THREE.SphereGeometry(0.056, 10, 8)), glowMat);
    core.position.set(0, 1.24, 0.20);
    core.userData.part = "body";

    const neck = new THREE.Mesh(getGeo("op_neck", () => new THREE.CylinderGeometry(0.08, 0.1, 0.14, 8)), darkMat);
    neck.position.y = 1.52;
    neck.userData.part = "body";

    const head = new THREE.Mesh(getGeo("op_head", () => new THREE.SphereGeometry(0.19, 12, 10)), armorMat);
    head.position.y = 1.72;
    head.scale.set(0.92, 1.08, 1.05);
    head.userData.part = "head";

    // Helmet ear pods (sharper silhouette & headshot feedback)
    const earGeo = getGeo("op_ear", () => new THREE.CylinderGeometry(0.05, 0.05, 0.38, 8));
    const earPods = new THREE.Mesh(earGeo, darkMat);
    earPods.rotation.z = Math.PI / 2;
    earPods.position.set(0, 1.72, 0.0);
    earPods.userData.part = "head";
    bodyPivot.add(earPods);

    // Skin-specific Headgear & Back Accessories (Cached Low-Poly Silhouettes)
    if (skin === "ninja") {
      const visor = new THREE.Mesh(getGeo("op_ninja_v", () => new THREE.CylinderGeometry(0.18, 0.18, 0.075, 10, 1, false, -0.95, 1.9)), glowMat);
      visor.position.set(0, 1.73, 0.04);
      visor.userData.part = "head";
      const hornL = new THREE.Mesh(getGeo("op_ninja_horn", () => new THREE.ConeGeometry(0.045, 0.24, 5)), glowMat);
      hornL.position.set(-0.1, 1.92, 0.04);
      hornL.rotation.set(-0.35, 0, 0.25);
      hornL.userData.part = "head";
      const hornR = hornL.clone();
      hornR.position.x = 0.1;
      hornR.rotation.z = -0.25;
      hornR.userData.part = "head";
      const scarf = new THREE.Mesh(getGeo("op_ninja_scarf", () => new THREE.TorusGeometry(0.16, 0.042, 5, 10)), glowMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, 1.50, 0);
      scarf.userData.part = "body";
      const sheath = new THREE.Mesh(getGeo("op_ninja_sheath", () => new THREE.BoxGeometry(0.045, 0.78, 0.055)), darkMat);
      sheath.position.set(-0.08, 1.32, -0.22);
      sheath.rotation.z = 0.45;
      sheath.userData.part = "body";
      bodyPivot.add(visor, hornL, hornR, scarf, sheath);
    } else if (skin === "vanguard") {
      const visor = new THREE.Mesh(getGeo("op_van_v", () => new THREE.BoxGeometry(0.28, 0.09, 0.12)), glowMat);
      visor.position.set(0, 1.74, 0.13);
      visor.userData.part = "head";
      const pack = new THREE.Mesh(getGeo("op_van_pack", () => new THREE.BoxGeometry(0.40, 0.46, 0.20)), armorMat);
      pack.position.set(0, 1.22, -0.22);
      pack.userData.part = "body";
      const thrusterL = new THREE.Mesh(getGeo("op_van_thr", () => new THREE.CylinderGeometry(0.05, 0.07, 0.22, 6)), glowMat);
      thrusterL.position.set(-0.12, 1.0, -0.24);
      const thrusterR = thrusterL.clone();
      thrusterR.position.x = 0.12;
      bodyPivot.add(visor, pack, thrusterL, thrusterR);
    } else {
      const optic = new THREE.Mesh(getGeo("op_ph_opt", () => new THREE.SphereGeometry(0.068, 8, 6)), glowMat);
      optic.position.set(0, 1.73, 0.16);
      optic.userData.part = "head";
      const finL = new THREE.Mesh(getGeo("op_ph_fin", () => new THREE.BoxGeometry(0.03, 0.36, 0.18)), glowMat);
      finL.position.set(-0.18, 1.48, -0.22);
      finL.rotation.set(0.3, 0, 0.35);
      const finR = finL.clone();
      finR.position.x = 0.18;
      finR.rotation.z = -0.35;
      const cloak = new THREE.Mesh(getGeo("op_ph_cloak", () => new THREE.ConeGeometry(0.36, 0.95, 8, 1, true)), armorMat);
      cloak.position.set(0, 1.05, -0.14);
      cloak.rotation.x = 0.18;
      cloak.userData.part = "body";
      bodyPivot.add(optic, finL, finR, cloak);
    }

    const armLPivot = new THREE.Group();
    armLPivot.position.set(-0.31, 1.40, 0);
    const shL = new THREE.Mesh(getGeo("op_sh", () => new THREE.SphereGeometry(0.12, 8, 6)), armorMat);
    if (skin !== "vanguard") shL.scale.setScalar(0.85);
    shL.userData.part = "body";
    const armL = new THREE.Mesh(getGeo("op_arm", () => new THREE.CapsuleGeometry(0.06, 0.38, 4, 8)), suitMat);
    armL.position.set(0, -0.22, 0.12);
    armL.rotation.x = -0.85;
    armL.userData.part = "body";
    const bracerL = new THREE.Mesh(getGeo("op_brc", () => new THREE.CylinderGeometry(0.068, 0.062, 0.18, 8)), armorMat);
    bracerL.position.set(0, -0.30, 0.20);
    bracerL.rotation.x = -0.85;
    bracerL.userData.part = "body";
    armLPivot.add(shL, armL, bracerL);

    const armRPivot = new THREE.Group();
    armRPivot.position.set(0.31, 1.40, 0);
    const shR = new THREE.Mesh(getGeo("op_sh", () => new THREE.SphereGeometry(0.12, 8, 6)), armorMat);
    if (skin !== "vanguard") shR.scale.setScalar(0.85);
    shR.userData.part = "body";
    const armR = new THREE.Mesh(getGeo("op_arm", () => new THREE.CapsuleGeometry(0.06, 0.38, 4, 8)), suitMat);
    armR.position.set(0, -0.20, 0.16);
    armR.rotation.x = -1.1;
    armR.userData.part = "body";
    const bracerR = new THREE.Mesh(getGeo("op_brc", () => new THREE.CylinderGeometry(0.068, 0.062, 0.18, 8)), armorMat);
    bracerR.position.set(0, -0.26, 0.25);
    bracerR.rotation.x = -1.1;
    bracerR.userData.part = "body";

    const weaponAnchor = new THREE.Group();
    const rifle = new THREE.Mesh(getGeo("op_rifle", () => createSmoothBox(0.06, 0.085, 0.62, 0.012, 2)), darkMat);
    rifle.position.set(-0.14, -0.22, 0.36);
    const rifleGlow = new THREE.Mesh(getGeo("op_rifle_glow", () => createSmoothBox(0.066, 0.016, 0.36, 0.004, 2)),
      getMat("op_rifle_tint_" + glowCol, () => new THREE.MeshLambertMaterial({ color: new THREE.Color(0x2b3038).lerp(new THREE.Color(glowCol), 0.22) })));
    rifleGlow.position.set(-0.14, -0.20, 0.38);
    weaponAnchor.add(rifle, rifleGlow);
    // 실사풍 총 모델이 있으면 상자 총 대신 (아군 카빈, 적군 소총)
    {
      const bm = cloneGunModel(team === "ally" ? "m4" : "ak47", 0.82);
      if (bm) {
        bm.obj.rotation.y = Math.PI;   // 이 캐릭터는 +Z를 봄
        bm.obj.position.set(-0.14, -0.17 - (bm.box.max.y + bm.box.min.y) / 2, 0.40);
        rifle.visible = false; rifleGlow.visible = false;
        weaponAnchor.add(bm.obj);
      }
    }
    armRPivot.add(shR, armR, bracerR, weaponAnchor);

    const legLPivot = new THREE.Group();
    legLPivot.position.set(-0.13, 0.85, 0);
    const legL = new THREE.Mesh(getGeo("op_leg", () => new THREE.CapsuleGeometry(0.085, 0.56, 4, 8)), darkMat);
    legL.position.y = -0.36;
    legL.userData.part = "body";
    const kneeL = new THREE.Mesh(getGeo("op_knee", () => new THREE.SphereGeometry(0.075, 6, 6)), armorMat);
    kneeL.position.set(0, -0.35, 0.06);
    kneeL.userData.part = "body";
    const shinL = new THREE.Mesh(getGeo("op_shin", () => new THREE.BoxGeometry(0.11, 0.26, 0.08)), armorMat);
    shinL.position.set(0, -0.56, 0.04);
    shinL.userData.part = "body";
    legLPivot.add(legL, kneeL, shinL);

    const legRPivot = new THREE.Group();
    legRPivot.position.set(0.13, 0.85, 0);
    const legR = legL.clone();
    legR.userData.part = "body";
    const kneeR = kneeL.clone();
    kneeR.userData.part = "body";
    const shinR = shinL.clone();
    shinR.userData.part = "body";
    legRPivot.add(legR, kneeR, shinR);

    // Translucent 3D Ice Crystal Cage (Shown when hit by Ice Gun!)
    const iceCage = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.15, 0),
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.52,
        roughness: 0.08,
        metalness: 0.25
      })
    );
    iceCage.position.y = 1.0;
    iceCage.scale.set(0.75, 1.15, 0.75);
    iceCage.visible = false;
    group.add(iceCage);

    const muzzleFlash = makeMuzzleFlash(0.5);
    muzzleFlash.position.set(0.17, 1.18, 0.72);
    muzzleFlash.visible = false;

    bodyPivot.add(torso, vest, chestPlate, coreRing, core, neck, head, armLPivot, armRPivot, legLPivot, legRPivot, muzzleFlash);
    // Disable heavy per-limb shadow casting for 60FPS performance
    return { group, bodyPivot, iceCage, weaponAnchor, muzzleFlash, head, torso, legs: legL, legL: legLPivot, legR: legRPivot, armL: armLPivot, armR: armRPivot };
  }

  // Shared Material & Procedural Texture Caches for Arena Props & Architecture
  const MAT_CACHE = {};
  function getMat(key, factory) {
    if (!MAT_CACHE[key]) MAT_CACHE[key] = factory();
    return MAT_CACHE[key];
  }

  // 총구 불꽃: 코드로 그린 별모양 빛 텍스처(가운데 흰 심 + 주황 번짐 + 뾰족한 갈래 6개). 네모 도형 대신 씀 (BK 12/11)
  let FLASH_TEX = null;
  function muzzleFlashTexture() {
    if (FLASH_TEX) return FLASH_TEX;
    const S = 128, c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d"), h = S / 2;
    g.globalCompositeOperation = "lighter";
    let rg = g.createRadialGradient(h, h, 0, h, h, h);
    rg.addColorStop(0, "rgba(255,255,240,1)"); rg.addColorStop(0.18, "rgba(255,230,140,0.9)");
    rg.addColorStop(0.45, "rgba(255,150,40,0.35)"); rg.addColorStop(1, "rgba(255,90,0,0)");
    g.fillStyle = rg; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2 + (k % 2) * 0.25, len = h * (k % 2 ? 0.72 : 0.98), wd = h * 0.11;
      g.save(); g.translate(h, h); g.rotate(a);
      const lg = g.createLinearGradient(0, 0, len, 0);
      lg.addColorStop(0, "rgba(255,245,200,0.95)"); lg.addColorStop(0.5, "rgba(255,180,60,0.5)"); lg.addColorStop(1, "rgba(255,120,20,0)");
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, -wd); g.lineTo(len, 0); g.lineTo(0, wd); g.closePath(); g.fill(); g.restore();
    }
    FLASH_TEX = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) FLASH_TEX.colorSpace = THREE.SRGBColorSpace;
    return FLASH_TEX;
  }
  function makeMuzzleFlash(size) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: muzzleFlashTexture(), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.scale.set(size, size, 1); sp.userData.flashSize = size;
    return sp;
  }

  const TEX_CACHE = {};
  function getTex(key, factory) {
    if (!TEX_CACHE[key]) TEX_CACHE[key] = factory();
    return TEX_CACHE[key];
  }

  function hexCss(hex) {
    return "#" + new THREE.Color(hex).getHexString();
  }

  // 1. Procedural Sky Dome (512x256 Equirectangular Gradient + Sun Halo + City Horizon Haze)
  function createSkyDome() {
    const tex = getTex("skyDomeTex", () => {
      const w = 512;
      const h = 256;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");

      // Bright Stylized Blue Sky + Crisp Horizon
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0.0, "#1d6fb8");   // Rich sky zenith
      grad.addColorStop(0.26, "#4da6e8");  // Bright daylight blue
      grad.addColorStop(0.47, "#bae6fd");  // Light sky horizon
      grad.addColorStop(0.50, "#e0f2fe");  // Horizon band
      grad.addColorStop(0.55, "#94a3b8");  // Soft slate lower hemisphere
      grad.addColorStop(1.0, "#64748b");   // Nadir
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Painted Stylized White Cumulus Clouds (matching clean arena reference)
      const cloudDefs = [
        [68, 86, 48, 16], [110, 82, 34, 14], [90, 74, 30, 14],
        [215, 76, 56, 18], [260, 80, 36, 15], [238, 66, 32, 16],
        [365, 92, 52, 16], [405, 88, 34, 13], [385, 78, 28, 14],
        [478, 80, 44, 15], [16, 80, 36, 14]
      ];
      for (const [cx, cy, rx, ry] of cloudDefs) {
        ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
        ctx.beginPath();
        ctx.ellipse(cx, cy + 4, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.94, ry * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const canvasTex = new THREE.CanvasTexture(c);
      canvasTex.colorSpace = THREE.SRGBColorSpace;
      canvasTex.needsUpdate = true;
      return canvasTex;
    });

    const geo = getGeo("skyDomeSphere", () => new THREE.SphereGeometry(200, 20, 14));
    const mat = getMat("skyDomeMat", () => new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = "SkyDome";
    mesh.frustumCulled = false;
    return mesh;
  }

  // 장르 1위 기준 1라운드(12/13): 저녁·네온 장면용 추가 함수들(기존 createSkyDome·createArenaSkyline 은 그대로 둠).
  // 전장마다 색 한 벌: 하늘 꼭대기·중간·지평선 빛, 안개, 바닥 곱셈 색, 먼 건물 창 색
  const DUSK = {
    dock:   { top: "#060a1e", mid: "#1b1f55", hor: "#ff5fa2", hor2: "#ffb36b", fog: 0x161c40, floor: 0x5a6178, win: ["#38bdf8", "#ff5fa2", "#ffd166"] },
    court:  { top: "#080620", mid: "#2b1b66", hor: "#8f6bff", hor2: "#ff7bd5", fog: 0x1c1746, floor: 0x5c5a7c, win: ["#a78bfa", "#38bdf8", "#ff7bd5"] },
    sky:    { top: "#031024", mid: "#0c3566", hor: "#3fe0ff", hor2: "#b6f3ff", fog: 0x112c50, floor: 0x55647c, win: ["#3fe0ff", "#e0f2fe", "#a78bfa"] },
    forest: { top: "#031316", mid: "#0c3a3a", hor: "#5dffb0", hor2: "#d6ff8a", fog: 0x0f2c2e, floor: 0x526a66, win: ["#5dffb0", "#ffd166", "#38bdf8"] },
    desert: { top: "#170a2a", mid: "#5c1f52", hor: "#ff8a3d", hor2: "#ffd27a", fog: 0x3b1d3c, floor: 0x7a5c66, win: ["#ff8a3d", "#ffd27a", "#ff5fa2"] }
  };
  function duskPalette(mapId) { return DUSK[mapId] || DUSK.dock; }
  // 2라운드(12/13 BK '중간 밝기로 해줘'): 저녁판과 옛 낮 장면 사이의 노을 색 한 벌. 하늘은 노을 그라데이션(위 남보라 → 지평선 분홍·주황),
  // 바닥은 밝게, 먼 건물은 창문 켜진 실루엣 그대로. duskPalette 와 같은 모양에 bldg(건물 몸 색)·stars(별 수)만 더함.
  const SUNSET = {
    dock:   { top: "#2c2f7c", mid: "#8a4fae", hor: "#ff6fa8", hor2: "#ffc98a", fog: 0x9a7fb4, floor: 0xcfc6d6, bldg: "#1d1a44", stars: 110, win: ["#38bdf8", "#ff5fa2", "#ffd166"] },
    court:  { top: "#2b2a86", mid: "#7455cc", hor: "#c48dff", hor2: "#ffb0de", fog: 0x9484c8, floor: 0xc8c6dc, bldg: "#1c1a4c", stars: 110, win: ["#a78bfa", "#38bdf8", "#ff7bd5"] },
    sky:    { top: "#1f4c92", mid: "#4a86cc", hor: "#86e4ff", hor2: "#ffe0b4", fog: 0x8fb4d6, floor: 0xc6d0dc, bldg: "#17274e", stars: 60, win: ["#3fe0ff", "#e0f2fe", "#a78bfa"] },
    forest: { top: "#17505e", mid: "#3a8f8a", hor: "#93f7c2", hor2: "#ffe296", fog: 0x86b4a8, floor: 0xc4d2c8, bldg: "#12303a", stars: 60, win: ["#5dffb0", "#ffd166", "#38bdf8"] },
    desert: { top: "#4a2c7c", mid: "#b54c80", hor: "#ff9a55", hor2: "#ffe092", fog: 0xc08a8c, floor: 0xd8c4b8, bldg: "#2a173c", stars: 80, win: ["#ff8a3d", "#ffd27a", "#ff5fa2"] }
  };
  function sunsetPalette(mapId) { return SUNSET[mapId] || SUNSET.dock; }

  // 12/13 BK '세가지 모드를 변경해서 선택할 수 없나?': 장면 밝기 3가지(낮·노을·밤)를 플레이어가 설정에서 고름. 기본 = 노을(BK 가 정한 중간 밝기).
  // 장면 색 묶음은 여기 한 곳: 하늘 종류·빛(하늘빛/해/테두리 빛)·안개 짙기·엄폐물 옆면 색 규칙·윗면 뚜껑·바닥 그림자. 전장별 하늘·바닥·안개 색은 DAY·SUNSET·DUSK 표.
  // 색·하늘·안개·빛만 다르고 경기 규칙·무기·통신과는 무관(각자 자기 화면만 바뀜).
  //  - day    = 12/6 낮 장면(옛 DUSK_SCENE=false 모습). 바닥만 살짝 눌러 흰 바닥이 날아가지 않게 함.
  //  - sunset = 12/13 2라운드 중간 밝기(기본값). 값 그대로.
  //  - night  = 12/13 1라운드 저녁·네온. 값 그대로.
  const DAY = {
    dock:   { fog: 0x93c5fd, floor: 0xe9edf3 },
    court:  { fog: 0x93c5fd, floor: 0xe9edf3 },
    sky:    { fog: 0xbae6fd, floor: 0xe9edf3 },
    forest: { fog: 0xbbf7d0, floor: 0xcfeeda },
    desert: { fog: 0xfde68a, floor: 0xf0e6be }
  };
  const SCENE_NAMES = ["day", "sunset", "night"];
  const SCENE_LOOK = {
    day: {
      label: "낮", sky: "day", bg: 0x1e3a5f,
      hemi: [0xe0f2fe, 0x334155, 1.15], sun: [0xfffbeb, 1.4], rim: [0x38bdf8, 0.38],
      fogDensity: 0.0030, fogDensitySky: 0.0026,
      box: { sMax: 0.24, lMul: 1.0, lMin: 0.24, lMax: 0.58 },
      caps: "dark", groundFx: null, edgeLines: false
    },
    sunset: {
      label: "노을", sky: "dusk", bg: "mid",
      hemi: [0xe6dcff, 0x6a5a84, 1.15], sun: [0xffd2a8, 1.25], rim: ["hor", 0.6],
      fogDensity: 0.0042, fogDensitySky: 0.0036,
      box: { sMax: 0.34, lMul: 0.78, lMin: 0.25, lMax: 0.44 },
      caps: "bright", groundFx: { shadow: 0x1a1030, shadowA: 0.5, glowA: 0.16 }, edgeLines: true
    },
    night: {
      label: "밤", sky: "dusk", bg: "top",
      hemi: [0xaab4dc, 0x24223a, 1.2], sun: [0xb9c6ff, 0.95], rim: ["hor", 0.75],
      fogDensity: 0.0075, fogDensitySky: 0.0062,
      box: { sMax: 0.26, lMul: 0.62, lMin: 0.17, lMax: 0.38 },
      caps: "dark", groundFx: { shadow: 0x000000, shadowA: 0.62, glowA: 0.2 }, edgeLines: true
    }
  };
  // 장면 이름 + 전장 → 그 장면을 그리는 데 필요한 값 한 벌. 모르는 이름은 노을.
  function scenePalette(sceneName, mapId) {
    const name = SCENE_LOOK[sceneName] ? sceneName : "sunset";
    const L = SCENE_LOOK[name];
    const P = name === "day" ? (DAY[mapId] || DAY.dock) : (name === "night" ? duskPalette(mapId) : sunsetPalette(mapId));
    const pick = v => (typeof v === "string" ? P[v] : v);
    return {
      name, label: L.label, sky: L.sky,
      pal: P,                                    // 전장별 색(하늘 그라데이션·건물 창 등). 낮은 fog·floor 만
      skyPal: name === "sunset" ? P : null,      // createDuskSkyDome/Skyline 둘째 인자(밤은 null = 옛 저녁 하늘)
      bg: pick(L.bg), floor: P.floor, fog: P.fog,
      fogDensity: mapId === "sky" ? L.fogDensitySky : L.fogDensity,
      hemi: { sky: L.hemi[0], ground: L.hemi[1], intensity: L.hemi[2] },
      sun: { color: L.sun[0], intensity: L.sun[1] },
      rim: { color: pick(L.rim[0]), intensity: L.rim[1] },
      box: L.box, caps: L.caps, groundFx: L.groundFx, edgeLines: L.edgeLines
    };
  }

  // 저녁 하늘: 위는 짙은 남색, 지평선으로 갈수록 네온 빛 번짐 + 별 + 얇은 구름 띠
  function createDuskSkyDome(mapId = "dock", pal = null) {
    const P = pal || duskPalette(mapId);
    const key = (pal ? "sunset_" : "") + mapId;
    const tex = getTex("duskSky_" + key, () => {
      const w = 1024, h = 512, c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      const g = ctx.createLinearGradient(0, 0, 0, h);
      if (pal) {   // 노을: 색 띠를 넓게(지평선 위 1/3 이 분홍·주황)
        g.addColorStop(0.0, P.top); g.addColorStop(0.2, P.top); g.addColorStop(0.36, P.mid); g.addColorStop(0.455, P.hor); g.addColorStop(0.497, P.hor2);
        g.addColorStop(0.505, P.hor); g.addColorStop(0.6, P.mid); g.addColorStop(1.0, P.top);
      } else {
        g.addColorStop(0.0, P.top); g.addColorStop(0.3, P.mid); g.addColorStop(0.455, P.hor); g.addColorStop(0.497, P.hor2);
        g.addColorStop(0.503, P.mid); g.addColorStop(0.56, P.top); g.addColorStop(1.0, "#020308");
      }
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      let sd = 7 + mapId.length * 131;
      const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let k = 0, nS = P.stars || 420; k < nS; k++) {   // 별(위쪽일수록 많이)
        const y = rnd() * rnd() * h * 0.42, x = rnd() * w, r = rnd() < 0.08 ? 1.5 : 0.8;
        ctx.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.7})`; ctx.fillRect(x, y, r, r);
      }
      ctx.globalCompositeOperation = "lighter";
      for (let k = 0; k < 9; k++) {   // 지평선 위 얇은 빛 구름 띠
        const cx = rnd() * w, cy = h * (0.36 + rnd() * 0.1), rx = 70 + rnd() * 120, ry = 5 + rnd() * 8;
        const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
        rg.addColorStop(0, "rgba(255,255,255,0.16)"); rg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx); ctx.translate(-cx, -cy);
        ctx.fillStyle = rg; ctx.fillRect(cx - rx, cy - rx, rx * 2, rx * 2); ctx.restore();
      }
      ctx.globalCompositeOperation = "source-over";
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
      return t;
    });
    const geo = getGeo("skyDomeSphereHi", () => new THREE.SphereGeometry(200, 32, 20));
    const mat = getMat("duskSkyMat_" + key, () => new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = "SkyDome"; mesh.frustumCulled = false; mesh.renderOrder = -10;
    return mesh;
  }

  // 먼 건물 실루엣: 담 밖에 둥글게 선 어두운 건물(창에 불) + 옥상 네온 줄. 그리기 호출 2번(InstancedMesh)
  function createDuskSkyline(mapId = "dock", pal = null) {
    const P = pal || duskPalette(mapId);
    const key = (pal ? "sunset_" : "") + mapId;
    const group = new THREE.Group();
    group.name = "DuskSkyline";
    const winTex = getTex("duskWin_" + key, () => {
      const w = 64, h = 128, c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      ctx.fillStyle = P.bldg || "#0a0d1c"; ctx.fillRect(0, 0, w, h);
      let sd = 99 + mapId.length * 17;
      const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let y = 6; y < h - 4; y += 8) for (let x = 5; x < w - 6; x += 9) {
        const r = rnd();
        if (r < 0.30) { ctx.fillStyle = P.win[Math.floor(rnd() * P.win.length)]; ctx.globalAlpha = 0.55 + rnd() * 0.45; ctx.fillRect(x, y, 5, 4); }
        else if (r < 0.5) { ctx.fillStyle = "#1a2140"; ctx.globalAlpha = 1; ctx.fillRect(x, y, 5, 4); }
      }
      ctx.globalAlpha = 1;
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
      return t;
    });
    const unitBox = getGeo("unitBox", () => new THREE.BoxGeometry(1, 1, 1));
    const N = 46;
    const bodyMat = getMat("duskBldg_" + key, () => new THREE.MeshBasicMaterial({ map: winTex, color: 0xffffff }));
    const neonMat = getMat("duskRoof_" + key, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(P.hor) }));
    const body = new THREE.InstancedMesh(unitBox, bodyMat, N);
    const roof = new THREE.InstancedMesh(unitBox, neonMat, N);
    const dummy = new THREE.Object3D();
    let sd = 4242 + mapId.length * 7;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + rnd() * 0.08;
      const R = 78 + rnd() * 30, hgt = 30 + rnd() * rnd() * 70, wd = 9 + rnd() * 10, dp = 9 + rnd() * 8;
      dummy.position.set(Math.sin(a) * R, hgt / 2 - 2, Math.cos(a) * R);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(wd, hgt, dp);
      dummy.updateMatrix(); body.setMatrixAt(i, dummy.matrix);
      dummy.position.y = hgt - 2 + 0.3;
      dummy.scale.set(wd * (rnd() < 0.5 ? 1.02 : 0.4), 0.6, dp * 1.02);
      dummy.updateMatrix(); roof.setMatrixAt(i, dummy.matrix);
    }
    body.instanceMatrix.needsUpdate = true; roof.instanceMatrix.needsUpdate = true;
    body.frustumCulled = false; roof.frustumCulled = false;
    group.add(body, roof);
    return group;
  }

  // 바닥에 까는 부드러운 얼룩 한 장(접지 그림자·네온 빛 번짐 공용). kind: "shadow" | "glow"
  function createGroundBlob(kind, w, d, colorHex = 0x000000, opacity = 0.5) {
    const tex = getTex("groundBlob", () => {
      const S = 64, c = document.createElement("canvas");
      c.width = c.height = S;
      const ctx = c.getContext("2d");
      const img = ctx.createImageData(S, S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const dx = Math.abs(x - 31.5) / 31.5, dy = Math.abs(y - 31.5) / 31.5;
        const e = Math.max(dx, dy), k = Math.max(0, Math.min(1, (1 - e) / 0.42));   // 네모 가장자리에서 부드럽게 사라짐
        const a = k * k * (3 - 2 * k), q = (y * S + x) * 4;
        img.data[q] = img.data[q + 1] = img.data[q + 2] = 255; img.data[q + 3] = Math.round(a * 255);
      }
      ctx.putImageData(img, 0, 0);
      return new THREE.CanvasTexture(c);
    });
    const glow = kind === "glow";
    const mat = getMat(`groundBlob_${kind}_${colorHex}_${opacity}`, () => new THREE.MeshBasicMaterial({
      map: tex, color: colorHex, transparent: true, opacity, depthWrite: false,
      blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    }));
    const mesh = new THREE.Mesh(getGeo("unitPlaneXZ", () => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; }), mat);
    mesh.scale.set(w, 1, d);
    mesh.renderOrder = glow ? 2 : 1;
    return mesh;
  }

  // 적 테두리 빛: 팀색 부드러운 빛 고리(몸 뒤에 서는 빌보드). 크기는 게임 쪽에서 거리에 맞춰 키움
  function createTeamAura(colorHex = 0xfb4966) {
    const tex = getTex("teamAura", () => {
      const W = 64, H = 128, c = document.createElement("canvas");
      c.width = W; c.height = H;
      const ctx = c.getContext("2d");
      ctx.translate(W / 2, H / 2); ctx.scale(1, H / W);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, W / 2);
      g.addColorStop(0, "rgba(255,255,255,0.95)"); g.addColorStop(0.55, "rgba(255,255,255,0.6)"); g.addColorStop(0.8, "rgba(255,255,255,0.18)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.fillRect(-W / 2, -W / 2, W, W);
      return new THREE.CanvasTexture(c);
    });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: colorHex, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sp.name = "TeamAura";
    return sp;
  }

  // 2라운드(12/13): 몸 윤곽을 따르는 팀색 빛(머리·어깨·몸통·팔·다리 모양이 번짐). createTeamAura(타원)는 그대로 둠.
  // solid=true 는 맞힘 번쩍임용(속이 찬 몸 모양, 벽에 가려지지 않게 깊이 검사 끔)
  function createBodyAura(colorHex = 0xfb4966, solid = false) {
    const tex = getTex(solid ? "bodyAuraSolid" : "bodyAura", () => {
      const W = 96, H = 160, c = document.createElement("canvas");
      c.width = W; c.height = H;
      const ctx = c.getContext("2d");
      const body = () => {
        ctx.beginPath(); ctx.arc(48, 30, 12, 0, Math.PI * 2); ctx.fill();                 // 머리
        const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill(); };
        rr(30, 44, 36, 52, 9);                                                              // 몸통
        rr(20, 46, 11, 46, 5); rr(65, 46, 11, 46, 5);                                       // 팔
        rr(31, 92, 15, 54, 6); rr(50, 92, 15, 54, 6);                                       // 다리
      };
      ctx.fillStyle = "#fff";
      if (solid) { ctx.shadowColor = "#fff"; ctx.shadowBlur = 4; ctx.globalAlpha = 0.9; body(); }
      else {
        ctx.shadowColor = "#fff";
        ctx.shadowBlur = 20; ctx.globalAlpha = 0.55; body();
        ctx.shadowBlur = 9; ctx.globalAlpha = 0.9; body();
        ctx.shadowBlur = 0; ctx.globalCompositeOperation = "destination-out"; ctx.globalAlpha = 0.45; body();   // 속은 조금 비워 테두리가 더 밝게
      }
      return new THREE.CanvasTexture(c);
    });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: colorHex, transparent: true, opacity: solid ? 0.6 : 0.75, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: !solid, fog: false }));
    sp.name = solid ? "HitFlash" : "TeamAura";
    return sp;
  }

  // 2. Ultra-Low-Draw-Call Stadium Perimeter & Futuristic City Skyline (InstancedMesh)
  function createArenaSkyline() {
    const group = new THREE.Group();
    group.name = "ArenaSkyline";

    const unitBox = getGeo("unitBox", () => new THREE.BoxGeometry(1, 1, 1));
    const dummy = new THREE.Object3D();

    // Ultra-lightweight Stylized Coliseum Rim outside ±48m perimeter walls (at ±50.5m)
    const parapetMat = getMat("skylineParapetMat", () => new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }));
    const parapet = new THREE.InstancedMesh(unitBox, parapetMat, 4);
    const parapetConfigs = [
      { pos: [0, 1.5, 50.5], scale: [103.0, 3.0, 2.0] },
      { pos: [0, 1.5, -50.5], scale: [103.0, 3.0, 2.0] },
      { pos: [50.5, 1.5, 0], scale: [2.0, 3.0, 99.0] },
      { pos: [-50.5, 1.5, 0], scale: [2.0, 3.0, 99.0] }
    ];
    parapetConfigs.forEach((cfg, idx) => {
      dummy.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(cfg.scale[0], cfg.scale[1], cfg.scale[2]);
      dummy.updateMatrix();
      parapet.setMatrixAt(idx, dummy.matrix);
    });
    parapet.instanceMatrix.needsUpdate = true;
    group.add(parapet);

    // 4 Clean Corner Stadium Floodlight Pylons at (±52, 0, ±52)
    const pylonBodyMat = getMat("pylonBodyMat", () => new THREE.MeshLambertMaterial({ color: 0x64748b }));
    const floodPanelMat = getMat("floodPanelMat", () => new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    const cyanBasicMat = getMat("basic_0x38bdf8", () => new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    const coralBasicMat = getMat("basic_0xfb4966", () => new THREE.MeshBasicMaterial({ color: 0xfb4966 }));

    const pylonShaftGeo = getGeo("pylonShaft", () => new THREE.BoxGeometry(1.4, 24.0, 1.4));
    const pylonHeadGeo = getGeo("pylonHead", () => new THREE.BoxGeometry(4.8, 2.0, 1.0));
    const pylonPanelGeo = getGeo("pylonPanel", () => new THREE.BoxGeometry(4.0, 1.4, 0.12));

    for (const [cx, cz] of [[52, 52], [-52, 52], [52, -52], [-52, -52]]) {
      const pylon = new THREE.Group();
      pylon.position.set(cx, 0, cz);
      pylon.rotation.y = Math.atan2(-cx, -cz);

      const shaft = new THREE.Mesh(pylonShaftGeo, pylonBodyMat);
      shaft.position.y = 12.0;
      pylon.add(shaft);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 24.5, 0.4);
      headGroup.rotation.x = 0.42;

      const housing = new THREE.Mesh(pylonHeadGeo, pylonBodyMat);
      const lightFace = new THREE.Mesh(pylonPanelGeo, floodPanelMat);
      lightFace.position.z = 0.52;
      const trim = new THREE.Mesh(getGeo("pylonTrim", () => new THREE.BoxGeometry(5.0, 0.22, 1.1)), cz > 0 ? cyanBasicMat : coralBasicMat);
      trim.position.y = 1.1;
      headGroup.add(housing, lightFace, trim);

      pylon.add(headGroup);
      group.add(pylon);
    }

    return group;
  }

  // 3. Crisp Tactical Arena Floor Markings (Z-fight proof via polygonOffset)
  // 3라운드(12/13): 넓은 민무늬 바닥에 옅은 판 줄눈·차선 조각·마모 자국을 한 겹 얹음(평면 2장 = 그리기 2번, 빛 계산 없음).
  // 어두운 선 + 옆에 밝은 선을 같이 그려 낮·노을·밤 어느 바닥 색에서도 보임. strength 로 장면마다 진하기 조절.
  function createFloorWear(strength = 1) {
    const group = new THREE.Group();
    group.name = "FloorWear";
    const mk = (key, size, draw, repeat, y, alpha) => {
      const tex = getTex(key, () => {
        const c = document.createElement("canvas"); c.width = c.height = size;
        const ctx = c.getContext("2d"); draw(ctx, size);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4;
        return t;
      });
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: Math.min(1, alpha * strength), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const m = new THREE.Mesh(getGeo("floorWearPlane", () => new THREE.PlaneGeometry(110, 110)), mat);
      m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = -1;
      return m;
    };
    // ① 줄눈: 10m 판을 4칸(2.5m)으로 나눈 가는 선 + 모서리 볼트 + 짧은 차선 조각
    group.add(mk("floorWearSeam", 512, (ctx, S) => {
      const q = S / 4;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = "rgba(10,14,28,0.55)"; ctx.fillRect(i * q, 0, 2, S); ctx.fillRect(0, i * q, S, 2);
        ctx.fillStyle = "rgba(255,255,255,0.30)"; ctx.fillRect(i * q + 2, 0, 1, S); ctx.fillRect(0, i * q + 2, S, 1);
      }
      ctx.fillStyle = "rgba(10,14,28,0.5)";
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(i * q + 12, j * q + 12, 2.2, 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.arc(i * q + q - 10, j * q + q - 10, 2.2, 0, 6.3); ctx.fill(); }
      ctx.fillStyle = "rgba(255,255,255,0.34)";   // 차선 조각(끊긴 흰 선)
      for (let k = 0; k < 3; k++) ctx.fillRect(q * 2 - 30 + 1, 40 + k * 150, 5, 70);
      ctx.fillStyle = "rgba(250,204,21,0.30)";    // 노란 빗금 한 칸
      ctx.save(); ctx.beginPath(); ctx.rect(q * 3 + 14, q + 14, q - 28, 20); ctx.clip();
      for (let x = -20; x < q; x += 18) { ctx.beginPath(); ctx.moveTo(q * 3 + 14 + x, q + 34); ctx.lineTo(q * 3 + 24 + x, q + 34); ctx.lineTo(q * 3 + 44 + x, q + 14); ctx.lineTo(q * 3 + 34 + x, q + 14); ctx.fill(); }
      ctx.restore();
    }, 11, 0.012, 0.36));
    // ② 마모: 크게 한 번 반복(3×3)되는 얼룩·긁힌 자국 → 줄눈의 되풀이가 덜 보임
    group.add(mk("floorWearScuff", 512, (ctx, S) => {
      let sd = 20261213;
      const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 26; k++) {
        const x = rnd() * S, y = rnd() * S, r = 18 + rnd() * 60, dark = rnd() < 0.6;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, dark ? "rgba(8,10,24,0.34)" : "rgba(255,255,255,0.20)"); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.lineCap = "round";
      for (let k = 0; k < 70; k++) {
        const x = rnd() * S, y = rnd() * S, a = rnd() * 6.3, L = 6 + rnd() * 26;
        ctx.strokeStyle = rnd() < 0.5 ? "rgba(8,10,24,0.38)" : "rgba(255,255,255,0.26)"; ctx.lineWidth = 0.6 + rnd() * 1.2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.stroke();
      }
    }, 3, 0.014, 0.6));
    return group;
  }

  function createArenaFloorDetails(mapId = "dock") {
    const group = new THREE.Group();
    group.name = "ArenaFloorDetails";

    function makeFloorDecalMat(texKey, sizeW, sizeH, drawFn) {
      const tex = getTex(texKey, () => {
        const c = document.createElement("canvas");
        c.width = sizeW;
        c.height = sizeH;
        const ctx = c.getContext("2d");
        drawFn(ctx, sizeW, sizeH);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return t;
      });
      return getMat("floorDecalMat_" + texKey, () => new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      }));
    }

    // Center Duel Ring (radius ~4.8m cyan/amber segmented tactical ring)
    const centerMat = makeFloorDecalMat("floorCenterDuelRing", 512, 512, (ctx, w, h) => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const rOuter = w * 0.436; // ~4.8m on 11x11m plane

      ctx.strokeStyle = "rgba(56, 189, 248, 0.88)";
      ctx.lineWidth = 10;
      for (let i = 0; i < 4; i++) {
        const a0 = i * (Math.PI * 0.5) + 0.14;
        const a1 = (i + 1) * (Math.PI * 0.5) - 0.14;
        ctx.beginPath();
        ctx.arc(cx, cy, rOuter, a0, a1);
        ctx.stroke();
      }

      // Inner amber ring + compass degree ticks
      const rInner = w * 0.34;
      ctx.strokeStyle = "rgba(250, 204, 21, 0.78)";
      ctx.lineWidth = 5;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let deg = 0; deg < 360; deg += 15) {
        const rad = (deg * Math.PI) / 180;
        const len = deg % 45 === 0 ? 18 : 9;
        ctx.strokeStyle = deg % 90 === 0 ? "rgba(56, 189, 248, 0.95)" : "rgba(148, 163, 184, 0.65)";
        ctx.lineWidth = deg % 90 === 0 ? 5 : 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(rad) * (rOuter - 20), cy + Math.sin(rad) * (rOuter - 20));
        ctx.lineTo(cx + Math.cos(rad) * (rOuter - 20 - len), cy + Math.sin(rad) * (rOuter - 20 - len));
        ctx.stroke();
      }

      // Center hex/circle reticle
      ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.11, 0, Math.PI * 2);
      ctx.stroke();
    });
    const centerRing = new THREE.Mesh(getGeo("plane_11x11", () => new THREE.PlaneGeometry(11, 11)), centerMat);
    centerRing.rotation.x = -Math.PI * 0.5;
    centerRing.position.set(0, 0.016, 0);
    group.add(centerRing);

    // Helper for Spawn Zone Pad (Blue z=+23, Red z=-23)
    function makeSpawnPad(label, colorHexStr, glowStr, rotY) {
      const mat = makeFloorDecalMat("spawnPad_" + label, 512, 256, (ctx, w, h) => {
        ctx.fillStyle = glowStr;
        ctx.fillRect(16, 16, w - 32, h - 32);

        // Corner L-brackets
        ctx.strokeStyle = colorHexStr;
        ctx.lineWidth = 10;
        const b = 46;
        const m = 18;
        const corners = [
          [m, m, 1, 1], [w - m, m, -1, 1],
          [m, h - m, 1, -1], [w - m, h - m, -1, -1]
        ];
        for (const [x, y, sx, sy] of corners) {
          ctx.beginPath();
          ctx.moveTo(x + sx * b, y);
          ctx.lineTo(x, y);
          ctx.lineTo(x, y + sy * b);
          ctx.stroke();
        }

        // Forward tactical chevrons (pointing up toward -Z in local decal space)
        ctx.strokeStyle = colorHexStr;
        ctx.lineWidth = 8;
        for (const cy of [62, 92]) {
          ctx.beginPath();
          ctx.moveTo(w * 0.32, cy + 20);
          ctx.lineTo(w * 0.5, cy);
          ctx.lineTo(w * 0.68, cy + 20);
          ctx.stroke();
        }

        // Bold stencil label
        ctx.fillStyle = colorHexStr;
        ctx.font = "900 62px 'Segoe UI', Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, w * 0.5, h * 0.68);
      });

      const pad = new THREE.Mesh(getGeo("plane_9x4_5", () => new THREE.PlaneGeometry(9, 4.5)), mat);
      pad.rotation.x = -Math.PI * 0.5;
      pad.rotation.z = rotY;
      return pad;
    }

    const bluePad = makeSpawnPad("BLUE", "#38bdf8", "rgba(56, 189, 248, 0.10)", 0);
    bluePad.position.set(0, 0.015, 23);
    group.add(bluePad);

    const redPad = makeSpawnPad("RED", "#fb4966", "rgba(251, 73, 102, 0.10)", Math.PI);
    redPad.position.set(0, 0.015, -23);
    group.add(redPad);

    // Map-Specific Center Lane Hazard / Boundary Lines
    if (mapId === "dock") {
      const hazardMat = makeFloorDecalMat("dockHazardStrip", 512, 64, (ctx, w, h) => {
        ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
        ctx.fillRect(0, 8, w, h - 16);
        ctx.fillStyle = "rgba(250, 204, 21, 0.85)";
        for (let x = -h; x < w + h; x += 44) {
          ctx.beginPath();
          ctx.moveTo(x, h - 10);
          ctx.lineTo(x + 20, h - 10);
          ctx.lineTo(x + 40, 10);
          ctx.lineTo(x + 20, 10);
          ctx.closePath();
          ctx.fill();
        }
      });
      const stripGeo = getGeo("plane_38x0_7", () => new THREE.PlaneGeometry(38, 0.7));
      for (const sx of [-10.5, 10.5]) {
        const s = new THREE.Mesh(stripGeo, hazardMat);
        s.rotation.x = -Math.PI * 0.5;
        s.rotation.z = Math.PI * 0.5;
        s.position.set(sx, 0.015, 0);
        group.add(s);
      }

      const crossGeo = getGeo("plane_18x0_45", () => new THREE.PlaneGeometry(18, 0.45));
      const dockLineMat = getMat("floorLineAmber", () => new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      }));
      for (const cz of [-10.5, 10.5]) {
        const line = new THREE.Mesh(crossGeo, dockLineMat);
        line.rotation.x = -Math.PI * 0.5;
        line.position.set(0, 0.015, cz);
        group.add(line);
      }
    } else if (mapId === "sky") {
      // "sky" symmetric high-ground duel arena floor markings
      const skyCyanMat = getMat("floorLineSkyCyan", () => new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      }));
      const skyGoldMat = getMat("floorLineSkyGold", () => new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      }));

      // Center Citadel perimeter frame (11.6m x 11.6m gold border around 10x10 citadel)
      const frameH = getGeo("plane_12_2x0_28", () => new THREE.PlaneGeometry(12.2, 0.28));
      for (const z of [-6.0, 6.0]) {
        const f = new THREE.Mesh(frameH, skyGoldMat);
        f.rotation.x = -Math.PI * 0.5;
        f.position.set(0, 0.015, z);
        group.add(f);
      }
      for (const x of [-6.0, 6.0]) {
        const f = new THREE.Mesh(frameH, skyGoldMat);
        f.rotation.x = -Math.PI * 0.5;
        f.rotation.z = Math.PI * 0.5;
        f.position.set(x, 0.015, 0);
        group.add(f);
      }

      // Symmetric flank sky-lane lines (x = +-11.5)
      const laneGeo = getGeo("plane_40x0_3", () => new THREE.PlaneGeometry(40, 0.3));
      for (const sx of [-11.5, 11.5]) {
        const ln = new THREE.Mesh(laneGeo, skyCyanMat);
        ln.rotation.x = -Math.PI * 0.5;
        ln.rotation.z = Math.PI * 0.5;
        ln.position.set(sx, 0.015, 0);
        group.add(ln);
      }

      // High-ground citadel rooftop tactical ring (at y = 4.015)
      const roofRing = new THREE.Mesh(getGeo("plane_9x9", () => new THREE.PlaneGeometry(9, 9)), centerMat);
      roofRing.rotation.x = -Math.PI * 0.5;
      roofRing.position.set(0, 4.015, 0);
      group.add(roofRing);
    } else {
      // "court" tactical esports arena lines
      const courtLineMat = getMat("floorLineCourt", () => new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      }));
      const redCourtMat = getMat("floorLineCourtRed", () => new THREE.MeshBasicMaterial({
        color: 0xfb4966,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      }));

      // Mid-court split boundary lines flanking center duel ring
      const midSegGeo = getGeo("plane_19x0_26", () => new THREE.PlaneGeometry(19, 0.26));
      for (const mx of [-15.2, 15.2]) {
        const seg = new THREE.Mesh(midSegGeo, courtLineMat);
        seg.rotation.x = -Math.PI * 0.5;
        seg.position.set(mx, 0.015, 0);
        group.add(seg);
      }

      // Outer court sideline boundaries
      const sideGeo = getGeo("plane_42x0_26", () => new THREE.PlaneGeometry(42, 0.26));
      for (const sx of [-18.5, 18.5]) {
        const side = new THREE.Mesh(sideGeo, courtLineMat);
        side.rotation.x = -Math.PI * 0.5;
        side.rotation.z = Math.PI * 0.5;
        side.position.set(sx, 0.015, 0);
        group.add(side);
      }

      // Team zone key divider lines
      const keyGeo = getGeo("plane_22x0_28", () => new THREE.PlaneGeometry(22, 0.28));
      const blueKey = new THREE.Mesh(keyGeo, courtLineMat);
      blueKey.rotation.x = -Math.PI * 0.5;
      blueKey.position.set(0, 0.015, 13.5);
      group.add(blueKey);

      const redKey = new THREE.Mesh(keyGeo, redCourtMat);
      redKey.rotation.x = -Math.PI * 0.5;
      redKey.position.set(0, 0.015, -13.5);
      group.add(redKey);
    }

    return group;
  }

  // 4. Composite Tactical Container Crate (1.5 x 1.35 x 1.5)
  function createTacticalCrate(variant = "blue") {
    const palette = {
      blue: { body: 0x1e3a5f, accent: 0x38bdf8 },
      red: { body: 0x4c1d2e, accent: 0xfb4966 },
      amber: { body: 0x422006, accent: 0xfacc15 }
    };
    const cfg = palette[variant] || palette.blue;
    const key = variant in palette ? variant : "blue";

    const group = new THREE.Group();
    group.name = "TacticalCrate_" + key;

    const bodyMat = getMat("crateBody_" + key, () => new THREE.MeshStandardMaterial({
      color: cfg.body,
      roughness: 0.45,
      metalness: 0.45
    }));
    const bumperMat = getMat("crateBumper", () => new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.55,
      metalness: 0.72
    }));
    const latchMat = getMat("crateLatch", () => new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.32,
      metalness: 0.85
    }));
    const accentMat = getMat("crateAccent_" + key, () => new THREE.MeshBasicMaterial({
      color: cfg.accent
    }));

    // Core body (1.38 x 1.24 x 1.38, y: 0.04..1.28)
    const body = new THREE.Mesh(createSmoothBox(1.38, 1.24, 1.38, 0.06, 3), bodyMat);
    body.position.y = 0.66;
    group.add(body);

    // Structural horizontal ribs
    const ribGeo = createSmoothBox(1.44, 0.11, 1.44, 0.025, 2);
    for (const ry of [0.34, 0.98]) {
      const rib = new THREE.Mesh(ribGeo, bumperMat);
      rib.position.y = ry;
      group.add(rib);
    }

    // Center LED / hazard stripe band
    const stripe = new THREE.Mesh(createSmoothBox(1.45, 0.08, 1.45, 0.02, 2), accentMat);
    stripe.position.y = 0.66;
    group.add(stripe);

    // 4 Dark steel corner bumpers (outer footprint 1.50 x 1.35 x 1.50)
    const bumperGeo = createSmoothBox(0.18, 1.35, 0.18, 0.035, 2);
    for (const bx of [-0.66, 0.66]) {
      for (const bz of [-0.66, 0.66]) {
        const bumper = new THREE.Mesh(bumperGeo, bumperMat);
        bumper.position.set(bx, 0.675, bz);
        group.add(bumper);
      }
    }

    // Top recessed lid + tactical latch plate
    const lid = new THREE.Mesh(createSmoothBox(1.22, 0.06, 1.22, 0.02, 2), bumperMat);
    lid.position.y = 1.30;
    group.add(lid);

    const latch = new THREE.Mesh(createSmoothBox(0.46, 0.04, 0.22, 0.012, 2), latchMat);
    latch.position.y = 1.33;
    group.add(latch);

    group.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    return { group, w: 1.5, h: 1.35, d: 1.5 };
  }

  // 5. Industrial Energy / Cryo-Plasma Barrel (r: 0.52, h: 1.45)
  function createEnergyBarrel(accentHex = 0x38bdf8) {
    const group = new THREE.Group();
    group.name = "EnergyBarrel";

    const shellMat = getMat("barrelShell", () => new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.38,
      metalness: 0.7
    }));
    const rimMat = getMat("barrelRim", () => new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.5,
      metalness: 0.8
    }));
    const glowMat = getMat("barrelGlow_" + accentHex, () => new THREE.MeshBasicMaterial({
      color: accentHex
    }));

    // Main cylindrical canister body
    const shell = new THREE.Mesh(getGeo("barrelShell", () => new THREE.CylinderGeometry(0.48, 0.48, 1.30, 28)), shellMat);
    shell.position.y = 0.70;
    group.add(shell);

    // Top & bottom protective steel rims
    const rimGeo = getGeo("barrelRim", () => new THREE.CylinderGeometry(0.52, 0.52, 0.10, 28));
    for (const ry of [0.05, 1.33]) {
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.y = ry;
      group.add(rim);
    }

    // Mid containment ribs
    const ribGeo = getGeo("barrelRib", () => new THREE.CylinderGeometry(0.505, 0.505, 0.06, 28));
    for (const ry of [0.44, 0.98]) {
      const rib = new THREE.Mesh(ribGeo, rimMat);
      rib.position.y = ry;
      group.add(rib);
    }

    // Glowing horizontal plasma core band
    const coreBand = new THREE.Mesh(getGeo("barrelCore", () => new THREE.CylinderGeometry(0.495, 0.495, 0.22, 28)), glowMat);
    coreBand.position.y = 0.71;
    group.add(coreBand);

    // Top pressure cap & nozzle valve
    const cap = new THREE.Mesh(getGeo("barrelCap", () => new THREE.CylinderGeometry(0.22, 0.28, 0.07, 20)), rimMat);
    cap.position.y = 1.415;
    group.add(cap);

    const valveRing = new THREE.Mesh(getGeo("barrelValve", () => new THREE.CylinderGeometry(0.10, 0.10, 0.04, 18)), glowMat);
    valveRing.position.set(0.18, 1.40, 0);
    group.add(valveRing);

    group.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    return { group, r: 0.52, h: 1.45 };
  }

  // 6. Sleek Architectural Neon Gantry / Archway
  function createNeonArch(width = 10, height = 5.4, colorHex = 0x38bdf8) {
    const group = new THREE.Group();
    group.name = "NeonArch";

    const frameMat = getMat("archFrameMat", () => new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.72
    }));
    const darkMat = getMat("archDarkMat", () => new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.55,
      metalness: 0.75
    }));
    const neonMat = getMat("basic_" + colorHex, () => new THREE.MeshBasicMaterial({
      color: colorHex
    }));

    const halfW = width * 0.5;
    const pillarGeo = createSmoothBox(0.42, height, 0.56, 0.05, 2);
    const baseGeo = createSmoothBox(0.64, 0.14, 0.76, 0.03, 2);
    const pillarStripGeo = createSmoothBox(0.06, Math.max(1, height - 0.7), 0.14, 0.015, 2);
    const gussetGeo = createSmoothBox(1.15, 0.26, 0.42, 0.03, 2);

    for (const side of [-1, 1]) {
      const px = side * halfW;

      const foot = new THREE.Mesh(baseGeo, darkMat);
      foot.position.set(px, 0.07, 0);
      group.add(foot);

      const pillar = new THREE.Mesh(pillarGeo, frameMat);
      pillar.position.set(px, height * 0.5, 0);
      pillar.userData.archPillar = { w: 0.42, d: 0.56, h: height };   // 12/6: 게임에서 부딪힘 판정 붙임
      group.add(pillar);

      // Inner pillar glowing neon strip
      const strip = new THREE.Mesh(pillarStripGeo, neonMat);
      strip.position.set(px - side * 0.21, height * 0.5 - 0.15, 0);
      group.add(strip);

      // Angled gusset brace connecting pillar to overhead truss
      const gusset = new THREE.Mesh(gussetGeo, darkMat);
      gusset.position.set(px - side * 0.58, height - 0.58, 0);
      gusset.rotation.z = side * (Math.PI * 0.25);
      group.add(gusset);
    }

    // Overhead truss beam at y = height
    const beamGeo = createSmoothBox(width + 0.54, 0.42, 0.60, 0.05, 2);
    const beam = new THREE.Mesh(beamGeo, frameMat);
    beam.position.set(0, height, 0);
    group.add(beam);

    const crownGeo = createSmoothBox(width + 0.18, 0.10, 0.34, 0.02, 2);
    const crown = new THREE.Mesh(crownGeo, darkMat);
    crown.position.set(0, height + 0.25, 0);
    group.add(crown);

    const topStripGeo = getGeo(`archTopStrip_${width}`, () => new THREE.BoxGeometry(Math.max(1, width - 0.5), 0.07, 0.16));
    const topStrip = new THREE.Mesh(topStripGeo, neonMat);
    topStrip.position.set(0, height - 0.23, 0);
    group.add(topStrip);

    return group;
  }

  // 7. Holographic / Esports Arena Banner Sign
  function createArenaBanner(label = "NEON DUEL", colorHex = 0x38bdf8, width = 7.5, height = 2.0) {
    const group = new THREE.Group();
    group.name = "ArenaBanner";

    const cssCol = hexCss(colorHex);
    const texKey = `banner_${label}_${cssCol}`;
    const tex = getTex(texKey, () => {
      const w = 1024;
      const h = 256;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");

      // Deep cyber sign backdrop
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#08101d");
      bg.addColorStop(0.5, "#0f1c30");
      bg.addColorStop(1, "#08101d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle tech grid
      ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
      ctx.lineWidth = 2;
      for (let x = 0; x <= w; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y <= h; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      // Futuristic chevron corner accents
      ctx.strokeStyle = cssCol;
      ctx.lineWidth = 6;
      ctx.strokeRect(14, 14, w - 28, h - 28);

      ctx.fillStyle = cssCol;
      for (const sx of [42, w - 76]) {
        ctx.beginPath();
        ctx.moveTo(sx, 36);
        ctx.lineTo(sx + 34, 36);
        ctx.lineTo(sx + 18, h - 36);
        ctx.lineTo(sx - 16, h - 36);
        ctx.closePath();
        ctx.globalAlpha = 0.85;
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;

      // Glowing horizontal accent bars
      ctx.fillStyle = cssCol;
      ctx.fillRect(110, 34, w - 220, 6);
      ctx.fillRect(110, h - 40, w - 220, 6);

      // Crisp esports typography
      ctx.save();
      ctx.shadowColor = cssCol;
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 104px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(label).toUpperCase(), w * 0.5, h * 0.52);
      ctx.restore();

      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    });

    const housingMat = getMat("bannerHousingMat", () => new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.42,
      metalness: 0.78
    }));
    const faceMat = getMat("bannerFaceMat_" + texKey, () => new THREE.MeshBasicMaterial({
      map: tex
    }));
    const edgeMat = getMat("basic_" + colorHex, () => new THREE.MeshBasicMaterial({
      color: colorHex
    }));

    const housingGeo = getGeo(`bannerHousing_${width}_${height}`, () => new THREE.BoxGeometry(width, height, 0.20));
    const housing = new THREE.Mesh(housingGeo, housingMat);
    group.add(housing);

    const faceGeo = getGeo(`bannerFace_${width}_${height}`, () => new THREE.PlaneGeometry(width - 0.16, height - 0.16));
    const front = new THREE.Mesh(faceGeo, faceMat);
    front.position.z = 0.106;
    group.add(front);

    const back = new THREE.Mesh(faceGeo, faceMat);
    back.position.z = -0.106;
    back.rotation.y = Math.PI;
    group.add(back);

    // Thin glowing neon edge frame
    const hBarGeo = getGeo(`bannerHBar_${width}`, () => new THREE.BoxGeometry(width + 0.08, 0.07, 0.24));
    for (const sy of [-height * 0.5 - 0.02, height * 0.5 + 0.02]) {
      const bar = new THREE.Mesh(hBarGeo, edgeMat);
      bar.position.y = sy;
      group.add(bar);
    }
    const vBarGeo = getGeo(`bannerVBar_${height}`, () => new THREE.BoxGeometry(0.07, height + 0.10, 0.24));
    for (const sx of [-width * 0.5 - 0.02, width * 0.5 + 0.02]) {
      const bar = new THREE.Mesh(vBarGeo, edgeMat);
      bar.position.x = sx;
      group.add(bar);
    }

    return group;
  }

  // 12/6 BK '유치한 느낌': 실사풍 총 모델(Quaternius Ultimate Gun Pack, CC0). 길이 1로 정규화, 총구 -Z
  let GUN_MODELS = null, GUN_LOADING = null;
  function preloadGunModels() {
    if (GUN_MODELS) return Promise.resolve(GUN_MODELS);
    if (GUN_LOADING) return GUN_LOADING;
    if (!window.THREE_EXT?.GLTFLoader) return Promise.resolve(null);
    GUN_LOADING = new Promise(resolve => {
      new window.THREE_EXT.GLTFLoader().load("models/guns.glb?v=1", gltf => {
        const map = {};
        gltf.scene.traverse(o => { if (o.parent && o.parent.name === "guns") map[o.name] = o; });
        if (!Object.keys(map).length) gltf.scene.children.forEach(o => { map[o.name] = o; });
        GUN_MODELS = map;
        resolve(map);
      }, undefined, () => resolve(null));
    });
    return GUN_LOADING;
  }
  const GUN_MAT_CACHE = {};
  function gunPartMat(name) {
    const n = (name || "").toLowerCase();
    const key = n.includes("wood") ? (n.includes("dark") ? "dwood" : "wood")
      : n.includes("glass") ? "glass"
      : (n === "black" || n.includes("dark")) ? "dark"
      : (n.includes("light") || n === "grey") ? "light" : "metal";
    if (!GUN_MAT_CACHE[key]) {
      const P = {
        dark: { color: 0x1d2127, metalness: 0.55, roughness: 0.5 },
        metal: { color: 0x343a43, metalness: 0.75, roughness: 0.38 },
        light: { color: 0x5b626c, metalness: 0.8, roughness: 0.32 },
        wood: { color: 0x5a3720, metalness: 0.05, roughness: 0.7 },
        dwood: { color: 0x3c2416, metalness: 0.05, roughness: 0.72 },
        glass: { color: 0x14202c, metalness: 0.9, roughness: 0.06, emissive: 0x0a1622, emissiveIntensity: 0.3 }
      }[key];
      GUN_MAT_CACHE[key] = new THREE.MeshStandardMaterial(P);
    }
    return GUN_MAT_CACHE[key];
  }
  // 총 모델 복제: 길이 len(m), 총구가 -Z. 반환 그룹은 중심이 원점
  function cloneGunModel(id, len) {
    const src = GUN_MODELS && GUN_MODELS[id];
    if (!src) return null;
    const m = src.clone(true);
    m.position.set(0, 0, 0); m.rotation.set(0, 0, 0);
    m.scale.setScalar(len);
    m.traverse(o => {
      if (!o.isMesh) return;
      o.material = Array.isArray(o.material) ? o.material.map(x => gunPartMat(x.name)) : gunPartMat(o.material.name);
      o.castShadow = false;
    });
    const bb = new THREE.Box3().setFromObject(m);
    return { obj: m, box: bb };
  }

  // 12/6 BK '단순하지만 깔끔한 캐릭터, 앞으로 스킨을 일관되게': 기본 마네킹 한 벌(Quaternius Universal Animation Library, CC0)
  const CHAR_SKINS = { bot: { main: 0x8d949c } };   // AI 봇 = 기본 회색 마네킹
  const TEAM_JOINT = { ally: 0x2f7fc0, enemy: 0xc23a4c };
  const ARM_TRACK = /^DEF-(shoulder|upper_arm|forearm|hand|f_|thumb)/;

  // 12/6 BK '로블록스 프로필 꾸미기처럼 상대에게도 보이게' + '코인 상점을 다양하게': 같은 마네킹 몸 + 몸 색 + 소품(모자·얼굴·등) + 소품 색.
  // 목록·가격은 avatar.json 한 곳(5락실 코인 상점 GAME_ITEMS 도 이 파일에서 만듦). 관절은 늘 팀색(적·아군 구분).
  // 아바타는 "몸.모자.얼굴.등.소품색" 번호 문자열로 저장·전송(새 항목은 목록 맨 뒤에만 더함).
  const AVATAR = {
    slots: [
      { k: "av_c", kn: "몸 색", items: [{ id: "charcoal", n: "차콜", v: "#3b4048", p: 0 }] },
      { k: "av_h", kn: "모자", items: [{ id: "none", n: "없음", p: 0 }] },
      { k: "av_f", kn: "얼굴", items: [{ id: "none", n: "없음", p: 0 }] },
      { k: "av_b", kn: "등", items: [{ id: "none", n: "없음", p: 0 }] },
      { k: "av_a", kn: "소품 색", items: [{ id: "black", n: "검정", v: "#2c3038", p: 0 }] },
      { k: "av_e", kn: "표정", items: [{ id: "none", n: "없음", p: 0 }] }
    ]
  };
  let AVATAR_LOADING = null, AVATAR_READY = false;   // 목록을 받기 전엔 번호를 0으로 깎지 않게(12/6 버그)
  function loadAvatarList() {
    if (AVATAR_LOADING) return AVATAR_LOADING;
    AVATAR_LOADING = fetch("avatar.json", { cache: "no-cache" }).then(r => r.json()).then(d => {
      if (d && Array.isArray(d.slots) && d.slots.length >= 5) { AVATAR.slots = d.slots; AVATAR_READY = true; }
      return AVATAR;
    }).catch(() => AVATAR);
    return AVATAR_LOADING;
  }
  // 12/6 BK '몇개 뽑아줘': Higgsfield(Tripo) 3D 소품 5개(제트팩은 모양이 엉켜 빼고 코드 모양 유지)(models/acc.glb, 색 없는 모양만 → 소품 색으로 칠함).
  // 못 불러오면 아래 코드 모양으로 그림. 노드 이름 = ACC_FIT 의 n.
  let ACC_GLTF = null, ACC_LOADING = null;
  function loadAccModels() {
    if (ACC_LOADING) return ACC_LOADING;
    if (!window.THREE_EXT?.GLTFLoader) return Promise.resolve(null);
    ACC_LOADING = new Promise(res => new window.THREE_EXT.GLTFLoader().load("models/acc.glb", g => { ACC_GLTF = g; res(g); }, undefined, () => res(null)));
    return ACC_LOADING;
  }
  // w = 가로 폭(x), y0 = 아래 끝 / y1 = 위 끝, z = 가운데 z; 등 소품은 h = 높이, yc = 가운데 y, zf = 몸쪽 앞면 z
  const ACC_FIT = {
    cowboy: { n: "hat_cowboy", w: 0.30, y0: 1.728, z: -0.008 },
    crown: { n: "hat_crown", w: 0.2, y0: 1.775, z: -0.008, gold: true },
    helmet: { n: "hat_helmet", w: 0.235, y1: 1.875, z: -0.01 },
    headset: { n: "hat_headset", w: 0.215, y1: 1.858, z: -0.005 },
    radio: { n: "back_radio", h: 0.38, yc: 1.24, zf: -0.06, back: true }
  };
  // 12/6 BK '얼굴 표정': 민얼굴 머리 앞에 2D 얼굴 그림(로블록스식). state: normal / hurt(맞음) / dead(쓰러짐)
  const FACE_TEX = {};
  function faceTexture(id, state, ink) {
    const key = `${id}_${state}_${ink}`;
    if (FACE_TEX[key]) return FACE_TEX[key];
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d");
    g.strokeStyle = g.fillStyle = ink; g.lineCap = g.lineJoin = "round"; g.lineWidth = 17;
    const EY = 106, EX = 58, MY = 174;   // 눈 높이, 눈 사이 반, 입 높이(그림 가운데 128)
    const dot = (x, y, r = 19) => { g.beginPath(); g.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2); g.fill(); };
    const line = (pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
    const arc = (x, y, r, a0, a1) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
    const L = 128 - EX, R = 128 + EX;
    if (state === "dead") {
      for (const x of [L, R]) { line([x - 13, EY - 13, x + 13, EY + 13]); line([x + 13, EY - 13, x - 13, EY + 13]); }
      line([108, MY + 4, 128, MY - 4, 148, MY + 4]);
    } else if (state === "hurt") {
      line([L - 14, EY - 10, L + 12, EY, L - 14, EY + 10]); line([R + 14, EY - 10, R - 12, EY, R + 14, EY + 10]);
      g.beginPath(); g.ellipse(128, MY + 2, 16, 12, 0, 0, Math.PI * 2); g.fill();
    } else {
      const eyes = {
        smile: () => { dot(L, EY); dot(R, EY); }, calm: () => { dot(L, EY); dot(R, EY); }, grin: () => { dot(L, EY); dot(R, EY); },
        happy: () => { arc(L, EY + 8, 16, Math.PI * 1.1, Math.PI * 1.9); arc(R, EY + 8, 16, Math.PI * 1.1, Math.PI * 1.9); },
        angry: () => { dot(L, EY + 4, 11); dot(R, EY + 4, 11); line([L - 20, EY - 24, L + 16, EY - 10]); line([R + 20, EY - 24, R - 16, EY - 10]); },
        cool: () => { line([L - 18, EY, L + 16, EY]); line([R - 16, EY, R + 18, EY]); line([L - 16, EY - 20, L + 14, EY - 18]); },
        wink: () => { dot(L, EY); arc(R, EY + 8, 16, Math.PI * 1.1, Math.PI * 1.9); },
        cat: () => { dot(L, EY); dot(R, EY); },
        star: () => { for (const x of [L, R]) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 22; g.lineTo(x + Math.cos(a) * r, EY + Math.sin(a) * r); } g.closePath(); g.fill(); } }
      };
      const mouth = {
        smile: () => arc(128, MY - 22, 26, Math.PI * 0.2, Math.PI * 0.8),
        calm: () => line([110, MY, 146, MY]),
        grin: () => { g.beginPath(); g.moveTo(100, MY - 8); g.quadraticCurveTo(128, MY + 30, 156, MY - 8); g.closePath(); g.fill(); },
        happy: () => arc(128, MY - 22, 26, Math.PI * 0.2, Math.PI * 0.8),
        angry: () => arc(128, MY + 20, 22, Math.PI * 1.25, Math.PI * 1.75),
        cool: () => line([108, MY + 2, 130, MY + 2, 150, MY - 8]),
        wink: () => arc(128, MY - 22, 26, Math.PI * 0.2, Math.PI * 0.8),
        cat: () => { arc(116, MY - 4, 12, Math.PI * 0.05, Math.PI * 0.95); arc(140, MY - 4, 12, Math.PI * 0.05, Math.PI * 0.95); },
        star: () => { g.beginPath(); g.moveTo(104, MY - 10); g.quadraticCurveTo(128, MY + 28, 152, MY - 10); g.closePath(); g.fill(); }
      };
      (eyes[id] || eyes.smile)(); (mouth[id] || mouth.smile)();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (FACE_TEX[key] = t);
  }
  const LEGACY_SKIN = { ninja: "0.0.0.0.0", vanguard: "1.0.0.0.0", phantom: "2.0.0.0.0" };
  function parseAvatar(v) {
    if (LEGACY_SKIN[v]) v = LEGACY_SKIN[v];
    const p = String(v || "").split(".").map(n => parseInt(n, 10));
    const idx = AVATAR.slots.map((sl, i) => (Number.isInteger(p[i]) && p[i] >= 0 && p[i] < sl.items.length ? p[i] : 0));
    const it = idx.map((n, i) => AVATAR.slots[i].items[n]);
    return { idx, items: it, c: it[0], h: it[1], f: it[2], b: it[3], a: it[4], e: it[5], str: idx.join(".") };
  }

  // 소품: 쉬어 있는 자세(기본 자세)의 세계 좌표로 만든 뒤 뼈에 붙임(뼈를 따라 움직임)
  function addAvatarParts(model, av) {
    const head = model.getObjectByName("DEF-head");
    const chest = model.getObjectByName("DEF-spine003");
    if (!head) return;
    model.updateMatrixWorld(true);
    const accIt = av.a;
    const acc = getMat(`av_acc_${accIt.id}`, () => new THREE.MeshStandardMaterial({ color: new THREE.Color(accIt.v || "#2c3038"), roughness: accIt.metal ? 0.3 : 0.6, metalness: accIt.metal ? 0.75 : 0.08 }));
    const dark = getMat("av_dark", () => new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.55, metalness: 0.1 }));
    const glass = getMat("av_glass", () => new THREE.MeshStandardMaterial({ color: 0x1a2a3a, roughness: 0.12, metalness: 0.6 }));
    const gold = getMat("av_gold", () => new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.85 }));
    const capeMat = getMat(`av_cape_${accIt.id}`, () => new THREE.MeshStandardMaterial({ color: new THREE.Color(accIt.v || "#2c3038"), roughness: 0.8, metalness: 0, side: THREE.DoubleSide }));
    const parts = [];
    const put = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, bone = head) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      parts.push([m, bone]);
      return m;
    };
    const dome = getGeo("av_dome", () => new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2));
    const cyl = getGeo("av_cyl", () => new THREE.CylinderGeometry(1, 1, 1, 20));
    const box = getGeo("av_box", () => new THREE.BoxGeometry(1, 1, 1));
    const cone = getGeo("av_cone", () => new THREE.ConeGeometry(1, 1, 10));
    const ring = (key, t0, len) => getGeo(key, () => new THREE.CylinderGeometry(1, 1, 1, 24, 1, true, t0, len));
    // 머리: 가운데 (0, 1.69, -0.005), 반폭 x .087, 앞 z .118, 뒤 z -.128, 정수리 y 1.829
    // Higgsfield 3D 소품이 있으면 그것을 크기·자리에 맞춰 붙이고, 없으면 코드 모양
    const glbPart = (id, mat, bone) => {
      const f = ACC_FIT[id], src = f && ACC_GLTF && ACC_GLTF.scene.getObjectByName(f.n);
      if (!src || !bone) return false;
      const o = src.clone(true);
      o.traverse(m => { if (m.isMesh) { m.material = mat; m.castShadow = true; } });
      o.position.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
      const k = f.back ? f.h / sz.y : f.w / sz.x;
      const wrap = new THREE.Group();
      o.position.set(-c.x, -c.y, -c.z); wrap.add(o); wrap.scale.setScalar(k);
      const hy = sz.y * k / 2, hz = sz.z * k / 2;
      if (f.back) wrap.position.set(0, f.yc, f.zf - hz);
      else wrap.position.set(0, f.y0 != null ? f.y0 + hy : f.y1 - hy, f.z);
      parts.push([wrap, bone]);
      return true;
    };
    const hat = glbPart(av.h.id, ACC_FIT[av.h.id]?.gold ? gold : acc, head) ? "" : av.h.id;
    if (hat === "cap") {
      put(dome, acc, 0, 1.735, -0.008, 0.098, 0.1, 0.13);
      put(cyl, acc, 0, 1.738, 0.11, 0.085, 0.012, 0.075);
    } else if (hat === "helmet") {
      put(dome, acc, 0, 1.70, -0.008, 0.112, 0.145, 0.148);
      put(ring("av_rim", 0, Math.PI * 2), dark, 0, 1.705, -0.008, 0.114, 0.022, 0.15);
    } else if (hat === "beanie") {
      put(dome, acc, 0, 1.725, -0.01, 0.1, 0.13, 0.135);
      put(ring("av_rim", 0, Math.PI * 2), acc, 0, 1.735, -0.01, 0.103, 0.04, 0.138);
    } else if (hat === "headset") {
      put(getGeo("av_band", () => new THREE.TorusGeometry(1, 0.08, 8, 24, Math.PI)), dark, 0, 1.70, -0.005, 0.1, 0.135, 0.1);
      put(cyl, acc, 0.093, 1.68, -0.005, 0.042, 0.03, 0.05, 0, 0, Math.PI / 2);
      put(cyl, acc, -0.093, 1.68, -0.005, 0.042, 0.03, 0.05, 0, 0, Math.PI / 2);
    } else if (hat === "beret") {
      put(dome, acc, 0.012, 1.765, -0.012, 0.118, 0.055, 0.14, 0, 0, -0.22);
    } else if (hat === "cowboy") {
      put(cyl, acc, 0, 1.765, -0.008, 0.125, 0.012, 0.2);                 // 챙(가운데)
      put(box, acc, 0.135, 1.778, -0.008, 0.06, 0.012, 0.28, 0, 0, 0.5);   // 양옆 말려 올라간 챙
      put(box, acc, -0.135, 1.778, -0.008, 0.06, 0.012, 0.28, 0, 0, -0.5);
      put(dome, acc, 0, 1.765, -0.008, 0.092, 0.105, 0.112);               // 둥근 머리 부분
      put(ring("av_rim", 0, Math.PI * 2), dark, 0, 1.785, -0.008, 0.094, 0.022, 0.114);
    } else if (hat === "crown") {
      put(ring("av_rim", 0, Math.PI * 2), gold, 0, 1.815, -0.008, 0.075, 0.055, 0.09);
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        put(cone, gold, Math.sin(t) * 0.073, 1.857, -0.008 + Math.cos(t) * 0.088, 0.016, 0.035, 0.016);
      }
    }
    const face = av.f.id;
    if (face === "goggles") {
      put(ring("av_band_r", 0, Math.PI * 2), dark, 0, 1.705, -0.006, 0.094, 0.025, 0.128);
      put(cyl, glass, 0.038, 1.708, 0.113, 0.032, 0.03, 0.032, Math.PI / 2, 0, 0);
      put(cyl, glass, -0.038, 1.708, 0.113, 0.032, 0.03, 0.032, Math.PI / 2, 0, 0);
    } else if (face === "visor") {
      put(ring("av_visor", -Math.PI * 0.42, Math.PI * 0.84), glass, 0, 1.70, -0.006, 0.1, 0.06, 0.134);
    } else if (face === "mask") {
      put(ring("av_mask", -Math.PI * 0.4, Math.PI * 0.8), acc, 0, 1.625, -0.006, 0.096, 0.07, 0.128);
    } else if (face === "shades") {
      put(box, glass, 0.036, 1.703, 0.112, 0.05, 0.026, 0.012, 0, 0.18, 0);
      put(box, glass, -0.036, 1.703, 0.112, 0.05, 0.026, 0.012, 0, -0.18, 0);
      put(box, dark, 0, 1.709, 0.118, 0.025, 0.006, 0.006);
    }
    const back = glbPart(av.b.id, acc, chest) ? "" : av.b.id;
    if (chest && back === "pack") {
      put(box, acc, 0, 1.25, -0.215, 0.25, 0.3, 0.11, 0, 0, 0, chest);
      put(box, dark, 0, 1.11, -0.215, 0.23, 0.05, 0.1, 0, 0, 0, chest);
    } else if (chest && back === "radio") {
      put(box, acc, 0, 1.25, -0.215, 0.24, 0.3, 0.11, 0, 0, 0, chest);
      put(box, dark, 0.0, 1.27, -0.272, 0.15, 0.12, 0.012, 0, 0, 0, chest);
      put(cyl, dark, 0.085, 1.56, -0.235, 0.006, 0.34, 0.006, 0, 0, 0, chest);
    } else if (chest && back === "jetpack") {
      put(cyl, acc, 0.075, 1.25, -0.225, 0.058, 0.3, 0.058, 0, 0, 0, chest);
      put(cyl, acc, -0.075, 1.25, -0.225, 0.058, 0.3, 0.058, 0, 0, 0, chest);
      put(cone, dark, 0.075, 1.075, -0.225, 0.045, 0.06, 0.045, Math.PI, 0, 0, chest);
      put(cone, dark, -0.075, 1.075, -0.225, 0.045, 0.06, 0.045, Math.PI, 0, 0, chest);
      put(box, dark, 0, 1.28, -0.19, 0.1, 0.2, 0.04, 0, 0, 0, chest);
    } else if (chest && back === "cape") {
      // 등을 감싸며 아래로 퍼지는 반원통(판자처럼 보이지 않게)
      put(getGeo("av_cape", () => new THREE.CylinderGeometry(0.15, 0.21, 0.66, 18, 1, true, Math.PI - 0.95, 1.9)), capeMat, 0, 1.11, -0.035, 1, 1, 1, 0, 0, 0, chest);
      put(box, capeMat, 0, 1.43, -0.16, 0.3, 0.03, 0.06, 0, 0, 0, chest);
    }
    // 표정: 머리 앞쪽을 감싸는 얇은 곡면에 얼굴 그림(투명 바탕). 밝은 몸엔 검은 선, 어두운 몸엔 흰 선
    let faceCtl = null;
    if (av.e && av.e.id !== "none") {
      const hx = parseInt(String(av.c.v || "#3b4048").slice(1), 16);
      const lum = (((hx >> 16) & 255) * 0.3 + ((hx >> 8) & 255) * 0.59 + (hx & 255) * 0.11) / 255;
      const ink = lum > 0.5 ? "#15181f" : "#f4f6f8";
      const fm = new THREE.MeshBasicMaterial({ map: faceTexture(av.e.id, "normal", ink), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      const geo = getGeo("av_face", () => new THREE.SphereGeometry(1, 20, 14, Math.PI / 2 - 0.95, 1.9, 0.95, 1.3));
      const m = new THREE.Mesh(geo, fm);
      m.position.set(0, 1.682, -0.012); m.scale.set(0.092, 0.135, 0.134);
      m.renderOrder = 2;
      parts.push([m, head]);
      let cur = "normal";
      faceCtl = { set(st) { if (st === cur) return; cur = st; fm.map = faceTexture(av.e.id, st, ink); fm.needsUpdate = true; } };
    }
    for (const [m, bone] of parts) { model.add(m); m.updateMatrixWorld(true); bone.attach(m); }
    return faceCtl;
  }

  let CHAR_GLTF = null;
  let CHAR_LOADING = null;
  let CHAR_ARM_POSE = null;   // 총 드는 팔 자세(뼈 이름 → 쿼터니언)

  function preloadSoldierModel() {
    if (CHAR_GLTF) return Promise.resolve(CHAR_GLTF);
    if (CHAR_LOADING) return CHAR_LOADING;
    if (!window.THREE_EXT?.GLTFLoader) return Promise.resolve(null);
    const loader = new window.THREE_EXT.GLTFLoader();
    const listP = Promise.all([loadAvatarList(), loadAccModels()]);
    CHAR_LOADING = new Promise(resolve => {
      loader.load("models/Mannequin.glb", gltf => listP.then(() => {
        CHAR_GLTF = gltf;
        const aim = gltf.animations.find(a => a.name === "Pistol_Idle_Loop");
        if (aim) {
          CHAR_ARM_POSE = [];
          for (const tr of aim.tracks) {
            const [bone, prop] = tr.name.split(".");
            if (prop !== "quaternion" || !ARM_TRACK.test(bone)) continue;
            const v = tr.createInterpolant().evaluate(0.5);
            CHAR_ARM_POSE.push([bone, new THREE.Quaternion(v[0], v[1], v[2], v[3])]);
          }
        }
        resolve(gltf);
      }), undefined, () => resolve(null));
    });
    return CHAR_LOADING;
  }

  function createRiggedSoldierMesh(team, skin = "ninja") {
    if (!CHAR_GLTF || !window.THREE_EXT?.SkeletonUtils) return null;
    const group = new THREE.Group();
    const model = window.THREE_EXT.SkeletonUtils.clone(CHAR_GLTF.scene);
    group.add(model);   // 모델이 +Z를 봄 = 그룹 앞쪽

    const glowCol = team === "ally" ? 0x38bdf8 : 0xfb4966;
    // skin: "bot" = AI 회색 마네킹, 그 밖엔 아바타 문자열(예전 ninja/vanguard/phantom 도 받음)
    const av = skin === "bot" ? null : parseAvatar(skin);
    const bodyCol = av ? new THREE.Color(av.c.v || "#3b4048").getHex() : CHAR_SKINS.bot.main;
    const metal = !!(av && av.c.metal);
    const mainMat = getMat(`char_main_${bodyCol}_${metal ? 1 : 0}`, () => new THREE.MeshStandardMaterial({ color: bodyCol, roughness: metal ? 0.3 : 0.62, metalness: metal ? 0.75 : 0.05 }));
    const jointMat = getMat(`char_joint_${team}`, () => new THREE.MeshStandardMaterial({ color: TEAM_JOINT[team] || TEAM_JOINT.enemy, roughness: 0.5, metalness: 0.05 }));
    // 맞을 때 몸 전체가 팀색으로 잠깐 빛나도록 캐릭터마다 재질을 따로 둠(공용 재질이면 같은 색 모두가 빛남)
    const myMain = mainMat.clone(), myJoint = jointMat.clone();
    model.traverse(obj => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.material = /joint/i.test(obj.material?.name || "") ? myJoint : myMain;
    });
    let glowAt = -1;   // 실제 시간 기준(얼어서 동작이 멈춰도 빛은 꺼지게)
    const glowHex = team === "ally" ? 0x38bdf8 : 0xff4466;
    const face = av ? addAvatarParts(model, av) : null;
    let faceT = 0;

    const ring = new THREE.Mesh(
      getGeo("rig_ring", () => new THREE.RingGeometry(0.42, 0.56, 20)),
      new THREE.MeshBasicMaterial({ color: glowCol, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);

    const hitboxMat = getMat("rig_hitbox", () => new THREE.MeshBasicMaterial({ visible: false }));
    const headHit = new THREE.Mesh(getGeo("rig_head_hb", () => new THREE.SphereGeometry(0.22, 6, 6)), hitboxMat);
    headHit.position.set(0, 1.65, 0);
    headHit.userData.part = "head";
    const bodyHit = new THREE.Mesh(getGeo("rig_body_hb", () => new THREE.CapsuleGeometry(0.28, 0.85, 4, 6)), hitboxMat);
    bodyHit.position.set(0, 0.95, 0);
    bodyHit.userData.part = "body";
    group.add(headHit, bodyHit);

    const iceCage = new THREE.Mesh(
      getGeo("op_ice", () => new THREE.DodecahedronGeometry(1.15, 0)),
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.45,
        transparent: true, opacity: 0.52, roughness: 0.08, metalness: 0.25
      })
    );
    iceCage.position.y = 1.0;
    iceCage.scale.set(0.75, 1.15, 0.75);
    iceCage.visible = false;
    group.add(iceCage);

    const clip = n => CHAR_GLTF.animations.find(a => a.name === n);
    const mixer = new THREE.AnimationMixer(model);
    const actions = { current: "idle" };
    const map = { idle: "Idle_Loop", walk: "Walk_Loop", run: "Jog_Fwd_Loop", crouch: "Crouch_Idle_Loop", crouchWalk: "Crouch_Fwd_Loop", jump: "Jump_Loop" };
    for (const k in map) {
      const c = clip(map[k]);
      if (c) actions[k] = mixer.clipAction(c);
    }
    if (!actions.walk) actions.walk = actions.idle;
    if (!actions.run) actions.run = actions.walk;
    if (!actions.crouch) actions.crouch = actions.idle;
    if (!actions.crouchWalk) actions.crouchWalk = actions.walk;
    actions.idle.play();
    // 한 번만 도는 동작: 맞았을 때 움찔(다른 동작과 섞임), 쓰러질 때
    const hitClip = clip("Hit_Chest"), deathClip = clip("Death01");
    const hitAct = hitClip ? mixer.clipAction(hitClip) : null;
    const deathAct = deathClip ? mixer.clipAction(deathClip) : null;
    if (hitAct) { hitAct.setLoop(THREE.LoopOnce, 1); hitAct.clampWhenFinished = false; }
    if (deathAct) { deathAct.setLoop(THREE.LoopOnce, 1); deathAct.clampWhenFinished = true; }
    let dead = false;
    function playHit() {
      if (dead) return;
      glowAt = performance.now();
      if (!hitAct) return;
      hitAct.reset(); hitAct.setEffectiveWeight(0.7); hitAct.fadeIn(0.04).play();
      if (face) { face.set("hurt"); faceT = 0.6; }
      hitAct.fadeOut(0.3);
    }
    function playDeath() {
      if (!deathAct || dead) return false;
      dead = true;
      for (const k of ["idle", "walk", "run", "crouch", "crouchWalk", "jump"]) actions[k]?.fadeOut(0.15);
      deathAct.reset().fadeIn(0.12).play();
      if (face) face.set("dead");
      weaponAnchor.visible = false;
      return true;
    }

    const byName = n => model.getObjectByName(n);
    const rightArmBone = byName("DEF-upper_armR");
    const rightForeArmBone = byName("DEF-forearmR");
    const leftArmBone = byName("DEF-upper_armL");
    const spineBone = byName("DEF-spine003");
    const handR = byName("DEF-handR");
    const armPose = (CHAR_ARM_POSE || []).map(([n, q]) => [byName(n), q]).filter(p => p[0]);

    // 총: 오른손 위치를 따라가고 총구는 늘 앞(+Z)
    const weaponAnchor = new THREE.Group();
    weaponAnchor.position.set(-0.12, 1.2, 0.36);
    weaponAnchor.rotation.y = Math.PI;
    const muzzleFlash = makeMuzzleFlash(0.55);
    muzzleFlash.position.set(0, 0.02, -0.58);
    muzzleFlash.visible = false;
    weaponAnchor.add(muzzleFlash);
    const bm = cloneGunModel(team === "ally" ? "m4" : "ak47", 0.86);
    if (bm) {
      // 손잡이(앞에서 36%)가 손에 오도록
      bm.obj.position.set(0, 0.05 - bm.box.max.y, 0.86 * (0.5 - 0.36));
      weaponAnchor.add(bm.obj);
    } else {
      const gunMat = getMat("bot_gun_mat", () => new THREE.MeshLambertMaterial({ color: 0x1e293b }));
      const gunBody = new THREE.Mesh(getGeo("bot_gun_body", () => new THREE.BoxGeometry(0.08, 0.11, 0.48)), gunMat);
      gunBody.position.z = -0.12;
      weaponAnchor.add(gunBody);
    }
    group.add(weaponAnchor);

    // 매 프레임(믹서 다음): 총을 들고 있을 때 팔을 총 드는 자세로, 총은 오른손에
    const _v = new THREE.Vector3();
    let holdW = 1;
    function postAnimate(dt, gunVisible, kick) {
      if (dead) { weaponAnchor.visible = false; return; }
      if (faceT > 0 && (faceT -= dt) <= 0 && face) face.set("normal");
      if (glowAt >= 0) {
        const t = Math.max(0, 1 - (performance.now() - glowAt) / 200);
        const k = t * t;
        for (const m of [myMain, myJoint]) { m.emissive.setHex(glowHex); m.emissiveIntensity = 0.6 * k; }
        if (t <= 0) glowAt = -1;
      }
      holdW += ((gunVisible ? 1 : 0) - holdW) * Math.min(1, dt * 10);
      if (holdW > 0.01) for (const [b, q] of armPose) b.quaternion.slerp(q, holdW);
      if (handR) {
        model.updateMatrixWorld(true);
        handR.getWorldPosition(_v);
        group.worldToLocal(_v);
        weaponAnchor.position.set(_v.x, _v.y + 0.02, _v.z + 0.06 - kick * 0.12);
      }
      weaponAnchor.rotation.x = -kick * 0.3;
    }

    return {
      group,
      bodyPivot: model,
      iceCage,
      weaponAnchor,
      muzzleFlash,
      rightArmBone,
      rightForeArmBone,
      leftArmBone,
      spineBone,
      mixer,
      actions,
      hasCrouchAnim: true,
      postAnimate,
      playHit,
      bodyColor: bodyCol,
      playDeath,
      isDead: () => dead,
      head: headHit,
      torso: bodyHit,
      legs: bodyHit
    };
  }

  // External Draco-Compressed .GLB Model Loader (Ready for Blender / Meshy exports)
  async function loadCompressedGLB(url, dracoDecoderPath = "https://www.gstatic.com/draco/versioned/decoders/1.5.7/") {
    if (!window.THREE_EXT?.GLTFLoader) return null;
    const loader = new window.THREE_EXT.GLTFLoader();
    if (window.THREE_EXT.DRACOLoader) {
      const draco = new window.THREE_EXT.DRACOLoader();
      draco.setDecoderPath(dracoDecoderPath);
      loader.setDRACOLoader(draco);
    }
    return new Promise((resolve, reject) => {
      loader.load(url, gltf => resolve(gltf.scene), undefined, reject);
    });
  }

  // 8. Stylized Smooth Trees (4 vibrant color palettes) & Multi-Colored Rocks
  function createStylizedTree(style = "emerald", scale = 1.0) {
    const palettes = {
      emerald: { main: 0x22c55e, sub: 0x16a34a, trunk: 0x78350f },
      autumn: { main: 0xf97316, sub: 0xea580c, trunk: 0x713f12 },
      sakura: { main: 0xf472b6, sub: 0xec4899, trunk: 0x57534e },
      pine: { main: 0x0d9488, sub: 0x115e59, trunk: 0x451a03 }
    };
    const pal = palettes[style] || palettes.emerald;
    const group = new THREE.Group();
    group.name = "Tree_" + style;

    const trunkMat = getMat("treeTrunk_" + pal.trunk, () => new THREE.MeshLambertMaterial({ color: pal.trunk }));
    const leafMat1 = getMat("treeLeaf1_" + style, () => new THREE.MeshLambertMaterial({ color: pal.main }));
    const leafMat2 = getMat("treeLeaf2_" + style, () => new THREE.MeshLambertMaterial({ color: pal.sub }));

    const trunk = new THREE.Mesh(getGeo("treeTrunkGeo", () => new THREE.CylinderGeometry(0.32, 0.48, 2.8, 14)), trunkMat);
    trunk.position.y = 1.4;
    group.add(trunk);

    if (style === "pine") {
      const c1 = new THREE.Mesh(getGeo("pineCone1", () => new THREE.ConeGeometry(1.75, 2.4, 16)), leafMat2);
      c1.position.y = 3.2;
      const c2 = new THREE.Mesh(getGeo("pineCone2", () => new THREE.ConeGeometry(1.35, 2.1, 16)), leafMat1);
      c2.position.y = 4.4;
      const c3 = new THREE.Mesh(getGeo("pineCone3", () => new THREE.ConeGeometry(0.90, 1.6, 16)), leafMat1);
      c3.position.y = 5.4;
      group.add(c1, c2, c3);
    } else {
      const crown1 = new THREE.Mesh(getGeo("treeCrown1", () => new THREE.SphereGeometry(1.55, 16, 12)), leafMat2);
      crown1.position.set(0, 3.6, 0);
      crown1.scale.set(1.15, 0.85, 1.15);
      const crown2 = new THREE.Mesh(getGeo("treeCrown2", () => new THREE.SphereGeometry(1.22, 16, 12)), leafMat1);
      crown2.position.set(0.65, 4.1, 0.35);
      const crown3 = new THREE.Mesh(getGeo("treeCrown3", () => new THREE.SphereGeometry(1.12, 16, 12)), leafMat1);
      crown3.position.set(-0.62, 3.9, -0.35);
      group.add(crown1, crown2, crown3);
    }

    group.scale.setScalar(scale);
    return { group, r: 0.55 * scale, h: 5.5 * scale };
  }

  function createStylizedRock(colorHex = 0x64748b, scale = 1.0) {
    const group = new THREE.Group();
    group.name = "Rock_" + colorHex.toString(16);

    const rockMat = getMat("rockMat_" + colorHex, () => new THREE.MeshLambertMaterial({ color: colorHex }));
    const boulderGeo = getGeo("rockBoulderSmooth", () => {
      const g = new THREE.IcosahedronGeometry(1.0, 2);
      g.computeVertexNormals();
      return g;
    });

    const main = new THREE.Mesh(boulderGeo, rockMat);
    main.position.set(0, 0.65, 0);
    main.scale.set(1.25, 0.85, 1.1);
    const sub1 = new THREE.Mesh(boulderGeo, rockMat);
    sub1.position.set(0.75, 0.42, 0.35);
    sub1.scale.set(0.75, 0.55, 0.72);
    const sub2 = new THREE.Mesh(boulderGeo, rockMat);
    sub2.position.set(-0.68, 0.38, -0.38);
    sub2.scale.set(0.68, 0.50, 0.65);

    group.add(main, sub1, sub2);
    group.scale.setScalar(scale);
    return { group, w: 2.3 * scale, h: 1.5 * scale, d: 2.1 * scale };
  }

  // 2026-12-15 네온 듀얼 전용 추가(에잇섬은 부르지 않음, createWeaponModel 은 그대로).
  // 긴 총은 받치는 왼손이 총 몸통 밑에 묻혀 '한 손만 보인다'는 지적(비평 r4·감독관) →
  // createWeaponModel 이 만든 왼팔을 떼고, 같은 재질로 총 옆면(화면 쪽)을 쥐고 팔이 화면 왼쪽 아래에서 들어오게 다시 붙임.
  // 손 위치만 바뀌고 총구 위치·총 모양·반동 값은 그대로.
  const SUPPORT_REFIT = { pulse: 1, ak47: 1, m4: 1, sniper: 1, shotgun: 1, icegun: 1 };
  function refitSupportArm(built, weaponId) {
    if (!built || !built.group || !SUPPORT_REFIT[weaponId]) return false;
    const g = built.group;
    const old = g.children.find(o => o.isGroup && o.position.x < -0.2 && o.children.length >= 5);
    if (!old) return false;
    const [sleeve, bracer, cuff, led, handGroup] = old.children;
    if (!sleeve || !sleeve.material || !handGroup || !handGroup.isGroup) return false;
    const hand = handGroup.position.clone().applyQuaternion(old.quaternion).add(old.position);
    const mats = { sleeveMat: sleeve.material, bracerMat: bracer.material, gloveMat: cuff.material, glowMat: led.material };
    g.remove(old);
    const handPos = new THREE.Vector3(-0.034, hand.y + 0.004, hand.z);
    const elbowPos = new THREE.Vector3(-0.40, -0.33, hand.z + 0.42);
    addTacticalArm(g, handPos, elbowPos, mats, { isLeft: true, scale: 1.0, fingerSpread: 1.1 });
    return true;
  }

  return {
    refitSupportArm,
    makeMuzzleFlash,
    createEnvironmentMap,
    createSmoothBox,
    createTextures,
    createWeaponModel,
    createOperatorMesh,
    preloadSoldierModel,
    preloadGunModels,
    cloneGunModel,
    createRiggedSoldierMesh,
    AVATAR,
    parseAvatar,
    loadAvatarList,
    avatarReady: () => AVATAR_READY,
    loadAccModels,
    loadCompressedGLB,
    createSkyDome,
    createArenaSkyline,
    duskPalette,
    sunsetPalette,
    SCENE_NAMES,
    scenePalette,
    createDuskSkyDome,
    createDuskSkyline,
    createGroundBlob,
    createTeamAura,
    createBodyAura,
    createArenaFloorDetails,
    createFloorWear,
    createTacticalCrate,
    createEnergyBarrel,
    createNeonArch,
    createArenaBanner,
    createStylizedTree,
    createStylizedRock
  };
})();
