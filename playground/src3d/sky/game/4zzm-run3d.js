/* ---------- 하늘길 3단계-나 (run3d, 12/8 블라인드 비평 두 팀이 r40 사진에서 짚은 12가지) ----------
   사진이 디버그 건너뛰기로 찍혀 생긴 것(시간 57초·점수 0·빈 장비)은 사진 스크립트를 고쳤고, 진짜 게임 문제만 여기서 고친다.
   (1) 하늘길 장비 이름: '희귀 갑옷' 같은 등급+칸 이름 대신 칸 × 등급마다 손으로 지은 이름(무기는 직업 무기), 세트 조각은 세트 이름 + 물건.
       옵션 글씨는 쉬운 말로, 칸 그림은 칸에 맞게(갑옷 = 조끼, 장신구 = 목걸이), '새 장비' 작은 제목은 '2 / 3'처럼 숫자만.
   (2) 장비 견주기 판정을 정직하게: 옵션 값(가중치)과 세트 효과 차이로 '더 좋아요 / 비슷해요 / 지금 것이 더 좋아요', 바꾸면 잃는 옵션은 빨강으로.
   (3) 유물: 정예·우두머리를 이기면 보상 다음에 '유물 하나 고르기'(셋 중 하나)가 한 번 더 → 3층에 오면 유물 3~5개.
   (4) 싸움터 정리: 마당 안 작은 풀·버섯·민들레 소품은 종류마다 하나만, 3장 땅 널판 무늬는 판에서 거의 뺌. 3층은 바닥 빛깔·테로 다르게.
   (5) 첫 싸움 키 안내는 기기에서 한 번만(새 판마다 다시 안 뜸).
   (6) 우두머리: 3장 RPG 보스 신호 기술(bossSig: '녹슨 비행선: …!' 알림 + 예전 장판)이 판 우두머리에도 같이 돌던 것 막음. 등장 카드 카메라가 키운 크기(gk)를 몰라
       대사가 몸에 겹치던 것 → gk까지 재서 당겨 찍음. 우두머리 싸움 카메라는 주인공 발을 아래 HUD 위로.
   (7) 기술 칸: 아직 안 배운 칸(2·3)은 빈칸 대신 '새 기술' 자리 표시.
   (8) 캐릭터 창: 이름 밑 '이음꾼'(이야기 속 역할)이 직업처럼 읽혀 직업 이름이 셋으로 보였음 → 레벨만, 두 번째 갈래가 있으면 '두 번째 갈래: 직업 · 갈래'.
   (9) 스팀판(app://): 제목 화면 '5락실 프로필' 줄 대신 'PC에 저장'. 시험용으로 #skydebug-app 이면 웹에서도 스팀판처럼(4zj-demo.js APP).
   끄개: __sky.run3d().off = 1 */
const R3D = { off: 0, KB: 'sky_run_kbtip_v1', bot: 0, hk: { trapper: 1.12 } };
/* 직업마다 적 생명 덤(판 안에서만): 덫사냥꾼은 덫이 싸움을 너무 빨리 끝내 이긴 판이 16~17분으로 짧았음 → 적 생명을 조금 늘려 18분대로 */
{ const f = rn2Mob; rn2Mob = function () { const m = f.apply(this, arguments); const k = !R3D.off && rn3On() && G.P && R3D.hk[G.P.cls]; if (m && k) { m.hp = m.mhp = Math.round(m.mhp * k); } return m; }; }
/* ---- (1) 장비 이름 ---- */
const R3DW = { /* 직업 무기: 등급 0~2 × 둘 */
  warden: [['손때 묻은 창', '물푸레 창'], ['매 깃 창', '바람결 창'], ['높바람 창', '돌개바람 창']],
  drifter: [['이 빠진 쌍검', '가벼운 쌍검'], ['제비 쌍검', '하늬 쌍검'], ['돌풍 쌍검', '벼락 쌍검']],
  windcaller: [['마른 가지 지팡이', '버드나무 지팡이'], ['구름 지팡이', '바람개비 지팡이'], ['번개 맞은 지팡이', '높하늘 지팡이']],
  trapper: [['삐걱이는 석궁', '사냥꾼 석궁'], ['매 눈 석궁', '바람 시위 석궁'], ['폭풍 석궁', '먼 하늘 석궁']],
  ringer: [['무쇠 망치', '종탑 망치'], ['울림 망치', '구름 종 망치'], ['천둥 망치', '큰 종 망치']] };
