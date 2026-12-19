/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬 4차(12/19): 결투장 새 맵 2종(학교 옥상 · 목욕탕) 3D 그리기(island-world.js build 가 world.arena 이면 여기로 넘김).
// 새 이미지 파일 없음: 코드 캔버스 텍스처 + 기존 CC0 tex/town 텍스처 재사용. 삼각형 수를 소금장터보다 훨씬 적게 유지해 폰 성능 보호.
window.ISLE_ARENA = (() => {
  "use strict";
  let THREE;

  function cTex(w, h, draw, repX, repY) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (repX) t.repeat.set(repX, repY || repX);
    t.anisotropy = 4;
    return t;
  }

  function signTex(text, bg, fg, sub) {
    return cTex(512, 128, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "bold 46px sans-serif";
      g.fillText(text, w / 2, sub ? h * 0.42 : h / 2);
      if (sub) { g.font = "bold 22px sans-serif"; g.globalAlpha = 0.8; g.fillText(sub, w / 2, h * 0.76); }
    });
  }

  function softSteamTex() {
    return cTex(128, 128, (g, w, h) => {
      const r = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
      r.addColorStop(0, "rgba(245,252,255,0.55)");
      r.addColorStop(0.5, "rgba(232,246,255,0.22)");
      r.addColorStop(1, "rgba(220,240,255,0)");
      g.fillStyle = r; g.fillRect(0, 0, w, h);
    });
  }

  function build(world, opts, H) {
    THREE = window.THREE;
    const A = world.arena, kind = A.kind, G = A.G, mobile = !!opts.mobile;
    const root = new THREE.Group();
    const vid = H.VARIANTS[opts.variant] ? opts.variant : "day";
    const V = H.VARIANTS[vid];
    H.WET_U.value = V.wet || 0;

    const sunDir = new THREE.Vector3(...V.sun).normalize();
    const fog = new THREE.FogExp2(kind === "bath" ? "#d6e6ee" : V.fog[0], kind === "bath" ? 0.0022 : V.fog[1] * 0.85);
    const sky = H.makeSky(V.sky, sunDir);
    root.add(sky);

    // ───────── 재질 도우미 ─────────
    const std = (col, r = 0.82, m = 0.05, ex) => H.lit(new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: r, metalness: m }, ex || {})), kind === "bath" ? 0.14 : 0.07, 0.16);
    const addMesh = (geo, mat, x, y, z, ry = 0, cast = true, recv = true) => {
      const o = new THREE.Mesh(geo, mat);
      o.position.set(x, y, z); if (ry) o.rotation.y = ry;
      o.castShadow = cast && !mobile; o.receiveShadow = recv;
      root.add(o);
      return o;
    };
    const addBoxM = (w, h, d, mat, x, y, z, ry = 0, cast = true) => addMesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry, cast, true);

    let riseWater = null;
    const steamSprites = [];

    if (kind === "roof") {
      // ───────── 학교 옥상 (물결중학교 4층 옥상) ─────────
      const roofTex = cTex(512, 512, (g, w, h) => {
        g.fillStyle = "#3f745c"; g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(25,52,40,0.28)"; g.lineWidth = 3;
        for (let i = 0; i <= 8; i++) { const p = i * w / 8; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
        for (let i = 0; i < 600; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.045)"; g.fillRect((i * 73) % w, (i * 137) % h, 4, 4); }
      }, 8, 6);
      const concTex = cTex(256, 256, (g, w, h) => {
        g.fillStyle = "#c8c5bc"; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"; g.fillRect((i * 53) % w, (i * 97) % h, 3, 3); }
        g.strokeStyle = "rgba(80,78,72,0.2)"; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
      }, 4, 2);
      const acTex = cTex(256, 128, (g, w, h) => {
        g.fillStyle = "#d8dce0"; g.fillRect(0, 0, w, h);
        g.strokeStyle = "#8a929a"; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
        for (const cx of [w * 0.25, w * 0.75]) {
          g.fillStyle = "#2b3238"; g.beginPath(); g.arc(cx, h * 0.52, h * 0.34, 0, Math.PI * 2); g.fill();
          g.strokeStyle = "#7c858e"; g.lineWidth = 3;
          for (let r = 10; r < h * 0.34; r += 9) { g.beginPath(); g.arc(cx, h * 0.52, r, 0, Math.PI * 2); g.stroke(); }
        }
      }, 3, 1);
      const contTex = cTex(256, 256, (g, w, h) => {
        g.fillStyle = "#2c6172"; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 16) { g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(x, 0, 5, h); g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x + 5, 0, 3, h); }
      }, 2, 1);
      const facTex = cTex(256, 256, (g, w, h) => {
        g.fillStyle = "#d8d1c2"; g.fillRect(0, 0, w, h);
        for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
          g.fillStyle = "#3f586b"; g.fillRect(col * 64 + 10, row * 64 + 14, 44, 34);
          g.strokeStyle = "#e8e4da"; g.lineWidth = 3; g.strokeRect(col * 64 + 10, row * 64 + 14, 44, 34);
        }
      }, 6, 1);

      const mFloor = std("#ffffff", 0.82, 0.04, { map: roofTex });
      const mConc = std("#ffffff", 0.88, 0.04, { map: concTex });
      const mCap = std("#dcd9d0", 0.78, 0.05);
      const mStair = std("#e8e4da", 0.85, 0.04, { map: concTex });
      const mTrim = std("#424b54", 0.55, 0.35);
      const mTank = std("#8ea9ba", 0.36, 0.62);
      const mTankLeg = std("#4a5560", 0.55, 0.5);
      const mCont = std("#ffffff", 0.65, 0.32, { map: contTex });
      const mAC = std("#ffffff", 0.6, 0.25, { map: acTex });
      const mSoil = std("#4e3e2d", 0.96, 0);
      const mLeaf = std("#46753e", 0.88, 0);
      const mFac = std("#ffffff", 0.88, 0.02, { map: facTex });

      // 옥상 바닥 + 4층 건물 몸통(아래로 이어짐)
      addBoxM(A.hw * 2, 0.6, A.hd * 2, mFloor, 0, G - 0.3, 0, 0, false);
      addBoxM(A.hw * 2 + 0.4, G - 0.6, A.hd * 2 + 0.4, mFac, 0, (G - 0.6) / 2, 0, 0, false);

      // 아래 운동장 + 동네 저폴리 풍경 (삼각형 아주 적음)
      const yardTex = cTex(512, 512, (g, w, h) => {
        g.fillStyle = "#8d9984"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#c7b28a"; g.fillRect(w * 0.14, h * 0.14, w * 0.72, h * 0.72);
        g.strokeStyle = "rgba(255,255,255,0.68)"; g.lineWidth = 6;
        g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.28, h * 0.22, 0, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.22, h * 0.16, 0, 0, Math.PI * 2); g.stroke();
      });
      const yard = new THREE.Mesh(new THREE.PlaneGeometry(340, 340).rotateX(-Math.PI / 2), std("#ffffff", 0.95, 0, { map: yardTex }));
      yard.position.y = 0.02; yard.receiveShadow = false; root.add(yard);

      // 주변 동네 건물 실루엣(저폴리 상자 18개)
      const nbColors = ["#cfc9be", "#b8c0c4", "#d8c8b6", "#adb8be", "#c9beb0"];
      const nbSpots = [
        [-72, -55, 22, 16, 14], [-30, -68, 28, 14, 18], [26, -66, 24, 16, 13], [74, -52, 22, 18, 20],
        [-78, 0, 20, 24, 15], [78, 4, 22, 26, 17], [-74, 54, 24, 18, 14], [-24, 68, 26, 16, 19],
        [32, 66, 28, 16, 12], [76, 56, 20, 20, 16], [-115, -35, 26, 26, 22], [116, -28, 28, 22, 24],
        [-112, 34, 24, 24, 18], [114, 36, 26, 24, 21], [0, -108, 36, 20, 22], [0, 108, 34, 22, 18],
      ];
      nbSpots.forEach(([bx, bz, bw, bd, bh], idx) => {
        const bm = std(nbColors[idx % nbColors.length], 0.9, 0.02);
        addBoxM(bw, bh, bd, bm, bx, bh / 2, bz, 0, false);
      });

      // 시뮬 항목 그대로 3D 배치
      for (const it of A.items) {
        if (it.k === "parapet") {
          addBoxM(it.hw * 2, it.h, it.hd * 2, mConc, it.x, G + it.h / 2, it.z, 0, true);
          addBoxM(it.hw * 2 + 0.14, 0.12, it.hd * 2 + 0.14, mCap, it.x, G + it.h + 0.06, it.z, 0, false);
        } else if (it.k === "stairwall") {
          addBoxM(it.hw * 2, it.h, it.hd * 2, mStair, it.x, G + it.yOff + it.h / 2, it.z, 0, true);
        } else if (it.k === "stairroof") {
          addBoxM(it.hw * 2, it.h, it.hd * 2, mConc, it.x, G + it.yOff + it.h / 2, it.z, 0, true);
        } else if (it.k === "stairhouse") {
          // 계단실 양쪽 문틀 + 가상 학교 옥상 표지판
          for (const sx of [-1, 1]) {
            addBoxM(0.42, 2.38, 0.12, mTrim, sx * it.hw, G + 1.19, -1.2, 0, false);
            addBoxM(0.42, 2.38, 0.12, mTrim, sx * it.hw, G + 1.19, 1.2, 0, false);
            addBoxM(0.46, 0.12, 2.52, mTrim, sx * it.hw, G + 2.38, 0, 0, false);
            const signM = std("#ffffff", 0.5, 0.1, { map: signTex("물결중학교 옥상", "#1e3a4c", "#f4ecd8", "MULGYEOL MIDDLE SCHOOL") });
            addBoxM(0.08, 0.62, 2.6, signM, sx * (it.hw + 0.32), G + 2.95, 0, 0, false);
          }
        } else if (it.k === "tank") {
          // 물탱크 다리 + 원통 탱크 + 윗덮개
          for (const [lx, lz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
            addBoxM(0.22, 1.2, 0.22, mTankLeg, it.x + lx, G + 0.6, it.z + lz, 0, true);
          }
          addMesh(new THREE.CylinderGeometry(it.r, it.r, it.h - 1.1, 16), mTank, it.x, G + 1.1 + (it.h - 1.1) / 2, it.z, 0, true, true);
          addMesh(new THREE.CylinderGeometry(it.r * 0.35, it.r * 0.35, 0.25, 10), mTankLeg, it.x, G + it.h + 0.1, it.z, 0, false, true);
        } else if (it.k === "container") {
          addBoxM(it.hw * 2, it.h, it.hd * 2, mCont, it.x, G + it.h / 2, it.z, 0, true);
          addBoxM(it.hw * 2 + 0.12, 0.16, it.hd * 2 + 0.12, mTrim, it.x, G + it.h - 0.08, it.z, 0, false);
        } else if (it.k === "acrow") {
          addBoxM(it.hw * 2, it.h, it.hd * 2, mAC, it.x, G + it.h / 2, it.z, 0, true);
        } else if (it.k === "planter") {
          addBoxM(it.hw * 2, it.h, it.hd * 2, mConc, it.x, G + it.h / 2, it.z, 0, true);
          addBoxM(it.hw * 1.75, 0.12, it.hd * 1.75, mSoil, it.x, G + it.h + 0.02, it.z, 0, false);
          for (let k = -1; k <= 1; k++) {
            addMesh(new THREE.DodecahedronGeometry(0.42, 0), mLeaf, it.x, G + it.h + 0.32, it.z + k * (it.hd * 0.55), k, false, true);
          }
        } else if (it.k === "clothesline") {
          for (const dx of [-it.span / 2, it.span / 2]) {
            addMesh(new THREE.CylinderGeometry(0.06, 0.08, 2.1, 8), mTankLeg, it.x + dx, G + 1.05, it.z, 0, false, true);
          }
          addBoxM(it.span, 0.03, 0.03, mTrim, it.x, G + 1.98, it.z, 0, false);
          const cols = ["#f4f2eb", "#9fc4df", "#e8c49a", "#d9e6d2"];
          for (let k = 0; k < 4; k++) {
            addBoxM(0.85, 0.72, 0.04, std(cols[k], 0.9, 0), it.x - 2.1 + k * 1.4, G + 1.56, it.z, 0, false);
          }
        }
      }

      // 옥상 높이까지 차오르는 밀물 수면 연출
      const wMat = new THREE.MeshStandardMaterial({ color: "#2ea8c4", roughness: 0.22, metalness: 0.15, transparent: true, opacity: 0.62, side: THREE.DoubleSide });
      riseWater = new THREE.Mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), wMat);
      riseWater.position.y = 2.0; riseWater.renderOrder = 2;
      root.add(riseWater);
    } else {
      // ───────── 목욕탕 (바닷바람 목욕탕 1층) ─────────
      const floorTex = cTex(512, 512, (g, w, h) => {
        g.fillStyle = "#dce6ea"; g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(95,125,140,0.34)"; g.lineWidth = 2;
        for (let i = 0; i <= 16; i++) { const p = i * w / 16; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
          if ((x + y) % 5 === 0) { g.fillStyle = "rgba(130,175,195,0.16)"; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); }
        }
      }, 12, 10);
      const wallTileTex = cTex(256, 256, (g, w, h) => {
        g.fillStyle = "#f2f6f8"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#76b0ca"; g.fillRect(0, h * 0.56, w, h * 0.44);
        g.fillStyle = "#4c89a6"; g.fillRect(0, h * 0.54, w, h * 0.04);
        g.strokeStyle = "rgba(45,80,100,0.22)"; g.lineWidth = 2;
        for (let i = 0; i <= 8; i++) { const p = i * w / 8; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
      }, 6, 1);
      const lockerTex = cTex(256, 256, (g, w, h) => {
        g.fillStyle = "#c9bfa8"; g.fillRect(0, 0, w, h);
        g.strokeStyle = "#6e6554"; g.lineWidth = 4;
        for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) {
          const x = c * 64 + 3, y = r * 128 + 3;
          g.strokeRect(x, y, 58, 122);
          g.fillStyle = "#8a806c"; g.fillRect(x + 12, y + 14, 34, 4); g.fillRect(x + 12, y + 22, 34, 4);
          g.fillStyle = "#3c4248"; g.fillRect(x + 44, y + 58, 6, 14);
        }
      }, 2, 1);
      const woodTex = cTex(256, 256, (g, w, h) => {
        g.fillStyle = "#b9844e"; g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 24) {
          g.fillStyle = y % 48 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.06)"; g.fillRect(0, y, w, 22);
          g.fillStyle = "rgba(65,38,16,0.3)"; g.fillRect(0, y + 22, w, 2);
        }
      }, 3, 2);
      const drainTex = cTex(128, 128, (g, w, h) => {
        g.fillStyle = "#525b62"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#1c2429";
        for (let x = 14; x < w - 10; x += 18) g.fillRect(x, 12, 8, h - 24);
      });

      const mFloor = std("#ffffff", 0.58, 0.06, { map: floorTex });
      const mWall = std("#ffffff", 0.65, 0.05, { map: wallTileTex });
      const mPillar = std("#a8d0e2", 0.55, 0.06, { map: wallTileTex });
      const mLocker = std("#ffffff", 0.6, 0.25, { map: lockerTex });
      const mWood = std("#ffffff", 0.78, 0.04, { map: woodTex });
      const mSauna = std("#d8a66e", 0.82, 0.02, { map: woodTex });
      const mCounter = std("#8e623a", 0.72, 0.05, { map: woodTex });
      const mPoolHot = new THREE.MeshStandardMaterial({ color: "#3ab2bd", roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.76 });
      const mPoolCold = new THREE.MeshStandardMaterial({ color: "#2b86c8", roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.76 });
      const mRim = std("#e8f0f4", 0.5, 0.08);
      const mBeam = std("#dce4e8", 0.75, 0.05);
      const mDrain = std("#ffffff", 0.45, 0.55, { map: drainTex });

      // 바닥 타일
      addBoxM(A.hw * 2, 0.5, A.hd * 2, mFloor, 0, G - 0.25, 0, 0, false);
      // 천장 보 + 채광창(실내 느낌 + 밝은 시인성)
      for (const bx of [-16, -6, 6, 16]) addBoxM(0.65, 0.45, A.hd * 2, mBeam, bx, G + 5.15, 0, 0, false);
      for (const bz of [-11.8, 0, 11.2]) addBoxM(A.hw * 2, 0.45, 0.65, mBeam, 0, G + 5.15, bz, 0, false);
      // 가상 목욕탕 간판(카운터 위)
      const bSign = std("#ffffff", 0.45, 0.08, { map: signTex("바닷바람 목욕탕", "#225a78", "#f7f4eb", "온탕 · 냉탕 · 사우나") });
      addBoxM(5.4, 0.95, 0.14, bSign, 0, G + 3.6, -11.8, 0, false);

      const sTex = softSteamTex();
      for (const it of A.items) {
        if (it.k === "outerwall" || it.k === "tilewall") {
          addBoxM(it.hw * 2, it.h, it.hd * 2, mWall, it.x, G + it.yOff + it.h / 2, it.z, 0, true);
        } else if (it.k === "counter") {
          addBoxM(it.hw * 2, it.h, it.hd * 2, mCounter, it.x, G + it.h / 2, it.z, 0, true);
          addBoxM(it.hw * 2 + 0.18, 0.08, it.hd * 2 + 0.18, mRim, it.x, G + it.h + 0.04, it.z, 0, false);
        } else if (it.k === "bench" || it.k === "platform") {
          addBoxM(it.hw * 2, it.h, it.hd * 2, mWood, it.x, G + it.h / 2, it.z, 0, true);
        } else if (it.k === "locker") {
          addBoxM(it.hw * 2, it.h, it.hd * 2, mLocker, it.x, G + it.h / 2, it.z, 0, true);
        } else if (it.k === "pillar") {
          addBoxM(it.hw * 2, it.h, it.hd * 2, mPillar, it.x, G + it.h / 2, it.z, 0, true);
        } else if (it.k === "saunawall" || it.k === "saunaroof") {
          addBoxM(it.hw * 2, it.h, it.hd * 2, mSauna, it.x, G + it.yOff + it.h / 2, it.z, 0, true);
        } else if (it.k === "sauna") {
          const sLbl = std("#ffffff", 0.5, 0.05, { map: signTex(it.side < 0 ? "건식 사우나" : "습식 사우나", "#6b3f1e", "#ffe8bf") });
          addBoxM(2.1, 0.48, 0.08, sLbl, it.x, G + 2.62, it.z - it.hd - 0.18, 0, false);
        } else if (it.k === "pool") {
          // 큰 탕 얕은 물 + 낮은 타일 턱(시각용)
          const wm = it.hot ? mPoolHot : mPoolCold;
          const surf = new THREE.Mesh(new THREE.PlaneGeometry(it.hw * 2 - 0.4, it.hd * 2 - 0.4).rotateX(-Math.PI / 2), wm);
          surf.position.set(it.x, G + 0.08, it.z); surf.receiveShadow = true; root.add(surf);
          const rw = 0.22, rh = 0.14;
          addBoxM(it.hw * 2, rh, rw, mRim, it.x, G + rh / 2, it.z - it.hd, 0, false);
          addBoxM(it.hw * 2, rh, rw, mRim, it.x, G + rh / 2, it.z + it.hd, 0, false);
          addBoxM(rw, rh, it.hd * 2, mRim, it.x - it.hw, G + rh / 2, it.z, 0, false);
          addBoxM(rw, rh, it.hd * 2, mRim, it.x + it.hw, G + rh / 2, it.z, 0, false);
          // 가벼운 김 서림 효과(적이 잘 보이도록 옅게, 폰은 수량 절감)
          const nSt = mobile ? (it.hot ? 6 : 3) : (it.hot ? 11 : 6);
          for (let i = 0; i < nSt; i++) {
            const sm = new THREE.SpriteMaterial({ map: sTex, transparent: true, opacity: it.hot ? 0.16 : 0.1, depthWrite: false });
            const sp = new THREE.Sprite(sm);
            const ox = it.x + (((i * 37) % 10) / 10 - 0.5) * (it.hw * 1.5);
            const oz = it.z + (((i * 53) % 10) / 10 - 0.5) * (it.hd * 1.5);
            const sc = 2.6 + (i % 3) * 0.9;
            sp.scale.set(sc, sc * 0.7, 1);
            sp.position.set(ox, G + 0.9 + (i % 4) * 0.45, oz);
            sp.userData = { ox, oz, ph: i * 1.1, baseY: G + 0.7 };
            root.add(sp);
            steamSprites.push(sp);
          }
        } else if (it.k === "drain") {
          addBoxM(0.85, 0.04, 0.85, mDrain, it.x, G + 0.02, it.z, 0, false);
        }
      }

      // 바닥 배수구에서 차오르는 밀물 수면 연출
      const dMat = new THREE.MeshStandardMaterial({ color: "#34b6d1", roughness: 0.2, metalness: 0.12, transparent: true, opacity: 0.58, side: THREE.DoubleSide });
      riseWater = new THREE.Mesh(new THREE.PlaneGeometry(A.hw * 2 - 0.5, A.hd * 2 - 0.5).rotateX(-Math.PI / 2), dMat);
      riseWater.position.y = G - 0.15; riseWater.visible = false; riseWater.renderOrder = 2;
      root.add(riseWater);
    }

    // 밀물 원 벽 (makeZoneWall 이 heightAt 기준으로 바닥 높이 G 에 자동 배치)
    const zone = H.makeZoneWall(world);
    root.add(zone.wall, zone.band);

    const rain = V.rain && kind === "roof" ? H.makeRain(mobile) : null;
    if (rain) root.add(rain);

    function update(t, st) {
      sky.material.uniforms.uTime.value = t;
      zone.update(t, st.zone);
      if (rain) { rain.material.uniforms.uTime.value = t; if (opts.camera) rain.material.uniforms.uCam.value.copy(opts.camera.position); }
      if (riseWater && st.zone) {
        const dm = window.ISLE_SIM && window.ISLE_SIM.duelMapOf ? window.ISLE_SIM.duelMapOf(st) : { r0: 36, r1: 6 };
        const shrinkK = Math.max(0, Math.min(1, (dm.r0 - st.zone.r) / Math.max(1, dm.r0 - dm.r1)));
        if (kind === "roof") {
          // 4층 옥상까지 서서히 차오르는 물(준비·초반 아래쪽 → 축소 시 옥상 높이까지)
          riseWater.position.y = 2.5 + shrinkK * (G - 2.15) + Math.sin(t * 1.8) * 0.08;
        } else {
          // 목욕탕 배수구에서 차오르는 물(축소 시작하면 바닥 위로 찰랑임)
          riseWater.visible = shrinkK > 0.01;
          riseWater.position.y = G + 0.03 + shrinkK * 0.34 + Math.sin(t * 2.2) * 0.025;
        }
      }
      if (steamSprites.length) {
        for (let i = 0; i < steamSprites.length; i++) {
          const sp = steamSprites[i], u = sp.userData;
          const cyc = ((t * 0.28 + u.ph) % 3.0) / 3.0;
          sp.position.y = u.baseY + cyc * 2.4;
          sp.position.x = u.ox + Math.sin(t * 0.7 + u.ph) * 0.45;
          sp.material.opacity = Math.sin(cyc * Math.PI) * (i % 3 === 0 ? 0.16 : 0.11);
        }
      }
    }

    root.updateMatrixWorld(true);
    const look = kind === "bath"
      ? Object.assign({}, V.light, { hemiI: Math.max(1.55, V.light.hemiI), sunI: Math.min(2.8, V.light.sunI), sky: "#d8eef8", gnd: "#9db4c0", exp: 1.05 })
      : V.light;
    return {
      root, sunDir, fog, update, pickupMesh: H.pickupMesh, sky, water: riseWater, terrain: null,
      setDist: () => {}, setMenu: () => {}, crowns: { near: () => [] }, setClear: () => {},
      variant: vid, look, rain, arena: kind,
    };
  }

  return { build };
})();
