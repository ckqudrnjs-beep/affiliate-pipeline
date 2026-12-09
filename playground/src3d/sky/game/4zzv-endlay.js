/* 4zzv-endlay.js — 하늘길 끝 화면 아래가 잘림(12/9 r43: '끝 창 아래 장비·유물이 화면 밖', 다시 하기 버튼도 안 보임).
   넓은 화면(가로 900px 이상)에서는 두 칸: 왼쪽 = 쓰러뜨린 것·점수·수치·버튼(한눈에), 오른쪽 = 깃털·이야기 조각·장비·유물(넘치면 그 칸만 내림).
   글은 그대로 옮기기만 하므로 영어 판도 같음. #skydebug-endoff 로 끔. */
const ENDL = { off: /endoff/.test(location.hash) };
function endLay() { if (ENDL.off || innerWidth < 900) return; const box = panel && panel.querySelector('.rn.rn3-end'); if (!box || box.querySelector('.rn3-cols')) return;
  const q = s => box.querySelector(':scope > ' + s), L = ['.rn3-cause', '.rn3-score', '.rn-stat', '.rn-row'].map(q).filter(Boolean), R = [...box.children].filter(e => !L.includes(e) && !/^H2$/.test(e.tagName) && !e.classList.contains('rn-sub'));
  if (!L.length || !R.length) return; const c = document.createElement('div'), l = document.createElement('div'), r = document.createElement('div'); c.className = 'rn3-cols'; l.className = 'rn3-cl'; r.className = 'rn3-cr';
  L.forEach(e => l.appendChild(e)); R.forEach(e => r.appendChild(e)); c.append(l, r); box.appendChild(c); box.style.maxWidth = '1180px';
  if (!document.getElementById('endl-css')) { const st = document.createElement('style'); st.id = 'endl-css';
    st.textContent = `.sk-pn .rn .rn3-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;align-items:start}.sk-pn .rn .rn3-cr{max-height:calc(100vh / var(--endz,1) - 190px);overflow:auto;padding-right:4px}.sk-pn .rn .rn3-cl .rn-stat{grid-template-columns:repeat(2,minmax(0,1fr))!important}.sk-pn .rn .rn3-cl .rn-row{margin-top:14px!important}.sk-pn .rn .rn3-cr>:first-child{margin-top:0}
@media (min-width:1500px) and (min-height:860px){.sk-pn .rn.rn3-end{--endz:1.3}}`; document.head.appendChild(st); } }
{ const f = rnRender; rnRender = function () { const r = f.apply(this, arguments); try { endLay(); } catch (e) { } return r; }; }