const R3DWN = { warden: '창', drifter: '쌍검', windcaller: '지팡이', trapper: '석궁', ringer: '망치' };
const R3DN = {
  arm: [['누빈 조끼', '돛천 덧옷'], ['바람막이 외투', '구름 솜 갑옷'], ['폭풍 비늘 갑옷', '높하늘 흉갑']],
  trk: [['나무 부적', '조개 목걸이'], ['바람개비 부적', '매 발톱 목걸이'], ['돌풍 방울', '하늘 나침반']],
  sail: [['기운 돛', '삼베 돛'], ['매 날개 돛', '구름 돛'], ['높바람 돛', '폭풍 돛']] };
const R3DSET = { /* 세트 조각: 세트 이름 + 물건(무기는 직업 무기) */
  gale: { sail: '돌풍 사냥꾼 돛', trk: '돌풍 사냥꾼 뿔피리' }, storm: { arm: '폭풍 엮개 망토', trk: '폭풍 엮개 실타래' },
  cliff: { arm: '벼랑지기 가죽옷', sail: '벼랑지기 돛' }, cloud: { arm: '구름 갑주 흉갑', trk: '구름 갑주 목걸이', sail: '구름 갑주 돛' },
  gap: { trk: '빈틈 사냥 매듭' }, chain: { sail: '연쇄 깃 돛', arm: '연쇄 깃 깃옷' }, falcon: { trk: '매 사냥 호루라기' } };
const r3dCls = () => (RN.S && RN.S.cls) || (G && G.P && G.P.cls) || 'warden';
{ const f = rn3ItemName; rn3ItemName = function (it) { if (R3D.off || !it || it.uq) return f.apply(this, arguments); const c = r3dCls(), v = Math.abs(it.u | 0) % 2;
  if (it.set) { const z = RN3GSI[it.set], q = R3DSET[it.set] && R3DSET[it.set][it.s]; if (q) return q; if (it.s === 'wpn' && z) return `${z.n} ${R3DWN[c] || R3DWN.warden}`; return f.apply(this, arguments); }
  const r = Math.min(2, it.r | 0); if (it.s === 'wpn') return (R3DW[c] || R3DW.warden)[r][v]; const L = R3DN[it.s]; return L ? L[r][v] : f.apply(this, arguments); }; }
/* 옵션 글씨: 쉬운 말 */
{ const f = rn3AfxT; rn3AfxT = function (id, v) { if (R3D.off) return f.apply(this, arguments); switch (id) {
  case 'crit': return `치명타 확률 +${v}%`; case 'tossd': return `날린 적이 ${v}% 더 멀리 날아감`; case 'tossheal': return `적을 날릴 때마다 생명 ${v}% 회복`;
  case 'tosscd': return `적을 날릴 때마다 기술 대기 ${v}초 줄어듦`; case 'wvdmg': return `바람 엮기 피해 +${v}%`; case 'wvwind': return `바람 엮기가 터질 때마다 바람 ${v} 회복`;
  case 'edge': return `섬 끝 가까이 있는 적에게 피해 +${v}%`; case 'punish': return `공격 뒤 멈춘(빈틈) 적에게 피해 +${v}%`; case 'heavy': return `무거운 한 방이 ${v}% 더 밀어냄`;
  case 'kill': return `적을 쓰러뜨릴 때마다 생명 ${v}% 회복`; case 'dodge': return `구르고 나서 1초 동안 피해 +${v}%`; }
  return f.apply(this, arguments); }; }
