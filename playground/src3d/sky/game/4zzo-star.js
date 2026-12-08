/* 12/8 BK '하늘 별자리도 그래픽이;;': 별자리 판이 굵은 동그라미 구슬을 줄에 꿴 도표 같았음(이름이 별에 겹치고, 바탕은 밋밋한 원 그라데이션).
   → 해 질 녘 하늘 별 지도: 옅은 구름 띠·크기 다른 잔별·동심 궤도선 위에, 별은 네 갈래 반짝이(작은 별 7, 큰 별 12)로,
   찍은 별은 갈래 빛깔로 빛나고 줄도 빛남, 찍을 수 있는 별은 흰 테가 숨 쉼, 등급은 별 밑 작은 점 셋, 갈래 이름은 끝 바깥 작은 판.
   누르는 칸(data-gw)·크기·순서는 그대로. #skydebug-stoff 면 예전 그림. */
const STAR2 = { off: /stoff/.test(location.hash) };
const st2Sp = (x, y, r, k) => { const q = r * (k || .32); return `M${x} ${y - r}Q${x + q} ${y - q} ${x + r} ${y}Q${x + q} ${y + q} ${x} ${y + r}Q${x - q} ${y + q} ${x - r} ${y}Q${x - q} ${y - q} ${x} ${y - r}Z`; };
{ const f = gwMap; gwMap = function (P) { if (STAR2.off) return f.apply(this, arguments); const F = gwF(P), left = gwLeft(P); let bg = '', ln = '', nd = '', lb = '';
  /* 바탕: 궤도선 + 잔별(크기 셋, 일부는 반짝) + 구름 띠 */
  for (const R of [72, 130, 186]) bg += `<circle r="${R}" fill="none" stroke="rgba(255,240,200,.13)" stroke-width="1" stroke-dasharray="2 6"/>`;
  for (let i = 0; i < 70; i++) { const a = i * 2.39996, r = 20 + ((i * 53) % 230), x = Math.round(Math.cos(a) * r * 1.05), y = Math.round(Math.sin(a) * r * .98), s = i % 7 === 0 ? 1.8 : i % 3 === 0 ? 1.1 : .7;
    bg += i % 9 === 0 ? `<path d="${st2Sp(x, y, 4.5, .22)}" fill="rgba(255,248,220,.7)" class="tw" style="animation-delay:${(i % 5) * .6}s"/>` : `<circle cx="${x}" cy="${y}" r="${s}" fill="rgba(255,250,235,${.25 + (i % 4) * .12})"/>`; }
  GWT.forEach((T, bi) => { const a = gwAng(bi), ca = Math.cos(a), sa = Math.sin(a), c = GWB[T].c; let px = Math.round(ca * 24), py = Math.round(sa * 24), pOn = 1;
    GWR.forEach((R, i) => { const id = T + i, x2 = Math.round(ca * R), y2 = Math.round(sa * R), rk = F.st[id] || 0, big = i === 2 || i === 5, can = !gwCan(P, id), on = rk > 0, lit = on && pOn, sel = GWSEL === id, r = big ? 12 : 7.5;
      ln += lit ? `<line x1="${px}" y1="${py}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="5" opacity=".35" filter="url(#st2g)"/><line x1="${px}" y1="${py}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2"/>`
        : `<line x1="${px}" y1="${py}" x2="${x2}" y2="${y2}" stroke="rgba(255,245,220,.28)" stroke-width="1.2" stroke-dasharray="2 4"/>`;
      let g = `<g data-gw="n:${id}"><circle cx="${x2}" cy="${y2}" r="${big ? 20 : 15}" fill="transparent"/>`;
      if (on) g += `<circle cx="${x2}" cy="${y2}" r="${r * 1.9}" fill="${c}" opacity=".28" filter="url(#st2g)"/>`;
      if (sel) g += `<circle cx="${x2}" cy="${y2}" r="${r + 8}" fill="none" stroke="#fff8e0" stroke-width="1.6"/><circle cx="${x2}" cy="${y2}" r="${r + 11}" fill="none" stroke="#fff8e0" stroke-width=".8" opacity=".6"/>`;
      else if (can && !on && left > 0) g += `<circle cx="${x2}" cy="${y2}" r="${r + 6}" fill="none" stroke="#ffffff" stroke-width="1.4" class="br"/>`;
      g += `<path d="${st2Sp(x2, y2, r * 1.35, big ? .3 : .34)}" fill="${on ? (rk >= 3 || big ? '#fffaf0' : c) : 'rgba(20,32,52,.85)'}" stroke="${on ? c : can ? '#fff4d6' : 'rgba(255,240,210,.45)'}" stroke-width="${on ? 1.4 : 1.2}"/>`;
      if (on && !big) g += `<circle cx="${x2}" cy="${y2}" r="${r * .38}" fill="#fffaf0"/>`;
      if (!big && rk > 0) for (let k = 0; k < 3; k++) g += `<circle cx="${x2 - 5 + k * 5}" cy="${y2 + r + 8}" r="1.6" fill="${k < rk ? c : 'rgba(255,255,255,.25)'}"/>`;
      nd += g + '</g>'; px = x2; py = y2; pOn = on; });
    /* 갈래 이름: 끝별 바깥 작은 판(별과 안 겹치게 바깥으로 28) */
    const R2 = 186 + 34, lx = Math.round(ca * R2), ly = Math.round(sa * R2), nm = WVN[T], w = 14 + nm.length * 15;
    lb += `<g><rect x="${lx - w / 2}" y="${ly - 12}" width="${w}" height="24" rx="12" fill="rgba(14,22,36,.78)" stroke="${c}" stroke-width="1.4"/><text x="${lx}" y="${ly + 5.5}" text-anchor="middle" font-size="15" fill="${c}" style="stroke:none">${nm}</text></g>`; });
  /* 가운데: 해 모양 하늘 끝 별 */
  const cr = F.st.c || 0, sel = GWSEL === 'c';
  nd += `<g data-gw="n:c"><circle r="30" fill="transparent"/><circle r="26" fill="#ffe7a0" opacity="${cr ? .35 : .15}" filter="url(#st2g)"/>${sel ? '<circle r="27" fill="none" stroke="#fff8e0" stroke-width="1.6"/>' : ''}`
    + `<path d="${st2Sp(0, 0, 22, .26)}" fill="${cr ? '#fff3c4' : 'rgba(20,32,52,.9)'}" stroke="#ffe7a0" stroke-width="1.6"/><path d="${st2Sp(0, 0, 14, .26)}" transform="rotate(45)" fill="${cr ? '#ffd166' : 'none'}" stroke="#ffe7a0" stroke-width="1.1" opacity=".9"/>`
    + `${cr ? `<text y="39" text-anchor="middle" font-size="11" fill="#ffe7a0" style="stroke:none">${cr}</text>` : ''}</g>`;
  const defs = '<defs><filter id="st2g" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3.2"/></filter>'
    + '<radialGradient id="st2b" cx="50%" cy="46%" r="70%"><stop offset="0" stop-color="#3a5d8c"/><stop offset=".55" stop-color="#25406a"/><stop offset="1" stop-color="#172a48"/></radialGradient>'
    + '<linearGradient id="st2c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd9a8" stop-opacity="0"/><stop offset=".5" stop-color="#ffd9a8" stop-opacity=".16"/><stop offset="1" stop-color="#ffd9a8" stop-opacity="0"/></linearGradient>'
    + '<filter id="st2f"><feGaussianBlur stdDeviation="9"/></filter></defs>';
  const sky = '<rect x="-262" y="-252" width="524" height="504" fill="url(#st2b)"/>'
    + '<ellipse cx="-90" cy="190" rx="220" ry="34" fill="url(#st2c)" filter="url(#st2f)"/><ellipse cx="120" cy="-196" rx="200" ry="26" fill="url(#st2c)" filter="url(#st2f)"/><ellipse cx="160" cy="120" rx="140" ry="20" fill="url(#st2c)" filter="url(#st2f)" opacity=".7"/>';
  return `<div class="gw-map st2"><svg viewBox="-262 -252 524 504">${defs}${sky}${bg}${ln}${nd}${lb}</svg></div>`; }; }
{ const s = document.createElement('style'); s.textContent = '.gw-map.st2{background:#172a48;overflow:hidden;box-shadow:inset 0 0 0 1.5px rgba(255,230,170,.35),inset 0 0 40px rgba(0,0,0,.35)}'
  + '.gw-map.st2 .tw{animation:st2tw 2.6s ease-in-out infinite}.gw-map.st2 .br{animation:st2br 1.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}'
  + '@keyframes st2tw{0%,100%{opacity:.25}50%{opacity:1}}@keyframes st2br{0%,100%{opacity:.35}50%{opacity:1}}'
  + '@media (prefers-reduced-motion:reduce){.gw-map.st2 .tw,.gw-map.st2 .br{animation:none}}'; document.head.appendChild(s); }
