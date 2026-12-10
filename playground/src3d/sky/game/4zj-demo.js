/* ---------- 웹 체험판 (BK 12/7 '오락실 끊어진 하늘 체험판으로 수정해') ----------
   웹(5raksil.com)은 1~2장까지. 3~7장은 스팀 정식판. 스팀 빌드(app:// 주소)는 막지 않는다.
   이미 3장 이상 간 기존 기록(P.flags.pre)은 그대로 이어서 할 수 있다. 어둠 굴·바람탑·하루 의뢰·날리기 순위는 체험판에서도 된다. */
const APP = /^app:/.test(location.protocol) || DEBUG && /-app\b/.test(location.hash); /* run3d: #skydebug-app 이면 웹에서도 스팀판처럼(사진·시험용) */
const DEMO = false; /* 12/10 BK '웹에 올려서 정식으로 풀자': 웹도 1~7장·엔딩 전부 엶. 체험판 코드는 남겨 둠(DEMO = !APP 로 되돌리면 다시 잠김) */
const DEMO_MAX = 2;
const demoLock = n => DEMO && n > DEMO_MAX && n <= 7 && !(G && G.P && G.P.flags.pre);
function demoTick() { const P = G.P; if (!DEMO || !P) return; const F = P.flags;
  if (!F.preChk) { F.preChk = 1; if ((P.ch || 1) > DEMO_MAX && (P.ch || 1) <= 8 || F.rustship || G.Wd.ch > DEMO_MAX && G.Wd.ch <= 7) F.pre = 1; }
  if (!F.pre && !F.demoEnd && CHAPS[3] && CHAPS[3][2](P) && !PANEL && !P.dead) { F.demoEnd = 1; openPanel('demo'); } }
function demoHtml(X) { return `<div class="sk-bx" style="max-width:520px;text-align:center">${X}<h3>체험판은 여기까지예요</h3>`
  + `<p style="font-size:15px;font-weight:700;color:#ffd98a;margin:4px 0">3~7장은 스팀 정식판에서 이어져요</p>`
  + `<p style="color:#cbb89a;margin:4px 0">계속 할 수 있어요: 어둠 굴(이번 주 굴 포함) · 바람탑 · 하루 의뢰 · 날리기 순위</p>`
  + `<button class="sk-b p" data-a="x">계속하기</button></div>`; }