/* 칸 그림: 갑옷은 조끼, 장신구는 목걸이(예전: 갑옷이 방패 모양) */
RN3GIC.arm = '<path d="M8 3l4 2.5L16 3l4 3.5-2.5 3V21h-11V9.5L4 6.5z"/><path d="M12 5.5V21"/>';
RN3GIC.trk = '<path d="M6 3c.5 5 2.8 8 6 9 3.2-1 5.5-4 6-9"/><circle cx="12" cy="16.5" r="3.8"/>';
/* ---- (2) 견주기 판정 ---- */
const R3DV = { dmg: 1.2, hp: .9, crit: 2, move: .8, tossd: .45, tossheal: 6, tosscd: 12, wvdmg: .35, wvwind: 1.2, edge: .4, punish: .4, heavy: .2, elite: .6, kill: 5, dodge: .3 };
const r3dFxV = fx => { let s = 0; for (const k in fx) s += R3DV[k] ? R3DV[k] * fx[k] : 14; return s; }; /* 수치 없는 세트 효과(다음 공격 무거움 등)는 14로 */
function r3dSetV(G0) { let s = 0; const n = {}; for (const sl of RN3GSL) { const it = G0[sl]; if (it && it.set) n[it.set] = (n[it.set] || 0) + 1; }
  for (const id in n) { const z = RN3GSI[id]; if (n[id] >= 2) s += r3dFxV(z.fx2); if (n[id] >= 3 && z.fx3) s += r3dFxV(z.fx3); } return s; }
