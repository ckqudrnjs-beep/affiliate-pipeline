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

  return {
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
    shoot(weaponId) {
      const jitter = 0.96 + Math.random() * 0.08;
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
    reload() {
      punch(620, 820, 0.05, "square", 0.06, 0);
      noiseBurst(0.04, 2400, "bandpass", 2.2, 0.05, 0.01);
      punch(480, 720, 0.06, "triangle", 0.07, 0.22);
      noiseBurst(0.045, 1900, "bandpass", 2.5, 0.06, 0.34);
      punch(880, 560, 0.04, "square", 0.05, 0.34);
    },
    hit(crit) {
      if (crit) {
        punch(1500, 1950, 0.06, "sine", 0.12, 0);
        punch(2250, 2680, 0.075, "triangle", 0.08, 0.022);
      } else {
        punch(980, 750, 0.06, "sine", 0.11, 0);
      }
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
    roundWin() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const d = i * 0.09;
        punch(f, f * 1.01, 0.18, "triangle", 0.09, d);
        punch(f * 2, f * 2.005, 0.12, "sine", 0.035, d);
      });
    },
    step() {
      const r = 0.92 + Math.random() * 0.16;
      punch(130 * r, 48, 0.045, "triangle", 0.08, 0);
      noiseBurst(0.04, 1650 * r, "bandpass", 1.6, 0.055, 0, 680);
    },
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
    }
  };
})();
