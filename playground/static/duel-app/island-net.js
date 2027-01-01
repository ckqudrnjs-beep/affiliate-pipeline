/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬 '같이 하기 방' (BK 12/13). 서버(/api/coop, 레이드 협동 방 그대로)는 메시지만 전달한다.
// 방장 브라우저가 island-sim 을 돌리고(사람 최대 8, 빈 자리는 봇으로 채워 모두 8), 손님은 입력만 20번/초 보낸다.
// 방장은 상태(자리·체력·밀물·콩알탄) 13번/초에 그 사이 사건(쏨·맞음·줍기…, E)과 손님별 입력 확인 번호(A)를 실어 한 통으로 보내고, 손님은 다른 사람을 보간해 그린다.
// 손님 자기 것(무기·탄·붕대·처치…, m)은 바뀔 때만 + 2초마다 한 번(혹시 놓쳐도 맞춰짐). 서버 무료 한도가 '받은 메시지 수'라 통 수를 줄임(12/13, 8명 방 ≈260 → ≈160 통/초).
// 내 이동은 손님 쪽에서 미리 움직이고(같은 섬 같은 물리) 방장 위치로 천천히 맞춤. 쏘기 판정은 방장.
// 혼자 하기는 이 파일이 없어도 똑같이 돈다(ISLE_NET.active 가 false).
(function () {
  "use strict";
  const QS = new URLSearchParams(location.search);
  const core = () => window.__isleCore, SIM = () => window.ISLE_SIM;
  // 12/25 각도를 한 바퀴씩 빼는 되풀이는 값이 터무니없이 크면(고장 난·장난친 상대의 1e300) 끝나지 않아 방장 화면이 통째로 굳음 → 한 번에 접고, 받는 값도 거름
  const angWrap = a => { if (a <= Math.PI && a >= -Math.PI) return a; a = (a + Math.PI) % (Math.PI * 2); return a !== a ? 0 : a < 0 ? a + Math.PI : a - Math.PI; };
  const angIn = v => { v = +v; return v > -1e4 && v < 1e4 ? v : 0; };
  const NET = window.ISLE_NET = { active: false, role: null, guestStep, hostInputs, hostAfter, leave: () => leaveRoom() };
  NET.loadChanged = () => { if (ws && !NET.active) { sendCos(); if (myId && lbShown()) lobbyView(lbOrder); } };   // 팀전 시작 무기를 바꾸면 방 사람들에게 다시 알림
  NET.alpha = () => Math.max(0, Math.min(1, acc * 60));   // 그림 보간: 다음 계산까지 남은 비율(island.js riApply)
  let ws = null, myId = null, hostId = null, code = "", nick = "", peers = [], H = [], seed = 0, openSent = false, lbWait = false;
  // 팀전(12/13): 방장이 방식(혼자/듀오/4대4/결투 1대1·2대2)을 고름. 팀 = 방 목록 순서대로(친구끼리 앞자리부터 한 팀), 빈 자리는 봇
  let mode = (() => { try { const m = localStorage.getItem("isleMode"); if (m === "duo" || m === "squad4" || m === "tide4" || m === "duel1" || m === "duel2") return m; } catch (e) {} return "ffa"; })(), lbOrder = null;
  const TEAM_SZ = { ffa: 1, duo: 2, squad4: 4, tide4: 4, duel1: 1, duel2: 2 }, MODE_NAME = { ffa: "혼자", duo: "듀오", squad4: "4대4", tide4: "밀물전 4대4", duel1: "결투 1대1", duel2: "결투 2대2" }, MODE_DESC = { ffa: "8명 각자", duo: "2명씩 4팀", squad4: "4명씩 2팀", tide4: "4대4 · 물이 차오름 · 먼저 3승", duel1: "1대1 · 먼저 4승", duel2: "2대2 · 먼저 4승" };
  const isDuelM = m => m === "duel1" || m === "duel2" || m === "tide4";   // 라운드로 겨루는 방식(결투 · 12/27 밀물전)
  const capOf = m => m === "duel1" ? 2 : m === "duel2" ? 4 : 8;
  const TEAM_COL = ["#3fe0c5", "#ff8a6a", "#ffd36b", "#c9a2ff"];
  // 12/15 날씨(같은 섬 변형): 방장이 고름(랜덤이면 시작할 때 하나로 정해 {k:"start", v} 로 보냄 → 모두 같은 하늘). 예전 손님은 v 를 모르고 한낮으로 봄(판 규칙은 같음)
  const VARS = ["rnd", "day", "dawn", "sunset", "rain"], VAR_NAME = { rnd: "랜덤", day: "한낮", dawn: "새벽", sunset: "노을", rain: "비안개" };
  // 12/15 규칙(보통·빠른 밀물·저격수 섬): 방장이 고르고 {k:"start", r} 로 보냄. 판을 손님도 같은 규칙으로 만들어야 하므로 r 은 꼭 따름
  const RULES = ["", "tide", "snipe"], RULE_NAME = { "": "보통", tide: "빠른 밀물", snipe: "저격수 섬" };
  // r2(12/16 감독관): 판 만들기 규약 번호. 지도(소금장터) 만드는 법이 바뀌면 올림. 손님 번호가 방장과 다르면 엉뚱한 지도를 몰래 만들지 않고 '새로고침' 안내.
  // 예전 방장(번호 없음)이 섬을 열면 섬은 예전과 같으므로 그대로 들어감.
  const PROTO = 30;   // 30 = 12/29 밀물전 봇 길 찾기를 차례로. 29 = 12/29 문 단추는 한 번 누름에 한 번만. 28 = 12/29 집 안에서 떨군 물건 자리·연기 높이 판정. 27 = 12/28 여닫고 부수는 문. 26 = 12/27 총 무게(걷기·달리기·꺼내 들기)·점프하며 던지기·쏜 사람 화면 기준 판정(입력에 본 시각 v) · 25 = 12/27 밀물전 막힘 모양을 그림과 맞춤(배 계단·널다리·더미)·활 당기기와 거리 피해·던진 사람 번호(투척물 스킨) · 24 = 12/27 밀물전 모래언덕 마을에 엄폐물 더함 · 23 = 12/27 밀물전 4대4 맵 셋 · 22 = 12/26 총 네 자루 더함 · 21 = 12/26 바위 총알 모양을 그림과 같게 · 20 = 12/26 다리 피해 0.8배(세 부위) · 19 = 12/25 옥상·느티나무 마당 결투장에 엄폐물(부딪힘·총알 막힘) · 18 = 12/24 콩알탄 피해(가까우면 한 방) · 17 = 12/24 시작 자리를 서로 안 보이는 가림 옆으로(섬·소금장터·결투 셋)·봇 이름 · 16 = 12/24 결투장 시작 자리·목욕탕 새 배치·옥상 환기탑 · 15 = 12/22 탈것 주행감(가속·미끄러짐·누움) · 14 = 12/21 숨소리 6m 들킴 · 13 = 12/21 세밀함(달리며 던지기·콩알탄 익히기·바닥별 튐·숨참·착지 퍼짐) · 12 = 12/19 빈등대·소금부두 보물 · 11 = 12/19 산탄총 너프(먼 거리 피해) · 10 = 12/19 결투장 새 맵 2종(학교 옥상·목욕탕) · 9 = 12/19 결투장 모드(duel1·duel2) · 8 = 12/19 첫 밀물 2/3 원·중앙 착지(섬·소금장터) · 7 = 12/18 첫발 정확도·피격 감속·판자벽 관통·부활 1회 · 6 = 12/17 총마다 고정 반동 무늬 · 5 = 소금장터 소품 충돌체 · 4 = 조용히 걷기 · 3 = 소금장터 배치
  function protoOK(o) { const pv = +o.pv || 0; return pv === PROTO || (!pv && !o.mp); }
  // r3(12/16 감독관): 로비 dev 통에 pv 를 실어 보냄. 방장은 번호가 다른 사람을 계산 방장 후보·사람 명단(H)에서 빼고(그 자리는 봇) 로비에 '새로고침 필요'.
  // 예전 판(pv 없음 = 0)은 섬이면 같이 놀 수 있음(섬 만드는 법은 그대로). 아직 dev 를 못 받은 사람은 일단 넣고, 시작을 거절하면 {k:"nostart"} → 봇.
  const pvMap = {};   // 사람 id → 받은 pv(예전 판 0)
  const pvFits = (pv, ref) => pv === ref || ((!pv || !ref) && !mp);
  const pvOf = id => id === myId ? PROTO : pvMap[id];
  function pvBad(id) {   // 방장 판 번호와 안 맞음(모르면 false)
    const ref = pvOf(hostId), pv = pvOf(id);
    return ref != null && pv != null && !pvFits(pv, ref);
  }
  const MAPS = ["", "town"], MAP_NAME = { "": "섬", town: "소금장터" };   // 12/16 새 지도: 방장이 고름
  const DMAPS = ["square", "roof", "bath", "rnd"], DMAP_NAME = { square: "느티나무 마당", roof: "학교 옥상", bath: "목욕탕", rnd: "랜덤" };
  const TMAPS = ["dune", "cliff", "yard", "rnd"], TMAP_NAME = { dune: "모래언덕 마을", cliff: "절벽 계단마을", yard: "멈춘 조선소", rnd: "랜덤" };   // 12/27 밀물전 맵(이름은 island-sim.js TIDE_DEFS 와 같게)
  let tmap = (() => { try { const r = localStorage.getItem("isleTideMap"); if (TMAPS.includes(r)) return r; } catch (e) {} return "dune"; })();
  const arenaName = () => mode === "tide4" ? TMAP_NAME[tmap] : DMAP_NAME[dmap];
  let mp = (() => { try { const r = localStorage.getItem("isleMap"); if (MAPS.includes(r)) return r; } catch (e) {} return ""; })();
  let dmap = (() => { try { const r = localStorage.getItem("isleDuelMap"); if (DMAPS.includes(r)) return r; } catch (e) {} return "square"; })();
  let rule = (() => { try { const r = localStorage.getItem("isleRule"); if (RULES.includes(r)) return r; } catch (e) {} return ""; })();
  let vr = (() => { try { const v = localStorage.getItem("isleVar"); if (VAR_NAME[v]) return v; } catch (e) {} return "rnd"; })();
  let fireWas = false, snapOff = null, sendT = 0, snapT = 0, inSeq = 0, evQ = [], hist = [], corr = { x: 0, z: 0 }, srvMe = null, ackQ = -1, pend = null, acc = 0, pingT = 0, closedByMe = false;
  const guests = new Map();   // 방장: 손님 id → { idx, inp, q, one, mk(마지막 보낸 m 내용), mT(그 뒤 지난 초), shots(그 뒤 쏜 발 수) }
  const M_SYNC = 2, MSG_FIT = 5800;   // m 다시 맞추기 간격(초) · 한 통 안전 길이(서버 6000자, 서버가 붙이는 f 자리 남김)
  const GUNS = ["fist", "pistol", "smg", "rifle", "carbine", "shotgun", "sniper", "revolver", "battle", "marksman", "lmg", "autopistol", "twin", "bow", "oar"];   // 새 총은 끝에만 더함(번호로 주고받음)
  const r2 = (k, v) => typeof v === "number" ? Math.round(v * 100) / 100 : v;
  const J = o => JSON.stringify(o, r2);

  function getNick() {
    try { const n = localStorage.getItem("nr_nick"); if (n && n.trim()) return n.trim().slice(0, 12); } catch (e) {}
    let k = null; try { k = localStorage.getItem("isle_nick"); } catch (e) {}
    if (!k) { k = "병사" + (100 + Math.floor(Math.random() * 900)); try { localStorage.setItem("isle_nick", k); } catch (e) {} }
    return k;
  }
  // 방 코드: 서버 방은 첫 글자가 서버 번호(1~5) + 4자(12/15 서버 1~5). 서버 없이 만들면 예전처럼 5자
  function newCode(sv) { const A = "ABCDEFGHJKLMNPQRSTUVWXYZ6789"; let s = sv >= 1 && sv <= 5 ? String(sv) : ""; while (s.length < 5) s += A[Math.floor(Math.random() * A.length)]; return s; }
  const serverOf = c => { const n = +String(c || "")[0]; return n >= 1 && n <= 5 ? n : 0; };
  const API = QS.get("coopapi") || "/api/coop/isle";
  function wsUrl(r) { const base = QS.get("coopws") || ((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/api/coop"); return base + "?r=" + r + "&n=" + encodeURIComponent(nick) + "&c=isle"; }
  const cosMap = {};   // 사람 id → 꾸미기 글(island-prog parseCos 가 아는 id 만 남김)
  const touchMap = {};   // 사람 id → 터치 기기(1)·아니면 0(12/17 반동 무늬 크기 배율, 방장이 시작할 때 굳힘)
  const MY_TOUCH = (() => { try { return ("ontouchstart" in window || navigator.maxTouchPoints > 0) && matchMedia("(pointer: coarse)").matches ? 1 : 0; } catch (e) { return 0; } })();
  const loMap = {};   // 사람 id → 팀전 시작 무기 'rifle.pistol'(12/16)
  function sendCos() { send({ k: "dev", s: devScore(), pv: PROTO, t: MY_TOUCH }); const P = window.ISLE_PROG; if (P) send({ k: "cos", c: P.cosCode() }); const c = core(); if (c && c.loadCode) send({ k: "lo", c: c.loadCode() }); }
  if (window.ISLE_PROG) window.ISLE_PROG.onChange(() => { if (ws && !NET.active) sendCos(); });
  function send(o) { if (ws && ws.readyState === 1) { const s = typeof o === "string" ? o : J(o); if (s.length <= 6000) ws.send(s); } }

  // ───────── 화면 ─────────
  const css = `
  #lobby{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(4,22,28,.72);font-family:inherit;color:#fff}
  #lobby.hidden{display:none}
  #lobby .card{width:min(440px,92vw);max-height:92vh;overflow:auto;background:#0d3a44;border:1px solid rgba(255,255,255,.18);border-radius:18px;padding:18px 20px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.4)}
  #lobby h2{margin:0 0 6px;font-size:20px}
  #lobby .code{font:800 44px/1.1 ui-monospace,monospace;letter-spacing:6px;color:#ffe08a;margin:6px 0}
  #lobby .hint{font-size:13px;opacity:.75;margin-bottom:8px}
  #lobby ul{list-style:none;padding:0;margin:8px 0;text-align:left}
  #lobby li{padding:7px 10px;margin:4px 0;border-radius:10px;background:rgba(255,255,255,.08);font-weight:700}
  #lobby li i{font-style:normal;font-size:12px;color:#7ff0d8;margin-left:6px}
  #lobby .row{display:flex;gap:10px;justify-content:center;margin-top:10px}
  #lobby button{font-weight:700;font-size:16px;font-family:inherit;padding:10px 20px;border-radius:12px;border:0;cursor:pointer;min-height:46px}
  #lobby .go{background:#ffd36b;color:#3a2a00}
  #lobby .go:disabled{opacity:.45}
  #lobby .ghost{background:transparent;color:#fff;border:2px solid rgba(255,255,255,.5)}
  #lobby input{font:800 28px ui-monospace,monospace;letter-spacing:5px;text-transform:uppercase;width:9ch;text-align:center;padding:6px;border-radius:10px;border:0;margin:6px 0}
  #lobby .msg{font-size:14px;color:#ffb4a3;margin:2px 0 8px}
  #lobby .msg:empty{display:none}
  #lobby .seg{display:inline-flex;background:rgba(0,0,0,.25);border:2px solid rgba(255,255,255,.35);border-radius:24px;padding:3px;gap:2px;margin:4px 0}
  #lobby .seg button{background:transparent;color:#fff;border-radius:20px;padding:6px 16px;min-height:38px;font-size:15px}
  #lobby .seg button.on{background:#3fe0c5;color:#06302a}
  #lobby .modeline{font-size:14px;margin:4px 0;font-weight:700}
  #lobby li b.tm{display:inline-block;font-size:11px;padding:1px 7px;border-radius:9px;margin-right:6px;color:#06302a}
  #lobby li.bot{opacity:.55;font-weight:500}
  #lobby li i.pvx{color:#ffb38a}
  body.mob #lobby .card{padding:10px 14px} body.mob #lobby .code{font-size:34px} body.mob #lobby ul{display:flex;flex-wrap:wrap;gap:4px} body.mob #lobby li{margin:0;flex:1 1 40%;padding:4px 8px} body.mob #lobby .code{margin:2px 0} body.mob #lobby h2{font-size:17px;margin:0} body.mob #lobby .hint{margin-bottom:2px} body.mob #lobby .seg button{min-height:34px;padding:4px 14px} body.mob #lobby .row{margin-top:6px}
  #lobby .card.wide{width:min(600px,94vw)} #lobby .card.wide>h2{display:none}
  #lobby .srv{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;margin:8px 0}
  #lobby .srv button,#lobby .rooms button{display:flex;align-items:center;gap:8px;justify-content:space-between;background:rgba(255,255,255,.09);color:#fff;border:2px solid rgba(255,255,255,.16);text-align:left;min-height:48px;padding:6px 12px;font-size:15px}
  #lobby .srv button:disabled,#lobby .rooms button:disabled{opacity:.55}
  #lobby .dot{display:inline-block;width:14px;height:14px;border-radius:50%;flex:none;box-shadow:0 0 0 2px rgba(0,0,0,.35)}
  #lobby .lv{font-size:13px;font-weight:800;padding:2px 8px;border-radius:9px;color:#1a1a1a;flex:none}
  #lobby .cnt{font-size:13px;opacity:.85;flex:none}
  #lobby .rooms{display:flex;flex-direction:column;gap:6px;margin:8px 0;max-height:34vh;overflow:auto}
  #lobby .rooms .rc{font:800 18px ui-monospace,monospace;letter-spacing:2px;color:#ffe08a}
  #lobby .rooms .wait{color:#7ff0d8;font-size:13px} #lobby .rooms .play{color:#ffb4a3;font-size:13px}
  #lobby .row.wrap{flex-wrap:wrap} #lobby .row.wrap button{flex:1 1 auto;min-width:120px}
  #lobby .empty{font-size:14px;opacity:.7;padding:8px}
  @media (max-height:500px){#lobby .srv{grid-template-columns:repeat(3,1fr);gap:6px;margin:4px 0} #lobby .srv button{min-height:46px;padding:4px 8px;font-size:14px} #lobby .rooms{max-height:30vh} #lobby .row.wrap button{min-width:96px;padding:6px 10px;font-size:15px}}
  @media (max-height:500px){#lobby .card{max-height:96vh;padding:8px 14px} #lobby .code{font-size:30px} #lobby li{padding:3px 8px;margin:2px 0} #lobby button{min-height:44px;padding:6px 18px}}
  #lobby{background:rgba(5,10,12,.7)}
  #lobby .card{background:rgba(10,17,20,.97);border:0;border-top:3px solid var(--hot);border-radius:0;box-shadow:0 24px 70px rgba(0,0,0,.55)}
  #lobby button,#lobby input,#lobby li,#lobby li b.tm{border-radius:0}
  #lobby .go{background:var(--hot);color:#14100b}
  #lobby .ghost{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.32)}
  #lobby .srv button,#lobby .rooms button{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.18)}
  #lobby .srv button:hover:not(:disabled),#lobby .rooms button:hover:not(:disabled){border-color:var(--hot);background:rgba(255,255,255,.1)}
  #lobby .lv{padding:0;font-weight:700}
  #lobby .code,#lobby .rooms .rc{color:#f4f1e8}
  #lobby .seg{background:none;border:0;border-bottom:1px solid rgba(255,255,255,.2);border-radius:0;padding:0;gap:0}
  #lobby .seg button,body.mob #lobby .seg button{border-radius:0;border-bottom:3px solid transparent;color:rgba(244,241,232,.65);min-height:44px;white-space:nowrap} #lb-mode{flex-wrap:nowrap;max-width:100%} @media (max-width:520px){#lobby #lb-mode{flex-wrap:wrap}} #lobby #lb-mode button{padding:6px 11px;font-size:14px}
  #lobby .seg button.on{background:none;color:#fff;border-bottom-color:var(--hot)}`;
  function ui() {
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const start = document.getElementById("start"), bs = document.getElementById("btn-start");
    if (!start || !bs) return;
    const box = document.createElement("div"); box.id = "net-btns";
    box.innerHTML = '<button id="net-make" disabled>같이 하기</button><button id="net-join" disabled>방 고르기·코드</button><button id="range-go" disabled>사격장</button>';   // 12/16 BK: 같이 하기 = 한 번에 빠른 입장, 서버·방·코드는 두 번째 단추
    (document.getElementById("go-row") || bs).insertAdjacentElement("afterend", box);
    const lb = document.createElement("div"); lb.id = "lobby"; lb.className = "hidden";
    lb.innerHTML = '<div class="card"><h2>같이 하기 방</h2><div class="msg" id="lb-msg"></div><div id="lb-body"></div></div>';   // 12/16 감독관 r3: 알림은 제목 바로 밑(휴대폰 가로 화면에서 접힌 아래로 숨지 않게)
    document.body.appendChild(lb);
    // 모델을 다 불러오면 '시작' → '혼자 하기', 방 버튼 켬
    const inv = (QS.get("room") || "").toUpperCase().replace(/[^A-Z0-9]/g, "");   // 초대 링크(?room=코드)로 왔으면 준비되는 대로 그 방으로
    const iv = setInterval(() => { if (!bs.disabled) { clearInterval(iv); if (bs.textContent !== "새로 고침") bs.textContent = "봇과 바로 하기"; document.getElementById("net-make").disabled = false; document.getElementById("net-join").disabled = false; document.getElementById("range-go").disabled = false; if (/^[A-Z0-9]{4,6}$/.test(inv)) connect(inv, false); } }, 300);
    document.getElementById("net-make").onclick = quickAny;   // 12/16 BK '꼭 코드를 만들어야 하나?': 누르면 바로 빠른 입장(서버도 알아서)
    document.getElementById("range-go").onclick = () => core().rangeOpen();   // 12/26 BK 사격장: 혼자 총 쏘는 연습
    document.getElementById("net-join").onclick = serverList;   // 서버 1~5 → 방 목록 → 코드로 들어가기(12/15)
    // 결과 화면 '다시 하기' → 같은 방에서 한 판 더
    const again = document.getElementById("btn-again");
    again && again.addEventListener("click", ev => {
      if (!NET.active) return;
      ev.stopImmediatePropagation(); ev.preventDefault();
      if (hostId === myId) { const st = core().st(); if (st && !st.over) { again.textContent = "아직 싸우는 사람이 있어요 · 판이 끝나면 한 판 더"; return; } hostStart(); } else { again.textContent = isDuelM(mode) ? "방장이 재대결을 누르면 바로 시작" : "방장이 새 판을 열면 바로 시작"; again.disabled = true; }
    }, true);
  }
  const $ = id => document.getElementById(id);
  function show(html, wide) { $("lobby").classList.remove("hidden"); $("lb-body").innerHTML = html; $("lb-msg").textContent = ""; $("lobby").querySelector(".card").classList.toggle("wide", !!wide); }
  const lbShown = () => { const l = $("lobby"); return !!(l && !l.classList.contains("hidden") && $("lb-leave")); };
  function hideLobby() { stopPoll(); view = null; $("lobby").classList.add("hidden"); }

  // ───────── 서버 1~5 · 방 목록 (12/15 BK) ─────────
  // 목록은 이 화면이 열려 있는 동안만 5초마다 받음(서버 쪽도 5초 캐시). 혼잡: 50% 아래 쾌적(초록) · 85% 까지 보통(노랑) · 그 위 붐빔(빨강) · 다 차면 꽉 참
  let view = null, list = null, listErr = false, pollT = null;
  function level(h, cap) {
    const r = cap ? h / cap : 0;
    if (r >= 1) return { c: "#ff7a5c", t: "꽉 참", full: true };
    if (r > 0.85) return { c: "#ff9a6b", t: "붐빔" };
    if (r >= 0.5) return { c: "#e9d9b0", t: "보통" };
    return { c: "#9fd8b4", t: "쾌적" };
  }
  function stopPoll() { if (pollT) { clearInterval(pollT); pollT = null; } }
  function startPoll() { stopPoll(); pollT = setInterval(() => { if (!view || $("lobby").classList.contains("hidden") || document.hidden) return; refresh(); }, 5000); }
  async function refresh() {
    try { const r = await fetch(API + "/servers", { cache: "no-store" }); if (!r.ok) throw 0; const j = await r.json(); if (!Array.isArray(j)) throw 0; list = j; listErr = false; }
    catch (e) { listErr = true; }
    if (view === "servers") drawServers(); else if (typeof view === "number") drawServer(view);
  }
  function serverList() { leaveRoom(); view = "servers"; drawServers(); refresh(); startPoll(); }
  function srvInfo(id) { const s = list && list.find(x => x.id === id); return s || { id, humans: 0, cap: 64, rooms: [], unknown: true }; }
  function drawServers() {
    const S = [1, 2, 3, 4, 5].map(srvInfo), allFull = !!list && S.every(s => level(s.humans, s.cap).full);
    show(`<h2 style="margin-bottom:2px">서버 고르기</h2><div class="hint">${list ? "서버 안에서 방을 만들거나 친구 방에 들어가요" : listErr ? "사람 수를 못 불러왔어요 · 그래도 들어갈 수 있어요" : "사람 수를 불러오는 중…"}</div>
      <div class="srv">${S.map(s => { const L = level(s.humans, s.cap); return `<button data-s="${s.id}" ${L.full ? "disabled" : ""} aria-label="서버 ${s.id} ${L.t}"><b>서버 ${s.id}</b>${list ? `<span class="lv" style="color:${L.c}">${L.t}</span><span class="cnt">${s.humans}/${s.cap}</span>` : ""}</button>`; }).join("")}</div>
      ${allFull ? '<div class="msg" style="color:#e9d9b0">지금은 모든 서버가 꽉 찼어요. 조금 뒤에 다시 와 주세요!</div>' : ""}
      <div class="row wrap">${allFull ? '<button class="go" id="lb-bot">봇과 바로 하기</button>' : ""}<button class="ghost" id="lb-code-in">코드로 들어가기</button><button class="ghost" id="lb-x">닫기</button></div>`, true);
    $("lb-body").querySelectorAll(".srv button").forEach(b => b.onclick = () => { view = +b.dataset.s; drawServer(view); });
    $("lb-code-in").onclick = () => joinForm("servers");
    $("lb-x").onclick = hideLobby;
    if (allFull) $("lb-bot").onclick = () => { hideLobby(); const bs = $("btn-start"); bs && bs.click(); };
  }
  function drawServer(id) {
    const s = srvInfo(id), L = level(s.humans, s.cap), rooms = s.rooms || [];
    show(`<h2>서버 ${id}${list ? ` <span class="cnt">${L.t} · ${s.humans}/${s.cap}명</span>` : ""}</h2>
      <div class="rooms">${rooms.length ? rooms.map(r => `<button data-c="${esc(r.code)}" ${r.open ? "" : "disabled"}><span class="rc">${esc(r.code)}</span><span class="cnt">${r.humans}/8</span><span class="${r.open ? "wait" : "play"}">${r.open ? "대기 중" : "게임 중"}</span></button>`).join("") : `<div class="empty">${list ? "아직 방이 없어요 · 빠른 입장이나 방 만들기로 첫 방을 열어 보세요" : listErr ? "방 목록을 못 불러왔어요" : "불러오는 중…"}</div>`}</div>
      ${L.full ? '<div class="msg" style="color:#e9d9b0">이 서버는 꽉 찼어요. 다른 서버를 골라 주세요</div>' : ""}
      <div class="row wrap"><button class="go" id="lb-quick" ${L.full ? "disabled" : ""}>빠른 입장</button><button class="go" id="lb-make" ${L.full ? "disabled" : ""}>방 만들기</button><button class="ghost" id="lb-code-in">코드로 들어가기</button><button class="ghost" id="lb-back">뒤로</button></div>`, true);
    $("lb-body").querySelectorAll(".rooms button").forEach(b => b.onclick = () => connect(b.dataset.c, false));
    $("lb-quick").onclick = () => quickJoin(id);
    $("lb-make").onclick = () => connect(newCode(id), true);
    $("lb-code-in").onclick = () => joinForm(id);
    $("lb-back").onclick = () => { view = "servers"; drawServers(); };
  }
  // 한 번에 빠른 입장(12/16): 꽉 차지 않은 서버 중 사람이 가장 많은 곳(같이 할 사람이 모이게) → 그 서버 빠른 입장. 목록을 못 받으면 서버 1
  async function quickAny() {
    leaveRoom(); view = null; show('<div class="hint">같이 할 방을 찾는 중…</div>');
    await refresh();
    const S = [1, 2, 3, 4, 5].map(srvInfo).filter(x => !level(x.humans, x.cap).full);
    if (list && !S.length) { view = "servers"; drawServers(); return; }   // 모두 꽉 참 → 안내 화면
    const best = S.sort((a, b) => (b.humans - a.humans) || (a.id - b.id))[0];
    quickJoin(best ? best.id : 1);
  }
  // 빠른 입장: 시작 안 한 방 중 8명 아래로 가장 많이 찬 방, 없으면 새 방
  async function quickJoin(id) {
    msg("빈자리를 찾는 중…");
    let c = null, full = false;
    try { const r = await fetch(API + "/quick?s=" + id, { cache: "no-store" }); const j = await r.json(); c = j.code || null; full = j.error === "server_full"; }
    catch (e) { const s = srvInfo(id); const best = (s.rooms || []).filter(r => r.open && r.humans < 8).sort((a, b) => b.humans - a.humans)[0]; c = best ? best.code : null; }
    if (full) { msg("이 서버는 꽉 찼어요. 다른 서버를 골라 주세요"); return; }
    if (c && serverOf(c) === id) connect(c, false, id); else connect(newCode(id), true);
  }
  // 초대 링크(12/16): 5락실 에잇섬 페이지 + ?room=코드 → 친구가 열고 '들어가기'를 누르면 코드 입력 없이 이 방으로
  function inviteUrl() {
    let path = "/games/eightsome";
    try { if (window.top !== window && window.top.location.pathname.indexOf("/games/") === 0) path = window.top.location.pathname; } catch (e) {}
    return location.origin + path + "?room=" + encodeURIComponent(code);
  }
  async function shareLink() {
    const url = inviteUrl(), text = "에잇섬 같이 하자! 방 코드 " + code;
    try { if (navigator.share && core() && core().mobile) { await navigator.share({ title: "에잇섬", text, url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); msg("링크를 복사했어요 · 친구에게 붙여 넣어 보내 주세요"); return; } catch (e) {}
    msg(url);   // 복사도 안 되면 주소를 그대로 보여 줌(길게 눌러 복사)
  }
  function msg(t) { $("lb-msg").textContent = t; if (t) { const c = $("lobby").querySelector(".card"); if (c) c.scrollTop = 0; } }
  function joinForm(back) {
    stopPoll(); view = null;   // 12/21 QA: 아직 오는 중인 목록(refresh)이 코드 입력 칸을 서버 목록으로 덮어쓰지 않게
    show('<div class="hint">친구가 알려 준 방 코드(4~6자)</div><input id="lb-code" maxlength="6" autocomplete="off"><div class="row"><button class="go" id="lb-go">들어가기</button><button class="ghost" id="lb-x">닫기</button></div>');
    const inp = $("lb-code"); inp.focus();
    const go = () => { const c = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (!/^[A-Z0-9]{4,6}$/.test(c)) { msg("코드는 영문·숫자 4~6자예요"); return; } connect(c, false); };
    $("lb-go").onclick = go; inp.onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") go(); };
    $("lb-x").onclick = () => { if (back === "servers") serverList(); else if (back) { view = back; drawServer(back); startPoll(); } else hideLobby(); };
  }
  // 방 사람 순서(= 자리·팀 순서): 방장 먼저, 그다음 들어온 순서. 손님은 방장이 보낸 순서(lb)를 그대로 씀
  function roster() {
    const all = [{ id: myId, name: nick }, ...peers];
    if (hostId !== myId && lbOrder) { const o = lbOrder.map(id => all.find(p => p.id === id)).filter(Boolean); return o.concat(all.filter(p => !o.includes(p))).slice(0, 8); }
    return all.sort((a, b) => (a.id === hostId ? -1 : b.id === hostId ? 1 : 0)).slice(0, 8);
  }
  function sendLobby() { if (hostId !== myId || !ws) return; const o = { k: "lb", m: mode, vr, r: rule, mp, dm: dmap, tm: tmap, L: roster().map(p => p.id) }; if (NET.active) o.w = 1; send(o); }   // w=1: 방장이 결과 화면(판 끝)에 있음
  function waitNote() {   // 방장 결과 화면: 판이 끝난 뒤 새로 들어와 기다리는 사람 수를 '한 판 더' 단추에 보임(12/15)
    const ag = $("btn-again"), st = core() && core().st(); if (!ag || hostId !== myId || !st || !st.over) return;
    const n = peers.filter(p => !H.some(h => h[0] === p.id)).length;
    const baseLbl = isDuelM(mode) ? "재대결" : "한 판 더";
    ag.textContent = n ? `${baseLbl} · 새로 온 친구 ${n}명이 기다려요` : baseLbl;
  }
  function loadRow() {   // 12/16 팀전 시작 무기(누구나 자기 것)
    const c = core(), W = SIM().WEAPONS, a = (c && c.loadCode ? c.loadCode() : "rifle.pistol").split(".");
    return `<div class="seg"><button id="lb-lp" class="on">주무기 · ${W[a[0]].kind} ›</button><button id="lb-ls" class="on">보조무기 · ${W[a[1]].kind} ›</button></div>`;
  }
  function lobbyView() {
    const isHost = hostId === myId, cap = capOf(mode), duel = isDuelM(mode), list = roster(), sz = TEAM_SZ[mode] || 1;
    const teamOf = i => Math.floor(i / sz), myTeam = teamOf(Math.max(0, list.findIndex(p => p.id === myId)));
    const tm = i => (sz > 1 || duel) && i < cap ? `<b class="tm" style="background:${TEAM_COL[teamOf(i) % 4]}">팀 ${teamOf(i) + 1}</b>` : "";
    const bots = Math.max(0, cap - Math.min(cap, list.filter(p => !pvBad(p.id)).length));
    const pick = isHost ? `<div class="seg" id="lb-mode">${["ffa", "duo", "squad4", "tide4", "duel1", "duel2"].map(m => `<button data-m="${m}" class="${m === mode ? "on" : ""}">${m === "tide4" ? "밀물전" : MODE_NAME[m]}</button>`).join("")}</div><div class="seg">${duel ? `<button id="lb-dmap" class="on">${mode === "tide4" ? "맵" : "결투장"} · ${arenaName()} ›</button>` : `<button id="lb-map" class="on">맵 · ${MAP_NAME[mp]} ›</button><button id="lb-rule" class="on">규칙 · ${RULE_NAME[rule]} ›</button>`}<button id="lb-var" class="on">날씨 · ${VAR_NAME[vr]} ›</button></div>` : "";
    show(`<div class="hint">친구를 부르려면 링크를 보내거나 코드를 알려 주세요 · 최대 ${cap}명(빈 자리는 봇)</div><div class="code">${code}</div><div class="row"><button class="ghost" id="lb-link">초대 링크 보내기</button></div>
      ${pick}${sz > 1 || duel ? loadRow() : ""}<div class="modeline">${duel ? `${mode === "tide4" ? "맵" : "결투장"}: ${arenaName()}` : `맵: ${MAP_NAME[mp]}`} · 방식: ${MODE_NAME[mode]} · ${MODE_DESC[mode]}${duel ? "" : ` · 규칙: ${RULE_NAME[rule]}`} · 날씨: ${VAR_NAME[vr]}${sz > 1 || duel ? ` · 나는 <span style="color:${TEAM_COL[myTeam % 4]}">팀 ${myTeam + 1}</span>` : ""}</div>
      <ul>${list.map((p, i) => `<li>${tm(i)}${esc(p.name)}${p.id === hostId ? "<i>방장</i>" : ""}${p.id === myId ? "<i>나</i>" : ""}${i >= cap ? '<i class="pvx">정원 초과 · 다음 판 대기</i>' : ""}${pvBad(p.id) ? '<i class="pvx">새로고침 필요 · 이번 판은 봇이 대신</i>' : ""}</li>`).join("")}${bots > 0 ? `<li class="bot">${sz > 1 || duel ? "남은 자리" : ""} 봇 ${bots}명${sz > 1 || duel ? " (팀 빈자리를 채움)" : ""}</li>` : ""}</ul>
      <div class="row">${isHost ? '<button class="go" id="lb-start">시작</button>' : `<div class="hint">${lbWait ? "방장이 앞 판 결과를 보고 있어요 · '한 판 더'를 누르면 같이 시작해요" : "방장이 시작하면 바로 시작합니다"}</div>`}<button class="ghost" id="lb-leave">나가기</button></div>`);
    if (isHost) {
      $("lb-start").onclick = hostStart;
      $("lb-mode").querySelectorAll("button").forEach(b => b.onclick = () => { mode = b.dataset.m; try { localStorage.setItem("isleMode", mode); } catch (e) {} sendLobby(); lobbyView(); });
      if ($("lb-dmap")) $("lb-dmap").onclick = () => { if (mode === "tide4") { tmap = TMAPS[(TMAPS.indexOf(tmap) + 1) % TMAPS.length]; try { localStorage.setItem("isleTideMap", tmap); } catch (e) {} sendLobby(); lobbyView(); return; } dmap = DMAPS[(DMAPS.indexOf(dmap) + 1) % DMAPS.length]; try { localStorage.setItem("isleDuelMap", dmap); } catch (e) {} sendLobby(); lobbyView(); };
      if ($("lb-map")) $("lb-map").onclick = () => { mp = MAPS[(MAPS.indexOf(mp) + 1) % MAPS.length]; try { localStorage.setItem("isleMap", mp); } catch (e) {} sendLobby(); lobbyView(); };
      if ($("lb-rule")) $("lb-rule").onclick = () => { rule = RULES[(RULES.indexOf(rule) + 1) % RULES.length]; try { localStorage.setItem("isleRule", rule); } catch (e) {} sendLobby(); lobbyView(); };
      $("lb-var").onclick = () => { vr = VARS[(VARS.indexOf(vr) + 1) % VARS.length]; try { localStorage.setItem("isleVar", vr); } catch (e) {} sendLobby(); lobbyView(); };
    }
    for (const k of ["p", "s"]) { const b = $("lb-l" + k); if (b) b.onclick = () => { const c = core(), P = window.ISLE_PROG; if (c && P && P.openEquip) P.openEquip("wpn", c.loadCode().split(".")[k === "s" ? 1 : 0]); }; }   // 첫 화면과 같은 무기 창
    $("lb-link").onclick = shareLink;
    $("lb-leave").onclick = () => { const sv = serverOf(code); leaveRoom(); if (sv) { view = sv; drawServer(sv); refresh(); startPoll(); } else hideLobby(); };
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ───────── 연결 ─────────
  let quickIn = 0;   // 12/21 QA: 빠른 입장으로 들어온 방(서버 번호) — 들어가 보니 결투 방 정원이 찼으면 새 방으로
  function connect(c, make, quickSv) {
    leaveRoom(); stopPoll(); view = null; nick = getNick(); code = c; closedByMe = false; quickIn = quickSv || 0;
    show(`<div class="hint">${make ? "방을 만드는 중…" : "들어가는 중…"}</div><div class="code">${c}</div>`);
    try { ws = new WebSocket(wsUrl(c)); } catch (e) { msg("연결할 수 없어요"); return; }
    const me = ws;
    ws.onmessage = ev => { if (me === ws) onMsg(ev.data); };
    ws.onerror = () => { if (me === ws && !myId && !quickSv) msg(FAIL); };
    ws.onclose = () => {
      if (me !== ws) return; ws = null; if (closedByMe) return;
      if (NET.active) endByLeave("연결이 끊겼어요"); else if (myId) { msg("연결이 끊겼어요"); }
      else if (quickSv) { quickSv = 0; connect(newCode(code[0] | 0), true); return; }   // 빠른 입장한 방이 그새 찼거나 시작함 → 새 방 한 번
      else failView();
      myId = null;
    };
  }
  const FAIL = "방에 들어갈 수 없어요(방이나 서버가 꽉 찼거나, 이미 시작했거나, 서버가 꺼져 있음)";
  function failView() {   // 못 들어감 → 서버 방이면 그 서버 방 목록으로 돌아가는 단추
    const sv = serverOf(code);
    show(`<div class="hint" style="font-size:16px;opacity:1">${FAIL}</div><div class="row wrap">${sv ? '<button class="go" id="lb-back">서버 ' + sv + ' 방 목록</button>' : ""}<button class="ghost" id="lb-x">닫기</button></div>`);
    if (sv) $("lb-back").onclick = () => { view = sv; drawServer(sv); refresh(); startPoll(); };
    $("lb-x").onclick = hideLobby;
  }
  function leaveRoom() { closedByMe = true; if (ws) { try { ws.close(); } catch (e) {} } ws = null; myId = null; peers = []; NET.active = false; NET.role = null; guests.clear(); }
  const nm = s => String(s == null ? "" : s).replace(/[<>&"'`]/g, "").slice(0, 16) || "모험가";
  function onMsg(data) {
    let o; try { o = JSON.parse(data); } catch (e) { return; }
    if ((o.k === "s" || o.k === "e" || o.k === "m") && o.f !== simHost) return;   // 판의 상태는 지금 판을 계산하는 사람 것만
    if (o.k === "s" || o.k === "e") { lastSnapAt = performance.now(); openChk(); }
    switch (o.k) {
      case "dev": if (typeof o.s === "number") devMap[o.f] = o.s; touchMap[o.f] = o.t ? 1 : 0; { const had = pvMap[o.f]; pvMap[o.f] = +o.pv || 0; if (had !== pvMap[o.f] && !NET.active && myId && lbShown()) lobbyView(lbOrder); } break;
      case "nostart": if (NET.active && H.some(h => h[0] === o.f)) refused(o.f); break;   // 손님이 판 번호가 달라 시작을 거절 → 그 자리는 봇
      case "bk": if (NET.role === "guest" && o.f === simHost) bkRecv(o); break;
      case "hm": if (NET.role === "guest" && o.f === simHost && !o.ok) endByLeave("방장이 나가서 판이 끝났어요"); break;
      case "lo": if (typeof o.c === "string" && o.c.length <= 24) loMap[o.f] = o.c; break;
      case "cos": if (typeof o.c === "string" && o.c.length <= 80) { cosMap[o.f] = o.c; const c = core(); if (c && c.charWait) c.charWait([o.c], 0); } break;   // 꾸미기(겉모습만): 'suit.helmet.gun.tag.nade.char'. 새 캐릭터면 대기실에서 미리 받아 둠
      case "hello": sendCos(); myId = o.id; hostId = o.host || o.id; peers = (o.peers || []).map(p => ({ id: p.id, name: nm(p.name) })); lbOrder = null; lbWait = false; lobbyView(); break;
      case "join": sendCos(); if (!peers.find(p => p.id === o.id)) peers.push({ id: o.id, name: nm(o.name) }); hostId = o.host; if (!NET.active) { sendLobby(); lobbyView(); } else if (hostId === myId && core().st().over) { sendLobby(); waitNote(); } break;   // 판 끝난 결과 화면에서 새로 온 사람(12/15): 방식·자리 순서를 알려 주고 방장 단추에 표시
      case "lb": if (o.f === hostId && !NET.active) { if (TEAM_SZ[o.m]) mode = o.m; if (VAR_NAME[o.vr]) vr = o.vr; if (RULES.includes(o.r)) rule = o.r; if (MAPS.includes(o.mp || "")) mp = o.mp || ""; if (DMAPS.includes(o.dm)) dmap = o.dm; if (TMAPS.includes(o.tm)) tmap = o.tm; lbWait = !!o.w; if (Array.isArray(o.L)) { lobbyView(lbOrder = o.L); if (quickIn && myId) { const sv = quickIn; quickIn = 0; if (roster().findIndex(p => p.id === myId) >= capOf(mode)) { connect(newCode(sv), true); return; } } } } break;   // 12/21 QA: 빠른 입장 서버는 방 모드를 몰라 꽉 찬 결투 방(2·4명)에 넣을 수 있음 → 바로 새 방
      case "leave": {
        const wasHost = o.id === hostId; peers = peers.filter(p => p.id !== o.id); hostId = o.host;
        if (NET.active) {   // 12/16 판 중: 계산 방장이 나가면 남은 사람 중 가장 좋은 기기가 이어받음(판은 계속)
          if (o.id === simHost) simLeft(o.id);
          else if (NET.role === "host") dropGuest(o.id);
          if (wasHost && hostId === myId) { const ag = $("btn-again"); if (ag) { ag.disabled = false; ag.textContent = isDuelM(mode) ? "재대결" : "한 판 더"; } }   // 12/21 QA: 방 주인이 판 중에 나가 내가 주인 → 손님 때 눌러 꺼 둔 '다시 하기'를 다시 켬(안 켜면 아무도 새 판을 못 엶)
          waitNote(); openChk();
        } else { if (wasHost && hostId !== myId) msg("방장이 나갔어요"); if (wasHost) { lbOrder = null; lbWait = false; } sendLobby(); lobbyView(); }
        break;
      }
      case "start": if (o.f === hostId && o.H) {
        const inH = o.H.some(h => h[0] === myId);
        if (!protoOK(o) || !inH) { if (inH) send({ k: "nostart", pv: PROTO }); lobbyView(lbOrder); msg(inH || pvBad(myId) ? "방장과 게임 버전이 달라요 · 이 화면을 새로고침(당겨서 다시 불러오기)해 주세요" : "이번 판에 자리가 없었어요 · 다음 판을 기다려 주세요"); break; }   // lobbyView 가 글자칸을 비우므로 먼저 그리고 글자
        begin(o.seed, o.H, o.m, o.v, o.r, o.sh, o.D, o.mp, o.T, o.dm);
      } break;
      case "i": if (NET.role === "host") onInput(o); break;
      case "s": if (NET.role === "guest") onSnap(o); break;
      case "e": if (NET.role === "guest") onEvents(o.E || []); break;
      case "m": if (NET.role === "guest") onMine(o); break;
    }
  }
  function hostStart() {
    if (hostId !== myId) return;
    H = roster().filter(p => !pvBad(p.id)).slice(0, capOf(mode)).map(p => [p.id, p.name]);   // 판 번호가 다른 사람·정원 초과 빼고 봇으로
    seed = (Math.random() * 1e9) >>> 0;
    const v = vr === "rnd" ? VARS[1 + Math.floor(Math.random() * (VARS.length - 1))] : vr;
    // 12/16 계산 방장 = 방에서 가장 좋은 기기(같으면 방장). 점수를 못 받은 사람(예전 판)이 있으면 방장이 그대로
    devMap[myId] = devScore();
    // 계산 방장 후보는 나와 판 번호가 똑같은 사람만(예전 판·모르는 사람은 후보 아님)
    const D = H.map(h => devMap[h[0]]), sh = D.some(x => x == null) ? myId : H.reduce((b, h, i) => D[i] > devMap[b] && pvOf(h[0]) === PROTO ? h[0] : b, myId);
    touchMap[myId] = MY_TOUCH; const T = H.map(h => touchMap[h[0]] ? 1 : 0);
    const useDm = mode === "tide4" ? (tmap === "rnd" ? TMAPS[Math.floor(Math.random() * 3)] : tmap) : isDuelM(mode) ? (dmap === "rnd" ? ["square", "roof", "bath"][Math.floor(Math.random() * 3)] : dmap) : "square";
    const useMp = isDuelM(mode) ? (useDm === "square" ? "town" : useDm) : mp, useR = isDuelM(mode) ? "" : rule;
    openSent = false; send({ k: "start", seed, H, m: mode, v, r: useR, sh, D, mp: useMp, dm: useDm, pv: PROTO, T });
    begin(seed, H, mode, v, useR, sh, D, useMp, T, useDm);
  }
  // 12/19 10차 뒤: 소금장터·결투장 그림 파일은 늦게 받으므로, 같이 하기 판도 먼저 받은 뒤 시작(안 받으면 섬으로 잘못 그려짐)
  function begin(...a) { const c = core(), w = ws; if (c && c.prepMap) Promise.all([c.prepMap(a[2], a[7] || "", a[9] || "square"), c.charWait ? c.charWait(Object.values(cosMap), 1500) : 0]).then(() => { if (ws === w && w) begin0(...a); }); else begin0(...a); }   // 12/21 QA: 받는 사이 방을 나갔으면 시작하지 않음
  function begin0(sd, list, m, v, r, sh, D, p, T, dm) {
    rule = RULES.includes(r) ? r : "";
    mp = MAPS.includes(p || "") ? p || "" : "";
    const useDm = (m === "tide4" ? TMAPS : DMAPS).includes(dm) && dm !== "rnd" ? dm : m === "tide4" ? "dune" : "square";
    mode = TEAM_SZ[m] ? m : "ffa";
    const c = core(); if (!c || !c.ready()) return;
    H = list.map(h => [h[0], nm(h[1])]); seed = sd;
    const me = Math.max(0, H.findIndex(h => h[0] === myId));
    simHost = sh && H.some(h => h[0] === sh) ? sh : hostId; devD = {}; H.forEach((h, i) => { devD[h[0]] = D && +D[i] || 0; });
    bkQ = []; bkT = bkGap = 0; bkIn = null; bkLast = null; openSent = false; noStart.clear();
    NET.role = simHost === myId ? "host" : "guest"; NET.active = true;
    guests.clear(); H.forEach((h, i) => { if (h[0] !== simHost) guests.set(h[0], { idx: i, inp: null, q: -1, one: {}, mk: null, mT: 0, shots: 0 }); });
    lastSnapAt = 0; hostQuiet = false; evQ = []; hist = []; doorQ = []; corr = { x: 0, z: 0 }; srvMe = null; ackQ = -1; pend = null; acc = 0; inSeq = 0; sendT = snapT = 0; snapOff = null; snapB = []; viewT = 0;
    hideLobby();
    const again = $("btn-again"); if (again) { again.disabled = false; again.textContent = isDuelM(mode) ? (hostId === myId ? "재대결" : "방장 재대결 대기") : (hostId === myId ? "한 판 더" : "다시 하기"); }
    c.newMatch(sd, { humans: H.map(h => h[1]), me, mode, rule, map: mp, dmap: useDm, cos: H.map(h => cosMap[h[0]] || ""), loadout: H.map(h => h[0] === myId ? c.loadCode() : loMap[h[0]] || ""), touch: Array.isArray(T) ? T.map(x => x ? 1 : 0) : H.map(() => 0), v: VAR_NAME[v] && v !== "rnd" ? v : "day" });
    if (NET.role === "guest") { const st = c.st(); st.guest = true; st.fighters.forEach(f => { f._buf = []; }); }
    c.startPlay();
    const sz = TEAM_SZ[mode], duel = isDuelM(mode), cap = capOf(mode);
    c.banner((sz > 1 || duel ? `같이 하기 · ${MODE_NAME[mode]}` : "같이 하기") + (duel ? ` · ${mode === "tide4" ? TMAP_NAME[useDm] : DMAP_NAME[useDm]}` : (mp ? ` · ${MAP_NAME[mp]}` : "")) + (!duel && rule ? ` · ${RULE_NAME[rule]}` : ""), `방 ${code} · 사람 ${H.length}명 + 봇 ${Math.max(0, cap - H.length)}` + (sz > 1 || duel ? ` · 나는 팀 ${Math.floor(me / sz) + 1}` : ""), 4);
  }
  function endByLeave(t) {
    NET.active = false; NET.role = null;
    const c = core(); c && c.toStart();
    show(`<div class="hint" style="font-size:17px;opacity:1">${esc(t)}</div><div class="row"><button class="go" id="lb-ok">처음으로</button></div>`);
    $("lb-ok").onclick = () => { leaveRoom(); $("lobby").classList.add("hidden"); };
  }

  // ───────── 방장 넘기기(12/16 BK '방장이 나가면 튕기는 시스템이지?' → '방장 넘기기로 해줘') ─────────
  // 계산 방장(simHost)은 방 주인(hostId, 로비·시작·한 판 더)과 따로: 시작할 때 가장 좋은 기기. 판 중 계산 방장이 나가면
  // 남은 사람 중 기기 점수가 가장 높은 사람(같으면 id 순, 모두 같은 규칙)이 마지막 백업 + 손님으로 받던 최신 상태로 이어서 계산.
  // 백업: 계산 방장 → 다음 차례 한 사람에게만 2초마다, 한 통 6천 자 안으로 나눠 1/13초에 한 통씩(판 막바지도 ≈7천 자/초 아래).
  let simHost = null, devD = {}, bkQ = [], bkT = 0, bkGap = 0, bkN = 0, bkIn = null, bkLast = null, lastSnapAt = 0, hostQuiet = false, quietAt = 0, guestAt = 0;
  const noStart = new Set();   // 이번 판 시작을 거절한 사람
  const devMap = {};   // 사람 id → 기기 점수(로비에서 받음). devD = 시작 때 굳힌 점수(모두 같은 값으로 차례를 셈)
  const BK_EVERY = 2, BK_FIT = 5400;   // 판 막바지 백업 ≈13.5천 자 → ≈6.8천 자/초
  NET.simHost = () => simHost;
  // 기기 점수: 30fps 고정 기기 = 1(가장 약함). 나머지는 코어·메모리·PC 여부·화질 단계·지금 fps. 시험: ?devscore=N
  function devScore() {
    if (QS.has("devscore")) return Math.max(0, +QS.get("devscore") || 0);
    const d = core() && core().dev ? core().dev() : {};
    if (d.cap) return 1;
    const cores = Math.min(16, navigator.hardwareConcurrency || 4), mem = Math.min(8, navigator.deviceMemory || (d.mobile ? 4 : 8));
    let s = cores * 3 + mem * 3 + (d.mobile ? 0 : 30) + (4 - (d.lv | 0)) * 4 - (d.light ? 8 : 0);
    if (d.fps > 0) s += Math.min(60, d.fps) / 4;
    return Math.max(2, Math.round(s));
  }
  // 이어받을 차례: 판 명단(H) 중 아직 방에 있는 사람, 점수 높은 순 → id 순
  function order(excl) {
    const here = new Set([myId, ...peers.map(p => p.id)]);
    return H.map(h => h[0]).filter(id => id !== excl && here.has(id) && !noStart.has(id)).sort((a, b) => (devD[b] || 0) - (devD[a] || 0) || (a < b ? -1 : a > b ? 1 : 0));
  }
  function openChk() {   // 판 끝 → 방 주인만 방을 다시 '대기'로(서버가 방 주인 것만 받음)
    const st = core() && core().st();
    if (NET.active && hostId === myId && st && st.over && !openSent) { openSent = true; send({ k: "open" }); waitNote(); }   // 단추 글자도 '아직 싸우는 사람…'에서 되돌림
  }
  // 백업 꾸리기: 같은 꼴 물체(사람·차·물건)는 키 목록을 한 번만. 물체 = [꼴 번호+1, 값…], 배열 = [0, 값…]
  function pack(d) {
    const sch = [], ix = new Map();
    const pk = v => {
      if (v === null || typeof v !== "object") return v;
      if (Array.isArray(v)) return [0, ...v.map(pk)];
      const ks = Object.keys(v), key = ks.join(","); let n = ix.get(key);
      if (n == null) { n = sch.length; sch.push(ks); ix.set(key, n); }
      return [n + 1, ...ks.map(k => pk(v[k]))];
    };
    const U = [pk(d.S), pk(d.T), ...d.F.map(pk), ...d.V.map(pk), ...d.X.map(pk)];
    return [{ v: d.v, sch, nF: d.F.length, nV: d.V.length }, ...U];
  }
  function unpack(U) {
    const h = U[0], sch = h.sch;
    const up = v => { if (!Array.isArray(v)) return v; if (v[0] === 0) return v.slice(1).map(up); const ks = sch[v[0] - 1], o = {}; ks.forEach((k, i) => { o[k] = up(v[i + 1]); }); return o; };
    const a = U.slice(1).map(up), F = a.slice(2, 2 + h.nF), V = a.slice(2 + h.nF, 2 + h.nF + h.nV), X = a.slice(2 + h.nF + h.nV);
    return { v: h.v, S: a[0], T: a[1], F, V, X };
  }
  function bkTick(dt, st) {   // 계산 방장: 다음 차례에게 백업
    if (st.over) return;
    bkT += dt; bkGap += dt;
    if (bkQ.length) { if (bkGap >= 1 / 13) { bkGap = 0; send(bkQ.shift()); } return; }
    if (bkT < BK_EVERY) return;
    bkT = 0; const to = order(myId)[0]; if (!to) return;
    const U = pack(SIM().snapshotFull(st)), parts = []; let cur = [], len = 0; bkN++;
    for (const u of U) { const n = J(u).length + 1; if (n > BK_FIT) return; if (len + n > BK_FIT) { parts.push(cur); cur = []; len = 0; } cur.push(u); len += n; }
    if (cur.length) parts.push(cur);
    bkQ = parts.map((d, i) => J({ k: "bk", to, n: bkN, i, c: parts.length, d }));
    NET.bkStat = { n: bkN, parts: bkQ.length, max: Math.max(...bkQ.map(x => x.length)), sum: bkQ.reduce((a, x) => a + x.length, 0) };   // 시험용
    bkGap = 0; send(bkQ.shift());
  }
  function bkRecv(o) {   // 다음 차례: 조각을 모아 다 모이면 마지막 백업으로
    if (!Array.isArray(o.d) || !(o.c > 0) || o.i >= o.c) return;
    if (!bkIn || bkIn.n !== o.n) bkIn = { n: o.n, c: o.c, p: [], got: 0 };
    if (!bkIn.p[o.i]) { bkIn.p[o.i] = o.d; bkIn.got++; }
    if (bkIn.got === bkIn.c) { bkLast = { U: [].concat(...bkIn.p), at: performance.now() }; bkIn = null; NET.bkAt = bkLast.at; }
  }
  const nameOf = id => { const h = H.find(x => x[0] === id); return h ? h[1] : ""; };
  function simLeft(id) {   // 판 중 계산 방장이 나감
    const c = core(), st = c.st();
    const nx = order(id)[0]; simHost = nx || null;
    if (!nx) return;
    if (st.over) { if (nx === myId) NET.role = "host"; return; }   // 결과 화면: 그대로(다음 판은 방 주인이 엶)
    if (nx === myId) takeOver(id);
    else {   // 손님: 새 방장에게 입력, 보간·맞추기를 새로
      st.fighters.forEach(f => { f._buf = []; }); (st.vehicles || []).forEach(v => { v._buf = []; });
      snapOff = null; snapB = []; viewT = 0; hist = []; corr = { x: 0, z: 0 }; srvMe = null; srvVeh = null; vcorr = null; pendSnap = false; bkLast = null; bkIn = null;
      const at = performance.now();
      c.banner(`방장이 나가서 ${nameOf(nx)}님이 이어받았어요`, "잠깐 멈칫할 수 있어요", 3);
      setTimeout(() => { if (NET.active && NET.role === "guest" && simHost === nx && lastSnapAt < at && !c.st().over) endByLeave("방장이 나가서 판이 끝났어요"); }, 6000);   // 6초 안에 새 방장 소식이 없으면 끝
    }
  }
  function takeOver(gone) {   // 내가 이어받음: 마지막 백업을 되살리고 손님으로 받던 최신 자리·체력·물건을 덮음
    const c = core(), st = c.st(), S = SIM(), me = c.me();
    let d = null; try { d = bkLast && unpack(bkLast.U); } catch (e) { d = null; }
    // 손님으로 본 최신 상태(백업보다 ≤2초 새것)
    const L = st.fighters.map((f, i) => { const b = i !== me && f._buf && f._buf.length ? f._buf[f._buf.length - 1] : f; return { x: b.x, y: b.y, z: b.z, yaw: b.yaw, pitch: b.pitch, hp: f.hp, armor: f.armor, alive: f.alive, downed: f.downed, kills: f.kills | 0, placement: f.placement, deathT: f.deathT, veh: f.veh }; });
    const mv = me != null && st.fighters[me].veh >= 0 && st.fighters[me].seat === 0 && st.fighters[me].alive ? st.vehicles.findIndex(v => v.id === st.fighters[me].veh) : -1;   // 내가 몰던 차는 내 화면의 자리가 가장 새것(백업 자리로 뒤로 튀지 않게)
    const LV = (st.vehicles || []).map((v, i) => i === mv ? { x: v.x, y: v.y, z: v.z, yaw: v.yaw, v: v.v } : v._buf && v._buf.length ? v._buf[v._buf.length - 1] : null);
    const LP = st.pickups.slice(), LG = new Set(st.grenades.map(g => g.id)), lt = st.time, ltn = st.teamsLeft, ltp = Object.assign({}, st.teamPlace), lz = Object.assign({}, st.zone);
    if (!d || !S.restoreFull(st, d)) { send({ k: "hm", ok: 0 }); endByLeave("방장이 나가서 판이 끝났어요"); return; }
    st.guest = false; st.events.length = 0;
    st.fighters.forEach((f, i) => {
      const l = L[i]; delete f._buf;
      if (!f.alive || !l) return;
      if (!l.alive) {   // 백업 뒤에 쓰러져 죽음 → 죽은 채로
        if (f.veh >= 0) S.exitVehicle(st, f, true);
        f.alive = false; f.downed = false; f.hp = 0; f.deathT = l.deathT || st.time; if (l.placement) f.placement = l.placement; return;
      }
      if (f.veh < 0 && l.veh < 0) { f.x = l.x; f.y = l.y; f.z = l.z; if (i !== me) { f.yaw = l.yaw; f.pitch = l.pitch; } }
      if (l.downed && !f.downed) { f.downed = true; f.reviveT = 0; f.revBy = -1; f.downT = st.time; f.downBy = null; f.reloadT = 0; f.healT = 0; }
      else if (!l.downed && f.downed) { f.downed = false; f.reviveT = 0; f.revBy = -1; }
      f.hp = l.hp; f.armor = l.armor; f.kills = Math.max(f.kills | 0, l.kills);
    });
    (st.vehicles || []).forEach((v, i) => { const b = LV[i]; delete v._buf; if (b && v.alive) { v.x = b.x; v.z = b.z; v.y = b.y; v.yaw = b.yaw; v.v = b.v; if (v.seats.some(id => id >= 0)) S.placeOccupants(st, v); } });
    for (let i = st.grenades.length - 1; i >= 0; i--) if (!LG.has(st.grenades[i].id)) st.grenades.splice(i, 1);   // 그새 터진 콩알탄은 다시 안 터지게
    // 물건: 그새 주운 것·새로 떨어진 것(사건으로 받아 둠)을 합침
    const P = new Map(st.pickups.map(p => [p.id, p]));
    for (const p of LP) { const q = P.get(p.id); if (q) { if (p.taken) q.taken = true; } else if (!p.taken) { st.pickups.push(p); st.nextPickupId = Math.max(st.nextPickupId, p.id + 1); } }
    if (st.zone && lz.phase === st.zone.phase && lz.stage === st.zone.stage) Object.assign(st.zone, { t: lz.t, x: lz.x, z: lz.z, r: lz.r });
    st.time = Math.max(st.time, lt);
    st.aliveCount = st.fighters.filter(f => f.alive).length;
    if (st.teamMode) { if (ltn != null) st.teamsLeft = Math.min(st.teamsLeft, ltn); Object.assign(st.teamPlace, ltp); } else st.teamsLeft = st.aliveCount;
    // 나간 방장(그리고 백업 뒤에 나간 손님) 자리는 봇이 이어받음(8명 그대로)
    NET.role = "host"; guests.clear();
    const here = order(myId);
    H.forEach((h, i) => {
      const f = st.fighters[i]; if (h[0] === myId || !f) return;
      if (here.includes(h[0])) guests.set(h[0], { idx: i, inp: null, q: -1, one: {}, mk: null, mT: 0, shots: 0 });
      else if ((f.alive || st.duel) && !f.isBot) { f.isBot = true; f.ai = S._newAI(st.R); }
    });
    evQ = []; snapT = 1; bkQ = []; bkT = 0; acc = 0; hist = []; corr = { x: 0, z: 0 }; srvMe = null; srvVeh = null; vcorr = null; pendSnap = false;
    if (c.syncPickups) c.syncPickups();
    send({ k: "hm", ok: 1, t: st.time });
    NET.tookOver = { at: performance.now(), bkAge: Math.round(performance.now() - bkLast.at) };   // 시험용
    c.banner("방장이 나가서 내가 이어받았어요", "판은 그대로 계속돼요", 3);
  }

  // ───────── 방장 ─────────
  const INP_OLD = 600;   // ms: 손님 입력이 이만큼 안 오면 누르던 것을 놓은 것으로 봄(보통 50ms 마다 옴)
  function onInput(o) {
    const g = guests.get(o.f); if (!g || !Array.isArray(o.a)) return;
    const b = o.b | 0;
    g.at = performance.now();
    g.inp = { mx: +o.a[0] || 0, mz: +o.a[1] || 0, yaw: angIn(o.a[2]), pitch: angIn(o.a[3]), fire: !!(b & 1), ads: !!(b & 2), sprint: !!(b & 4), crouch: !!(b & 8), revive: !!(b & 512), walk: !!(b & 2048), lean: (b & 4096 ? 1 : 0) - (b & 8192 ? 1 : 0), hand: !!(b & 16384) };
    if (b & 16) g.one.jump = true; if (b & 32) g.one.use = true; if (b & 64) g.one.reload = true; if (b & 128) g.one.heal = true; if (b & 256) { g.one.throw = true; g.one.cook = Math.max(0, Math.min(2, +o.ck || 0)); } if (b & 1024) g.one.smoke = true; if (b & 32768) g.one.flash = true;
    if (b & 1) g.one.fire = true; if (b & 65536) { g.one.undraw = true; g.one.fire = false; }   // 한 장보다 짧은 누름이 뗌에 덮여 사라지지 않게 · 활 물림
    if (o.sl === 0 || o.sl === 1 || o.sl === 2) g.one.slot = o.sl;
    g.q = o.q | 0;
    g.vt = typeof o.v === "number" && isFinite(o.v) && o.v > 0 ? o.v : undefined;   // 이 손님 화면에 지금 그려진 다른 사람들의 방장 시각(초) → 쏜 사람 화면 기준 판정(island-sim lagBack)
  }
  function hostInputs() {
    const st = core().st();
    st._lagOn = guests.size > 0;   // 손님이 있을 때만 자리 기록(되감기 판정용)
    for (const g of guests.values()) {
      const f = st.fighters[g.idx]; if (!f || f.isBot || !f.alive) continue;
      const i = f.input, I = g.inp;
      f._vt = I ? g.vt : undefined;
      if (!I) { i.mx = i.mz = 0; i.fire = false; i.revive = false; continue; }
      i.mx = Math.max(-1, Math.min(1, I.mx)); i.mz = Math.max(-1, Math.min(1, I.mz)); i.yaw = I.yaw; i.pitch = I.pitch;
      i.fire = I.fire || !!g.one.fire; i.undraw = !!g.one.undraw; i.ads = I.ads; i.sprint = I.sprint; i.crouch = I.crouch; i.revive = I.revive; i.walk = !!I.walk; i.lean = I.lean || 0; i.hand = !!I.hand;   // 12/22 운전 중 '멈춤' 누르고 있기(전엔 한 번 눌림으로만 가서 친구 화면에선 1/3만 걸렸음) · 12/18 손님 기울이기도 방장에 전달
      if (performance.now() - g.at > INP_OLD) { i.mx = i.mz = 0; i.fire = i.sprint = i.revive = false; i.lean = 0; i.undraw = true; }   // 소식이 끊긴 손님은 제자리에 섬(보던 쪽은 그대로)
      i.jump = !!g.one.jump; i.use = !!g.one.use; i.enter = i.use;   // 같은 E: 줍기 아니면 차 타기·내리기
      i.reload = !!g.one.reload; i.heal = !!g.one.heal; i.throw = !!g.one.throw; i.cook = g.one.cook || 0; i.smoke = !!g.one.smoke; i.flash = !!g.one.flash; i.slot = g.one.slot != null ? g.one.slot : -1;   // (12/13 탈것 때 위 주석 뒤로 밀려 손님 장전·붕대·콩알탄·무기 바꾸기가 안 먹던 것 고침)
      g.one = {};
    }
  }
  function refused(id) {   // 시작을 거절한 사람(판 번호 다름): 손님이면 봇으로, 혹시 계산 방장이면 다음 차례가 이어받음
    noStart.add(id);
    if (id === simHost) simLeft(id); else if (NET.role === "host") dropGuest(id);
  }
  function dropGuest(id) {   // 판 중에 나간 손님 → 그 자리는 봇이 이어받음
    const g = guests.get(id); if (!g) return; guests.delete(id);
    const st = core().st(), f = st.fighters[g.idx];
    if (f) f._vt = undefined;   // 봇이 이어받으면 되감기 없음
    if (f && (f.alive || st.duel)) { f.isBot = true; f.ai = SIM()._newAI(st.R); }   // 라운드제: 쓰러진 뒤 나가도 다음 라운드부터 봇이 이어받음
  }
  function hostAfter(dt) {
    const st = core().st();
    for (const e of st.events) evQ.push(e);
    if (st.over) openChk();   // 판 끝 → 방 목록에 다시 '대기'(새 사람 들어올 수 있음)
    pingT += dt; if (pingT > 5) { pingT = 0; send({ k: "ping", t: Date.now() }); }
    bkTick(dt, st);
    snapT += dt; if (snapT < 1 / 13) return; snapT = 0;
    // 사건: 상태 통(s)에 E 로 실어 보냄. 내 쏨(shot)은 손님이 탄창을 직접 1 줄이므로 m 을 다시 보낼 까닭이 아님
    const ev = [];
    for (const e of evQ) {
      if (e.type === "noise" || e.type === "doorShut") continue;   // 문 닫히는 소리는 받는 쪽 문이 스스로 냄
      const s = J(e); if (s.length > 5600) continue;
      ev.push(s);
      if (e.type === "shot") for (const g of guests.values()) if (g.idx === e.f) g.shots++;
    }
    evQ = [];
    const F = st.fighters.map(f => {
      const sl = f.slots[f.cur];
      const a = [f.x, f.y, f.z, f.yaw, f.pitch, (f.alive ? 1 : 0) | (f.crouch ? 2 : 0) | (f.ads ? 4 : 0) | (f.sprint ? 8 : 0) | (f.onGround ? 16 : 0) | (f.fallT > 0 ? 32 : 0) | (f.healT > 0 ? 64 : 0) | (f.reloadT > 0 ? 128 : 0) | (f.downed ? 256 : 0) | (f.quiet ? 512 : 0) | (f.slowT > 0 ? 1024 : 0) | (f.revivedOnce ? 2048 : 0) | ((f.lean || 0) < -0.25 ? 4096 : 0) | ((f.lean || 0) > 0.25 ? 8192 : 0) | ((f.wind || 0) > 0.3 ? 16384 : 0), Math.round(f.hp), Math.round(f.armor), sl ? GUNS.indexOf(sl.w) : -1, sl ? sl.tier || 0 : 0, f.moveSpd];
      if (st.teamMode) a.push(f.team, f.downed ? Math.round(f.reviveT * 10) / 10 : 0, f.downed ? f.revBy : -1, Math.round(f.dmgDone));   // 팀·살리기 진행·준 피해(결과 화면 동료 칸)   // 팀·살리기 진행(손님 화면 막대)
      return a;
    });
    const z = st.zone;
    const snap = { k: "s", t: st.time, n: st.aliveCount, tn: st.teamsLeft, F, Z: [z.x, z.z, z.r, z.tx, z.tz, z.tr, z.stage === "shrink" ? 1 : 0, z.t, z.phase, z.fx, z.fz, z.fr, z.dps], G: st.grenades.slice(0, 40).map(g => g.kind === "smoke" || g.kind === "flash" ? [g.id, g.x, g.y, g.z, g.kind === "smoke" ? 1 : 2, g.by] : [g.id, g.x, g.y, g.z, 0, g.by]) };
    if (st.duel) { const d = st.duel; snap.D = [d.round, d.stage === "prep" ? 0 : d.stage === "fight" ? 1 : 2, Math.round(d.t * 10) / 10, Math.round(d.rt * 10) / 10, d.score[0], d.score[1], d.side]; }
    // 12/16 연막탄 구름: [id, x, z, 나이](소수 한 자리) — 16개라도 ≈0.4천 자
    if (st.smokes && st.smokes.length) snap.SM = st.smokes.map(c => [c.id, Math.round(c.x * 10) / 10, Math.round(c.z * 10) / 10, Math.round((st.time - c.t0) * 10) / 10]);
    // 탈것(12/13): [x·10, z·10, y·10, 방향·100, 속도·10, 체력, 꺾음·10, 자리(9진수: 사람 번호+1)] — 14대 ≈ 0.5천 자
    if (st.vehicles && st.vehicles.length) snap.V = st.vehicles.map(v => [Math.round(v.x * 10), Math.round(v.z * 10), Math.round(v.y * 10), Math.round(v.yaw * 100), Math.round(v.v * 10), Math.max(0, Math.round(v.hp)), Math.round(v.steer * 10), v.seats.reduce((a, id, k) => a + (id + 1) * Math.pow(9, k), 0)]);
    // 손님별 '방장이 마지막으로 쓴 입력 번호'(자리 번호 순, 방장 자리는 -1) → 손님이 미리 움직인 자리를 맞춤(예전 m.q)
    // 문(12/28): 1초에 한 번 열리거나 부서진 문만 [번호, 각·100 | 9] → 사건을 놓쳤거나 손님이 먼저 연 문이 방장과 다르면 맞춤
    if (st.world.doors && (doorSn = (doorSn + 1) % 13) === 0) snap.O = st.world.doors.filter(d => !d.off && (d.br || d.t)).map(d => [d.i, d.br ? 9 : Math.round(d.t * 100)]);
    snap.A = H.map(() => -1); for (const g of guests.values()) snap.A[g.idx] = g.q;
    let ss = J(snap); if (ss.length > MSG_FIT) { snap.G = []; ss = J(snap); }   // 8명 꽉 차도 ≈0.9천 자. 혹시 넘치면 수류탄 자리만 뺌
    if (ev.length) {
      const es = ',"E":[' + ev.join(",") + "]}";
      if (ss.length - 1 + es.length <= MSG_FIT) ss = ss.slice(0, -1) + es;
      else {   // 너무 길면 이번만 사건을 먼저 따로(6000자 안으로 나눠) 보냄. 연결이 순서대로 다 가므로 빠짐·뒤바뀜 없음
        let buf = [], len = 20;
        for (const e of ev) { if (len + e.length > 5600) { send('{"k":"e","E":[' + buf.join(",") + "]}"); buf = []; len = 20; } buf.push(e); len += e.length + 1; }
        if (buf.length) send('{"k":"e","E":[' + buf.join(",") + "]}");
      }
    }
    send(ss);
    for (const [id, g] of guests) {
      const f = st.fighters[g.idx]; if (!f) continue;
      g.mT += 1 / 13;
      // 바뀌었는지 볼 내용: 시계(장전·붕대·쏘기 간격)는 켜짐/꺼짐만, 탄창은 '보낸 뒤 쏜 발 수'를 더해(손님이 직접 줄임), 준 피해는 2초마다로 충분
      const mag = f.slots.reduce((n, sl) => n + (sl ? sl.mag : 0), 0) + g.shots;
      const mk = J([f.slots.map(sl => sl && [sl.w, sl.tier]), mag, f.cur, f.ammo, f.frags, f.smokes, f.flashes, f.healUsed ? -1 : f.bandages, f.reloadT > 0, f.healT > 0, f.fallT > 0, f.kills, f.placement, f.killedBy, f.killInfo || null]);
      if (mk === g.mk && g.mT < M_SYNC) continue;
      g.mk = mk; g.mT = 0; g.shots = 0;
      send({ k: "m", to: id, d: [f.slots, f.cur, f.ammo, f.frags, f.healUsed ? -1 : f.bandages, f.reloadT, f.healT, f.fallT, f.kills, f.dmgDone, f.placement, f.killedBy, f.killInfo || null, f.fireCd, f.smokes, f.shotsFired || 0, f.shotsHit || 0, f.flashes || 0] });
    }
  }

  // ───────── 손님 ─────────
  function onEvents(E) {
    const c = core(), st = c.st(), me = c.me();
    for (const e of E) {
      if ((e.type === "jump" || e.type === "land" || e.type === "landed" || e.type === "hop") && e.f === me) continue;   // 내 몸은 여기서 직접 움직임
      if (e.type === "door") {   // 문: 내가 밀거나 연 문은 내 쪽에서 이미 움직였음. 남이 연 문은 그 사람이 보이는 때(약 0.17초 뒤)에 맞춰 엶
        const D = st.world.doors && st.world.doors[e.i]; if (!D || D.br) continue;
        if (e.f === me) { if (Math.abs(D.t - e.t) < 0.05) continue; D.t = e.t; D.k = e.k; D.lt = st.time; } else { doorQ.push({ e, ht: st.time }); continue; }
      }
      if (e.type === "doorBrk") { const D = st.world.doors && st.world.doors[e.i]; if (!D || D.br) continue; D.br = 1; SIM().doorPose(D); }
      if (e.type === "duelPrep") { SIM().resetDoors(st.world); doorQ = []; }
      if (e.type === "pickupSpawn" && e.p) { if (!st.pickups.find(p => p.id === e.p.id)) st.pickups.push(e.p); else continue; }
      if (e.type === "pickup" && e.p) { const p = st.pickups.find(q => q.id === e.p.id); if (p) { p.taken = true; e.p = p; } }
      if (e.type === "teamOut") { st.teamPlace[e.team] = e.place; st.fighters.forEach(f => { if (f.team === e.team) f.placement = e.place; }); }
      if (e.type === "end" && e.team != null) { st.winTeam = e.team; st.teamPlace[e.team] = 1; st.fighters.forEach(f => { if (f.team === e.team) f.placement = 1; }); }
      if (e.type === "revived") { const tg = st.fighters[e.f]; if (tg) { tg.downed = false; tg.reviveT = 0; tg.revivedOnce = true; } }
      if (e.type === "kill") { const f = st.fighters[e.tgt]; if (f) { f.alive = false; f.downed = false; f.deathT = st.time; if (!st.teamMode) f.placement = e.place; if (e.att >= 0) { f.killedBy = e.att; const a = st.fighters[e.att]; if (a) a.kills = (a.kills || 0) + (e.att === me ? 0 : 1); } f.killInfo = { w: e.how === "zone" ? "zone" : (e.w || null), dist: e.dist || 0, hits: e.hits || 0, heads: e.heads || 0, legs: e.legs || 0, pen: !!e.pen, ax: e.ax != null ? e.ax : null, az: e.az != null ? e.az : null }; } }
      if (e.type === "duelPrep" && st.duel) { st.duel.round = e.round; st.duel.stage = "prep"; st.duel.t = e.t || 3; st.duel.side = e.side || 0; if (e.score) st.duel.score = e.score.slice(); pendSnap = true; hist = []; corr.x = corr.z = 0; st.fighters.forEach(f => { f.alive = true; f.hp = 100; f.armor = 50; f._buf = []; f.swim = false; f.swimT = 0; }); }
      if (e.type === "duelRoundEnd" && st.duel) { st.duel.stage = "end"; st.duel.t = 2; if (e.score) st.duel.score = e.score.slice(); st.duel.rounds.push({ round: e.round, win: e.winTeam, reason: e.reason }); }
      if (e.type === "end") { st.over = true; st.winner = e.winner; if (e.score && st.duel) st.duel.score = e.score.slice(); }
      if (e.type === "hit" && e.tgt === me && !e.zone) { const mf = st.fighters[me]; if (mf && !mf.downed) mf.slowT = 0.3; }
      if (e.type === "flashPop" && e.B) for (const b of e.B) { const t = st.fighters[b[0]]; if (t) t.blindT = Math.max(t.blindT || 0, b[1]); }
      if (e.type === "swing" && e.f === me) { const f = st.fighters[me], W = SIM().WEAPONS[e.w]; if (f && W) f.fireCd = 60 / W.rpm; }
      if ((e.type === "shot" || e.type === "arrow") && e.f === me) { const f = st.fighters[me], sl = f && f.slots[f.cur], W = SIM().WEAPONS[e.w]; if (sl && sl.mag > 0) sl.mag--; if (W) f.fireCd = 60 / W.rpm; if (f) { f.rcK = Math.min(60, (f.rcK || 0) + 1); f.rcT = 0; f.bloom = Math.min(0.035, (f.bloom || 0) + (W && W.auto ? 0.0035 : 0.008)); } }   // 12/17 내 반동 무늬 칸(조준점 오름)도 바로 · 탄창은 m 을 기다리지 않고 바로(방장은 이 몫은 m 을 다시 안 보냄)
      st.events.push(e);
    }
  }
  let doorQ = [], doorSn = 0;
  function doorSync(st, O) {
    const L = st.world.doors, m = new Map(O); if (!L) return;
    for (const D of L) {
      if (D.off || st.time - (D.lt || 0) < 0.8 && st.time > (D.lt || 0) || doorQ.some(q => q.e.i === D.i)) continue;   // 방금 움직인 문은 다음 번에
      const v = m.get(D.i); if (v === 9) { if (!D.br) { D.br = 1; SIM().doorPose(D); st.events.push({ type: "doorSync", i: D.i }); } continue; }
      if (D.br) { D.br = 0; D.a = 0; SIM().doorPose(D); st.events.push({ type: "doorSync", i: D.i }); }
      const t = (v || 0) / 100; if (Math.abs(D.t - t) > 0.05) { D.t = t; D.k = 8.5; D.lt = st.time; }
    }
  }
  function onSnap(o) {
    if (o.E) onEvents(o.E);   // 사건이 먼저(예전 e 통이 s 보다 먼저 왔던 순서 그대로)
    const c = core(), st = c.st(), me = c.me(), arr = performance.now();
    // 받은 시각은 망 지연에 따라 들쭉날쭉 → 방장 계산 시각(o.t)을 내 시계로 옮겨 고르게 씀(가장 빨리 온 기준, 천천히 따라감)
    const ht = (+o.t || 0) * 1000;
    if (snapOff == null || Math.abs(arr - ht - snapOff) > 1500) snapOff = arr - ht; else snapOff = Math.min(arr - ht, snapOff + 0.6);
    const now = ht + snapOff;
    snapB.push({ t: now, ht: +o.t || 0 }); if (snapB.length > 30) snapB.shift();   // 화면에 그리는 시각 ↔ 방장 시각(쏜 사람 화면 기준 판정에 실어 보냄)
    st.time = o.t; st.aliveCount = o.n; if (o.tn != null) st.teamsLeft = o.tn;
    if (o.D && st.duel) { const D = o.D; st.duel.round = D[0]; st.duel.stage = D[1] === 0 ? "prep" : D[1] === 1 ? "fight" : "end"; st.duel.t = D[2]; st.duel.rt = D[3]; st.duel.score[0] = D[4]; st.duel.score[1] = D[5]; st.duel.side = D[6]; }
    const Z = o.Z, z = st.zone; if (Z) { z.x = Z[0]; z.z = Z[1]; z.r = Z[2]; z.tx = Z[3]; z.tz = Z[4]; z.tr = Z[5]; z.stage = Z[6] ? "shrink" : "wait"; z.t = Z[7]; z.phase = Z[8]; z.fx = Z[9]; z.fz = Z[10]; z.fr = Z[11]; z.dps = Z[12]; }
    st.grenades = (o.G || []).map(g => g[4] ? { id: g[0], x: g[1], y: g[2], z: g[3], kind: g[4] === 2 ? "flash" : "smoke", by: g[5] } : { id: g[0], x: g[1], y: g[2], z: g[3], by: g[5] });
    { const old = st.smokes || [], S = SIM();   // 연기 구름(손님 쪽 봇은 없지만 이름표 가림·그림에 씀)
      st.smokes = (o.SM || []).map(a => { const p = old.find(c => c.id === a[0] && Math.abs(c.x - a[1]) < 0.5 && Math.abs(c.z - a[2]) < 0.5); return { id: a[0], x: a[1], z: a[2], y: p ? p.y : S.groundAt(st.world, a[1], a[2], 99), t0: o.t - a[3] }; }); }
    if (Array.isArray(o.O)) doorSync(st, o.O);
    if (o.V && st.vehicles) onVeh(st, o.V, me, now);
    (o.F || []).forEach((a, i) => {
      const f = st.fighters[i]; if (!f) return;
      const fl = a[5];
      if (!(fl & 1) && f.alive) f.alive = false;
      else if ((fl & 1) && !f.alive && st.duel) f.alive = true;
      f.hp = a[6]; f.armor = a[7];
      f.downed = !!(fl & 256) && f.alive; f.revivedOnce = !!(fl & 2048); if (a.length > 11) { f.team = a[11]; f.reviveT = a[12] || 0; f.revBy = a[13] == null ? -1 : a[13]; if (i !== me && a[14] != null) f.dmgDone = a[14]; }
      if (i === me) { if (fl & 1024) f.slowT = Math.max(f.slowT || 0, 0.12); srvMe = { x: a[0], y: a[1], z: a[2] }; if (pendSnap) { pendSnap = false; f.x = a[0]; f.y = a[1]; f.z = a[2]; f.vx = f.vz = f.vy = 0; } return; }
      f.crouch = !!(fl & 2); f.ads = !!(fl & 4); f.sprint = !!(fl & 8); f.onGround = !!(fl & 16); f.fallT = fl & 32 ? 1 : 0; f.healT = fl & 64 ? 1 : 0; f.reloadT = fl & 128 ? 1 : 0; f.quiet = !!(fl & 512); f.wind = fl & 16384 ? 0.6 : 0; f.lean = (fl & 8192 ? 1 : 0) - (fl & 4096 ? 1 : 0);
      f.slots = a[8] >= 0 ? [{ w: GUNS[a[8]], tier: a[9], mag: 1 }, null] : [null, null]; f.cur = 0;
      (f._buf || (f._buf = [])).push({ t: now, x: a[0], y: a[1], z: a[2], yaw: a[3], pitch: a[4], spd: a[10] });
      if (f._buf.length > 30) f._buf.shift();
    });
    if (Array.isArray(o.A) && o.A[me] != null) reconcile(+o.A[me]);
  }
  // 탈것: 자리(누가 탔나)는 그대로, 움직임은 다른 사람처럼 170ms 늦게 보간. 내가 운전하는 차만 내 쪽에서 미리 움직임
  let srvVeh = null, pendSnap = false;
  let snapB = [], viewT = 0;   // 받은 상태들의 (내 시계, 방장 시각) · 지금 화면에 그려진 다른 사람들의 방장 시각(초)
  function onVeh(st, VV, me, now) {
    const S = SIM(), meF = st.fighters[me];
    VV.forEach((a, i) => {
      const v = st.vehicles[i]; if (!v) return;
      const hp = a[5]; if (v.alive && hp <= 0) { v.alive = false; v.deadT = st.time; } v.hp = hp;
      let code = a[7] | 0; const seats = v.seats.map(() => { const id = code % 9 - 1; code = Math.floor(code / 9); return id; });
      // 내려온 사람·탄 사람 반영
      v.seats.forEach((id, k) => { if (id >= 0 && seats[k] !== id) { const f = st.fighters[id]; if (f && f.veh === v.id) { f.veh = -1; f.seat = -1; if (id === me) { hist = []; corr.x = corr.z = 0; vcorr = null; pendSnap = true; } } } });
      seats.forEach((id, k) => { if (id >= 0) { const f = st.fighters[id]; if (f) { if (id === me && f.veh !== v.id) { hist = []; corr.x = corr.z = 0; } f.veh = v.id; f.seat = k; } } });
      v.seats = seats;
      const x = a[0] / 10, z = a[1] / 10, y = a[2] / 10, yaw = a[3] / 100, sp = a[4] / 10, steer = a[6] / 10;
      if (meF && meF.veh === v.id && meF.seat === 0) { srvVeh = { id: v.id, x, z, y, yaw, v: sp }; return; }
      (v._buf || (v._buf = [])).push({ t: now, x, z, y, yaw, v: sp, steer });
      if (v._buf.length > 30) v._buf.shift();
    });
  }
  let vcorr = null;
  function onMine(o) {
    const c = core(), f = c.player(), d = o.d; if (!d) return;
    f.slots = d[0]; f.cur = d[1]; f.ammo = d[2]; f.frags = d[3]; f.bandages = Math.max(0, d[4]); f.healUsed = d[4] < 0;   /* -1 = 이번 판 붕대 이미 씀 */ f.reloadT = d[5]; f.healT = d[6];
    if (d[7] <= 0 && f.fallT > 0 && srvMe) f.fallT = 0;   // 방장 쪽에서 이미 내려섰음
    f.kills = d[8]; f.dmgDone = d[9]; if (d[10] || !st_().teamMode) f.placement = d[10]; f.killedBy = d[11]; if (d[12]) f.killInfo = d[12]; f.fireCd = d[13]; f.smokes = d[14] | 0;
    if (d[15] != null) f.shotsFired = d[15] | 0; if (d[16] != null) f.shotsHit = d[16] | 0;
    f.flashes = d[17] | 0;
    if (o.q != null) reconcile(+o.q);   // 예전 방장(m 에 q 를 싣던 판)과도 맞춤
  }
  function reconcile(q) {
    const f = core().player();
    // 위치 맞추기: 방장이 마지막으로 받은 내 입력(q) 때 내가 있던 자리와 방장 자리의 차이만큼 천천히 옮김
    const st = st_(), myV = f.veh >= 0 && f.seat === 0 && st.vehicles ? st.vehicles[f.veh] : null;
    if (myV && srvVeh && srvVeh.id === myV.id && q >= 0) {   // 운전 중: 차 자리·방향을 방장 쪽으로 천천히(멀면 바로)
      const h = hist.find(x => x.q === q); hist = hist.filter(x => x.q >= q);
      if (h && h.vx != null) {
        const ex = srvVeh.x - h.vx, ez = srvVeh.z - h.vz, L = Math.hypot(ex, ez);
        let ey = srvVeh.yaw - h.vyaw; ey = angWrap(ey);
        if (L > 6) { myV.x = srvVeh.x; myV.z = srvVeh.z; myV.y = srvVeh.y; myV.yaw = srvVeh.yaw; myV.v = srvVeh.v; myV.lat = 0; vcorr = null; hist = []; }
        else vcorr = { x: ex, z: ez, yaw: ey };
      }
    } else if (srvMe && q >= 0 && f.veh < 0) {
      const h = hist.find(x => x.q === q); hist = hist.filter(x => x.q >= q);
      if (h) {
        const ex = srvMe.x - h.x, ez = srvMe.z - h.z, L = Math.hypot(ex, ez);
        // hist 는 이미 옮긴 만큼 같이 밀어 두므로, 남은 차이(err)를 그대로 새 목표로 삼으면 됨
        if (L > 3.5) { f.x = srvMe.x; f.y = srvMe.y; f.z = srvMe.z; corr.x = corr.z = 0; hist = []; }
        else if (L > 0.06) { corr.x = ex; corr.z = ez; } else corr.x = corr.z = 0;
      }
    }
  }
  const st_ = () => core().st();
  const lerpA = (a, b, t) => a + angWrap(b - a) * t;
  function guestStep(dt) {
    const c = core(), st = c.st(), me = c.player(), S = SIM(), now = performance.now();
    st.time += dt; if (st.world.tide && st.duel) S.setSea(st.world, S.tideLevel(S.DUEL_MAPS[st.world.tide], st.duel.stage === "prep" ? 0 : st.duel.rt));   // 밀물전: 물 높이는 라운드 시계로 정해져 모두 같음
    // m 은 바뀔 때만 오므로 장전·붕대·쏘기 간격 시계는 내 쪽에서 줄임(끝은 방장 m 이 정함: 0 직전에서 멈춰 기다림)
    if (me.reloadT > 0) me.reloadT = Math.max(0.01, me.reloadT - dt);
    if (me.healT > 0) me.healT = Math.max(0.01, me.healT - dt);
    if (me.fireCd > 0) me.fireCd = Math.max(0, me.fireCd - dt);
    for (const f of st.fighters) if (f.blindT > 0) f.blindT = Math.max(0, f.blindT - dt);   // 섬광탄 눈부심도 받은 쪽에서 줄임(방장은 터진 순간만 알려 줌)
    if (st.world.tide) me.swimT = me.swim ? (me.swimT || 0) + dt : Math.max(0, (me.swimT || 0) - dt * 1.5);   // 헤엄친 시간(알림 글자용. 체력은 방장이 정함)
    S.recoilTick(me, dt);   // 12/17 반동 무늬 되돌아옴(방장과 같은 식)
    if (me.bloom > 0) me.bloom = Math.max(0, me.bloom - dt * 0.12);
    if (now - guestAt > 1000 && guestAt > 0 && lastSnapAt > 0) lastSnapAt = now;   // 내 화면이 굳었다 풀린 첫 장: 방장 탓이 아님
    guestAt = now;
    { const quiet = lastSnapAt > 0 && now - lastSnapAt > 2000 && !st.over; if (quiet !== hostQuiet) { hostQuiet = quiet; quietAt = 0; } if (quiet && now > quietAt) { quietAt = now + 3000; c.banner("방장의 연결을 기다리고 있어요", "연결되면 바로 이어져요", 3); } }
    // 한 번만 눌리는 입력은 다음 보낼 때까지 모아 둠
    const i = me.input; pend = pend || { b: 0, sl: -1 };
    if (i.fire) { if (!fireWas) sendT = 1; pend.b |= 1; } else if (fireWas) sendT = 1; fireWas = !!i.fire; if (i.undraw) { pend.b = (pend.b & ~1) | 65536; sendT = 1; }   // 짧게 누른 사격(50ms 미만)도 놓치지 않고, 누른 그 순간의 조준으로 바로 보냄
    if (i.jump) pend.b |= 16; if (i.use) pend.b |= 32; if (i.reload) pend.b |= 64; if (i.heal) pend.b |= 128; if (i.throw) { pend.b |= 256; pend.ck = i.cook || 0; } if (i.smoke) pend.b |= 1024; if (i.flash) pend.b |= 32768; if (i.slot != null && i.slot >= 0) pend.sl = i.slot;
    if (st.world.doors) {
      if (i.use && me.alive && me.veh < 0 && !(st.teamMode && S.downedMateNear(st, me)) && S.doorFirst(st, me)) S.doorUse(st, me);   // 내가 여닫는 문은 바로(방장 답을 기다리지 않게)
      while (doorQ.length && (!viewT || viewT >= doorQ[0].ht || st.time - doorQ[0].ht > 0.6)) { const e = doorQ.shift().e, D = st.world.doors[e.i]; if (!D.br && Math.abs(D.t - e.t) > 0.05) { D.t = e.t; D.k = e.k; D.lt = st.time; st.events.push(e); } }
    }
    // 내 몸: 같은 물리로 미리 움직임
    acc += dt; let n = 0;
    const myV = me.veh >= 0 && st.vehicles ? st.vehicles[me.veh] : null;
    while (acc >= 1 / 60 && n < 8) {
      if (c.preStep) c.preStep();
      if (me.alive) {
        if (myV && me.seat === 0 && myV.alive) { S.driveVehicle(st, myV, 1 / 60); S.placeOccupants(st, myV); me.yaw = i.yaw; me.pitch = i.pitch; me.crouch = true; me.moveSpd = Math.abs(myV.v); }
        else if (myV) { me.yaw = i.yaw; me.pitch = i.pitch; me.crouch = !(myV.kind === "jeep" && me.seat >= 2); me.onGround = true; }
        else S.moveFighter(st, me, 1 / 60);
      }
      acc -= 1 / 60; n++; i.jump = false;
    }
    if (myV && me.seat === 0 && vcorr) {
      const k = Math.min(1, dt * 5), dx = vcorr.x * k, dz = vcorr.z * k, dy = vcorr.yaw * k;
      myV.x += dx; myV.z += dz; myV.yaw += dy; vcorr.x -= dx; vcorr.z -= dz; vcorr.yaw -= dy;
      for (const h of hist) if (h.vx != null) { h.vx += dx; h.vz += dz; h.vyaw += dy; }
      if (Math.abs(vcorr.x) + Math.abs(vcorr.z) + Math.abs(vcorr.yaw) < 0.01) vcorr = null;
      S.placeOccupants(st, myV);
    }
    // 다른 차: 170ms 늦게 보간(내가 뒷자리면 내 자리도 차를 따라감)
    if (st.vehicles) for (const v of st.vehicles) {
      if (v === myV && me.seat === 0) continue;
      const B = v._buf; if (!B || !B.length) continue;
      const rt0 = now - 170; let a = B[0], b = B[B.length - 1];
      for (let k = 0; k < B.length - 1; k++) if (B[k].t <= rt0 && B[k + 1].t >= rt0) { a = B[k]; b = B[k + 1]; break; }
      const t = b.t > a.t ? Math.max(0, Math.min(1, (rt0 - a.t) / (b.t - a.t))) : 1, p = rt0 >= b.t;
      const ov = v.v;
      v.x = p ? b.x : a.x + (b.x - a.x) * t; v.z = p ? b.z : a.z + (b.z - a.z) * t; v.y = p ? b.y : a.y + (b.y - a.y) * t;
      v.yaw = p ? b.yaw : lerpA(a.yaw, b.yaw, t); v.v = b.v; v.steer = b.steer; v.spin += ov * dt / 0.45;
      if (v === myV) S.placeOccupants(st, v);
    }
    if (st.world.doors) S.stepDoors(st, Math.min(dt, 0.1));
    if (n >= 8) acc = 0;
    if (corr.x || corr.z) {
      const k = Math.min(1, dt * 6), dx = corr.x * k, dz = corr.z * k;
      me.x += dx; me.z += dz; corr.x -= dx; corr.z -= dz;
      for (const h of hist) { h.x += dx; h.z += dz; }
      if (Math.abs(corr.x) + Math.abs(corr.z) < 0.01) corr.x = corr.z = 0;
    }
    // 다른 사람·봇: 170ms 늦게 두 상태 사이를 보간(망이 들쭉날쭉해도 끊기지 않게, 12/13 BK '같이 하기 렉')
    const rt = now - 170;
    if (snapB.length) {   // 지금 그리는 자리가 방장의 몇 초 때 자리인가(아래 보간과 같은 식): 쏘는 입력에 실어 보내면 방장이 그때 자리로 판정
      let a = snapB[0], b = snapB[snapB.length - 1];
      for (let k = 0; k < snapB.length - 1; k++) if (snapB[k].t <= rt && snapB[k + 1].t >= rt) { a = snapB[k]; b = snapB[k + 1]; break; }
      viewT = rt >= b.t ? b.ht : a.ht + (b.ht - a.ht) * (b.t > a.t ? Math.max(0, Math.min(1, (rt - a.t) / (b.t - a.t))) : 1);
    }
    for (const f of st.fighters) {
      if (f === me || !f._buf || !f._buf.length) continue;
      const B = f._buf; let a = B[0], b = B[B.length - 1];
      for (let k = 0; k < B.length - 1; k++) if (B[k].t <= rt && B[k + 1].t >= rt) { a = B[k]; b = B[k + 1]; break; }
      const t = b.t > a.t ? Math.max(0, Math.min(1, (rt - a.t) / (b.t - a.t))) : 1;
      const p = rt >= b.t ? b : null;
      f.x = p ? b.x : a.x + (b.x - a.x) * t; f.y = p ? b.y : a.y + (b.y - a.y) * t; f.z = p ? b.z : a.z + (b.z - a.z) * t;
      f.yaw = p ? b.yaw : lerpA(a.yaw, b.yaw, t); f.pitch = p ? b.pitch : a.pitch + (b.pitch - a.pitch) * t; f.moveSpd = b.spd;
    }
    // 입력 보내기 20번/초
    sendT += dt;
    if (sendT >= 0.05) {
      sendT = 0; inSeq++;
      const b = (i.fire ? 1 : 0) | (i.ads ? 2 : 0) | (i.sprint ? 4 : 0) | (i.crouch ? 8 : 0) | (i.revive ? 512 : 0) | (i.walk ? 2048 : 0) | ((i.lean || 0) > 0.25 ? 4096 : 0) | ((i.lean || 0) < -0.25 ? 8192 : 0) | (i.hand ? 16384 : 0) | pend.b;
      send({ k: "i", to: simHost, q: inSeq, a: [i.mx, i.mz, i.yaw, i.pitch], b, sl: pend.sl, ck: pend.ck ? Math.round(pend.ck * 100) / 100 : undefined, v: viewT > 0 ? Math.round(viewT * 1000) / 1000 : undefined });
      const hv = me.veh >= 0 && me.seat === 0 && st.vehicles ? st.vehicles[me.veh] : null;
      hist.push(hv ? { q: inSeq, x: me.x, z: me.z, vx: hv.x, vz: hv.z, vyaw: hv.yaw } : { q: inSeq, x: me.x, z: me.z }); if (hist.length > 60) hist.shift();
      pend = { b: 0, sl: -1 };
    }
    pingT += dt; if (pingT > 5) { pingT = 0; send({ k: "ping", t: Date.now() }); }
    return n;   // 이번 그림의 내 몸 계산 단계 수(0 이면 island.js 가 점프를 다음 그림으로 넘김)
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ui); else ui();
})();