function r3dJudge(it) { const G0 = rn3GS() || {}, cur = G0[it.s], after = Object.assign({}, G0, { [it.s]: it }), vNew = rn3Score(it), vOld = rn3Score(cur), sB = r3dSetV(G0), sA = r3dSetV(after);
  const d = vNew + sA - vOld - sB, base = Math.max(12, vOld + sB), lost = [], keys = new Set(); if (cur) { keys.add(cur.b[0]); cur.af.forEach(a => keys.add(a[0])); }
  for (const k of keys) { const o = rn3StatOf(cur, k), n = rn3StatOf(it, k); if (n < o) lost.push(rn3AfxT(k, Math.round((o - n) * 10) / 10)); }
  return { cur, d, rel: d / base, lost, setUp: sA > sB + .5 ? sA - sB : 0, setDn: sB > sA + .5 }; }
{ const f = rn3LootHtml; rn3LootHtml = function () { if (R3D.off) return f.apply(this, arguments); const P = rn3Pend(), it = P[0]; if (!it) return ''; const J = r3dJudge(it), cur = J.cur;
  if (R3D.n0 == null || P.length > R3D.n0) R3D.n0 = P.length; const n0 = Math.max(R3D.n0, P.length), idx = n0 - P.length + 1;
  const v = !cur ? ['up', '빈 칸이에요 · 끼면 바로 힘이 붙어요'] : J.rel > .12 ? ['up', '끼면 더 좋아요'] : J.rel < -.12 ? ['dn', '지금 것이 더 좋아요'] : ['eq', '비슷해요 · 노는 방식에 맞는 쪽으로'];
  const z = J.setUp && it.set && RN3GSI[it.set];
  return `<div class="rn rn3-loot"><div class="rn-hd"><h2>${rnEsc('새 장비')}</h2>${n0 > 1 ? `<span class="rn-sub">${idx} / ${n0}</span>` : ''}</div>
  <div class="rn3-cmp">${rn3CardHtml(it, '새로 얻음', cur)}${rn3CardHtml(cur, '지금 낀 것', null)}</div>
  <div class="r3d-v ${v[0]}">${rnEsc(v[1])}</div>${z ? `<div class="r3d-gain">${rnEsc(`세트 「${z.n}」 효과가 켜져요`)}</div>` : ''}${J.setDn ? `<div class="r3d-lost">${rnEsc('지금 켜진 세트 효과가 꺼져요')}</div>` : ''}${J.lost.length ? `<div class="r3d-lost">${rnEsc('바꾸면 잃는 것')}: ${J.lost.map(rnEsc).join(' · ')}</div>` : ''}
  <div class="rn-row"><button class="rn-b${v[0] === 'dn' ? '' : ' a'}" data-r="geq">${rnEsc('끼기')}</button><button class="rn-b${v[0] === 'dn' ? ' a' : ''}" data-r="gsell">${rnEsc(`금화로 바꾸기 (+${rn3Sell(it)})`)}</button></div></div>`; }; }
{ const f = rnAct; rnAct = function (a) { const r = f.apply(this, arguments); if ((a === 'geq' || a === 'gsell') && !rn3Pend().length) R3D.n0 = null; return r; }; }
/* ---- (3) 정예·우두머리 유물 고르기 ---- */
function r3dRelOpts() { const out = []; for (let k = 0; k < 12 && out.length < 3; k++) { const r = rnRelicRand(); if (r && !out.some(o => o.id === r.id)) out.push({ k: 'relic', id: r.id }); } return out; }
{ const f = rnAfterFight; rnAfterFight = function () { const R = RN.room, S = RN.S, kind = R && R.n && R.n.t; const r = f.apply(this, arguments);
  if (!R3D.off && S && !S.done && R && RN.room !== R && (kind === 'elite' || kind === 'boss')) { if (RN.sim) { const L = r3dRelOpts(); if (L.length) { const o = L[Math.floor(Math.random() * L.length)]; S.rel.push(o.id); S.picks.push('r:' + o.id); S.rpUi = (S.rpUi || 0) + 8; } } else { S.rpN = (S.rpN || 0) + 1; S.rpK = kind; } }
  if (S && RN.sim && S.f === 2 && S.rel3 == null) S.rel3 = S.rel.length; /* 3층 들어갈 때 가진 유물 수(2층 우두머리 유물 포함, 봇 표) */
  return r; }; }
{ const f = rnAct; rnAct = function (a, ds) { const U = RN.ui, S = RN.S, norm = a === 'pick' && U && U.k === 'reward' && !U.rp; const r = f.apply(this, arguments);
  if (!R3D.off && norm && S && !S.done && S.rpN > 0) { S.rpN--; const opts = r3dRelOpts(); if (opts.length) { rnShow('reward', { opts, gold: 0, kind: 'relic', rp: S.rpK || 'elite' }); rnSave(); } }
  return r; }; }
{ const f = rnRender; rnRender = function () { const r = f.apply(this, arguments), U = RN.ui; if (!R3D.off && U && U.k === 'reward' && U.rp) { const h = panel.querySelector('.rn > h2'), s = panel.querySelector('.rn > .rn-sub');
    if (h) h.textContent = '유물 하나를 고르세요'; if (s) s.textContent = U.rp === 'boss' ? '층 우두머리를 쓰러뜨린 보상' : '정예를 쓰러뜨린 보상'; } return r; }; }
