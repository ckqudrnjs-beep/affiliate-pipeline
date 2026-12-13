/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// ZERO TO EQUITY 소리: 파일 없이 WebAudio 로 만드는 8비트 효과음과 칩튠 배경음.
// window.FX = { coin(amount), step(), boom(), bust(), click(), bgm(on) }
// - AudioContext 는 하나만, 첫 사용자 입력(누르기·키) 뒤에 처음 쓸 때 만든다. 그 전 호출은 소리 없이 넘어간다.
// - bgm(true) 를 입력 전에 부르면 기억해 두었다가 첫 입력 때 시작한다. 여러 번 불러도 한 번만 돈다.
(function () {
  let ac = null, out = null, bgmBus = null, noiseBuf = null;
  let gestured = false, bgmWanted = false, bgmTimer = null, nextT = 0, stepIdx = 0, stepFoot = 0;

  function onGesture() {
    gestured = true;
    if (ac && ac.state === "suspended") ac.resume().catch(() => {});
    if (bgmWanted && !bgmTimer) startBgm();
  }
  ["pointerdown", "keydown", "touchstart"].forEach((e) => window.addEventListener(e, onGesture, { capture: true, passive: true }));

  function ctx() {
    if (!gestured) return null;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ac = new AC();
        out = ac.createGain();
        out.gain.value = 0.8;
        out.connect(ac.destination);
        bgmBus = ac.createGain();
        bgmBus.gain.value = 0.55;
        bgmBus.connect(out);
        noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      } catch (_) { ac = null; return null; }
    }
    if (ac.state === "suspended") ac.resume().catch(() => {});
    return ac;
  }

  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function tone(type, f, t, dur, vol, slideTo, dest) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.setValueAtTime(vol, t + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(t, dur, vol, freq, type) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf;
    f.type = type || "lowpass";
    f.frequency.value = freq || 1200;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  // 동전: 금액 자릿수만큼 음이 늘어난다(2~8음). 음수는 내려가는 음.
  function coin(amount) {
    if (!ctx()) return;
    const a = Math.abs(Number(amount) || 0);
    const n = Math.max(2, Math.min(8, Math.floor(Math.log10(a + 1))));
    const t = ac.currentTime + 0.01;
    if ((Number(amount) || 0) < 0) {
      const down = [69, 65, 62, 57, 53, 50, 45, 41];
      for (let i = 0; i < Math.min(n, 5); i++) tone("square", hz(down[i]), t + i * 0.08, 0.1, 0.05);
      return;
    }
    const up = [0, 4, 7, 12, 16, 19, 24, 28];
    for (let i = 0; i < n; i++) tone("square", hz(76 + up[i]), t + i * 0.055, i === n - 1 ? 0.22 : 0.07, 0.045);
  }

  function step() {
    if (!ctx()) return;
    const t = ac.currentTime + 0.005;
    stepFoot ^= 1;
    noise(t, 0.05, 0.12, stepFoot ? 700 : 520);
    tone("square", stepFoot ? 110 : 98, t, 0.035, 0.025);
  }

  function click() {
    if (!ctx()) return;
    tone("square", 1320, ac.currentTime + 0.005, 0.03, 0.03);
  }

  function boom() {
    if (!ctx()) return;
    const t = ac.currentTime + 0.01;
    noise(t, 0.35, 0.18, 3000, "highpass");
    const arp = [60, 64, 67, 72, 76, 79, 84];
    arp.forEach((m, i) => tone("square", hz(m), t + i * 0.045, 0.08, 0.045));
    const e = t + arp.length * 0.045;
    [72, 76, 79, 84].forEach((m) => tone("triangle", hz(m), e, 0.6, 0.05));
    tone("square", hz(96), e, 0.4, 0.02);
  }

  function bust() {
    if (!ctx()) return;
    const t = ac.currentTime + 0.01;
    noise(t, 0.6, 0.22, 260);
    tone("square", 440, t, 0.55, 0.05, 90);
    tone("triangle", hz(55), t + 0.35, 0.3, 0.07);
    tone("triangle", hz(52), t + 0.65, 0.5, 0.07, hz(45));
  }

  // ---- 배경음: 8마디(Am F C G Am F G E), 8분음표 64칸, 네모파 멜로디 + 세모파 베이스 ----
  const BPM = 118, EIGHTH = 60 / BPM / 2;
  const MEL = [
    69, 0, 72, 0, 76, 74, 72, 0,
    72, 0, 69, 0, 65, 0, 69, 72,
    67, 0, 72, 0, 76, 0, 79, 76,
    74, 0, 71, 0, 67, 0, 71, 74,
    76, 0, 74, 72, 69, 0, 72, 0,
    77, 0, 76, 74, 72, 0, 69, 0,
    71, 0, 74, 0, 79, 0, 77, 74,
    76, 0, 0, 0, 68, 0, 71, 0
  ];
  const ROOT = [45, 41, 48, 43, 45, 41, 43, 40];

  function schedule() {
    if (!ac) return;
    while (nextT < ac.currentTime + 0.25) {
      const i = stepIdx % 64, bar = (i / 8) | 0;
      const m = MEL[i];
      if (m) tone("square", hz(m), nextT, EIGHTH * 0.85, 0.022, 0, bgmBus);
      const r = ROOT[bar] + (i % 2 ? 12 : 0);
      tone("triangle", hz(r), nextT, EIGHTH * 0.9, 0.06, 0, bgmBus);
      if (i % 4 === 2) {
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = 6000;
        g.gain.setValueAtTime(0.025, nextT); g.gain.exponentialRampToValueAtTime(0.0001, nextT + 0.04);
        s.connect(f); f.connect(g); g.connect(bgmBus); s.start(nextT); s.stop(nextT + 0.05);
      }
      nextT += EIGHTH;
      stepIdx++;
    }
  }

  function startBgm() {
    if (bgmTimer || !ctx()) return;
    nextT = ac.currentTime + 0.08;
    stepIdx = 0;
    schedule();
    bgmTimer = setInterval(schedule, 60);
  }

  function bgm(on) {
    bgmWanted = !!on;
    if (!bgmWanted) {
      if (bgmTimer) clearInterval(bgmTimer);
      bgmTimer = null;
      return;
    }
    if (gestured) startBgm();
  }

  window.FX = { coin, step, boom, bust, click, bgm, get bgmOn() { return !!bgmTimer; } };
})();
