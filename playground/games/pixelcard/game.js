/* 게이머 면허증·도트 프사 (BK가 다른 노트북에서 만든 도구를 5락실 틀에 맞춰 옮김, 2026-11-16) */
/* 사진은 캔버스 안에서만 처리하고 어디로도 보내지 않는다. 코인·아이템은 사이트 공통 Bonus 함수로만 바꾼다(nr_bonus 직접 쓰기 금지). */
Object.defineProperty(window,'__toastTop',{configurable:true,get:()=>(document.fullscreenElement||document.documentElement.classList.contains('lsm'))?true:4}); /* 사이트 알림: 가로 꽉 채우기는 오른쪽 위 작게, 세로·PC 는 머리띠 위(4px)에 한 줄로 → 카드·조절 버튼을 안 가림(비평 1라운드) */
(function(){
  'use strict';
  const G = 'pixelcard';
  const canvas = document.getElementById('cardCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const SC = 2;  /* 카드는 늘 2배로 그린다(면허증 1600×1000). 좌표는 800×500 기준 그대로, 저장 PNG 도 이 크기 */
  function setup(w, h) {
    if (canvas.width !== w * SC || canvas.height !== h * SC) { canvas.width = w * SC; canvas.height = h * SC; }
    ctx.setTransform(SC, 0, 0, SC, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.textBaseline = 'alphabetic';
  }
  const stage = canvas.parentElement;
  const pbox = document.querySelector('.pxc .preview-box');
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const $ = id => document.getElementById(id);

  /* 소리: 코드로 만든 짧은 음만. 첫 입력(누르기·키) 뒤에만 켠다 */
  let AC = null, sndOn = true;
  function arm() { if (AC) return; try { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); } catch (e) {} }
  addEventListener('pointerdown', arm, { capture: true, passive: true });
  addEventListener('keydown', arm, { capture: true });
  function beep(f, dur, type, vol, when, f2) {
    if (!AC || !sndOn) return;
    try {
      if (AC.state === 'suspended') AC.resume();
      const t = AC.currentTime + (when || 0), o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.05, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
    } catch (e) {}
  }
  const SND = {
    tick: () => beep(900, 0.035, 'square', 0.025),
    pick: () => beep(660, 0.06, 'triangle', 0.06, 0, 880),
    tab: () => { beep(520, 0.06, 'triangle', 0.07); beep(780, 0.09, 'triangle', 0.07, 0.055); },
    save: () => { beep(660, 0.08, 'square', 0.04); beep(880, 0.08, 'square', 0.04, 0.07); beep(1320, 0.16, 'triangle', 0.07, 0.14); },
    go: () => beep(1040, 0.09, 'square', 0.05),
    bad: () => beep(170, 0.16, 'sawtooth', 0.05, 0, 110),
    stamp: () => { beep(190, 0.1, 'square', 0.09, 0, 80); beep(1180, 0.14, 'triangle', 0.06, 0.08); }
  };
  /* 화면 효과(0.2~0.7초). 움직임 줄이기 설정이면 안 한다 */
  function pop() { if (reduce) return; canvas.classList.remove('pop'); void canvas.offsetWidth; canvas.classList.add('pop'); }
  function fx(kind, text) {
    if (reduce) return;
    const e = document.createElement('div'); e.className = 'fx ' + kind;
    e.style.left = canvas.offsetLeft + 'px'; e.style.top = canvas.offsetTop + 'px';
    e.style.width = canvas.offsetWidth + 'px'; e.style.height = canvas.offsetHeight + 'px';
    if (text) { const b = document.createElement('b'); b.textContent = text; e.appendChild(b); }
    stage.appendChild(e); setTimeout(() => e.remove(), 800);
  }
  const B = () => window.Bonus;
  const toast = msg => { if (B() && B().toast) B().toast(msg); };
  const days = () => { const s = B() ? B().state() : null; return Math.max(1, (s && s.days) || 1); };

  /* 테두리: 기본 2종 무료, 나머지는 build.py GAME_ITEMS(pixelcard, fr) 로 코인 구매(own 키 g:pixelcard:fr:<id>) */
  const FRAMES = [
    { id: '', name: '네온 시안 (기본)', c1: '#22d3ee', c2: '#ff3d7f', bg1: '#170c36', bg2: '#0b051d' },
    { id: 'pink', name: '체리 핑크', c1: '#ff3d7f', c2: '#ffd23f', bg1: '#2e0b2b', bg2: '#120517', free: 1 },
    { id: 'aurora', name: '오로라 그린', c1: '#3ddc84', c2: '#22d3ee', bg1: '#0a2924', bg2: '#061214' },
    { id: 'gold', name: '👑 황금 홀로그램', c1: '#ffd23f', c2: '#ff8a3d', bg1: '#2c1e08', bg2: '#120b04' }
  ];
  const price = id => { const d = (typeof GITEMS !== 'undefined' ? GITEMS : []).find(x => x.g === G && x.k === 'fr' && x.id === id); return d ? d.p : 0; };
  const owns = id => { if (!id) return true; const f = FRAMES.find(x => x.id === id); if (f && f.free) return true; const s = B() ? B().state() : null; return !!(s && s.own && s.own['g:' + G + ':fr:' + id]); };
  let freePick = '';  /* 무료 테두리 선택(기기 안에서만) */

  const AV_LIST = ['👾','🐱','🐉','🛸','🧑‍🚀','👑','🔥','🤖','🎮','🦊','🐼','🐯','🦄','🥷','⚡','💎'];
  let curTpl = 'license';
  let curAvatar = '👾';
  let uploadedImg = null;
  let usePhoto = false;
  let pixelGrid = 48;
  let paletteMode = 'cyber';
  let curFrame = FRAMES[0];
  let stats = { spd: 92, acc: 88, brn: 90, lck: 85, grt: 96 };
  let measuredMs = null;
  const licenseSerial = '5RK-' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(2,10).replace(/-/g,'') + '-' + Math.floor(1000 + Math.random() * 9000);

  function pickFrame() {
    const paid = B() && B().gitem ? B().gitem(G, 'fr') : '';
    curFrame = FRAMES.find(f => f.id === (paid || freePick)) || FRAMES[0];
  }

  /* 프로필(복구 코드로 만든 별명 "아바타 이름")이 있으면 그 아바타·이름으로 시작. 자동 별명은 쓰지 않는다. */
  try {
    const n = window.Profile && Profile.nick();
    if (n && n.indexOf(' ') > 0) {
      curAvatar = n.slice(0, n.indexOf(' '));
      if (AV_LIST.indexOf(curAvatar) < 0) AV_LIST.unshift(curAvatar);
      $('nickInput').value = n.slice(n.indexOf(' ') + 1).slice(0, 14);
    }
  } catch (e) {}
  /* 상점에서 산 칭호(t:<id>)를 칭호 목록 맨 위에 */
  try {
    const s = B() ? B().state() : null, sel = document.getElementById('titleSel');
    if (s && typeof TITLES !== 'undefined') {
      const cur = B().title && B().title();
      TITLES.filter(t => (s.own && s.own['t:' + t.id]) || ((t.days || t.av) && B().hasTitle && B().hasTitle(t))).reverse().forEach(t => {
        const o = document.createElement('option'); o.value = t.name; o.textContent = '「' + t.name + '」 (내 칭호)'; sel.insertBefore(o, sel.firstChild);
      });
      if (cur) sel.value = cur.name; else sel.selectedIndex = 0;
    }
  } catch (e) {}

  const avStrip = document.getElementById('avStrip');
  function renderAvStrip() {
    avStrip.innerHTML = AV_LIST.map(a =>
      `<button type="button" class="${!usePhoto && curAvatar === a ? 'sel' : ''}" data-av="${a}">${a}</button>`
    ).join('');
    avStrip.querySelectorAll('button').forEach(b => {
      b.onclick = () => { usePhoto = false; curAvatar = b.dataset.av; SND.pick(); renderAvStrip(); renderCard(); };
    });
  }
  renderAvStrip();

  const frameGrid = document.getElementById('frameGrid');
  function renderFrameGrid() {
    pickFrame();
    frameGrid.innerHTML = FRAMES.map(f => {
      const ok = owns(f.id), sel = curFrame === f, p = price(f.id);
      return `<button type="button" class="frame-btn ${sel ? 'sel' : ''}${ok ? '' : ' lock'}" data-fid="${f.id}">
        <span><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${f.c1};margin-right:6px"></i>${f.name}</span>
        <span class="cost">${sel ? '사용 중' : ok ? '고르기' : '🪙 ' + p}</span></button>`;
    }).join('');
    frameGrid.querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        const f = FRAMES.find(x => x.id === b.dataset.fid);
        if (!f || !B()) return;
        if (!f.id || f.free) { B().setGitem(G, 'fr', ''); freePick = f.id; }
        else if (!B().setGitem(G, 'fr', f.id)) return;  /* 코인 모자라면 Bonus 가 안내 */
        SND.pick(); renderFrameGrid(); renderCard(); pop();
      };
    });
  }
  renderFrameGrid();
  addEventListener('bonus-save', () => { renderFrameGrid(); renderCard(); });  /* 미니 상점에서 사도 바로 반영 */

  /* 저장·공유가 실제로 끝났을 때만: 첫 플레이 🪙1(한 번) + 오늘의 미션 '게임 2가지' */
  function made() { if (B() && B().played) B().played(G); }

  /* 도트 팔레트(색 이름·구성은 우리 것) */
  const PALETTES = {
    cyber: [[12,6,32],[26,16,56],[58,43,110],[255,61,127],[34,211,238],[255,210,63],[61,220,132],[244,240,255]],
    lcd4: [[15,56,15],[48,98,48],[139,172,15],[202,220,159]],
    sunset: [[20,10,45],[85,20,90],[180,40,110],[255,90,95],[255,165,60],[255,230,120]],
    gold: [[18,12,4],[56,38,10],[120,82,18],[195,140,35],[255,210,63],[255,248,215]]
  };
  const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
  const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];  /* 4×4 엇갈림 무늬 */

  function nearestColor(r, g, b, pal) {
    let best = pal[0], minDist = 1e9;
    for (let i = 0; i < pal.length; i++) {
      const p = pal[i];
      const d = (r - p[0]) ** 2 + (g - p[1]) ** 2 + (b - p[2]) ** 2;
      if (d < minDist) { minDist = d; best = p; }
    }
    return best;
  }

  /* 팔레트 입히기. 색이 6개 이하면 밝기 단계로 고른다(밝은 색이 한 칸으로 뭉개지지 않게, 사진의 밝기 범위를 먼저 편다) */
  function quantize(d, g, pal) {
    const ramp = pal.length <= 6, n = pal.length;
    let sorted = pal, lo = 0, hi = 255, cdf = null;
    if (ramp) {
      sorted = pal.slice().sort((a, b) => lum(a[0], a[1], a[2]) - lum(b[0], b[1], b[2]));
      const hist = new Array(256).fill(0);
      for (let i = 0; i < d.length; i += 4) hist[Math.round(lum(d[i], d[i+1], d[i+2]))]++;
      const cut = (d.length / 4) * 0.02;
      let acc = 0; for (lo = 0; lo < 255; lo++) { acc += hist[lo]; if (acc > cut) break; }
      acc = 0; for (hi = 255; hi > 0; hi--) { acc += hist[hi]; if (acc > cut) break; }
      if (hi - lo < 48) { lo = 0; hi = 255; }
      /* 넓은 면(하늘·얼굴)이 비슷한 밝기여도 다른 단계로 갈리게, 칸 수 누적 비율을 절반 섞는다 */
      cdf = new Float32Array(256); acc = 0;
      for (let v = 0; v < 256; v++) { acc += hist[v]; cdf[v] = (acc - hist[v] / 2) / (d.length / 4); }
    }
    for (let i = 0; i < d.length; i += 4) {
      const px = i / 4, x = px % g, y = (px / g) | 0;
      const t = BAYER[(y & 3) * 4 + (x & 3)] / 15 - 0.5;
      let c;
      if (ramp) {
        const l0 = lum(d[i], d[i+1], d[i+2]);
        const L = (0.5 * Math.max(0, Math.min(1, (l0 - lo) / (hi - lo))) + 0.5 * cdf[Math.round(l0)]) * 255 + t * 48;
        c = sorted[Math.max(0, Math.min(n - 1, Math.floor(L / 256 * n)))];
      } else {
        const s = t * 24, cl = v => Math.max(0, Math.min(255, v + s));
        c = nearestColor(cl(d[i]), cl(d[i+1]), cl(d[i+2]), pal);
      }
      d[i] = c[0]; d[i+1] = c[1]; d[i+2] = c[2];
    }
  }

  /* 도트 초상화(정사각형). 사진이든 아바타든 작은 칸(g×g)에 먼저 그리고, 부드럽게 하기를 끈 채 키운다 */
  function buildPixelPortrait(size) {
    const S = Math.round(size * SC);
    const out = document.createElement('canvas');
    out.width = S; out.height = S;
    const octx = out.getContext('2d');
    const g = pixelGrid;
    const tiny = document.createElement('canvas');
    tiny.width = g; tiny.height = g;
    const tctx = tiny.getContext('2d', { willReadFrequently: true });

    if (usePhoto && uploadedImg) {
      const sw = uploadedImg.naturalWidth || uploadedImg.width;
      const sh = uploadedImg.naturalHeight || uploadedImg.height;
      const side = Math.min(sw, sh);
      tctx.drawImage(uploadedImg, (sw - side) / 2, (sh - side) / 2, side, side, 0, 0, g, g);
    } else {
      const grad = tctx.createRadialGradient(g / 2, g / 2, g * 0.08, g / 2, g / 2, g * 0.72);
      grad.addColorStop(0, curFrame.c1 + 'aa');
      grad.addColorStop(0.55, curFrame.c1 + '33');
      grad.addColorStop(1, '#080417');
      tctx.fillStyle = '#080417'; tctx.fillRect(0, 0, g, g);
      tctx.fillStyle = grad; tctx.fillRect(0, 0, g, g);
      tctx.font = `${Math.round(g * 0.62)}px sans-serif`;
      tctx.textAlign = 'center'; tctx.textBaseline = 'middle';
      tctx.fillText(curAvatar, g / 2, g / 2 + g * 0.05);
    }
    if (paletteMode !== 'orig' && PALETTES[paletteMode]) {
      const imgData = tctx.getImageData(0, 0, g, g);
      quantize(imgData.data, g, PALETTES[paletteMode]);
      tctx.putImageData(imgData, 0, 0);
    }
    octx.imageSmoothingEnabled = false;
    octx.drawImage(tiny, 0, 0, g, g, 0, 0, S, S);

    /* 브라운관 가로줄 */
    octx.fillStyle = 'rgba(0, 0, 0, 0.08)';  /* 비평 2라운드: 도트가 줄무늬로 보여 절반으로 */
    for (let y = 0; y < S; y += 4 * SC) octx.fillRect(0, y, S, 1.5 * SC);
    return out;
  }

  function calcCombatPower() {
    const sum = stats.spd + stats.acc + stats.brn + stats.lck + stats.grt;
    const avg = sum / 5;
    const cp = Math.round((sum * 215) + (stats.spd * stats.grt * 1.8));
    let tier = 'A';
    if (avg >= 93) tier = 'SSS+';
    else if (avg >= 88) tier = 'SS';
    else if (avg >= 82) tier = 'S';
    return { cp, tier, avg: avg.toFixed(1) };
  }

  function drawScanlinesAndStars(w, h) {
    /* Background gradient */
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, curFrame.bg1);
    bgGrad.addColorStop(1, curFrame.bg2);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    /* Perspective cyber grid at bottom */
    ctx.strokeStyle = curFrame.c1 + '22';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    /* Outer neon border */
    ctx.strokeStyle = curFrame.c1;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = curFrame.c2;
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);
  }

  /* 스탯 아이콘: 기기 이모지 대신 8×8 도트를 코드로 그린다(기기마다 같은 그림). # 본색, o 어두운 색, + 흰 점 */
  const ICONS = {
    spd: ['...##...', '..##....', '.##.....', '######..', '..######', '.....##.', '....##..', '...##...'],
    acc: ['..####..', '.#....#.', '#......#', '#..++..#', '#..++..#', '#......#', '.#....#.', '..####..'],
    brn: ['.###.##.', '##o###o#', '#####o##', '#o##o###', '###o####', '.######.', '...##...', '..##....'],
    lck: ['.##.##..', '###.###.', '.##.##..', '...#....', '.##.##..', '###.###.', '.##.##.#', '......#.'],
    grt: ['...#....', '..##....', '..###.#.', '.####.#.', '.######.', '##+####.', '##++###.', '.#####..'],
    /* 카드 고정 자리: 칭호(메달)·말풍선·클래스 5종(칼·퍼즐·음표·저울·왕관). 고른 아바타 이모지는 그대로 둔다 */
    ttl: ['##....##', '.##..##.', '..####..', '.######.', '##++####', '##+#####', '.######.', '..####..'],
    say: ['.######.', '########', '##o##o##', '########', '.######.', '..##....', '.##.....', '.#......'],
    c0: ['......##', '.....###', '....###.', '#..###..', '.####...', '..##....', '.#.##...', '#...#...'],
    /* 퍼즐·저울은 8×8 로는 안 읽혀서 이 둘만 12×12(칸 1.5 = 화면 3픽셀). 퍼즐: 위·오른쪽 꼭지 + 아래 홈, 저울: 기둥 + 가로대 + 양쪽 접시 */
    c1: ['...###......', '...###......', '....#.......', '#########...', '#########...', '#########.##', '############', '#########.##', '#########...', '###...###...', '###...###...', '####.####...'],
    c2: ['..######', '..######', '..#....#', '..#....#', '..#....#', '.##...##', '###..###', '##...##.'],
    c3: ['.....##.....', '.##########.', '.#...##...#.', '.#...##...#.', '#.#..##..#.#', '#.#..##..#.#', '####.##.####', '.##..##..##.', '.....##.....', '.....##.....', '...######...', '..########..'],
    c4: ['........', '#..##..#', '#..##..#', '##.##.##', '########', '########', '#+#++#+#', '########']
  };
  /* 클래스 값 앞의 기기 이모지는 카드에 그리지 않고, 같은 자리의 도트 아이콘으로 바꾼다 */
  const clsText = v => v.replace(/^[^\uAC00-\uD7A3A-Za-z0-9]+\s*/, '');
  const clsIcon = () => 'c' + Math.max(0, Math.min(4, $('classSel').selectedIndex));
  const STAT_COL = { spd: '#22d3ee', acc: '#ff3d7f', brn: '#ffd23f', lck: '#3ddc84', grt: '#b06bff' };
  function icon(k, x, y, col, c, g) {
    const rows = ICONS[k], n = rows.length; g = g || ctx;
    if (!c) { c = n > 8 ? 1.5 : 2; if (n > 8) { x -= 1; y -= 1; } }  /* 12칸짜리는 18px: 16px 자리 가운데에 */
    for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
      const ch = rows[r][q]; if (ch === '.') continue;
      g.fillStyle = ch === '#' ? (col || STAT_COL[k]) : ch === 'o' ? '#090418' : '#ffffff';
      g.fillRect(x + q * c, y + r * c, c, c);
    }
  }
  /* 조절 칸 스탯 이름 앞에도 카드와 같은 도트(8×8 캔버스를 16px 로 또렷하게 키움) */
  document.querySelectorAll('.pxc canvas[data-ico]').forEach(cv => { if (ICONS[cv.dataset.ico]) icon(cv.dataset.ico, 0, 0, null, 1, cv.getContext('2d')); });
  const issued = new Date(Date.now() + 9 * 3600e3).toISOString().slice(2, 10).replace(/-/g, '.');  /* 한국 날짜 26.12.13 */

  const KR = '"Noto Sans KR", sans-serif', PX = '"Press Start 2P", monospace', HD = '"Black Han Sans", "Noto Sans KR", sans-serif';
  const val = id => $(id).value;

  /* 카드 안 글씨는 16px(800 기준) 이상 */
  function renderLicenseCard() {
    const w = 800, h = 500;
    setup(w, h);
    drawScanlinesAndStars(w, h);

    const nick = val('nickInput').trim() || '네온전설';
    const title = val('titleSel');
    const pClass = val('classSel');
    const favGame = val('favGameSel');
    const quote = val('quoteInput').trim();
    const { cp, tier } = calcCombatPower();

    ctx.fillStyle = curFrame.c1 + '26';
    ctx.fillRect(20, 20, w - 40, 62);
    ctx.fillStyle = curFrame.c1;
    ctx.fillRect(20, 80, w - 40, 2);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd23f';
    ctx.font = '16px ' + PX;
    ctx.fillText('5RAKSIL GAMER LICENSE', 38, 48);
    ctx.fillStyle = '#dcd3ff';
    ctx.font = '700 16px ' + KR;
    ctx.fillText(`NO. ${licenseSerial}  ·  출석 ${days()}일차  ·  5RAKSIL.COM`, 38, 72, 480);

    ctx.textAlign = 'right';
    ctx.fillStyle = curFrame.c2;
    ctx.font = '24px ' + PX;
    ctx.fillText(`RANK ${tier}`, w - 38, 62);

    const pSize = 210;
    const px = 42, py = 108;
    ctx.drawImage(buildPixelPortrait(pSize), px, py, pSize, pSize);
    ctx.strokeStyle = curFrame.c1;
    ctx.lineWidth = 4;
    ctx.strokeRect(px, py, pSize, pSize);

    if (measuredMs) {
      ctx.fillStyle = '#3ddc84';
      ctx.fillRect(px, py + pSize - 34, pSize, 34);
      ctx.fillStyle = '#07140d';
      ctx.textAlign = 'center';
      ctx.font = '800 17px ' + KR;
      const bt = `실측 ${measuredMs}ms 인증`, bw = Math.min(pSize - 34, ctx.measureText(bt).width);
      icon('spd', px + pSize / 2 - bw / 2 - 11, py + pSize - 25, '#07140d');
      ctx.fillStyle = '#07140d';
      ctx.fillText(bt, px + pSize / 2 + 11, py + pSize - 11, pSize - 34);
    }

    ctx.fillStyle = '#090418';
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2;
    ctx.fillRect(px, py + pSize + 14, pSize, 74);
    ctx.strokeRect(px, py + pSize + 14, pSize, 74);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c9c0e6';
    ctx.font = '700 16px ' + KR;
    ctx.fillText('종합 오락실 전투력 (CP)', px + pSize / 2, py + pSize + 39, pSize - 12);
    ctx.fillStyle = '#ffd23f';
    ctx.font = '18px ' + PX;
    ctx.fillText(cp.toLocaleString(), px + pSize / 2, py + pSize + 74);

    const rx = 282;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd23f';
    ctx.font = '700 17px ' + KR;
    icon('ttl', rx, 114, '#ffd23f');
    ctx.fillText(title ? `칭호: 「${title}」` : '5락실 플레이어', rx + 22, 128, 454);

    ctx.fillStyle = '#ffffff';
    ctx.font = '36px ' + HD;
    ctx.fillText(nick, rx, 170, 476);

    ctx.fillStyle = '#dcd3ff';
    ctx.font = '600 16px ' + KR;
    icon(clsIcon(), rx, 186, '#dcd3ff');
    ctx.fillText(`${clsText(pClass)}  |  주 종목: ${favGame}`, rx + 22, 200, 454);

    const statList = [
      ['spd', '순발력 (SPD)', stats.spd],
      ['acc', '정확도 (ACC)', stats.acc],
      ['brn', '두뇌력 (BRN)', stats.brn],
      ['lck', '운빨 (LCK)', stats.lck],
      ['grt', '승부욕 (GRT)', stats.grt]
    ];
    let sy = 220;
    statList.forEach(([k, label, v]) => {
      const col = STAT_COL[k];
      icon(k, rx, sy + 1);
      ctx.fillStyle = '#dcd3ff';
      ctx.font = '700 16px ' + KR;
      ctx.textAlign = 'left';
      ctx.fillText(label, rx + 22, sy + 15, 124);

      const barX = rx + 152, barW = 270, barH = 18;
      ctx.fillStyle = '#090418';
      ctx.fillRect(barX, sy, barW, barH);
      ctx.strokeStyle = '#3a2b6e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(barX, sy, barW, barH);
      const fillW = Math.round((v / 100) * barW);
      ctx.fillStyle = col;
      ctx.fillRect(barX + 2, sy + 2, Math.max(4, fillW - 4), barH - 4);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd23f';
      ctx.font = '16px ' + PX;
      ctx.fillText(String(v), rx + 474, sy + 17);
      sy += 31;
    });

    if (quote) {  /* 문구가 비면 상자·따옴표를 그리지 않는다 */
      ctx.fillStyle = '#090418cc';
      ctx.strokeStyle = curFrame.c2;
      ctx.lineWidth = 2;
      ctx.fillRect(rx, 384, 476, 46);
      ctx.strokeRect(rx, 384, 476, 46);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 17px ' + KR;
      icon('say', rx + 14, 399, '#ffffff');
      ctx.fillText(`"${quote}"`, rx + 36, 413, 426);
    }

    /* 왼쪽 아래 빈칸: 장난 한 줄(진짜 증명서 흉내 아님) */
    ctx.textAlign = 'center';
    ctx.fillStyle = curFrame.c1;
    ctx.font = '700 16px ' + KR;
    ctx.fillText(`${issued} 발급 · 질릴 때까지 유효`, px + pSize / 2, 430, pSize);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#c9c0e6';
    ctx.font = '600 16px ' + KR;
    ctx.fillText('가입 없이 바로 노는 무료 네온 오락실 · 5RAKSIL.COM', 42, 466, 530);

    ctx.fillStyle = curFrame.c1;
    for (let bx = 600; bx < 755; bx += (bx % 6 === 0 ? 7 : 5)) {
      ctx.fillRect(bx, 446, (bx % 4 === 0 ? 3 : 1.5), 26);
    }
  }

  function renderReceiptCard() {
    const w = 600, h = 860;
    setup(w, h);
    drawScanlinesAndStars(w, h);

    const nick = val('nickInput').trim() || '네온전설';
    const title = val('titleSel');
    const pClass = val('classSel');
    const favGame = val('favGameSel');
    const quote = val('quoteInput').trim();
    const { cp, tier } = calcCombatPower();

    const rx = 44, ry = 40, rw = w - 88, rh = h - 80;
    ctx.fillStyle = '#120a2aee';
    ctx.strokeStyle = curFrame.c1;
    ctx.lineWidth = 3;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeRect(rx, ry, rw, rh);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = '18px ' + PX;
    ctx.fillText('5RAKSIL ARCADE RECEIPT', w / 2, ry + 48);

    ctx.fillStyle = '#c9c0e6';
    ctx.font = '600 16px ' + KR;
    ctx.fillText(`발급번호 ${licenseSerial} · ${new Date().toISOString().slice(0,10)}`, w / 2, ry + 77);

    const pSize = 148;
    ctx.drawImage(buildPixelPortrait(pSize), (w - pSize) / 2, ry + 94, pSize, pSize);
    ctx.strokeStyle = curFrame.c2;
    ctx.lineWidth = 3;
    ctx.strokeRect((w - pSize) / 2, ry + 94, pSize, pSize);

    ctx.fillStyle = '#ffffff';
    ctx.font = '30px ' + HD;
    ctx.fillText(`${nick} (${tier}급)`, w / 2, ry + 280, rw - 48);

    ctx.fillStyle = curFrame.c1;
    ctx.font = '700 16px ' + KR;
    {
      /* 도트 아이콘 + 글을 한 덩어리로 가운데 */
      const line = (title ? `「${title}」 · ` : '') + clsText(pClass), lw = Math.min(ctx.measureText(line).width, rw - 70);
      const lx = Math.round((w - lw - 22) / 2);
      icon(clsIcon(), lx, ry + 292, curFrame.c1);
      ctx.textAlign = 'left';
      ctx.fillText(line, lx + 22, ry + 306, rw - 70);
      ctx.textAlign = 'center';
    }

    function drawDash(y) {
      ctx.strokeStyle = '#3a2b6e';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(rx + 28, y); ctx.lineTo(rx + rw - 28, y); ctx.stroke();
      ctx.setLineDash([]);
    }
    drawDash(ry + 326);

    const items = [
      ['주력 종목 (' + favGame + ')', 'MASTER'],
      ['순발력 스탯 (' + (measuredMs ? measuredMs + 'ms 실측' : 'LV.' + stats.spd) + ')', (stats.spd * 320000).toLocaleString() + ' P', 'spd'],
      ['정확도 & 피지컬 (LV.' + stats.acc + ')', (stats.acc * 280000).toLocaleString() + ' P', 'acc'],
      ['두뇌 풀가동 연산력 (LV.' + stats.brn + ')', (stats.brn * 290000).toLocaleString() + ' P', 'brn'],
      ['결정적 한 방 운빨 (LV.' + stats.lck + ')', (stats.lck * 250000).toLocaleString() + ' P', 'lck'],
      ['꺾이지 않는 승부욕 (LV.' + stats.grt + ')', (stats.grt * 360000).toLocaleString() + ' P', 'grt']
    ];

    let iy = ry + 362;
    ctx.font = '600 16px ' + KR;
    items.forEach(([k, v, ic]) => {
      if (ic) icon(ic, rx + 32, iy - 14);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#dcd3ff';
      ctx.fillText(k, rx + 32 + (ic ? 22 : 0), iy, ic ? 278 : 300);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd23f';
      ctx.fillText(v, rx + rw - 32, iy);
      iy += 36;
    });

    drawDash(iy - 10);

    const totalWon = cp * 890;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px ' + KR;
    ctx.fillText('총 환산 게이머 가치', rx + 32, iy + 28);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#3ddc84';
    ctx.font = '800 22px ' + KR;
    ctx.fillText(totalWon.toLocaleString() + ' P', rx + rw - 32, iy + 28);

    if (quote) {  /* 문구가 비면 상자·따옴표를 그리지 않는다 */
      ctx.fillStyle = '#090418';
      ctx.strokeStyle = curFrame.c2;
      ctx.lineWidth = 2;
      ctx.fillRect(rx + 32, iy + 50, rw - 64, 52);
      ctx.strokeRect(rx + 32, iy + 50, rw - 64, 52);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd23f';
      ctx.font = '700 17px ' + KR;
      ctx.fillText(`"${quote}"`, w / 2, iy + 83, rw - 88);
    }

    /* 바코드·주소: 문구 상자(아래 끝 iy+102) 밑으로 24px 띄움 */
    ctx.fillStyle = curFrame.c1;
    for (let bx = w / 2 - 130; bx < w / 2 + 130; bx += (bx % 7 === 0 ? 8 : 5)) {
      ctx.fillRect(bx, ry + rh - 76, (bx % 3 === 0 ? 3 : 1.5), 26);
    }
    ctx.fillStyle = '#c9c0e6';
    ctx.font = '700 16px ' + KR;
    ctx.fillText('도전장 수락하기 ▶ 5RAKSIL.COM', w / 2, ry + rh - 22);
  }

  function renderAvatarCard() {
    const w = 640, h = 640;
    setup(w, h);
    drawScanlinesAndStars(w, h);

    const nick = val('nickInput').trim() || '네온전설';
    const title = val('titleSel');
    const quote = val('quoteInput').trim();
    const { tier, cp } = calcCombatPower();

    /* 초상화는 문구 띠(24~72) 아래에서 시작: 띠가 머리를 덮지 않게 */
    const pSize = quote ? 384 : 420;
    const px = (w - pSize) / 2, py = quote ? 86 : 46;
    ctx.drawImage(buildPixelPortrait(pSize), px, py, pSize, pSize);
    ctx.strokeStyle = curFrame.c1;
    ctx.lineWidth = 6;
    ctx.strokeRect(px, py, pSize, pSize);

    if (quote) {
      ctx.fillStyle = '#ffd23f';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 4;
      ctx.fillRect(60, 24, w - 120, 48);
      ctx.strokeRect(60, 24, w - 120, 48);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1a0f00';
      ctx.font = '800 20px ' + KR;
      ctx.fillText(quote, w / 2, 55, w - 144);
    }

    ctx.fillStyle = '#0a0518f2';
    ctx.strokeStyle = curFrame.c2;
    ctx.lineWidth = 3;
    ctx.fillRect(48, 486, w - 96, 118);
    ctx.strokeRect(48, 486, w - 96, 118);

    ctx.textAlign = 'center';
    ctx.fillStyle = curFrame.c1;
    ctx.font = '700 17px ' + KR;
    ctx.fillText((title ? `「${title}」 · ` : '') + `RANK ${tier} · CP ${cp.toLocaleString()}`, w / 2, 519, w - 130);

    ctx.fillStyle = '#ffffff';
    ctx.font = '38px ' + HD;
    ctx.fillText(nick, w / 2, 562, w - 130);

    ctx.fillStyle = '#c9c0e6';
    ctx.font = '16px ' + PX;
    ctx.fillText('5RAKSIL.COM', w / 2, 594);
  }

  /* 사진을 뺀 값은 이 기기에 남긴다(새로 고침·사진 고르기 창을 다녀와도 유지). 사진은 저장하지 않는다 */
  const SKEY = 'pxc_state_v1';
  let ready = false;
  function saveState() {
    if (!ready) return;
    try {
      localStorage.setItem(SKEY, JSON.stringify({
        tpl: curTpl, av: curAvatar, grid: pixelGrid, pal: paletteMode, free: freePick, snd: sndOn ? 1 : 0,
        nick: val('nickInput'), title: val('titleSel'), cls: val('classSel'), fav: val('favGameSel'), quote: val('quoteInput'),
        stats: stats, ms: measuredMs
      }));
    } catch (e) {}
  }

  function renderCard() {
    const { cp, tier } = calcCombatPower();
    $('cpPreview').textContent = `RANK ${tier} · 전투력 ${cp.toLocaleString()} CP`;
    if (curTpl === 'license') renderLicenseCard();
    else if (curTpl === 'receipt') renderReceiptCard();
    else renderAvatarCard();
    saveState();
  }

  const tabBtns = document.querySelectorAll('.tpl-tabs button');
  function setTab(tpl) {
    curTpl = tpl; pbox.dataset.tpl = tpl;
    tabBtns.forEach(b => { const on = b.dataset.tpl === tpl; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  tabBtns.forEach(btn => {
    btn.onclick = () => { if (curTpl === btn.dataset.tpl) return; setTab(btn.dataset.tpl); SND.tab(); renderCard(); pop(); };
  });

  const photoInput = $('photoInput');
  $('btnUploadPhoto').onclick = () => photoInput.click();
  $('btnUseAvatar').onclick = () => {
    usePhoto = false;
    SND.pick();
    renderAvStrip();
    renderCard();
  };
  photoInput.onchange = e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        uploadedImg = img;
        usePhoto = true;
        renderAvStrip();
        renderCard();
        pop(); SND.tab();
        toast('✨ 사진을 도트로 바꿨어요');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(f);
  };

  const sndBtn = $('btnSnd');
  /* 누름 상태(aria-pressed) = 소리 켬. 이름은 '소리'로 고정해 읽어 주는 말이 '소리, 켜짐/꺼짐'이 되게 */
  function showSnd() {
    sndBtn.querySelector('.ic').textContent = sndOn ? '🔊' : '🔇';
    sndBtn.querySelector('.lb').textContent = sndOn ? '소리 켬' : '소리 끔';
    sndBtn.classList.toggle('off', !sndOn);
    sndBtn.setAttribute('aria-pressed', sndOn ? 'true' : 'false');
  }
  sndBtn.onclick = () => { sndOn = !sndOn; showSnd(); SND.pick(); saveState(); };

  function setGrid(v) {
    pixelGrid = Math.max(20, Math.min(96, Math.round(v / 4) * 4));
    $('pixelRes').value = pixelGrid;
    $('pixelResLabel').textContent = `${pixelGrid}×${pixelGrid}칸`;
  }
  $('pixelRes').oninput = e => { setGrid(+e.target.value); renderCard(); };
  $('paletteSel').onchange = e => { paletteMode = e.target.value; SND.pick(); renderCard(); pop(); };

  ['nickInput', 'titleSel', 'classSel', 'favGameSel', 'quoteInput'].forEach(id => {
    const el = $(id);
    el.addEventListener('input', renderCard);
    el.addEventListener('change', renderCard);
  });
  /* 휴대폰에서 글자판이 올라온 동안(kb): 저장·공유를 접고 카드를 보이는 높이에 맞춘다(CSS). 보이는 높이는 --pxc-vh 로 넘긴다 */
  const H = document.documentElement, VV = window.visualViewport;
  let kbOffT = 0, lsmCut = false, kbWait = false;
  const kbOn = () => pbox.classList.contains('kb');
  const narrow = () => innerWidth < 560;  /* 휴대폰 세로 폭. 진짜 가로 화면(560 이상)은 건드리지 않는다 */
  /* 글자판 때문에 높이가 줄어 '가로'로 판정되면 사이트 가로 모드(html.lsm)가 붙는다 → 입력 중에는 떼어 둔다(머리띠 사라짐·전체 화면 전환 방지) */
  function cutLsm() { if (kbOn() && narrow() && H.classList.contains('lsm')) { H.classList.remove('lsm'); lsmCut = true; } }
  try { new MutationObserver(cutLsm).observe(H, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
  function kbFit() {
    if (!kbOn()) return;
    stickTop();
    const vh = Math.round(VV ? VV.height : innerHeight);
    pbox.style.setProperty('--pxc-vh', vh + 'px');
    pbox.classList.toggle('kb-low', vh < 480);
    cutLsm();
    /* 입력 칸이 붙은 카드 상자 바로 아래에 보이게 */
    const el = document.activeElement;
    if (narrow() && el && (el.id === 'nickInput' || el.id === 'quoteInput')) {
      const top = el.getBoundingClientRect().top, want = (parseFloat(getComputedStyle(pbox).top) || 0) + pbox.offsetHeight + 34;  /* 상자가 위에 붙었을 때의 아래 끝 + 이름표 */
      if (top < want || top + 48 > vh) scrollBy(0, top - want);
    }
  }
  ['nickInput', 'quoteInput'].forEach(id => {
    $(id).addEventListener('focus', () => { clearTimeout(kbOffT); kbWait = false; pbox.classList.add('kb'); kbFit(); setTimeout(kbFit, 120); setTimeout(kbFit, 450); });
    /* 조금 늦게 푼다: 다른 버튼을 누르는 순간 배치가 움직여 헛누르지 않게.
       휴대폰은 글자판이 다 내려간 뒤(보이는 높이가 바뀐 뒤 120ms, 늦어도 600ms)에 가로·세로를 판단한다
       → 글자판이 내려가는 도중의 낮은 높이를 '가로'로 보고 머리띠를 숨겼다 다시 켜는 깜빡임을 막는다 */
    $(id).addEventListener('blur', () => { clearTimeout(kbOffT); kbWait = true; kbOffT = setTimeout(kbOff, matchMedia('(pointer: coarse)').matches ? 600 : 220); });
  });
  function kbOff() {
    clearTimeout(kbOffT); kbWait = false;
    const a = document.activeElement;
    if (a && (a.id === 'nickInput' || a.id === 'quoteInput')) return;
    pbox.classList.remove('kb', 'kb-low');
    if (lsmCut) { lsmCut = false; if (matchMedia('(pointer: coarse)').matches && matchMedia('(orientation: landscape)').matches) H.classList.add('lsm'); }
  }
  if (VV) VV.addEventListener('resize', () => { if (kbWait) { clearTimeout(kbOffT); kbOffT = setTimeout(kbOff, 120); } });
  if (VV) VV.addEventListener('resize', kbFit);
  addEventListener('resize', kbFit);
  /* 휴대폰 세로: 카드 상자가 붙는 자리 = 머리띠 실제 높이(좁은 폭에서 머리띠가 두 줄이 되어도 윗테두리가 안 가리게) */
  const hdr = document.querySelector('header');
  function stickTop() {
    const hh = hdr && getComputedStyle(hdr).display !== 'none' ? Math.round(hdr.getBoundingClientRect().height) : 0;
    pbox.style.setProperty('--pxc-top', hh + 'px');  /* 머리띠가 숨은 가로 모드(html.lsm)는 0 */
    smt();
  }
  /* 조절 칸이 Tab·scrollIntoView 로 올라올 때 멈출 자리: 카드가 위에 붙는 배치면 카드 상자 아래 끝, 옆에 붙는 배치면 머리띠 아래 */
  const pxc = $('pxc'), cbox = document.querySelector('.pxc .ctrl-box');
  function smt() {
    const hh = hdr && getComputedStyle(hdr).display !== 'none' ? Math.round(hdr.getBoundingClientRect().height) : 0;
    const side = cbox.getBoundingClientRect().left >= pbox.getBoundingClientRect().right - 2;
    const v = side ? hh + 12 : Math.min((parseFloat(getComputedStyle(pbox).top) || 0) + pbox.offsetHeight + 34, Math.round((VV ? VV.height : innerHeight) * 0.8));
    pxc.style.setProperty('--pxc-smt', Math.round(v) + 'px');
  }
  try { if (window.ResizeObserver) new ResizeObserver(smt).observe(pbox); } catch (e) {}
  stickTop(); addEventListener('resize', stickTop); addEventListener('load', stickTop);
  try { if (hdr && window.ResizeObserver) new ResizeObserver(stickTop).observe(hdr); } catch (e) {}

  /* 카드 크게 보기: 같은 캔버스를 화면 가득한 판으로 옮겼다가 닫을 때 제자리로 */
  const zoom = $('pxcZoom'), zoomIn = $('pxcZoomIn'), zMore = $('pxcZoomMore'), hint = stage.querySelector('.zoom-hint');
  let zoomed = false, zPrev = null, zHold = false;
  if (zoom) document.body.appendChild(zoom);
  function openZoom() {
    if (zoomed || !zoom) return;
    zoomed = true; canvas.classList.remove('pop');
    stage.style.minHeight = stage.offsetHeight + 'px';
    zoomIn.appendChild(canvas);
    zPrev = [H.style.overflow, document.body.style.overflow];
    H.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    zHold = !!window.__toastHold; window.__toastHold = true;  /* 크게 보는 동안 사이트 알림은 미룬다(닫기 버튼을 안 덮게). 닫으면 1.5초 뒤부터 차례로 뜬다 */
    zoom.hidden = false; fitZoom(); SND.pick();
    try { $('pxcZoomX').focus({ preventScroll: true }); } catch (e) {}
  }
  /* 판에 맞춘 크기로는 카드 글씨(설계 16px)가 11px 에 못 미칠 때만:
     세로 화면 + 가로형 카드 → 캔버스만 90도 돌려 높이에 맞춤(닫기·안내 글은 그대로),
     세로형 카드 → 폭에 맞추고 판 안에서 세로로 밀어 보기(가로 화면·낮은 PC, 그리고 그렇게 해야 더 커지는 작은 세로 화면).
     화면이 돌거나 크기가 바뀌면 다시 잰다 */
  function fitZoom() {
    if (!zoomed) return;
    zoom.classList.remove('rot', 'scr', 'pt', 'end');
    canvas.style.width = canvas.style.height = '';
    zoomIn.scrollTop = 0;
    const cw = canvas.width / 2, ch = canvas.height / 2, a = cw / ch;
    const zw = zoom.clientWidth, zh = zoom.clientHeight;
    const fit = Math.min(zoomIn.clientWidth / cw, zoomIn.clientHeight / ch);
    if (16 * fit >= 11) return;
    if (zh > zw && a > 1.15) {
      zoom.classList.add('rot');
      const L = Math.floor(Math.min(zoomIn.clientHeight, (zoomIn.clientWidth - 8) * a));
      if (L / cw > fit * 1.1) { canvas.style.width = L + 'px'; canvas.style.height = Math.round(L / a) + 'px'; }
      else zoom.classList.remove('rot');
    } else if (a < 0.87) {
      const pt = zh > zw;
      const W = Math.floor(Math.min(zoomIn.clientWidth - (pt ? 4 : 12), cw));
      if (pt && W / cw < fit * 1.04) return;  /* 세로 화면에서 폭이 이미 한계면 그대로(한눈에 다 보이는 쪽이 낫다) */
      zoom.classList.add('scr'); if (pt) zoom.classList.add('pt');
      canvas.style.width = W + 'px'; canvas.style.height = Math.round(W / a) + 'px';
      moreFit();
    }
  }
  /* '▼ 아래로 더 있어요': 밀어 보기 판 아래쪽 가운데. 끝까지 밀면 숨긴다 */
  function moreFit() {
    if (!zoomed || !zMore || !zoom.classList.contains('scr')) return;
    const r = zoomIn.getBoundingClientRect();
    zMore.style.left = Math.round(r.left) + 'px'; zMore.style.width = Math.round(r.width) + 'px';
    zMore.style.bottom = Math.round(zoom.clientHeight - r.bottom + 8) + 'px';
    zoom.classList.toggle('end', zoomIn.scrollTop + zoomIn.clientHeight >= zoomIn.scrollHeight - 6);
  }
  if (zoomIn) zoomIn.addEventListener('scroll', moreFit, { passive: true });
  addEventListener('resize', fitZoom);
  addEventListener('orientationchange', () => setTimeout(fitZoom, 250));
  if (VV) VV.addEventListener('resize', fitZoom);
  function closeZoom() {
    if (!zoomed) return;
    zoomed = false; zoom.hidden = true;
    zoom.classList.remove('rot', 'scr', 'pt', 'end'); canvas.style.width = canvas.style.height = '';
    stage.insertBefore(canvas, hint); stage.style.minHeight = '';
    H.style.overflow = zPrev[0]; document.body.style.overflow = zPrev[1];
    window.__toastHold = zHold;
    try { stage.focus({ preventScroll: true }); } catch (e) {}
  }
  stage.addEventListener('click', openZoom);
  stage.addEventListener('keydown', e => { if (e.target === stage && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openZoom(); } });
  if (zoom) {
    zoom.addEventListener('click', closeZoom);
    /* 뒤 화면은 안 움직이게. 밀어 보기(scr) 때 판 안에서만 세로로 움직인다 */
    zoom.addEventListener('touchmove', e => { if (!(zoom.classList.contains('scr') && zoomIn.contains(e.target))) e.preventDefault(); }, { passive: false });
  }
  addEventListener('keydown', e => {
    if (!zoomed) return;
    if (e.key === 'Escape') { e.preventDefault(); closeZoom(); }
    else if (e.key === 'Tab') { e.preventDefault(); try { $('pxcZoomX').focus({ preventScroll: true }); } catch (err) {} }  /* 초점은 판 안(닫기 버튼)에만 */
  }, true);
  /* 다른 길로 초점이 판 밖으로 나가면 닫기 버튼으로 되돌린다 */
  addEventListener('focusin', e => { if (zoomed && zoom && !zoom.contains(e.target)) { try { $('pxcZoomX').focus({ preventScroll: true }); } catch (err) {} } });

  /* 저장·공유 버튼 글자를 0.8초 바꿔 바로 알려 준다(사이트 알림이 늦게 떠도 눌린 줄 알게) */
  function flashBtn(btn, text) {
    const sp = btn.querySelectorAll('.lb-long,.lb-short'), ic = btn.querySelector('.ic');
    if (!btn._lb) btn._lb = [...sp].map(x => x.textContent).concat(ic.textContent);
    sp.forEach(x => { x.textContent = text; }); ic.textContent = '✅';
    btn.classList.add('done'); clearTimeout(btn._t);
    btn._t = setTimeout(() => { sp.forEach((x, i) => { x.textContent = btn._lb[i]; }); ic.textContent = btn._lb[sp.length]; btn.classList.remove('done'); }, 800);
  }

  document.querySelectorAll('#quotePresets button').forEach(btn => {
    btn.onclick = () => { $('quoteInput').value = btn.dataset.q; SND.pick(); renderCard(); };
  });

  function setStat(k, v) {
    v = Math.max(40, Math.min(99, Math.round(+v) || 40));
    stats[k] = v;
    const r = document.querySelector('input[data-stat="' + k + '"]');
    if (+r.value !== v) r.value = v;
    $('val-' + k).textContent = v;
  }
  function flashCp() { if (reduce) return; const c = $('cpPreview'); c.classList.remove('cp-flash'); void c.offsetWidth; c.classList.add('cp-flash'); }
  document.querySelectorAll('input[data-stat]').forEach(rng => {
    rng.oninput = () => { setStat(rng.dataset.stat, rng.value); renderCard(); };
    rng.onchange = () => { SND.tick(); flashCp(); };
  });
  document.querySelectorAll('.pxc .pm').forEach(b => {
    b.onclick = () => { const k = b.dataset.pm, was = stats[k]; setStat(k, was + (+b.dataset.d)); if (stats[k] !== was) { SND.tick(); flashCp(); renderCard(); } };
  });

  /* 순발력 한 번 재기 */
  const reflexPad = $('reflexPad');
  let reflexState = 'idle';
  let reflexTimer = null;
  let reflexStart = 0;
  const IDLE_TXT = '⚡ 눌러서 순발력 재기 → 카드에 실측 배지';
  const doneTxt = ms => `✅ 실측 ${ms}ms! 카드에 실측 배지가 찍혔어요 · 다시 재려면 누르기`;

  function reflexPress() {
    if (reflexState === 'idle') {
      reflexState = 'wait';
      reflexPad.className = 'reflex-pad wait';
      reflexPad.textContent = '🔴 기다려요... 노란불(⚡지금!)로 바뀌면 바로 누르기';
      reflexTimer = setTimeout(() => {
        reflexState = 'go';
        reflexStart = performance.now();
        reflexPad.className = 'reflex-pad go';
        reflexPad.textContent = '⚡ 지금! 바로 누르세요!!';
        SND.go();
      }, 1200 + Math.random() * 1800);
    } else if (reflexState === 'wait') {
      clearTimeout(reflexTimer);
      reflexState = 'idle';
      reflexPad.className = 'reflex-pad';
      reflexPad.textContent = '😅 너무 빨리 눌렀어요! 다시 눌러 재기';
      SND.bad();
    } else if (reflexState === 'go') {
      const ms = Math.max(95, Math.round(performance.now() - reflexStart));
      measuredMs = ms;
      reflexState = 'idle';
      reflexPad.className = 'reflex-pad';
      /* ms → 순발력 (150ms → 99, 350ms → 74) */
      const calcSpd = Math.max(55, Math.min(99, Math.round(118 - ms / 8)));
      setStat('spd', calcSpd);
      reflexPad.textContent = doneTxt(ms);
      renderCard();
      SND.stamp(); fx('stamp', `⚡ 실측 ${ms}ms 인증!`); flashCp();
    }
  }
  reflexPad.onclick = reflexPress;
  reflexPad.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reflexPress(); } };

  /* PNG 만들기: toBlob 은 브라우저가 한가할 때까지 미뤄져 몇 초 늦을 수 있어서(2배 캔버스에서 6.7초 걸린 적 있음) 바로 만든다 */
  function pngBlob() {
    try {
      const b64 = canvas.toDataURL('image/png').split(',')[1], bin = atob(b64), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      return new Blob([u], { type: 'image/png' });
    } catch (e) { return null; }
  }
  /* 저장: 지금 보이는 2배 캔버스 그대로 PNG */
  const dlBtn = $('btnDownload');
  dlBtn.onclick = () => {
    {
      const blob = pngBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `5raksil-${curTpl}-${Date.now().toString().slice(-4)}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      SND.save(); fx('shine');
      flashBtn(dlBtn, '저장됨');
      made();
    }
  };

  /* 공유: 그림 파일 공유가 되면 그림, 아니면 링크. 취소하면 보너스 없음 */
  const shBtn = $('btnShare');
  shBtn.onclick = () => {
    const { cp, tier } = calcCombatPower();
    const nick = val('nickInput').trim() || '플레이어';
    const link = location.origin + '/games/' + G;
    const text = `🪪 [5락실 게이머 면허증] ${nick} · RANK ${tier} (전투력 ${cp.toLocaleString()} CP)\n나도 도트 프사·면허증 만들기 ▶ ${link}`;
    const blob = pngBlob();
    (async () => {
      try {
        if (blob && navigator.canShare) {
          const file = new File([blob], '5raksil-card.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ title: '5락실 게이머 면허증', text, files: [file] });
            flashBtn(shBtn, '공유됨'); made(); return;
          }
        }
        if (navigator.share) { await navigator.share({ title: '5락실 게이머 면허증', text, url: link }); flashBtn(shBtn, '공유됨'); made(); return; }
        await navigator.clipboard.writeText(text);
        flashBtn(shBtn, '복사됨'); SND.pick(); fx('shine');
        toast('📋 공유 글을 복사했어요');
        made();
      } catch (e) {}
    })();
  };

  /* 지난번 값 되살리기(사진 빼고) */
  try {
    const s = JSON.parse(localStorage.getItem(SKEY) || 'null');
    if (s && typeof s === 'object') {
      const setSel = (id, v) => { const el = $(id); if (typeof v === 'string' && [...el.options].some(o => o.value === v)) el.value = v; };
      if (['license', 'receipt', 'avatar'].indexOf(s.tpl) >= 0) setTab(s.tpl);
      if (typeof s.av === 'string' && s.av && s.av.length <= 16) { curAvatar = s.av; if (AV_LIST.indexOf(curAvatar) < 0) AV_LIST.unshift(curAvatar); }
      if (+s.grid) setGrid(+s.grid);
      if (s.pal === 'orig' || (typeof s.pal === 'string' && Object.prototype.hasOwnProperty.call(PALETTES, s.pal))) { paletteMode = s.pal; $('paletteSel').value = s.pal; }
      if (s.free === 'pink' || s.free === '') freePick = s.free;
      sndOn = s.snd !== 0;
      if (typeof s.nick === 'string') $('nickInput').value = s.nick.slice(0, 14);
      if (typeof s.quote === 'string') $('quoteInput').value = s.quote.slice(0, 28);
      setSel('titleSel', s.title); setSel('classSel', s.cls); setSel('favGameSel', s.fav);
      if (s.stats) Object.keys(stats).forEach(k => { if (+s.stats[k]) setStat(k, +s.stats[k]); });
      const ms = Math.round(+s.ms);
      if (ms >= 95 && ms < 5000) { measuredMs = ms; reflexPad.textContent = doneTxt(ms); }
    }
  } catch (e) {}
  showSnd();
  renderAvStrip();
  renderFrameGrid();
  ready = true;
  renderCard();

  /* 글꼴이 늦게 오면 기본 글씨로 그려진 채 남는다 → 글꼴이 올 때마다 다시 그린다 */
  try {
    if (document.fonts) {
      const again = () => renderCard();
      Promise.all(['36px "Black Han Sans"', '16px "Press Start 2P"', '700 16px "Noto Sans KR"', '600 16px "Noto Sans KR"', '800 16px "Noto Sans KR"']
        .map(f => document.fonts.load(f, '가나다 네온전설 5RAKSIL 0123').catch(() => {}))).then(again);
      if (document.fonts.ready) document.fonts.ready.then(again);
      if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', again);
    }
  } catch (e) {}
  /* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
  window.__pgBusy = () => false; /* 카드 만들기 도구: 판이 없음 */
})();