/* ---- (4) 싸움터 정리 · 3층 바닥 ---- */
const R3DDECO = new Set(['puffs', 'reeds', 'mush', 'flowers', 'grass', 'tuft', 'fern', 'bush']);
{ const f = rnFight; rnFight = function (n) { const S = RN.S; if (!R3D.off && S && !RN.sim) { try { if (localStorage.getItem(R3D.KB)) S.kbTip = 1; else if (S.f === 0 && !S.kbTip && !TOUCH.on) localStorage.setItem(R3D.KB, '1'); } catch (e) {} }
  const r = f.apply(this, arguments), R = RN.room, Wd = G && G.Wd; if (R3D.off || !R || !Wd) return r;
  const seen = {}; let kept = 0; Wd.props = Wd.props.filter(o => { if (!R3DDECO.has(o.k) || hyp(o.x - R.cx, o.y - R.cy) > RN_AR + 1.5) return true; if (seen[o.k] || kept >= 4) return false; seen[o.k] = 1; kept++; return true; });
  return r; }; }
{ const f = dockPlanks; dockPlanks = function (cx, cy, xx, yy) { if (!R3D.off && G && G.run && hsh(xx + 3, yy + 9) > .1) return; return f.apply(this, arguments); }; } /* 3장 땅 널판 무늬: 판에서는 열에 하나만 */
{ const f = edgeGround; edgeGround = function () { const R = RN.on && RN.room, S = RN.S; if (!R3D.off && R && !R.done && S && S.f === 2) { const [sx, sy] = iso(R.cx, R.cy), rx = RN_AR * TW / 2 * 1.41, ry = RN_AR * TH / 2 * 1.41; x.save();
    const g = x.createRadialGradient(sx, sy, rx * .15, sx, sy, rx); g.addColorStop(0, 'rgba(120,150,170,0)'); g.addColorStop(.6, 'rgba(110,138,158,.06)'); g.addColorStop(.92, 'rgba(96,110,124,.12)'); g.addColorStop(1, 'rgba(120,74,48,.22)');
    x.translate(sx, sy); x.scale(1, ry / rx); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, TAU); x.fill(); x.lineWidth = 2.5; x.strokeStyle = 'rgba(160,96,60,.5)'; x.beginPath(); x.arc(0, 0, rx * .985, 0, TAU); x.stroke(); x.restore(); }
  return f.apply(this, arguments); }; } /* 3층(녹슨 하늘): 차가운 바닥 빛 + 녹빛 테 — 소품을 늘리지 않고 다른 층처럼 보이게 */
/* ---- (6) 우두머리 ---- */
{ const f = bossSig; bossSig = function () { if (!R3D.off && G && G.run) return; return f.apply(this, arguments); }; }
{ const f = biCam; biCam = function (C, dt) { const m = C.m; if (R3D.off || !m || !(m.gk > 1) || !(G && G.run) || typeof lay === 'undefined' || !lay.Z) return f.apply(this, arguments);
  const P = G.P, { cw, ch } = lay, B = biBox(cw, ch), c = MC[m.D.spr], fm = TOUCH.on ? 60 : 130, bh0 = (c ? c[3] * .5 * (BSC[m.D.spr] || 1.4) * m.gk : 160) * lay.Z * C.z0 * .82, room = ch - fm - B.bot - 16, zk = clamp(room / bh0, .55, 1.15);
  const Z = lay.Z * C.z0 * zk, bh = bh0 * zk, feet = Math.min(ch - fm, B.bot + 16 + bh), dd = (feet - ch / 2 + 30 * Z) / Z / TH, k = 1 - Math.exp(-dt * 7), tx = m.x - dd + (P.x - m.x) * .12, ty = m.y - dd + (P.y - m.y) * .12;
  G.cam[0] += (tx - G.cam[0]) * k; G.cam[1] += (ty - G.cam[1]) * k; G.camZ = (G.camZ || C.z0) + (C.z0 * zk - (G.camZ || C.z0)) * k; }; }