/* 12/8 BK '한 화면에 모든 글·설명을 넣지 말고 따로 창을': 별자리 창 오른쪽 카드 넷(목표·별 설명·바람 깨침 네 칸·날리기 숙련) → 목표 한 줄 + 고른 별 설명만.
   바람 깨침은 단추 하나로 제 창(awk)에서, 날리기 숙련은 제목 줄 작은 글씨로. */
{ const f = gwHtml; gwHtml = function (X) { if (STAR2.off) return f.apply(this, arguments); const P = G.P, sel = GWSEL || (GWSEL = gwSuggest(P) || 'P0'), tot = gwStars(P), F = gwF(P), tm = gwTmRank(F.tm), pend = gwPend(P);
  return `<div class="sk-bx sk-fit gw-bx">${X}<h3>✦ 하늘 별자리 <small style="font-size:12px;color:#8a7458">남은 별 <b style="color:#fff3a0">${gwLeft(P)}</b> · 모은 별 ${tot} · 날리기 숙련 <b style="color:#9fe4ff">${tm.n}</b></small></h3><div class="gw-two st2two"><div>${gwMap(P)}</div><div>`
    + gwGoal(P) + gwNodeCard(P, sel) + `<div style="margin-top:4px"><button class="sk-b${pend ? ' p' : ''}" data-gw="awk">바람 깨침 보기</button></div></div></div>${TOAST}</div>`; }; }
{ const s = document.createElement('style'); s.textContent = '.st2two{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)!important}'; document.head.appendChild(s); }
