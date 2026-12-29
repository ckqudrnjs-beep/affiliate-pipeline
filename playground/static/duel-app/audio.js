/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// Steam-Grade FPS Audio Synthesizer (Master Dynamics Compressor + Precision Scheduling + Tactical Foley)
window.FPS_AUDIO = (() => {
  let ctx = null;
  let compressor = null;
  let masterGain = null;
  let noiseBuf = null;
  let enabled = true;
  let bgmEnabled = true;
  let bgmTimer = null;
  let bgmStep = 0;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    if (ctx.state === "interrupted") ctx.resume().catch(() => {});   // 아이폰: 전화가 왔다 가면 이 상태로 남음
    if (!compressor) {
      const now = ctx.currentTime;
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, now);
      compressor.knee.setValueAtTime(12, now);
      compressor.ratio.setValueAtTime(10, now);
      compressor.attack.setValueAtTime(0.002, now);
      compressor.release.setValueAtTime(0.15, now);

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.9, now);
      masterGain.connect(compressor);

      // Arena Acoustic Early-Reflection Slapback Bus (adds realistic outdoor/stadium space)
      const slapDelay = ctx.createDelay(0.25);
      slapDelay.delayTime.setValueAtTime(0.068, now);
      const slapFilter = ctx.createBiquadFilter();
      slapFilter.type = "lowpass";
      slapFilter.frequency.setValueAtTime(1650, now);
      const slapGain = ctx.createGain();
      slapGain.gain.setValueAtTime(0.18, now);
      const slapFb = ctx.createGain();
      slapFb.gain.setValueAtTime(0.22, now);

      masterGain.connect(slapDelay);
      slapDelay.connect(slapFilter);
      slapFilter.connect(slapGain);
      slapFilter.connect(slapFb);
      slapFb.connect(slapDelay);
      slapGain.connect(compressor);

      compressor.connect(ctx.destination);
    }
    if (!noiseBuf) {
      const len = ctx.sampleRate * 2.0;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function noiseBurst(dur, filterFreq, filterType = "bandpass", q = 1.2, vol = 0.18, delay = 0, endFilterFreq = null) {
    const c = ensure();
    if (!c || !noiseBuf || !masterGain) return;
    const t = c.currentTime + Math.max(0, delay);
    const safeDur = Math.max(0.01, dur);
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const filter = c.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(20, filterFreq), t);
    if (endFilterFreq !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, endFilterFreq), t + safeDur);
    }
    filter.Q.setValueAtTime(q, t);

    const gain = c.createGain();
    gain.gain.setValueAtTime(Math.max(0.0005, vol), t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    const offset = Math.random() * (noiseBuf.duration * 0.5);
    src.start(t, offset);
    src.stop(t + safeDur + 0.005);
  }

  // 5락실 총소리(BK 12/5 '총 발사 사운드가 다 다르게 사실감있게'): 총마다 한 번만 소리 파형을 직접 만들어 두고(녹음 파일 없음),
  // 쏠 때는 그 파형을 살짝 다른 높이로 재생 + 공간 울림(잔향)을 더한다.
  // 층: ① 초음속 탄의 '딱' 충격파(소총·레일건) ② 화약 폭발 '쾅'(총마다 길이·밝기 다름) ③ 가슴을 치는 저음 ④ 총몸 금속 울림
  //     ⑤ 노리쇠·슬라이드·펌프 같은 기계음(총마다 시점 다름) ⑥ 가스·메아리 꼬리
  const GUN = {
    pulse:    { crack: 0.7, crackMs: 0.5, blast: 0.9,  bTau: 0.018, bFc: 2600, thump: 0.55, f0: 170, f1: 55, tTau: 0.030, ring: [[1850, 0.05, 0.035]], mech: [[0.045, 2800, 0.16, 0.006]], tail: 0.22, tlTau: 0.12, tlFc: 900, len: 0.55 },
    ak47:     { crack: 0.85, crackMs: 0.7, blast: 1.05, bTau: 0.028, bFc: 1650, thump: 0.8, f0: 125, f1: 40, tTau: 0.045, ring: [[1250, 0.06, 0.05]], mech: [[0.052, 1600, 0.22, 0.008], [0.075, 2300, 0.10, 0.005]], tail: 0.34, tlTau: 0.18, tlFc: 700, len: 0.7 },
    m4:       { crack: 0.95, crackMs: 0.45, blast: 0.85, bTau: 0.015, bFc: 3300, thump: 0.5, f0: 190, f1: 62, tTau: 0.024, ring: [[920, 0.09, 0.05], [2600, 0.04, 0.02]], mech: [[0.038, 3400, 0.12, 0.005]], tail: 0.2, tlTau: 0.11, tlFc: 1000, len: 0.5 },
    uzi:      { crack: 0,    crackMs: 0,   blast: 0.75, bTau: 0.009, bFc: 3600, thump: 0.38, f0: 260, f1: 110, tTau: 0.015, ring: [[3100, 0.03, 0.025]], mech: [[0.024, 3800, 0.14, 0.004]], tail: 0.15, tlTau: 0.07, tlFc: 1300, len: 0.32 },
    sniper:   { crack: 1.0,  crackMs: 0.95, blast: 1.15, bTau: 0.045, bFc: 1300, thump: 1.0, f0: 95, f1: 27, tTau: 0.09, ring: [[640, 0.12, 0.06]], mech: [], cyc: [[0.30, "clunk", 0.9], [0.36, "slide", 0.8], [0.80, "slide", 0.8], [0.98, "clunk", 1.0]], tail: 0.55, tlTau: 0.7, tlFc: 420, len: 1.45, vol: 0.95 },
    shotgun:  { crack: 0,    crackMs: 0,   blast: 1.2,  bTau: 0.04, bFc: 1150, thump: 1.0, f0: 82, f1: 30, tTau: 0.07, ring: [[420, 0.1, 0.05]], mech: [], cyc: [[0.24, "slide", 1.0], [0.36, "clunk", 0.8], [0.48, "slide", 0.9], [0.58, "clunk", 1.0]], tail: 0.42, tlTau: 0.3, tlFc: 620, len: 0.8, vol: 0.85 },
    pistol:   { crack: 0,    crackMs: 0,   blast: 0.8,  bTau: 0.012, bFc: 3000, thump: 0.45, f0: 225, f1: 80, tTau: 0.018, ring: [[2700, 0.04, 0.03]], mech: [[0.03, 3200, 0.16, 0.004]], tail: 0.17, tlTau: 0.09, tlFc: 1100, len: 0.35 },
    revolver: { crack: 0.35, crackMs: 0.6, blast: 1.1,  bTau: 0.03, bFc: 2000, thump: 0.8, f0: 140, f1: 40, tTau: 0.05, ring: [[2400, 0.08, 0.08], [3700, 0.04, 0.05]], mech: [], cyc: [[0.26, "cock", 0.8]], tail: 0.36, tlTau: 0.26, tlFc: 760, len: 0.75, vol: 0.8 },
    // 에잇섬 전투소총 '너울'(12/14): 파도보다 낮고 묵직하게(저음 쿵·짧은 금속 울림·긴 낮은 꼬리)
    heavy:    { crack: 0.7, crackMs: 0.8, blast: 1.15, bTau: 0.036, bFc: 1150, thump: 1.05, f0: 98, f1: 30, tTau: 0.062, ring: [[780, 0.08, 0.05]], mech: [[0.06, 1200, 0.24, 0.009], [0.088, 1750, 0.10, 0.006]], tail: 0.46, tlTau: 0.24, tlFc: 520, len: 0.85, vol: 0.7 },
  };
  // 12/26 에잇섬 새 총 넷: 바다매(마르고 또렷한 '탕' + 긴 메아리) · 소나기(낮고 고른 '두두') · 잔물결(짧고 가벼운 '따닥') · 돌풍(두 총열 짧은 '쾅')
  GUN.marks = { crack: 0.95, crackMs: 0.75, blast: 1.05, bTau: 0.03, bFc: 1900, thump: 0.8, f0: 118, f1: 36, tTau: 0.055, ring: [[1050, 0.08, 0.05]], mech: [[0.055, 2100, 0.2, 0.008], [0.092, 2900, 0.12, 0.005]], tail: 0.46, tlTau: 0.38, tlFc: 640, len: 1.0, vol: 0.76 };
  GUN.lmg = { crack: 0.6, crackMs: 0.7, blast: 1.05, bTau: 0.024, bFc: 1350, thump: 0.95, f0: 112, f1: 38, tTau: 0.045, ring: [[560, 0.06, 0.05]], mech: [[0.044, 1350, 0.26, 0.009], [0.07, 2050, 0.14, 0.006]], tail: 0.3, tlTau: 0.15, tlFc: 600, len: 0.6, vol: 0.64 };
  GUN.autop = { crack: 0, crackMs: 0, blast: 0.7, bTau: 0.008, bFc: 4100, thump: 0.34, f0: 285, f1: 125, tTau: 0.013, ring: [[3500, 0.03, 0.02]], mech: [[0.02, 4300, 0.12, 0.003]], tail: 0.14, tlTau: 0.06, tlFc: 1500, len: 0.28, vol: 0.58 };
  GUN.twin = { crack: 0.12, crackMs: 0.5, blast: 1.25, bTau: 0.034, bFc: 1500, thump: 1.0, f0: 96, f1: 32, tTau: 0.06, ring: [[520, 0.07, 0.05]], mech: [], tail: 0.4, tlTau: 0.24, tlFc: 760, len: 0.75, vol: 0.82 };
  GUN.sniperIsle = Object.assign({}, GUN.sniper, { cyc: [] });   // 12/26 에잇섬 내 저격총: 총성만(노리쇠 소리는 boltIsle 이 손 그림 박자에 맞춰 냄)
  // 12/26 활: 시위가 손을 떠나는 '퉁' — 낮은 활대 울림 + 시위 떨림(살짝 어긋난 배음) + 짧은 바람
  GUN.bow = { thump: 0.12, vol: 0.27, make(c) {
    const sr = c.sampleRate, n = Math.floor(sr * 0.42), buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0), f0 = 112 * (0.97 + Math.random() * 0.06);
    const M = [1, 2.02, 3.07, 4.15, 5.3, 6.6].map((m, i) => [f0 * m, [0.9, 0.7, 0.5, 0.3, 0.2, 0.12][i], [0.075, 0.055, 0.04, 0.028, 0.02, 0.014][i], Math.random() * 6.283]);
    let l = 0, b = 0, l2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, w = Math.random() * 2 - 1, at = Math.min(1, t / 0.0012); let v = 0;
      for (const [f, a, tau, ph] of M) v += Math.sin(6.283 * f * (1 + 0.05 * Math.exp(-t / 0.02)) * t + ph) * a * Math.exp(-t / tau);
      l2 += (w - l2) * 0.22; v = v * 0.62 * at + (w - l2) * 0.55 * Math.exp(-t / 0.0035) + l2 * 1.5 * Math.exp(-t / 0.011) + Math.sin(6.283 * (74 - 60 * t) * t) * 0.7 * Math.exp(-t / 0.05) * at;
      const f = 2 * Math.sin(Math.PI * (2600 - 1500 * Math.min(1, t / 0.2)) / sr); l += f * b; const h = w - l - 1.1 * b; b += f * h; v += b * 0.24 * Math.min(1, t / 0.02) * Math.exp(-t / 0.075);
      d[i] = v;
    }
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); const fo = Math.floor(sr * 0.03); for (let i = 0; i < n; i++) d[i] *= 0.95 / (pk || 1) * (i > n - fo ? (n - i) / fo : 1);
    return buf;
  } };
  const gunBufs = {};
  let reverb = null, reverbIn = null, lastOwn = null;
  // 좌우(스테레오) 위치: -1 왼쪽 ~ 1 오른쪽
  function panOut(c, pan) {
    if (!c.createStereoPanner) return masterGain;
    const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan || 0)); p.connect(masterGain); return p;
  }
  // 짧은 거른 소음 한 덩어리(대상 노드로 보냄)
  function nb(c, dest, at, dur, fc, type, q, vol, fcEnd) {
    const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(fc, at); f.Q.value = q;
    if (fcEnd) f.frequency.exponentialRampToValueAtTime(fcEnd, at + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.004, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(at, Math.random() * 1.5); src.stop(at + dur + 0.02);
  }
  function tone(c, dest, at, f0, f1, dur, type, vol) {
    const o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(dest); o.start(at); o.stop(at + dur + 0.02);
  }
  function makeGunBuffer(c, P) {
    if (P.make) return P.make(c);   // 12/26 활처럼 화약이 아닌 것
    const sr = c.sampleRate, n = Math.floor(sr * P.len), buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0);
    // ② 화약 폭발: 1ms 안에 솟고 지수로 줄어드는 소음, 한 번 걸러서 밝기 조절(낮은 Fc = 묵직)
    const a = Math.exp(-2 * Math.PI * P.bFc / sr), aT = Math.exp(-2 * Math.PI * P.tlFc / sr);
    let lp = 0, lp2 = 0, lt = 0, ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, w = Math.random() * 2 - 1;
      const atk = Math.min(1, t / 0.0006);
      lp = a * lp + (1 - a) * w; lp2 = a * lp2 + (1 - a) * lp;
      let v = P.blast * atk * Math.exp(-t / P.bTau) * (lp * 2.2 + (w - lp) * 0.35);
      // ③ 저음 '쿵': 주파수가 내려가는 사인
      const f = P.f1 + (P.f0 - P.f1) * Math.exp(-t / (P.tTau * 0.7));
      ph += 2 * Math.PI * f / sr;
      v += P.thump * atk * Math.exp(-t / P.tTau) * Math.sin(ph);
      // ⑥ 가스·메아리 꼬리
      lt = aT * lt + (1 - aT) * w;
      v += P.tail * Math.min(1, t / 0.01) * Math.exp(-t / P.tlTau) * lt * 2.5;
      // ④ 총몸 금속 울림
      for (const [rf, rTau, rA] of P.ring) v += rA * Math.exp(-t / rTau) * Math.sin(2 * Math.PI * rf * t) * atk;
      d[i] = v;
    }
    // ① 초음속 충격파: 짧은 N자 파형(+ → −)
    if (P.crack > 0) {
      const cn = Math.max(4, Math.floor(sr * P.crackMs / 1000));
      for (let i = 0; i < cn; i++) d[i] += P.crack * 1.4 * (1 - 2 * i / cn);
    }
    // ⑤ 기계음: 짧게 울리는 금속 딸깍(공진 사인 + 소음)
    for (const [at, mf, mA, mTau] of P.mech) {
      const s0 = Math.floor(at * sr), ml = Math.floor(sr * mTau * 6);
      for (let i = 0; i < ml && s0 + i < n; i++) {
        const t = i / sr, e = Math.exp(-t / mTau);
        d[s0 + i] += mA * e * (Math.sin(2 * Math.PI * mf * t) * 0.7 + (Math.random() * 2 - 1) * 0.5 + Math.sin(2 * Math.PI * mf * 1.53 * t) * 0.3);
      }
    }
    // ⑥ 장전 동작 소리(레일건 노리쇠·샷건 펌프·리볼버 공이): 사인 딸깍 대신 거른 소음으로 "스르륵 철컥"
    if (P.cyc) {
      const bp = (x, fc, q) => {   // 2차 대역통과(소음을 금속 마찰음으로)
        const w = 2 * Math.PI * fc / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al;
        const b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
        return x.map(v => { const y = b0 * v + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; return y; });
      };
      for (const [at, kind, amp] of P.cyc) {
        const s0 = Math.floor(at * sr);
        const dur = kind === "slide" ? 0.09 : (kind === "cock" ? 0.035 : 0.06), m = Math.floor(sr * dur);
        const raw = Array.from({ length: m }, () => Math.random() * 2 - 1);
        const fc = kind === "slide" ? 1250 : (kind === "cock" ? 1700 : 520);
        const f = bp(raw, fc * (0.95 + Math.random() * 0.1), kind === "slide" ? 0.9 : 1.6);
        for (let i = 0; i < m && s0 + i < n; i++) {
          const t = i / sr;
          const env = kind === "slide" ? Math.sin(Math.PI * Math.min(1, t / dur)) ** 1.5   // 스르륵: 부드럽게 올라갔다 내려감
            : Math.exp(-t / (kind === "cock" ? 0.006 : 0.012));                              // 철컥: 바로 터지고 빨리 사라짐
          let v = f[i] * env * (kind === "slide" ? 0.8 : 1.1);
          if (kind === "clunk") v += Math.sin(2 * Math.PI * 165 * t) * Math.exp(-t / 0.018) * 0.35;   // 무게감 있는 둔탁한 바닥
          d[s0 + i] += v * amp * 0.32;
        }
      }
    }
    // 끝 20ms 부드럽게, 최대값 맞추기
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i]));
    const norm = 0.95 / (pk || 1), fade = Math.floor(sr * 0.02);
    for (let i = 0; i < n; i++) d[i] *= norm * (i > n - fade ? (n - i) / fade : 1);
    return buf;
  }
  // 12/27 에잇섬 '새 맵 렉': 소리 3벌을 한꺼번에 만들면 한 화면이 35~75ms 멈춤 → 한 벌씩. 급하면(미리 못 만든 총) 첫 벌만 만들고 바로 쏘고, 나머지는 gunWarm 이 뒤에서 채움. 돌려주는 값 = 더 만들 것이 남았나
  function gunWarm(id) {
    const c = ensure(), P = GUN[id]; if (!c || !P) return false;
    const L = gunBufs[id] || (gunBufs[id] = []); if (L.length < 3) L.push(makeGunBuffer(c, P));
    return L.length < 3;
  }
  function ensureReverb(c) {
    if (reverb) return reverbIn;
    // 야외 경기장 잔향: 1.3초 동안 줄어드는 양쪽(스테레오) 소음, 높은 소리는 빨리 사라짐
    const sr = c.sampleRate, n = Math.floor(sr * 1.3), ir = c.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let l = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, k = Math.exp(-2 * Math.PI * (5000 * Math.exp(-t * 3) + 400) / sr);
        l = k * l + (1 - k) * (Math.random() * 2 - 1);
        d[i] = (t < 0.012 ? 0 : 1) * l * Math.exp(-t / 0.32) * 1.6;
      }
    }
    reverb = c.createConvolver(); reverb.buffer = ir;
    reverbIn = c.createGain(); reverbIn.gain.value = 0.26;
    reverbIn.connect(reverb); reverb.connect(masterGain);
    return reverbIn;
  }
  // dist: 0 = 내 총, >0 = 다른 사람 총(멀수록 작고 먹먹하게, 잔향 비율은 커짐)
  function playGun(id, dist = 0) {
    const c = ensure(); const P = GUN[id];
    if (!c || !masterGain || !P) return false;
    // 12/11: 총마다 소리 3벌(같은 소리 반복 '기계 느낌' 줄이기), 직전과 다른 벌을 고름
    if (!gunBufs[id]) gunBufs[id] = [makeGunBuffer(c, P)];
    const bufs = gunBufs[id];
    let vi = Math.floor(Math.random() * bufs.length);
    if (vi === bufs._last) vi = (vi + 1) % bufs.length;
    bufs._last = vi;
    const t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = bufs[vi];
    src.playbackRate.value = 0.96 + Math.random() * 0.08;
    const g = c.createGain();
    const far = Math.max(0, dist);
    // 피해가 큰 총(레일건·샷건·리볼버)은 더 크게(BK 12/6). 다른 총은 0.62
    const vol = P.vol || 0.62;
    g.gain.value = (far ? 0.85 * (vol / 0.62) / (1 + far / 9) : vol);
    let out = src;
    if (far > 0) {
      const lp = c.createBiquadFilter(); lp.type = "lowpass";
      lp.frequency.value = Math.max(900, 16000 / (1 + far / 10));
      src.connect(lp); out = lp;
    }
    out.connect(g); g.connect(masterGain);
    const rs = c.createGain(); rs.gain.value = far ? Math.min(1.6, 0.8 + far / 40) * g.gain.value : 0.75;
    out.connect(rs); rs.connect(ensureReverb(c));
    src.start(t); src.stop(t + bufs[vi].duration + 0.01);
    if (!far) {
      // 12/11: 연사 때 앞 발의 꼬리를 줄여 다음 발이 또렷하게(소리가 뭉개지지 않게)
      if (lastOwn && lastOwn.ctx === c) {
        try { lastOwn.g.gain.cancelScheduledValues(t); lastOwn.g.gain.setValueAtTime(lastOwn.g.gain.value, t); lastOwn.g.gain.linearRampToValueAtTime(lastOwn.v * 0.4, t + 0.02); } catch (e) {}
      }
      lastOwn = { g, v: g.gain.value, ctx: c };
      // 가슴을 치는 저음 한 번(무거운 총일수록 크게)
      const o = c.createOscillator(), sg = c.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.11);
      sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(0.5 * P.thump * vol, t + 0.004);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      o.connect(sg); sg.connect(masterGain); o.start(t); o.stop(t + 0.15);
    }
    return true;
  }

  // 12/17 에잇섬 '소리 방향'(추가만): 다른 사람 총소리에 좌우·뒤(더 먹먹)·위아래층(천장 너머, 고음 깎임) 넣기.
  // 머리 전달 함수(HRTF)는 폰에 무거워 안 씀: 좌우 팬 + 거르개 두 개만
  let stepLive = [];
  function dirOut(c, pan, back, thru) {
    let dest = masterGain;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, (pan || 0) * (thru ? 0.5 : 1))); p.connect(masterGain); dest = p; }
    const cut = thru ? 600 : back > 0 ? 6500 - 4300 * Math.min(1, back) : 0;
    if (!cut) return dest;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = cut; lp.Q.value = 0.5; lp.connect(dest); return lp;
  }
  function playGunDir(id, dist, pan, back, thru) {
    const c = ensure(); const P = GUN[id];
    if (!c || !masterGain || !P) return false;
    if (!gunBufs[id]) gunBufs[id] = [makeGunBuffer(c, P)];
    const bufs = gunBufs[id]; let vi = Math.floor(Math.random() * bufs.length); if (vi === bufs._last) vi = (vi + 1) % bufs.length; bufs._last = vi;
    const t = c.currentTime, far = Math.max(1, dist || 1), vol = P.vol || 0.62;
    const src = c.createBufferSource(); src.buffer = bufs[vi]; src.playbackRate.value = 0.96 + Math.random() * 0.08;
    const g = c.createGain(); g.gain.value = 0.85 * (vol / 0.62) / (1 + far / 9) * (thru ? 0.7 : 1);
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = Math.max(900, 16000 / (1 + far / 10));
    src.connect(lp); lp.connect(g); g.connect(dirOut(c, pan, back, thru));
    const rs = c.createGain(); rs.gain.value = Math.min(1.6, 0.8 + far / 40) * g.gain.value; lp.connect(rs); rs.connect(ensureReverb(c));
    src.start(t); src.stop(t + bufs[vi].duration + 0.01);
    return true;
  }
  function punch(startFreq, endFreq, dur, type = "triangle", vol = 0.16, delay = 0) {
    const c = ensure();
    if (!c || !masterGain) return;
    const t = c.currentTime + Math.max(0, delay);
    const safeDur = Math.max(0.01, dur);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, startFreq), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + safeDur);

    g.gain.setValueAtTime(Math.max(0.0005, vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);

    o.connect(g);
    g.connect(masterGain);
    o.start(t);
    o.stop(t + safeDur + 0.005);
  }

  // 12/26 에잇섬 저격총 노리쇠 '찰칵'(BK): 쇠 부품이 짧게 두 번 부딪는 소리 = 서로 안 맞는 울림 여러 개(3~18ms) + 부딪는 소음 + 미끄러지는 소음. 미리 만들어 둔 조각을 재생
  // [부딪힘(시각 초, 세기, 밝기)], 미끄러짐(시작, 길이, 세기, 높이 처음→끝)
  const BOLT_SND = [
    { hit: [[0, 0.55, 1.15], [0.017, 0.8, 1]], sl: null, len: 0.12, vol: 0.5 },                       // 젖힘 '찰'
    { hit: [[0.062, 1, 0.82], [0.076, 0.5, 1.2]], sl: [0, 0.064, 0.3, 1700, 2600], len: 0.2, vol: 0.62 },   // 끝까지 당김 '스칵'
    { hit: [[0.058, 0.95, 0.92], [0.07, 0.45, 1.25]], sl: [0, 0.06, 0.28, 2500, 1700], len: 0.2, vol: 0.44 },   // 밀어 넣음 '스철'
    { hit: [[0, 0.5, 1.2], [0.022, 1, 0.95]], sl: null, len: 0.16, vol: 0.5 },                           // 눌러 잠금 '철컥'
  ];
  const boltBufs = [];
  function boltBuf(c, k) {
    if (boltBufs[k]) return boltBufs[k];
    const P = BOLT_SND[k], sr = c.sampleRate, n = Math.floor(sr * P.len), buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0);
    const M = [[430, 0.5, 0.016], [1180, 0.5, 0.011], [1870, 0.75, 0.012], [2790, 0.8, 0.009], [3960, 0.55, 0.007], [5480, 0.35, 0.005], [7350, 0.2, 0.0035]];
    for (const [at, a, br] of P.hit) {
      const s0 = Math.floor(at * sr), ph = M.map(() => Math.random() * 6.283), m = Math.min(n - s0, Math.floor(sr * 0.1));
      let lp = 0;
      for (let i = 0; i < m; i++) {
        const t = i / sr, w = Math.random() * 2 - 1; let v = 0; lp += (w - lp) * 0.35;
        for (let j = 0; j < M.length; j++) v += Math.sin(6.283 * M[j][0] * br * t + ph[j]) * M[j][1] * Math.exp(-t / M[j][2]);
        v = v * 0.42 + (w - lp) * 1.1 * Math.exp(-t / 0.0022) + lp * 0.9 * Math.exp(-t / 0.007) + Math.sin(6.283 * 190 * t) * 0.35 * Math.exp(-t / 0.014);
        d[s0 + i] += v * a * Math.min(1, i / 8);
      }
    }
    if (P.sl) { const [st, dur, a, f0, f1] = P.sl, m = Math.floor(sr * dur), s0 = Math.floor(st * sr); let l = 0, b = 0;
      for (let i = 0; i < m && s0 + i < n; i++) { const u = i / m, f = 2 * Math.sin(Math.PI * (f0 + (f1 - f0) * u) / sr), w = Math.random() * 2 - 1; l += f * b; const h = w - l - 0.9 * b; b += f * h; d[s0 + i] += b * a * Math.sin(Math.PI * Math.min(1, u * 1.05)) * (0.7 + 0.3 * Math.sin(u * 90)); } }
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i]));
    const f = Math.floor(sr * 0.01); for (let i = 0; i < n; i++) d[i] *= 0.95 / (pk || 1) * (i > n - f ? (n - i) / f : 1);
    return (boltBufs[k] = buf);
  }
  function playBolt(k, vol = 1) {
    const c = ensure(); if (!c || !masterGain || !BOLT_SND[k]) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = boltBuf(c, k); s.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = BOLT_SND[k].vol * vol;
    s.connect(g); g.connect(masterGain); s.start();
  }
  // 12/26 에잇섬 사격장(BK): 장독 깨짐 · 쇠판 '땅' · 징 · 허수아비 '퍽'·넘어짐. 미리 만든 조각 재생(그림 없이 소리만, 0원)
  const RG_SND = { jar: 0.75, plate: 0.9, gong: 3.6, thud: 0.22, flop: 0.3, buoy: 0.7 }, rgBufs = {};
  function rgBuf(c, k) {
    if (rgBufs[k]) return rgBufs[k];
    const sr = c.sampleRate, n = Math.floor(sr * RG_SND[k]), buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0), rnd = () => Math.random() * 2 - 1;
    const modes = (L, s0 = 0, a = 1) => { for (const [f, g, tau, dl] of L) { const ph = Math.random() * 6.28, q = s0 + Math.floor((dl || 0) * sr); for (let i = 0; q + i < n; i++) { const t = i / sr, e = Math.exp(-t / tau); if (e < 0.0008) break; d[q + i] += Math.sin(6.2832 * f * t + ph) * g * a * e * Math.min(1, i / 12); } } };
    const nz = (s0, tau, a, hp) => { let l = 0; for (let i = 0; s0 + i < n; i++) { const e = Math.exp(-i / sr / tau); if (e < 0.001) break; const w = rnd(); l += (w - l) * hp; d[s0 + i] += (w - l) * a * e; } };
    if (k === "jar") {   // 옹기: 둔한 첫 '퍽' + 크기 다른 조각들이 시차를 두고 부딪는 '와장창'
      nz(0, 0.012, 1.1, 0.5); modes([[310, 0.7, 0.03], [720, 0.5, 0.022], [1450, 0.4, 0.018]]);
      for (let i = 0; i < 26; i++) { const at = 0.012 + Math.pow(Math.random(), 1.7) * 0.5, f = 900 + Math.random() * 3600, a = 0.34 * Math.exp(-at / 0.22) * (0.4 + Math.random()); modes([[f, a, 0.006 + Math.random() * 0.02], [f * 1.57, a * 0.6, 0.008], [f * 2.31, a * 0.3, 0.005]], Math.floor(at * sr)); nz(Math.floor(at * sr), 0.003, a * 0.7, 0.4); }
    } else if (k === "plate") { nz(0, 0.0025, 1, 0.6); modes([[1240, 0.5, 0.2], [2090, 0.62, 0.17], [3320, 0.5, 0.11], [4870, 0.36, 0.07], [6900, 0.22, 0.035], [560, 0.35, 0.05]]); }
    else if (k === "buoy") { nz(0, 0.003, 0.8, 0.5); modes([[210, 0.9, 0.16], [388, 0.6, 0.13], [640, 0.42, 0.09], [1130, 0.3, 0.05]]); }
    else if (k === "gong") {   // 징: 낮은 울림이 맥놀이하며 길게, 높은 쇳소리는 조금 늦게 피어났다 사라짐
      nz(0, 0.006, 0.5, 0.3); modes([[118, 0.8, 1.5], [119.6, 0.6, 1.4], [237, 0.55, 1.1], [241, 0.4, 1.0], [352, 0.38, 0.8], [497, 0.3, 0.6], [655, 0.26, 0.5], [893, 0.2, 0.36], [1240, 0.14, 0.28], [1710, 0.1, 0.2]]);
      for (const f of [1420, 1960, 2480, 3150]) { const ph = Math.random() * 6; for (let i = 0; i < n; i++) { const t = i / sr, e = (1 - Math.exp(-t / 0.09)) * Math.exp(-t / 0.42) * 0.07; d[i] += Math.sin(6.2832 * f * t + ph + 2 * Math.sin(t * 31)) * e; } }
    } else if (k === "thud") { let l = 0; for (let i = 0; i < n; i++) { const t = i / sr; l += (rnd() - l) * 0.16; d[i] = l * 2.4 * Math.exp(-t / 0.022) + Math.sin(6.2832 * (150 - 300 * t) * t) * 0.8 * Math.exp(-t / 0.03) + rnd() * 0.12 * Math.exp(-t / 0.05); } }
    else { let l = 0; for (let i = 0; i < n; i++) { const t = i / sr, u = t - 0.09; l += (rnd() - l) * 0.3; d[i] = l * 0.5 * Math.min(1, t / 0.05) * Math.exp(-Math.max(0, u) / 0.03) + (u > 0 ? (Math.sin(6.2832 * 96 * u) * 0.9 + Math.sin(6.2832 * 470 * u) * 0.4 * Math.exp(-u / 0.01)) * Math.exp(-u / 0.035) : 0); } }
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); const fo = Math.floor(sr * 0.03); for (let i = 0; i < n; i++) d[i] *= 0.95 / (pk || 1) * (i > n - fo ? (n - i) / fo : 1);
    return (rgBufs[k] = buf);
  }
  function rangeSnd(k, vol = 1, rate = 1, pan = 0) {
    const c = ensure(); if (!c || !masterGain || !RG_SND[k]) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = rgBuf(c, k); s.playbackRate.value = rate * (0.98 + Math.random() * 0.04); g.gain.value = Math.max(0, Math.min(1, vol)); s.connect(g);
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(masterGain); } else g.connect(masterGain);
    s.start();
  }
  // ── 12/27 에잇섬 녹음 소리(BK '딸깍딸깍 구슬 소리 같은 유치한 소리는 모두 바꿔 줘', 추가만) ──
  // 총 장전 · 탄피 · 군화 발소리 · 천 · 가죽 · 뱃고동 녹음(모두 CC0, 출처 = sfx/CREDITS.md)을 한 파일에 이어 붙이고 아래 표의 자리 [시작 초, 길이, 맞춤 크기]를 골라 재생한다.
  // 파일과 표는 tools/isle_snd_pack.py 가 함께 만든다(손으로 고치지 않음). 아직 못 받았으면 예전 합성 소리로 대신한다.
  const FOL_T = {"hit":[[0.14,0.14,0.49],[0.3119,0.138,0.48],[0.482,0.117,0.56],[0.6305,0.159,0.51]],"head":[[0.8213,0.18,0.33],[1.0337,0.18,0.4],[1.246,0.162,0.34]],"armor":[[1.44,0.142,0.41],[1.6144,0.142,0.62],[1.7883,0.13,0.31]],"break":[[1.9503,0.475,0.43]],"fall":[[2.4571,0.351,0.63],[2.8405,0.483,0.54]],"stone":[[3.3551,0.184,0.75],[3.5715,0.182,0.69],[3.7857,0.183,0.64],[4.0003,0.183,0.59],[4.2148,0.173,0.57]],"soft":[[4.4201,0.235,0.56],[4.6871,0.242,0.59],[4.961,0.239,0.58],[5.232,0.237,0.53],[5.501,0.242,0.58]],"wood":[[5.7747,0.209,0.39],[6.0157,0.206,0.43],[6.2541,0.207,0.48],[6.4933,0.216,0.41],[6.7409,0.209,0.44]],"wet":[[6.9821,0.425,0.53],[7.4386,0.424,0.43],[7.895,0.425,0.58],[8.3515,0.425,0.61]],"land":[[8.808,0.253,0.43],[9.0928,0.266,0.4]],"brass":[[9.3909,0.202,0.65],[9.625,0.212,0.3],[9.8693,0.181,0.9],[10.0825,0.18,0.91]],"magout":[[10.2941,0.292,0.51],[10.6182,0.155,0.52]],"magin":[[10.8054,0.235,0.4],[11.0727,0.163,0.59]],"bolt":[[11.2673,0.3,0.26],[11.5997,0.274,0.16]],"slide":[[11.9054,0.357,0.13]],"bopen":[[12.294,0.178,0.3]],"shell":[[12.5041,0.402,0.33],[12.9381,0.211,0.35],[13.1812,0.336,0.31]],"pump":[[13.549,0.388,0.17],[13.9692,0.486,0.16]],"cylo":[[14.4874,0.161,0.37]],"cylc":[[14.6809,0.156,0.37]],"pour":[[14.8686,0.486,0.5]],"rounds":[[15.3868,0.225,0.45]],"pin":[[15.6434,0.263,0.39]],"lever":[[15.9384,0.326,0.46]],"wrap":[[16.2963,0.264,0.58],[16.5927,0.275,0.53],[16.8992,0.347,0.55]],"rip":[[17.278,0.398,0.3]],"zip":[[17.7077,0.308,0.39]],"gear":[[18.048,0.26,0.31],[18.3397,0.267,0.37],[18.6385,0.348,0.6]],"vest":[[19.0188,0.645,0.31]],"ammo":[[19.6953,0.325,0.39],[20.0518,0.3,0.44]],"dry":[[20.3842,0.088,0.49]],"click":[[20.5045,0.086,0.6],[20.6229,0.09,0.77]],"horn":[[20.7448,2.665,0.23]],"drum":[[23.4413,0.893,0.41],[24.3661,1.095,0.33]],"nstone":[[25.4935,0.291,0.45],[25.8162,0.284,0.37],[26.1323,0.238,0.29]],"nwood":[[26.402,0.198,0.36],[26.6317,0.184,0.56]],"pop":[[26.8478,0.212,0.37]],"whit":[[27.0916,0.242,0.44],[27.3651,0.238,0.46]],"splash":[[27.6355,0.38,0.67],[28.0475,0.572,0.67]],"sand":[[28.6518,0.281,0.4],[28.9651,0.171,0.36]],"anw":[[29.1682,0.173,0.5],[29.3731,0.159,0.59]],"ang":[[29.5638,0.22,0.49]],"anm":[[29.816,0.142,0.44]],"aout":[[29.9902,0.253,0.46]],"creak":[[30.2747,0.242,0.36]],"plate":[[30.5492,0.28,0.43],[30.861,0.395,0.3]],"jar":[[31.2875,0.404,0.37],[31.7234,0.462,0.35]],"buoy":[[32.2176,0.375,0.4]],"door":[[32.6245,0.372,0.35]],"dopen":[[33.0283,0.425,0.55],[33.4849,0.419,0.46],[33.9355,0.364,0.32]],"dcreak":[[34.3314,0.56,0.18],[34.9239,0.468,0.24]],"dshut":[[35.4236,0.385,0.31],[35.8404,0.282,0.52],[36.1542,0.352,0.35]],"dslam":[[36.5383,0.379,0.41],[36.949,0.339,0.37]],"dbrk":[[37.3202,0.587,0.33],[37.9391,0.641,0.48]],"sb0":[[38.6117,0.136,0.37]],"sb1":[[38.7796,0.195,0.3]],"sb2":[[39.0062,0.303,0.25]],"sb3":[[39.3409,0.199,0.26]]};
  const FOL = { b: null, ask: null, off: 0, last: {}, n: 0, no: -1e9, cas: 0, ck: null };
  function folWarm() {
    if (FOL.b) return Promise.resolve(true);
    if (FOL.ask) return FOL.ask;
    if (FOL.n > 7 || performance.now() - FOL.no < 6000) return Promise.resolve(false);   // 끊긴 통신: 6초 뒤에 다시, 여덟 번까지
    FOL.n++;
    return (FOL.ask = fetch("sfx/foley.mp3?v=2").then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => {
      const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; let c; try { c = new O(1, 1, 32000); } catch (e) { c = new O(1, 1, 44100); }   // 소리판과 따로 풀어서, 화면을 누르기 전에도 준비됨
      return new Promise((ok, no) => { const p = c.decodeAudioData(a, ok, no); if (p && p.then) p.then(ok, no); });
    }).then(b => {
      // 브라우저마다 mp3 앞에 붙는 빈칸 길이가 다름 → 파일 맨 앞 0.05초에 넣어 둔 '딱' 표시를 찾아 맞춤
      const d = b.getChannelData(0), n = Math.floor(b.sampleRate * 0.13); let pk = 0, i = 0; for (let j = 0; j < n; j++) pk = Math.max(pk, Math.abs(d[j]));
      while (i < n && Math.abs(d[i]) < pk * 0.6) i++;
      FOL.off = i < n && pk > 0.1 ? i / b.sampleRate - 0.05 : 0; FOL.b = b; return true;
    }).catch(() => { FOL.no = performance.now(); return false; }).then(v => { FOL.ask = null; return v; }));
  }
  // 한 조각 재생. o: r 빠르기 · at 늦추기(초) · lp 위 거르기(Hz) · dest 보낼 곳 · pan/back/thru 방향 · wet 울림 · i 고를 변주. 준비가 안 됐으면 false
  function fol(name, v = 1, o) {
    const T = FOL_T[name]; if (!T) return false;
    if (!FOL.b) { folWarm(); return false; }
    const c = ensure(); if (!c || !masterGain || !(v > 0.0005)) return true;
    o = o || {}; let i = o.i != null ? o.i % T.length : Math.floor(Math.random() * T.length);
    if (o.i == null && T.length > 1 && i === FOL.last[name]) i = (i + 1) % T.length;   // 바로 앞과 같은 조각은 피함
    FOL.last[name] = i;
    const t = c.currentTime + (o.at || 0), s = c.createBufferSource(), g = c.createGain(); let n = s;
    s.buffer = FOL.b; s.playbackRate.value = (o.r || 1) * (0.965 + Math.random() * 0.07); g.gain.value = v * T[i][2] * (0.93 + Math.random() * 0.14);
    if (o.lp) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp; f.Q.value = 0.5; s.connect(f); n = f; }
    n.connect(g); g.connect(o.dest || (o.pan || o.back || o.thru ? dirOut(c, o.pan, o.back, o.thru) : masterGain));
    if (o.wet) { const w = c.createGain(); w.gain.value = o.wet; g.connect(w); w.connect(ensureReverb(c)); }
    s.start(t, Math.max(0, T[i][0] + FOL.off - 0.002), T[i][1] + 0.012);
    return true;
  }
  // 1인칭 손동작 이름 → [조각, 크기, 덧붙임]
  const FOL_K = { magOut: ["magout", 0.33], magIn: ["magin", 0.39], bolt: ["bolt", 0.42], slide: ["slide", 0.39], boltOpen: ["bopen", 0.3], shell: ["shell", 0.33], pump: ["pump", 0.44], cylOpen: ["cylo", 0.24], cylClose: ["cylc", 0.33],
    brass: ["pour", 0.17, { at: 0.12, lp: 4200 }], rounds: ["rounds", 0.24], pin: ["pin", 0.24], lever: ["lever", 0.19], tape: ["wrap", 0.21], arrowOut: ["aout", 0.19], nock: ["click", 0.11, { lp: 2600, r: 0.8 }], reach: ["gear", 0.11, { lp: 2600 }],
    sb0: ["sb0", 0.45], sb1: ["sb1", 0.64], sb2: ["sb2", 0.5], sb3: ["sb3", 0.6] };
  const recOld = () => window.FPS_AUDIO;
  const recLow = (at, f0, f1, dur, vol) => { const c = ensure(); if (c && masterGain && noiseBuf) tone(c, masterGain, c.currentTime + at, f0, f1, dur, "sine", vol); };   // 배로 느끼는 저음 한 번
  const REC = {
    warm: folWarm, play: fol, ready: () => !!FOL.b,
    // 맞힘: 몸 '퍽' · 머리 = 철모 둔탁한 '텅' · 조끼 '턱'. 연속으로 맞혀도 음이 올라가지 않음
    hit(head = false, armor = false, pen = false) {
      if (!FOL.b) { folWarm(); recOld().hitIsle(head, 0, armor, pen); return; }
      const c = ensure(); if (!c || !noiseBuf || !masterGain) return; const t = c.currentTime, m = masterGain;
      fol(head ? "head" : armor ? "armor" : "hit", head ? 0.7 : armor ? 0.6 : 0.52);
      tone(c, m, t, head ? 140 : 112, 42, head ? 0.11 : 0.09, "sine", head ? 0.22 : 0.18);
      nb(c, m, t, 0.008, head ? 3400 : 2500, "bandpass", 0.9, head ? 0.14 : 0.09);   // 맞는 순간이 또렷하게
      if (pen) nb(c, m, t, 0.045, 1150, "bandpass", 1.8, 0.12, 520);
    },
    armorBreak() { if (!fol("break", 0.47)) recOld().armorBreak(); },
    // 처치: 맞은 '퍽' 뒤에 장비째 '털썩' + 저음(멜로디 없음)
    kill(head = false) {
      if (!FOL.b) { folWarm(); recOld().killIsle(head); return; }
      const c = ensure(); if (!c || !noiseBuf || !masterGain) return; const t = c.currentTime;
      fol("fall", 0.52, { at: 0.07 }); if (head) fol("head", 0.24, { at: 0.03, r: 0.78 });
      tone(c, masterGain, t + 0.05, 88, 28, 0.3, "sine", 0.36); nb(c, masterGain, t + 0.05, 0.12, 620, "lowpass", 0.8, 0.15, 150);
    },
    hurt(dmg = 20, head = false) { const k = Math.max(0.75, Math.min(1.25, 0.7 + dmg / 60)); recOld().hurtIsle(dmg, false); fol("hit", 0.36 * k, { r: 0.8, lp: 2400 }); if (head) fol("head", 0.32 * k, { r: 0.85, lp: 3200 }); },
    hitCar() { if (!fol("anm", 0.33, { r: 0.8 })) recOld().hit(false); recLow(0, 120, 48, 0.08, 0.14); },
    // 탄피: 돌 · 쇠 바닥에서만 '팅', 나무는 둔하게, 모래 · 풀 · 물은 소리 없음. 연사 때 줄줄이 울리지 않게 0.3초에 한 번
    casing(surf, d = 1, pan = 0) {
      const c = ensure(); if (!c || !masterGain || (surf !== "stone" && surf !== "wood")) return;
      const t = c.currentTime; if (t < FOL.cas) return; FOL.cas = t + 0.3 + Math.random() * 0.25;
      const w = surf === "wood"; fol("brass", (w ? 0.13 : 0.24) / (1 + d * 0.3), { pan, lp: w ? 1800 : 3300, r: w ? 0.8 : 0.9 });
    },
    hull(surf) { if (surf === "stone" || surf === "wood") fol("nwood", 0.06, { r: 1.6, lp: 2400, at: 0.05 }); },   // 산탄 껍데기(플라스틱)
    step(surf, dist = 0, range = 20, pan = 0, back = 0, thru = false, v = 1) {
      if (dist && dist > range) return;
      if (!FOL.b) { folWarm(); recOld().stepSurf(surf, dist, range, pan, back, thru); return; }
      const c = ensure(); if (!c || !noiseBuf || !masterGain) return; const t = c.currentTime;
      if (dist) { stepLive = stepLive.filter(x => x.e > t); if (stepLive.length >= 6) { const far = stepLive.reduce((a, b) => (b.d > a.d ? b : a)); if (far.d <= dist) return; far.e = 0; } stepLive.push({ e: t + 0.25, d: dist }); }   // 약한 폰: 남의 발소리는 한꺼번에 6개까지
      const k = (dist ? Math.max(0, 1 - dist / range) * 0.9 : 0.8) * v, dest = dist ? dirOut(c, pan, back, thru) : masterGain, n = surf === "water" ? "wet" : surf === "wood" || surf === "stone" ? surf : "soft"; if (!(k > 0.0005)) return;
      fol(n, (n === "wood" ? 0.27 : n === "soft" ? 0.18 : n === "stone" ? 0.195 : 0.22) * k, { dest, r: 0.96 + Math.random() * 0.08, lp: dist ? 1400 + 9000 * Math.max(0, 1 - dist / range) : 0 });
      tone(c, dest, t, 92, 44, 0.055, "sine", (n === "soft" ? 0.09 : 0.07) * k * (thru ? 1.6 : 1));   // 몸무게(위층에서는 이것이 '쿵쿵')
    },
    land(v = 1) { if (!fol("land", 0.25 * v)) { recOld().land(); return; } recLow(0, 105, 30, 0.15, 0.14 * v); },
    foley(k, vol = 1) { const M = FOL_K[k], v = Math.max(0, Math.min(1.5, vol)); if (!M || !fol(M[0], M[1] * v, M[2])) { recOld().foley(k, vol); return; } if (k === "nock") fol("creak", 0.14 * v, { at: 0.1 }); },
    dry() { if (!fol("dry", 0.24)) recOld().foley("rounds", 0.8); },
    lock() { fol("bopen", 0.34, { at: 0.05 }); },   // 마지막 발: 노리쇠가 뒤에 걸리는 '철컥' 한 번(탄이 줄 때마다 올라가던 '딸깍'은 없앰)
    // 줍기: 무엇을 주웠는지 소리로 앎
    pick(kind) {
      const M = kind === "ammo" ? ["ammo", 0.24] : kind === "vest" ? ["vest", 0.28] : kind === "weapon" ? ["gear", 0.26] : kind === "med" || kind === "heal" || kind === "bandage" ? ["wrap", 0.26] : ["gear", 0.24];
      if (!fol(M[0], M[1])) { recOld().foley("reach", 1.5); return; }
      if (kind === "weapon") fol("rounds", 0.12, { at: 0.16 });
    },
    heal(done) { if (!fol(done ? "rip" : "zip", done ? 0.24 : 0.21)) recOld().foley("tape"); },
    swap() { if (fol("gear", 0.11, { lp: 3600 })) fol("click", 0.08, { at: 0.15, lp: 3600 }); },
    horn() { if (fol("horn", 0.5, { r: 0.9, lp: 1300, wet: 1.2 })) recLow(0.03, 74, 70, 1.6, 0.05); },   // 밀물 경고 = 먼 뱃고동
    // 북: 0 셋 · 둘 · 하나, 1 시작, 2 이김, 3 짐
    drum(n = 0) {
      const L = n === 1 ? [[0, 0.56, 0.9, 1]] : n === 2 ? [[0, 0.42, 1, 1], [0.24, 0.27, 1.12, 0], [0.4, 0.27, 1.12, 0], [0.62, 0.56, 0.88, 1]] : n === 3 ? [[0, 0.36, 0.82, 1, 900], [0.46, 0.36, 0.7, 1, 700]] : [[0, 0.36, 1, 0]];
      for (const [at, v, r, i, lp] of L) if (!fol("drum", v, { at, r, i, lp: lp || 0 })) { recLow(at, 105, 52, 0.3, v * 0.7); }
    },
    // 콩알탄을 쥐고 기다리기: 째깍거림 대신 심지가 타는 '치이' 한 줄기(터질 때가 가까울수록 커짐). false = 던지거나 그만둠
    cook(on) {
      const c = ensure(), q = FOL.ck; FOL.ck = null;
      if (q) try { const t = q.c.currentTime, v = q.g.gain.value; q.g.gain.cancelScheduledValues(t); q.g.gain.setValueAtTime(v, t); q.g.gain.setTargetAtTime(0.0001, t, 0.03); q.s.stop(t + 0.2); } catch (e) {}
      if (!on || !c || !noiseBuf || !masterGain) return;
      const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), w = c.createGain(), g = c.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = "bandpass"; f.Q.value = 0.8; f.frequency.setValueAtTime(3900, t); f.frequency.linearRampToValueAtTime(5600, t + 1.6);
      w.gain.setValueAtTime(1, t); for (let i = 1; i < 90; i++) w.gain.linearRampToValueAtTime(0.55 + Math.random() * 0.9, t + i * 0.045);   // 불꽃이 튀듯 고르지 않게
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.014, t + 0.1); g.gain.linearRampToValueAtTime(0.04, t + 1.6);
      s.connect(f); f.connect(w); w.connect(g); g.connect(masterGain); s.start(t, Math.random()); s.stop(t + 8); FOL.ck = { c, s, g };
    },
    // 투척물이 닿음: sf 1 모래 · 2 나무 · 3 돌 · 4 물 · 0 그 밖
    nade(sf, dist = 0, pan = 0, back = 0, thru = false) {
      if (dist > 45) return; const v = 1 / (1 + dist / 6), o = { pan, back, thru, at: dist / 343, lp: Math.max(1600, 9000 - dist * 170) };
      const M = sf === 1 ? ["sand", 0.7] : sf === 2 ? ["nwood", 0.75] : sf === 3 ? ["nstone", 0.62] : sf === 4 ? ["splash", 0.7] : ["nstone", 0.46];
      if (!sf) o.lp = Math.min(o.lp, 2800); if (!fol(M[0], M[1] * v, o)) recLow(o.at, 190, 80, 0.07, 0.2 * v);
    },
    // 연막탄: 뚜껑이 터지는 둔한 '펍' → 바람 새는 '치이익'
    smoke(dist = 0, pan = 0) {
      const c = ensure(); if (!c || !noiseBuf || !masterGain || dist > 90) return;
      const d = Math.max(0, dist), t = c.currentTime + 0.01 + d / 343, out = c.createGain(), mf = c.createBiquadFilter(), rs = c.createGain(); out.gain.value = 0.9 / (1 + d / 12);
      mf.type = "lowpass"; mf.frequency.value = 14000 * Math.pow(0.08, Math.min(1, d / 80)) + 700; mf.connect(out); out.connect(panOut(c, d > 3 ? pan * Math.min(0.8, d / 10) : 0)); rs.gain.value = 0.25 + Math.min(0.6, d / 60); out.connect(rs); rs.connect(ensureReverb(c));
      fol("pop", 0.8, { dest: mf, at: 0.01 + d / 343 }); tone(c, mf, t, 150, 60, 0.09, "sine", 0.35); nb(c, mf, t, 0.03, 1400, "lowpass", 0.8, 0.35, 500);
      const hiss = (f0, f1, type, q, peak, a, dur) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t1 = t + 0.05; s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t1); f.frequency.exponentialRampToValueAtTime(f1, t1 + dur);
        g.gain.setValueAtTime(0.0001, t1); g.gain.exponentialRampToValueAtTime(peak, t1 + a); g.gain.setValueAtTime(peak, t1 + a + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t1 + dur); s.connect(f); f.connect(g); g.connect(mf); s.start(t1, Math.random() * 1.5); s.stop(t1 + 0.05 + dur); };
      hiss(5200, 2600, "bandpass", 0.8, 0.32, 0.12, 3.6); hiss(9000, 6000, "highpass", 0.5, 0.1, 0.08, 3.0); hiss(700, 300, "lowpass", 0.7, 0.22, 0.35, 3.2);
    },
    // 총알이 귀 옆을 스침: 바람을 가르는 소리만('피융' 하는 높은 음 없음)
    whiz(pan = 0, near = 1) {
      const c = ensure(); if (!c || !noiseBuf || !masterGain) return; const t = c.currentTime, d = panOut(c, pan), v = 0.08 + 0.14 * Math.max(0, Math.min(1, near));
      nb(c, d, t, 0.01, 3200, "highpass", 0.8, v * 1.5); nb(c, d, t + 0.003, 0.12, 4200, "bandpass", 1.3, v * 1.2, 900); nb(c, d, t + 0.01, 0.2, 900, "bandpass", 0.9, v * 0.6, 300);
    },
    oarHit(what, dist = 0) { if (dist > 40) return; const v = 1 / (1 + dist / 7); if (!fol("whit", (what === 1 ? 0.5 : 0.62) * v)) { recOld().oarHit(what, dist); return; } if (what === 1) fol("hit", 0.4 * v, { at: 0.004 }); recLow(0, 128, 56, 0.09, 0.2 * v); },
    // 화살이 꽂힘: body 몸 · ground 흙 · wood 나무 · metal 쇠 · water 물
    arrow(kind, dist = 0, pan = 0, back = 0) {
      if (dist > 90) return; const v = 1 / (1 + dist / 10), M = kind === "body" ? ["hit", 0.6] : kind === "water" ? ["splash", 0.34] : kind === "ground" ? ["ang", 0.55] : kind === "metal" ? ["anm", 0.58] : ["anw", 0.55];
      if (!fol(M[0], M[1] * v, { pan, back, lp: Math.max(1800, 12000 - dist * 160) })) recOld().arrowHitIsle(kind, dist);
    },
    // 사격장: 쇠판 · 장독 · 부표 · 허수아비. 징은 원래 소리 그대로
    range(k, vol = 1, rate = 1, pan = 0) {
      const M = { jar: ["jar", 0.85], plate: ["plate", 0.8], buoy: ["buoy", 0.8], thud: ["sand", 0.6], flop: ["fall", 0.5] }[k];
      if (!M || !fol(M[0], M[1] * Math.max(0, Math.min(1, vol)), { r: rate, pan })) { recOld().rangeSnd(k, vol, rate, pan); return; }
      if (k === "plate") rangeSnd("plate", vol * 0.16, rate * 0.8, pan);   // 쇠판이 남기는 울림은 아주 작게
    },
    door(kind, dist = 0) { if (dist > 40) return true; const v = 1 / (1 + dist / 5); return kind === "moto" ? fol("gear", 0.3 * v, { r: 0.9 }) : fol("door", 0.37 * v, { r: 0.92 }); },
    // 집 나무 문(12/28): q 살살 · n 엶 · s 뛰어들며 벌컥 · close 닫기 시작 · shut 다 닫힘 · brk 부서짐
    gate(kind, dist = 0, pan = 0, back = 0, thru = false) {
      const far = kind === "brk" ? 60 : kind === "s" ? 45 : kind === "n" || kind === "shut" ? 26 : 12; if (dist > far) return;
      const v = 1 / (1 + dist / (kind === "brk" ? 10 : 6)), o = { pan, back, thru, at: dist / 343, lp: Math.max(1500, 11000 - dist * 230) };
      const M = { q: ["dcreak", 0.16], n: ["dopen", 0.42], s: ["dslam", 0.72], close: ["dcreak", 0.14], shut: ["dshut", 0.4], brk: ["dbrk", 0.85] }[kind]; if (!M) return;
      if (!fol(M[0], M[1] * v, o)) { recLow(o.at, kind === "brk" ? 150 : 180, 70, 0.09, 0.22 * v); return; }
      if (kind === "s" || kind === "brk") recLow(o.at, 120, 52, 0.12, 0.2 * v);
    }
  };
  return {
    rec: REC,   // 12/27 녹음 소리(위 설명)
    rangeSnd,
    boltIsle: playBolt,
    // 12/26 에잇섬 활·노·섬광탄. kind: body 몸 · ground 흙 · wood 나무·벽 · metal 쇠 · water 물
    arrowHitIsle(kind, dist = 0) {
      const c = ensure(); if (!c || !noiseBuf || !masterGain || dist > 90) return; const t = c.currentTime, m = masterGain, v = 1 / (1 + dist / 10);
      if (kind === "body") { nb(c, m, t, 0.05, 700, "lowpass", 0.8, 0.26 * v, 260); tone(c, m, t, 150, 70, 0.06, "sine", 0.16 * v); }
      else if (kind === "water") { nb(c, m, t, 0.12, 1500, "bandpass", 0.8, 0.14 * v, 500); tone(c, m, t + 0.02, 420, 760, 0.05, "sine", 0.05 * v); }
      else if (kind === "ground") { nb(c, m, t, 0.05, 480, "lowpass", 0.9, 0.3 * v, 200); nb(c, m, t, 0.012, 2400, "bandpass", 1, 0.07 * v); tone(c, m, t, 120, 62, 0.05, "sine", 0.14 * v); }
      else if (kind === "metal") { [[1720, 0.12], [2930, 0.07], [4410, 0.04]].forEach(([f, a]) => tone(c, m, t, f, f * 0.99, 0.16, "sine", a * v)); nb(c, m, t, 0.012, 4800, "highpass", 0.8, 0.12 * v); }
      else { nb(c, m, t, 0.014, 2300, "bandpass", 1.2, 0.24 * v); tone(c, m, t, 340, 230, 0.05, "triangle", 0.2 * v); tone(c, m, t, 168, 120, 0.07, "sine", 0.2 * v); for (let i = 1; i < 6; i++) tone(c, m, t + i * 0.021, 205, 190, 0.018, "triangle", 0.075 * v * Math.exp(-i * 0.45)); }   // 박히고 화살대가 파르르
    },
    oarSwing(dist = 0) { const c = ensure(); if (!c || !noiseBuf || !masterGain || dist > 30) return; const t = c.currentTime + 0.05, v = 1 / (1 + dist / 5); nb(c, masterGain, t, 0.24, 320, "bandpass", 1.1, 0.34 * v, 950); nb(c, masterGain, t + 0.05, 0.17, 1300, "bandpass", 0.9, 0.07 * v, 600); },
    oarHit(what, dist = 0) {   // 1 몸 · 2 벽·땅
      const c = ensure(); if (!c || !noiseBuf || !masterGain || dist > 40) return; const t = c.currentTime, m = masterGain, v = 1 / (1 + dist / 7);
      nb(c, m, t, 0.07, what === 1 ? 620 : 1100, "lowpass", 0.8, 0.42 * v, 180); tone(c, m, t, what === 1 ? 128 : 190, 60, 0.09, "sine", 0.34 * v);
      tone(c, m, t, 410, 300, 0.05, "triangle", (what === 1 ? 0.1 : 0.24) * v); tone(c, m, t, 655, 520, 0.03, "triangle", (what === 1 ? 0.04 : 0.12) * v); nb(c, m, t, 0.01, 2600, "bandpass", 1, 0.16 * v);
    },
    flashIsle(dist = 0, pan = 0, blind = 0) {   // 짧고 날카로운 '빵' + 눈이 부셨으면 귀울림(점점 작게)
      const c = ensure(); if (!c || !noiseBuf || !masterGain || dist > 160) return; const t = c.currentTime, v = 3.2 / (1 + dist / 16), o = panOut(c, pan * Math.min(1, dist / 3));
      nb(c, o, t, 0.012, 5200, "highpass", 0.7, 0.5 * v); nb(c, o, t, 0.11, 2600, "lowpass", 0.8, 0.75 * v, 400); tone(c, o, t, 210, 48, 0.1, "sine", 0.5 * v); nb(c, o, t + 0.03, 0.55, 900, "lowpass", 0.6, 0.14 * v, 180);
      if (blind > 0.4) { const L = Math.min(2.6, blind), g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.028 * Math.min(1, blind / 1.5), t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + L); g.connect(masterGain); for (const f of [3180, 3207]) { const q = c.createOscillator(); q.type = "sine"; q.frequency.value = f; q.connect(g); q.start(t); q.stop(t + L + 0.02); } }
    },
    // 12/17 에잇섬 BK '소리가 안 들려': 사파리 등은 손가락·클릭 처리 안에서 resume 해야 풀림 → 그때 부르는 함수(추가만)
    unlockAudio() { const c = ensure(); if (c && c.state !== "running") { try { c.resume().catch(() => {}); } catch (e) {} } try { if (c) { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } } catch (e) {} return c ? c.state : "none"; },
    toggle() { enabled = !enabled; if (!enabled && bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } return enabled; },
    isEnabled() { return enabled; },
    toggleBgm() {
      bgmEnabled = !bgmEnabled;
      if (!bgmEnabled && bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
      return bgmEnabled;
    },
    isBgmEnabled() { return bgmEnabled; },
    startBgm() {
      if (!enabled || !bgmEnabled || bgmTimer) return;
      const bassNotes = [55, 55, 65.41, 49, 55, 55, 73.42, 65.41];
      bgmTimer = setInterval(() => {
        if (!enabled || !bgmEnabled) return;
        const c = ensure();
        if (!c || !masterGain) return;
        const freq = bassNotes[bgmStep % bassNotes.length];
        bgmStep++;
        const t = c.currentTime;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0005, t);
        g.gain.linearRampToValueAtTime(0.045, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 0.42);
        o.connect(g);
        g.connect(masterGain);
        o.start(t);
        o.stop(t + 0.44);
      }, 480);
    },
    stopBgm() {
      if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    },
    gunWarm, revWarm() { const c = ensure(); if (c && masterGain) ensureReverb(c); },
    shootAt(weaponId, dist) { playGun(weaponId, Math.max(1, dist || 1)); },
    // 탄피가 바닥에 떨어지는 '팅'(황동) / '툭'(샷건 껍데기)
    casing(kind, delay = 0.5) {
      const c = ensure(); if (!c || !masterGain) return;
      const t0 = c.currentTime + delay;
      for (let i = 0; i < (kind === "shell" ? 1 : 2); i++) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = "sine"; o.frequency.value = kind === "shell" ? 520 + Math.random() * 60 : 3100 + Math.random() * 500 - i * 700;
        const t = t0 + i * 0.11;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kind === "shell" ? 0.06 : 0.05 / (i + 1), t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "shell" ? 0.06 : 0.16));
        o.connect(g); g.connect(masterGain); o.start(t); o.stop(t + 0.2);
      }
    },
    shoot(weaponId) {
      const jitter = 0.96 + Math.random() * 0.08;
      if (playGun(weaponId)) return;   // 총은 새 소리(GUN 표). 활·얼음총·칼·주먹·수류탄은 아래 소리 그대로
      if (weaponId === "pulse") {
        // Punchy Tactical Rifle Crack + Chamber Thump + Mechanical Bolt
        noiseBurst(0.018, 4600 * jitter, "highpass", 0.9, 0.32);
        noiseBurst(0.095, 1350 * jitter, "bandpass", 0.85, 0.26, 0.004, 380);
        noiseBurst(0.14, 520, "lowpass", 0.7, 0.16, 0.012, 160);
        punch(185 * jitter, 42, 0.085, "triangle", 0.28);
        noiseBurst(0.032, 2600, "bandpass", 1.8, 0.10, 0.042);
      } else if (weaponId === "ak47") {
        // Heavy 7.62mm AK-47 Supersonic Crack + Deep Chest Thump + Steel Bolt Clack
        noiseBurst(0.022, 3400 * jitter, "highpass", 0.85, 0.36);
        noiseBurst(0.13, 980 * jitter, "lowpass", 0.75, 0.36, 0.004, 240);
        punch(155 * jitter, 32, 0.125, "triangle", 0.34);
        noiseBurst(0.045, 1850, "bandpass", 1.5, 0.14, 0.048, 650);
      } else if (weaponId === "m4") {
        // Crisp 5.56mm M4 Carbine High-Pressure Snap + Buffer Spring
        noiseBurst(0.016, 4800 * jitter, "highpass", 1.0, 0.30);
        noiseBurst(0.088, 1750 * jitter, "bandpass", 0.95, 0.24, 0.004, 480);
        punch(215 * jitter, 48, 0.075, "triangle", 0.25);
        noiseBurst(0.028, 3100, "bandpass", 2.0, 0.09, 0.036);
      } else if (weaponId === "revolver") {
        // Heavy .44 Magnum Revolver Blast + Metallic Cylinder Ring
        noiseBurst(0.024, 4200 * jitter, "highpass", 0.9, 0.38);
        noiseBurst(0.22, 1150, "lowpass", 0.8, 0.36, 0.005, 190);
        punch(240 * jitter, 30, 0.16, "triangle", 0.35);
      } else if (weaponId === "sniper") {
        // Heavy Caliber Anti-Materiel Crack + Sub Boom + Echo Tail
        noiseBurst(0.030, 4400, "highpass", 0.9, 0.40);
        noiseBurst(0.42, 1450, "lowpass", 1.0, 0.42, 0.006, 160);
        punch(320, 26, 0.34, "triangle", 0.38);
        noiseBurst(0.28, 520, "lowpass", 0.7, 0.16, 0.08, 150);
      } else if (weaponId === "shotgun") {
        // Heavy 12-Gauge Blast + Pump Action Rack
        noiseBurst(0.028, 3200, "highpass", 0.9, 0.36);
        noiseBurst(0.26, 760, "lowpass", 0.7, 0.44, 0.006, 150);
        punch(135, 24, 0.22, "triangle", 0.38);
        noiseBurst(0.045, 2400, "bandpass", 2.0, 0.12, 0.24);
        noiseBurst(0.045, 1900, "bandpass", 2.2, 0.12, 0.32);
      } else if (weaponId === "pistol") {
        // Crisp 9mm Crack + Slide Snap
        noiseBurst(0.018, 3800 * jitter, "highpass", 1.0, 0.26);
        noiseBurst(0.075, 1700 * jitter, "bandpass", 0.95, 0.22, 0.004, 620);
        punch(240 * jitter, 58, 0.068, "triangle", 0.24);
      } else if (weaponId === "uzi" || weaponId === "smg") {
        // Tight Rapid-Fire Submachine Pop
        noiseBurst(0.016, 4000 * jitter, "highpass", 1.1, 0.22);
        noiseBurst(0.048, 2100 * jitter, "bandpass", 1.3, 0.19, 0.003, 880);
        punch(280 * jitter, 82, 0.045, "triangle", 0.18);
      } else if (weaponId === "bow") {
        // Realistic Bowstring Release + Arrow Fletching Whoosh
        punch(240 * jitter, 95, 0.20, "triangle", 0.24);
        punch(520 * jitter, 190, 0.14, "sine", 0.13, 0.015);
        noiseBurst(0.16, 4200, "bandpass", 2.6, 0.12, 0.02, 1600);
      } else if (weaponId === "icegun") {
        noiseBurst(0.18, 4200, "highpass", 2.0, 0.18, 0, 1600);
        punch(1180 * jitter, 640, 0.16, "sine", 0.14);
        punch(1760, 920, 0.14, "triangle", 0.08, 0.04);
      } else if (weaponId === "katana" || weaponId === "blade") {
        // Crisp Katana Air-Cut Whoosh + Metallic Blade Shimmer
        noiseBurst(0.09, 3600 * jitter, "bandpass", 1.8, 0.24, 0, 1400);
        noiseBurst(0.14, 1800 * jitter, "highpass", 1.1, 0.16, 0.02, 700);
        punch(2400 * jitter, 1150, 0.13, "sine", 0.11, 0.01);
        punch(3400 * jitter, 1900, 0.09, "triangle", 0.06, 0.02);
      } else if (weaponId === "fist") {
        // Fast Sideways Hook Swing Whoosh
        noiseBurst(0.13, 950 * jitter, "bandpass", 1.2, 0.22, 0, 320);
        punch(190 * jitter, 75, 0.11, "sine", 0.14);
      } else if (weaponId === "frag") {
        noiseBurst(0.10, 900, "bandpass", 1.5, 0.10, 0, 450);
        punch(340, 160, 0.05, "sine", 0.06);
      }
    },
    bowDraw() {
      // Realistic creaking bowstring tension sound
      noiseBurst(0.18, 1200, "bandpass", 3.5, 0.08, 0, 2400);
      punch(110, 175, 0.18, "triangle", 0.07);
    },
    fistHit() {
      // Heavy Power Fist Impact Thud + Crunch
      noiseBurst(0.08, 650, "lowpass", 0.8, 0.34, 0, 180);
      noiseBurst(0.045, 2200, "bandpass", 1.4, 0.22, 0.005, 800);
      punch(155, 32, 0.14, "triangle", 0.36);
      punch(95, 26, 0.16, "sine", 0.32, 0.01);
    },
    // 12/11: 장전 = 탄창 빼기(스르륵·툭) → 끼우기(철컥) → 노리쇠(척) — 삐 소리 대신 금속 소리
    reload() {
      const c = ensure(); if (!c || !noiseBuf) return; const t = c.currentTime;
      nb(c, masterGain, t + 0.02, 0.09, 1300, "bandpass", 1.1, 0.10, 800);
      tone(c, masterGain, t + 0.08, 210, 120, 0.05, "triangle", 0.10);
      nb(c, masterGain, t + 0.40, 0.05, 2400, "bandpass", 1.8, 0.16);
      tone(c, masterGain, t + 0.40, 260, 140, 0.04, "triangle", 0.12);
      nb(c, masterGain, t + 0.43, 0.03, 5200, "highpass", 0.8, 0.06);
      nb(c, masterGain, t + 0.70, 0.08, 1500, "bandpass", 1.0, 0.09, 2600);
      nb(c, masterGain, t + 0.79, 0.04, 2900, "bandpass", 2.2, 0.15);
      tone(c, masterGain, t + 0.79, 180, 90, 0.05, "triangle", 0.11);
    },
    // 12/17 에잇섬 1인칭 손동작 소리(그림 박자에 맞춰 하나씩 부름). k: magOut 탄창 빠짐 · magIn 끼움 · bolt 노리쇠·슬라이드 철컥 · boltOpen 노리쇠 열림 ·
    // shell 산탄 한 발 밀어 넣음 · pump 펌프 · cylOpen/cylClose 실린더 · brass 탄피 쏟아짐 · rounds 탄 눌러 넣음 · pin 수류탄 핀 · tape 붕대 감기 · reach 손 뻗기
    foley(k, vol = 1) {
      const c = ensure(); if (!c || !noiseBuf || !masterGain) return; const t = c.currentTime + 0.005, m = masterGain, v = Math.max(0, Math.min(1.5, vol));
      if (k[0] === "s" && k[1] === "b") { playBolt(+k[2], 0.9 * v); return; }   // 12/26 저격총 노리쇠(sb0~sb3)
      if (k === "magOut") { nb(c, m, t, 0.05, 2600, "bandpass", 2, 0.12 * v); nb(c, m, t + 0.03, 0.12, 1100, "bandpass", 1, 0.08 * v, 700); tone(c, m, t, 320, 170, 0.04, "triangle", 0.08 * v); }
      else if (k === "magIn") { nb(c, m, t, 0.06, 1500, "bandpass", 1.2, 0.07 * v, 2400); nb(c, m, t + 0.06, 0.04, 2400, "bandpass", 1.8, 0.18 * v); tone(c, m, t + 0.06, 260, 140, 0.04, "triangle", 0.13 * v); nb(c, m, t + 0.085, 0.025, 5200, "highpass", 0.8, 0.07 * v); }
      else if (k === "bolt") { nb(c, m, t, 0.07, 1500, "bandpass", 1, 0.09 * v, 2800); nb(c, m, t + 0.09, 0.035, 3100, "bandpass", 2.2, 0.17 * v); tone(c, m, t + 0.09, 190, 90, 0.05, "triangle", 0.12 * v); }
      else if (k === "boltOpen") { tone(c, m, t, 420, 300, 0.03, "triangle", 0.08 * v); nb(c, m, t + 0.02, 0.09, 1900, "bandpass", 1.1, 0.1 * v, 1200); }
      else if (k === "shell") { nb(c, m, t, 0.05, 900, "bandpass", 1.2, 0.08 * v, 1500); nb(c, m, t + 0.05, 0.03, 2200, "bandpass", 2, 0.12 * v); tone(c, m, t + 0.05, 230, 150, 0.03, "triangle", 0.08 * v); }
      else if (k === "pump") { nb(c, m, t, 0.08, 1100, "bandpass", 1, 0.11 * v, 700); tone(c, m, t + 0.02, 150, 90, 0.05, "triangle", 0.1 * v); nb(c, m, t + 0.16, 0.06, 1300, "bandpass", 1, 0.1 * v, 2200); nb(c, m, t + 0.22, 0.035, 2800, "bandpass", 2, 0.15 * v); }
      else if (k === "cylOpen") { nb(c, m, t, 0.03, 3600, "bandpass", 2.5, 0.09 * v); nb(c, m, t + 0.03, 0.12, 2000, "bandpass", 3, 0.05 * v, 3200); tone(c, m, t + 0.02, 1900, 1700, 0.1, "sine", 0.03 * v); }
      else if (k === "cylClose") { nb(c, m, t, 0.035, 2600, "bandpass", 2, 0.16 * v); tone(c, m, t, 340, 200, 0.04, "triangle", 0.1 * v); }
      else if (k === "brass") { for (let i = 0; i < 6; i++) { const at = t + 0.05 + i * 0.03 + Math.random() * 0.03, f = 3200 + Math.random() * 1800; tone(c, m, at, f, f * 0.97, 0.07, "sine", 0.025 * v); nb(c, m, at, 0.02, 5000, "highpass", 1, 0.03 * v); } }
      else if (k === "rounds") { for (let i = 0; i < 3; i++) nb(c, m, t + i * 0.045, 0.03, 2400 + i * 300, "bandpass", 2, 0.08 * v); tone(c, m, t + 0.1, 280, 160, 0.04, "triangle", 0.08 * v); }
      else if (k === "pin") { tone(c, m, t, 2600, 2400, 0.12, "sine", 0.05 * v); tone(c, m, t, 3900, 3700, 0.08, "sine", 0.025 * v); nb(c, m, t, 0.02, 4200, "bandpass", 2, 0.07 * v); }
      else if (k === "tape") nb(c, m, t, 0.22, 2600, "bandpass", 0.9, 0.045 * v, 4200);
      else if (k === "arrowOut") { nb(c, m, t, 0.13, 1900, "bandpass", 1.4, 0.05 * v, 3100); tone(c, m, t + 0.09, 720, 640, 0.03, "triangle", 0.04 * v); }   // 화살통에서 스윽
      else if (k === "nock") { nb(c, m, t, 0.014, 2700, "bandpass", 2, 0.13 * v); tone(c, m, t, 880, 700, 0.025, "triangle", 0.07 * v); nb(c, m, t + 0.07, 0.2, 420, "bandpass", 5, 0.09 * v, 620); }   // 오늬 딸깍 + 활대가 당겨지는 삐걱
      else if (k === "reach") nb(c, m, t, 0.14, 900, "lowpass", 0.7, 0.05 * v, 500);
    },
    // 12/11: 맞힘 = 몸은 '퍽+딱', 머리는 쇳소리 '팅' — 눈 감고도 구분되게
    hit(crit, streak = 0) {
      const c = ensure(); if (!c || !noiseBuf) return; const t = c.currentTime;
      // 3라운드: 연속 맞힘이면 짧은 '틱' 음이 한 발마다 반음씩 오름(둘째 인자 없으면 예전과 같음)
      if (streak > 0) { const f = 880 * Math.pow(1.0595, Math.min(streak, 8)); tone(c, masterGain, t + 0.012, f, f * 1.02, 0.06, "triangle", 0.07); }
      if (crit) {
        [[2950, 0.32], [4150, 0.18], [6300, 0.09]].forEach(([f, v]) => tone(c, masterGain, t, f, f * 0.985, 0.28, "sine", v * 0.35));
        nb(c, masterGain, t, 0.025, 7000, "highpass", 0.7, 0.10);
      } else {
        nb(c, masterGain, t, 0.06, 520, "lowpass", 0.8, 0.22, 200);
        tone(c, masterGain, t, 140, 60, 0.07, "sine", 0.18);
        nb(c, masterGain, t, 0.018, 3200, "bandpass", 2.0, 0.12);
      }
    },
    // 12/11: 처치 확인음(내가 쓰러뜨렸을 때만) — 낮은 쿵 + 두 음 올라가는 '딩딩'
    kill(head) {
      const c = ensure(); if (!c || !noiseBuf) return; const t = c.currentTime + 0.06;
      tone(c, masterGain, t, 95, 40, 0.22, "sine", 0.30);
      nb(c, masterGain, t, 0.12, 700, "lowpass", 0.7, 0.10, 200);
      const a = head ? 1318.5 : 987.8, b = head ? 1975.5 : 1318.5;
      tone(c, masterGain, t + 0.02, a, a, 0.16, "triangle", 0.09);
      tone(c, masterGain, t + 0.11, b, b, 0.24, "triangle", 0.09);
      tone(c, masterGain, t + 0.11, b * 2, b * 2, 0.18, "sine", 0.03);
    },
    // 12/11: 총알이 귀 옆을 스칠 때 '피융·딱'(pan -1 왼쪽 ~ 1 오른쪽, near 0~1 가까울수록 큼)
    whiz(pan = 0, near = 1) {
      const c = ensure(); if (!c || !noiseBuf) return; const t = c.currentTime;
      const d = panOut(c, pan), v = 0.08 + 0.14 * Math.max(0, Math.min(1, near));
      nb(c, d, t, 0.012, 3500, "highpass", 0.8, v * 1.4);
      nb(c, d, t + 0.004, 0.16, 3400, "bandpass", 4.5, v, 800);
      tone(c, d, t + 0.006, 2600 + Math.random() * 600, 700, 0.14, "sine", v * 0.25);
    },
    dash() {
      noiseBurst(0.16, 900, "bandpass", 1.8, 0.11, 0, 2600);
      punch(200, 520, 0.13, "sine", 0.08);
    },
    explode() {
      noiseBurst(0.55, 420, "lowpass", 0.7, 0.35, 0, 110);
      punch(120, 24, 0.45, "sawtooth", 0.28, 0);
      noiseBurst(0.26, 1500, "bandpass", 1.1, 0.16, 0.03, 380);
    },
    // 3라운드(12/13) 추가: 무기 꺼내는 딸깍(0.08초) · 제자리 점프 발돋움 · 라운드 패배 내려가는 2음. 기존 소리는 그대로
    weaponSwap() {
      noiseBurst(0.03, 2600, "bandpass", 2.2, 0.13, 0, 1500);
      punch(420, 230, 0.05, "triangle", 0.09, 0.006);
      noiseBurst(0.035, 3800, "bandpass", 2.6, 0.12, 0.05);
      punch(300, 170, 0.03, "triangle", 0.07, 0.05);
    },
    jump() {
      punch(150, 82, 0.07, "sine", 0.15, 0);
      noiseBurst(0.07, 900, "bandpass", 1.1, 0.08, 0, 2100);
    },
    roundLose() {
      [[392.0, 0], [293.66, 0.16]].forEach(([f, d]) => {
        punch(f, f * 0.97, 0.26, "triangle", 0.09, d);
        punch(f / 2, f / 2 * 0.97, 0.3, "sine", 0.06, d);
      });
    },
    roundWin() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const d = i * 0.09;
        punch(f, f * 1.01, 0.18, "triangle", 0.09, d);
        punch(f * 2, f * 2.005, 0.12, "sine", 0.035, d);
      });
    },
    // 12/11: 발소리 = 뒤꿈치 '툭' + 앞꿈치 '삭' 두 번, 매번 조금씩 다르게
    step() { this.stepAt(0, 0); },
    // 다른 사람 발소리: dist 미터, pan 좌우. 멀면 작고 먹먹하게(20m 넘으면 안 들림)
    stepAt(dist = 0, pan = 0) {
      const c = ensure(); if (!c || !noiseBuf) return;
      if (dist > 20) return;
      const t = c.currentTime, r = 0.9 + Math.random() * 0.2;
      const k = dist ? Math.max(0, 1 - dist / 20) * 0.9 : 1;
      const d = dist ? panOut(c, pan) : masterGain;
      const lpF = dist ? 900 + 1500 * k : 2400;
      tone(c, d, t, 120 * r, 50, 0.05, "sine", 0.16 * k);
      nb(c, d, t, 0.035, 700 * r, "lowpass", 0.8, 0.09 * k, 250);
      nb(c, d, t + 0.05 + Math.random() * 0.02, 0.05, Math.min(lpF, 1900 * r), "bandpass", 1.3, 0.06 * k, 900);
    },
    // 12/17 바닥별 발소리(추가만): surf = wood(나무 마루 '똑똑') · stone(돌·아스팔트 '탁') · soft(풀·모래 '삭') · water('철벅')
    // dist 0 = 내 발. range = 이 걸음이 들리는 거리(멀수록 작고 먹먹), pan 좌우, back 0~1 뒤쪽, thru = 위아래층(천장 너머)
    stepSurf(surf, dist = 0, range = 20, pan = 0, back = 0, thru = false) {
      const c = ensure(); if (!c || !noiseBuf) return;
      if (dist && dist > range) return;
      const t = c.currentTime, r = 0.9 + Math.random() * 0.2;
      // 약한 폰: 동시에 울리는 남의 발소리는 6개까지(0.25초 안에 6개 넘으면 먼 것은 건너뜀)
      if (dist) { stepLive = stepLive.filter(x => x.e > t); if (stepLive.length >= 6) { const far = stepLive.reduce((a, b) => (b.d > a.d ? b : a)); if (far.d <= dist) return; far.e = 0; } stepLive.push({ e: t + 0.25, d: dist }); }
      const k = dist ? Math.max(0, 1 - dist / range) * 0.9 : 0.8;
      const d = dist ? dirOut(c, pan, back, thru) : masterGain;
      const v = thru ? 1.25 : 1;   // 위층 '쿵쿵'은 저음이 남아 또렷
      if (surf === "water") {
        nb(c, d, t, 0.16, 1400 * r, "bandpass", 0.9, 0.12 * k, 420);
        nb(c, d, t + 0.03, 0.22, 2600 * r, "bandpass", 1.6, 0.06 * k, 900);
        tone(c, d, t, 160 * r, 70, 0.08, "sine", 0.07 * k);
      } else if (surf === "wood") {
        tone(c, d, t, 210 * r, 95, 0.07, "triangle", 0.17 * k * v);
        tone(c, d, t + 0.005, 430 * r, 260, 0.04, "sine", 0.05 * k);
        nb(c, d, t, 0.03, 1100 * r, "bandpass", 2.2, 0.05 * k, 600);
      } else if (surf === "stone") {
        tone(c, d, t, 140 * r, 60, 0.04, "sine", 0.13 * k * v);
        nb(c, d, t, 0.022, 3200 * r, "bandpass", 1.8, 0.1 * k, 1500);
        nb(c, d, t + 0.045 + Math.random() * 0.02, 0.03, 2400 * r, "bandpass", 1.6, 0.05 * k, 1200);
      } else {
        tone(c, d, t, 110 * r, 50, 0.05, "sine", 0.12 * k * v);
        nb(c, d, t, 0.06, 900 * r, "lowpass", 0.8, 0.07 * k, 300);
        nb(c, d, t + 0.05 + Math.random() * 0.02, 0.07, 1700 * r, "bandpass", 1.0, 0.06 * k, 700);
      }
    },
    shootDir(weaponId, dist, pan, back, thru) { playGunDir(weaponId, dist, pan, back, thru); },
    land() {
      punch(115, 28, 0.16, "sine", 0.24, 0);
      punch(185, 52, 0.09, "triangle", 0.14, 0);
      noiseBurst(0.11, 700, "lowpass", 0.9, 0.14, 0.005, 210);
    },
    freeze() {
      noiseBurst(0.24, 5200, "highpass", 1.8, 0.13, 0, 1800);
      punch(2640, 3120, 0.14, "sine", 0.07, 0);
      punch(3520, 2900, 0.16, "triangle", 0.055, 0.028);
      punch(4400, 3950, 0.12, "sine", 0.045, 0.06);
    },
    jumpPad() {
      punch(160, 880, 0.24, "sawtooth", 0.11, 0);
      punch(320, 1320, 0.22, "sine", 0.12, 0.02);
      noiseBurst(0.22, 600, "bandpass", 1.5, 0.11, 0, 3200);
    },
    dryFire() {
      noiseBurst(0.022, 3400, "bandpass", 4.5, 0.11, 0);
      punch(1900, 920, 0.025, "square", 0.06, 0);
      punch(1150, 680, 0.018, "triangle", 0.04, 0.022);
    },
    // 12/15 에잇섬 손맛(추가만): 조끼 맞힘 '톡'(단단한 판) — 몸 맞힘 소리 위에 얹음
    armorHit() {
      const c = ensure(); if (!c || !noiseBuf) return; const t = c.currentTime;
      nb(c, masterGain, t, 0.03, 1900, "bandpass", 2.4, 0.11);
      tone(c, masterGain, t, 720, 430, 0.045, "triangle", 0.07);
    },
    // 조끼가 다 깨질 때: 밝은 조각이 흩어지는 '차랑'(유리·피 없이 가벼운 소리)
    armorBreak() {
      const c = ensure(); if (!c || !noiseBuf) return; const t = c.currentTime;
      nb(c, masterGain, t, 0.05, 5200, "highpass", 0.8, 0.12);
      tone(c, masterGain, t, 420, 180, 0.09, "triangle", 0.12);
      [[3300, 0], [4700, 0.03], [3900, 0.06], [5600, 0.085]].forEach(([f, d]) => tone(c, masterGain, t + d, f, f * 0.97, 0.09, "sine", 0.045));
    },
    // 탄창이 거의 비었을 때 쏘는 발마다 작은 기계 '틱'(남은 탄이 적을수록 조금 높게)
    lowAmmo(left = 3) {
      const c = ensure(); if (!c || !noiseBuf) return; const t = c.currentTime + 0.03;
      const f = 2300 + Math.max(0, 4 - left) * 220;
      nb(c, masterGain, t, 0.012, f, "bandpass", 3.5, 0.07);
      tone(c, masterGain, t, f * 0.5, f * 0.45, 0.02, "square", 0.018);
    },
    // ── 12/16 에잇섬 투척물(추가만, 네온듀얼은 안 씀) ──
    // 수류탄 터짐(BK '폭발 소리 올려 줘'): ①짧은 '딱'(고음 충격) ②몸통 '콰광'(넓은 잡음이 아래로 쓸림) ③배를 치는 '쿵'(62→26Hz) + 가운데 '퉁'
    // ④흙·돌 부스러기 후드득 ⑤길게 깔리는 우르릉 꼬리(잔향). 멀수록 늦게(343m/s)·작게·먹먹하게(높은 소리부터 깎임)·울림 비율↑
    explodeIsle(dist = 0, pan = 0) {
      const c = ensure(); if (!c || !noiseBuf || !masterGain) return;
      const d = Math.max(0, dist), t = c.currentTime + 0.015 + d / 343, near = Math.max(0, 1 - d / 15);
      const vol = 1.05 / (1 + d / 18), lp = 15000 * Math.pow(0.015, Math.min(1, d / 150)) + 420;
      const out = c.createGain(); out.gain.value = vol;
      const mf = c.createBiquadFilter(); mf.type = "lowpass"; mf.frequency.value = lp; mf.Q.value = 0.5;
      mf.connect(out); out.connect(panOut(c, d > 4 ? pan * Math.min(0.8, d / 10) : 0));
      const rs = c.createGain(); rs.gain.value = 0.55 + Math.min(1.1, d / 50); out.connect(rs); rs.connect(ensureReverb(c));
      nb(c, mf, t, 0.05, 2600, "highpass", 0.7, 0.9 * (1 - Math.min(0.9, d / 50)));                 // ① 딱
      nb(c, mf, t + 0.004, 1.1, 4200, "lowpass", 0.8, 1.0, 140);                                    // ② 콰광
      nb(c, mf, t + 0.01, 0.35, 900, "bandpass", 0.6, 0.55, 260);
      tone(c, mf, t, 62, 26, 1.1, "sine", 1.0 * (0.55 + 0.45 * near));                              // ③ 쿵
      tone(c, mf, t, 140, 44, 0.32, "triangle", 0.5);
      tone(c, mf, t + 0.002, 95, 38, 0.5, "sine", 0.45);
      const nG = d < 60 ? 22 : 6;                                                                    // ④ 후드득
      for (let i = 0; i < nG; i++) { const u = Math.random(); nb(c, mf, t + 0.12 + Math.pow(u, 1.6) * 1.2, 0.03 + Math.random() * 0.04, 1300 + Math.random() * 3800, "bandpass", 4, (0.1 + Math.random() * 0.16) * (1 - u * 0.6)); }
      nb(c, rs, t + 0.06, 2.6, 260, "lowpass", 0.7, 0.4 + Math.min(0.3, d / 150), 90);               // ⑤ 우르릉
      tone(c, rs, t + 0.08, 48, 30, 1.8, "sine", 0.25);
    },
    // 연막탄(BK '폭발이 아니고 연막탄 소리'): 깡통 뚜껑이 '퐁'(금속 울림 + 짧은 딸깍) → '치이익' 3.5초 바람 새는 소리가 점점 줄어듦
    smokeIsle(dist = 0, pan = 0) {
      const c = ensure(); if (!c || !noiseBuf || !masterGain || dist > 90) return;
      const d = Math.max(0, dist), t = c.currentTime + 0.01 + d / 343, vol = 0.9 / (1 + d / 12);
      const out = c.createGain(); out.gain.value = vol;
      const mf = c.createBiquadFilter(); mf.type = "lowpass"; mf.frequency.value = 14000 * Math.pow(0.08, Math.min(1, d / 80)) + 700;
      mf.connect(out); out.connect(panOut(c, d > 3 ? pan * Math.min(0.8, d / 10) : 0));
      const rs = c.createGain(); rs.gain.value = 0.25 + Math.min(0.6, d / 60); out.connect(rs); rs.connect(ensureReverb(c));
      // 퐁: 금속 깡통 울림 두 음 + 딸깍 + 작은 퉁
      tone(c, mf, t, 920, 610, 0.09, "triangle", 0.35); tone(c, mf, t, 1730, 1480, 0.12, "sine", 0.12); tone(c, mf, t, 2950, 2700, 0.07, "sine", 0.06);
      nb(c, mf, t, 0.025, 3000, "bandpass", 3, 0.35);
      tone(c, mf, t, 190, 80, 0.08, "sine", 0.35);
      // 치이익: 높은 쉭(띠 거르개가 천천히 내려감) + 낮은 '후-'(연기 나오는 바람). 루프 잡음이라 길어도 끊기지 않음
      const hiss = (fc0, fc1, type, q, peak, a, dur) => {
        const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
        const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(fc0, t + 0.05); f.frequency.exponentialRampToValueAtTime(fc1, t + 0.05 + dur);
        const g = c.createGain(); g.gain.setValueAtTime(0.0001, t + 0.05); g.gain.exponentialRampToValueAtTime(peak, t + 0.05 + a);
        g.gain.setValueAtTime(peak, t + 0.05 + a + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05 + dur);
        src.connect(f); f.connect(g); g.connect(mf); src.start(t + 0.05, Math.random() * 1.5); src.stop(t + 0.1 + dur);
      };
      hiss(5200, 2600, "bandpass", 0.8, 0.32, 0.12, 3.6);
      hiss(9000, 6000, "highpass", 0.5, 0.1, 0.08, 3.0);
      hiss(700, 300, "lowpass", 0.7, 0.22, 0.35, 3.2);
    },
    // ── 12/18 에잇섬 묵직한 타격·피격·처치음(추가만, 기존 함수 미수정) ──
    hitIsle(crit, streak = 0, armor = false, pen = false) {
      const c = ensure(); if (!c || !noiseBuf || !masterGain) return;
      const t = c.currentTime, m = masterGain;
      if (streak > 0) { const f = 880 * Math.pow(1.0595, Math.min(streak, 8)); tone(c, m, t + 0.012, f, f * 1.02, 0.06, "triangle", 0.065); }
      if (pen) nb(c, m, t, 0.045, 1150, "bandpass", 1.8, 0.15, 520);
      if (crit) {
        tone(c, m, t, 145, 48, 0.11, "sine", 0.28);
        tone(c, m, t, 260, 85, 0.07, "triangle", 0.18);
        nb(c, m, t, 0.055, 760, "lowpass", 0.9, 0.22, 200);
        [[2750, 0.30], [4100, 0.18], [6100, 0.09]].forEach(([f, v]) => tone(c, m, t, f, f * 0.985, 0.26, "sine", v * 0.36));
        nb(c, m, t, 0.024, 6800, "highpass", 0.7, 0.11);
      } else {
        tone(c, m, t, 120, 40, 0.11, "sine", 0.30);
        tone(c, m, t, 220, 72, 0.075, "triangle", 0.20);
        nb(c, m, t, 0.075, 680, "lowpass", 0.9, 0.28, 175);
        nb(c, m, t, 0.016, 2900, "bandpass", 1.8, 0.14);
      }
    },
    hurtIsle(dmg = 20, head = false) {
      const c = ensure(); if (!c || !noiseBuf || !masterGain) return;
      const t = c.currentTime, m = masterGain, k = Math.max(0.75, Math.min(1.25, 0.7 + dmg / 60));
      tone(c, m, t, 105, 32, 0.17, "sine", 0.36 * k);
      tone(c, m, t, 175, 50, 0.11, "triangle", 0.22 * k);
      nb(c, m, t, 0.095, 480, "lowpass", 0.9, 0.28 * k, 130);
      if (head) {
        tone(c, m, t, 620, 260, 0.10, "triangle", 0.16 * k);
        nb(c, m, t, 0.03, 2100, "bandpass", 2.0, 0.16 * k, 900);
      }
    },
    killIsle(head = false) {
      const c = ensure(); if (!c || !noiseBuf || !masterGain) return;
      const t = c.currentTime + 0.04, m = masterGain;
      tone(c, m, t, 86, 28, 0.28, "sine", 0.38);
      tone(c, m, t, 170, 52, 0.14, "triangle", 0.22);
      nb(c, m, t, 0.13, 820, "lowpass", 0.75, 0.16, 170);
      const a = head ? 1318.5 : 987.8, b = head ? 1975.5 : 1318.5;
      tone(c, m, t + 0.02, a, a, 0.16, "triangle", 0.10);
      tone(c, m, t + 0.10, b, b, 0.26, "triangle", 0.11);
      tone(c, m, t + 0.10, b * 2, b * 2, 0.18, "sine", 0.035);
    },
    // ── 12/21 손맛 2차(추가만): 맞힘 확인 '틱' — 둔한 타격음 위에 겹치는 짧고 또렷한 소리 ──
    // 몸 = 어긋난 두 높은 음(3.3k·5.1k)이 25ms 만에 사라지는 '틱', 머리 = 더 높은 '틱' + 40ms 뒤 작은 메아리 '틱', 조끼 = 낮고 쇳소리 섞인 '탁'
    hitTickIsle(head = false, armor = false, streak = 0) {
      const c = ensure(); if (!c || !noiseBuf || !masterGain) return;
      const t = c.currentTime + 0.004, m = masterGain, up = Math.pow(1.03, Math.min(streak, 6));
      if (armor) {
        tone(c, m, t, 2150 * up, 1900 * up, 0.035, "triangle", 0.09);
        tone(c, m, t, 3720 * up, 3500 * up, 0.022, "sine", 0.05);
        nb(c, m, t, 0.012, 5200, "highpass", 0.8, 0.07);
        return;
      }
      const f1 = (head ? 4150 : 3300) * up, f2 = (head ? 6350 : 5080) * up;
      tone(c, m, t, f1, f1 * 0.97, 0.026, "sine", head ? 0.11 : 0.09);
      tone(c, m, t, f2, f2 * 0.96, 0.018, "sine", head ? 0.06 : 0.045);
      nb(c, m, t, 0.009, 7400, "highpass", 0.7, head ? 0.09 : 0.07);
      if (head) { tone(c, m, t + 0.042, f1 * 1.12, f1 * 1.1, 0.03, "sine", 0.045); }
    },
    // 처치 확인: 맞힘 '틱' + 짧은 '톡'(나무 막대 두드림 같은 띠 소음) + 위로 짧게 올라가는 맑은 쓸음 — killIsle 위에 겹침
    killTickIsle(head = false) {
      const c = ensure(); if (!c || !noiseBuf || !masterGain) return;
      const t = c.currentTime + 0.004, m = masterGain;
      tone(c, m, t, head ? 4400 : 3500, head ? 4250 : 3380, 0.03, "sine", 0.1);
      nb(c, m, t + 0.012, 0.035, 1650, "bandpass", 3.2, 0.16, 1250);
      tone(c, m, t + 0.03, head ? 1500 : 1180, head ? 3000 : 2360, 0.11, "sine", 0.05);
      tone(c, m, t + 0.03, head ? 2250 : 1770, head ? 4500 : 3540, 0.09, "triangle", 0.02);
    }
  };
})();