/* ---- (7) 기술 칸 자리 표시 ---- */
{ const f = skillBtn; skillBtn = function (i, id, X, Y, sz) { if (R3D.off || id || i > 2 || !(G && G.run)) return f.apply(this, arguments); x.save(); x.globalAlpha = .9; x.fillStyle = 'rgba(33,29,26,.72)'; rr(X, Y, sz, sz, sz * .2); x.fill();
  x.setLineDash([4, 4]); x.strokeStyle = '#7a6c5e'; x.lineWidth = 1.5; rr(X + 1, Y + 1, sz - 2, sz - 2, sz * .2); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
  x.strokeStyle = '#a6998a'; x.lineWidth = Math.max(2, sz * .05); x.beginPath(); x.moveTo(X + sz / 2, Y + sz * .26); x.lineTo(X + sz / 2, Y + sz * .54); x.moveTo(X + sz * .36, Y + sz * .4); x.lineTo(X + sz * .64, Y + sz * .4); x.stroke();
  x.font = `700 ${Math.max(9, Math.round(sz * .17))}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#a6998a'; x.fillText('새 기술', X + sz / 2, Y + sz * .78); x.restore(); }; }
/* ---- (8) 캐릭터 창 ---- */
{ const f = render; render = function () { const r = f.apply(this, arguments); if (R3D.off || PANEL !== 'char' || !G || !G.P) return r; try { const P = G.P, sm = panel.querySelector('.sk-doll .bd small');
    if (sm) { const D = P.dual && CLASSES[P.dual.c] ? P.dual : null; sm.textContent = D ? `${lvT(P.lv)} · 두 번째 갈래: ${CLASSES[D.c].name} ${BRANCH[D.c][D.b]}` : lvT(P.lv); }
    if (P.cls === 'trapper') { const row = panel.querySelectorAll('.sk-stg .sk-row')[1], d = row && row.querySelector('.f small:last-of-type'); if (d && !d.dataset.r3d) { d.dataset.r3d = 1; d.textContent += ' · 피해 +1%'; } } } catch (e) {} return r; }; }
/* ---- (9) 스팀판 제목 ---- */
{ const f = title; title = function () { const r = f.apply(this, arguments); if (R3D.off || !APP) return r; try { const box = panel.querySelector('.sk-title'); const ps = box ? [...box.children].filter(e => e.tagName === 'P') : []; const p = ps[ps.length - 1];
    if (p) p.textContent = '기록은 이 PC에 저장돼요.'; } catch (e) {} return r; }; }
/* ---- 시험 도구: 빠르게 넘기기(봇이 지금 싸움을 실제로 싸움, 판 시간도 그만큼) · 화면 그대로 봇 ---- */
{ const f = update; update = function (dt) { if (R3D.bot && RN.on && RN.room && !RN.room.done && G && G.run && !PANEL) { try { rnBot(); if (G.msg.length && G.msg[0].c === '#9fe4ff') G.msg = []; } catch (e) {} } return f.apply(this, arguments); }; } /* 시험 봇이 바람 없이 기술을 눌러 '바람이 모자라요'가 사진에 남던 것 */
function r3dFF(sec) { const R = RN.room, S = RN.S; if (!R || !S) return 0; let k = 0; const n = (sec || 400) * 60; while (!R.done && !S.done && !G.P.dead && k < n) { rnBot(); update(STEP); S.t += STEP; k++; } return Math.round(k / 60); }
{ const f = update; update = function () { if (DEBUG && window.__sky && !window.__sky.run3d) window.__sky.run3d = () => Object.assign(R3D, { ff: r3dFF, judge: r3dJudge, name: it => rn3ItemName(it) }); return f.apply(this, arguments); }; }
const R3D_CSS = `.sk-pn .rn .r3d-v{margin:2px 0 4px;font-size:15px}.sk-pn .rn .r3d-v.up{color:#9fe8a0}.sk-pn .rn .r3d-v.eq{color:${RNA}}.sk-pn .rn .r3d-v.dn{color:#ff8a74}
.sk-pn .rn .r3d-lost{color:#ff8a74;font-size:12.5px;margin:2px 0}.sk-pn .rn .r3d-gain{color:#5ee07a;font-size:12.5px;margin:2px 0}
@media (max-height:460px){.sk-pn .rn .r3d-v{font-size:13px;margin:0 0 2px}.sk-pn .rn .r3d-lost,.sk-pn .rn .r3d-gain{font-size:11px;margin:0}}`;
{ const f = rnCss; rnCss = function () { const r = f.apply(this, arguments); if (!document.getElementById('r3dcss')) { const st = document.createElement('style'); st.id = 'r3dcss'; st.textContent = R3D_CSS; document.head.appendChild(st); } return r; }; }
