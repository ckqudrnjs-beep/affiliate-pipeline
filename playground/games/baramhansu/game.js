(function(){
// 바람한수: 본체는 /baram-app/index.html(캔버스 2D 한 파일, 그림은 /img/sky 재사용)을 같은 사이트 안 창(iframe)으로 연다.
// 테스터 전용 체험판(BK 12/15 '비공개로 올려줘'): /js/tester.js 로 테스터 프로필이나 관리자 로그인 기기만 연다.
const $=id=>document.getElementById(id);const SRC='/baram-app/index.html';
const COARSE=matchMedia('(pointer: coarse)').matches;
function full(el){if(!COARSE)return;try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen({navigationUI:'hide'}).catch(()=>{});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}catch(e){}}
// 판 진행 중인지(본체에 물음). 사이트 메뉴도 이 값을 보고 나가기 전에 한 번 더 묻는다
function inMatch(){try{const f=$('bh-frame');return !!(f&&f.contentWindow.__bt.inMatch())}catch(e){return false}}
window.__pgBusy=inMatch;window.__toastTop=true; // 사이트 알림은 위쪽에: 아래 단추 줄을 덮지 않게
function close(){const ov=$('bh-ov');if(!ov)return;try{if(ov._chk)ov._chk()}catch(e){}try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}ov.remove();document.documentElement.style.overflow='';$('bh-go').textContent='▶ 다시 들어가기'}
function open(){if($('bh-ov'))return;
 const ov=document.createElement('div');ov.id='bh-ov';
 const f=document.createElement('iframe');f.id='bh-frame';f.src=SRC;f.title='바람한수';f.allow='fullscreen; autoplay';f.setAttribute('allowfullscreen','');
 const x=document.createElement('button');x.id='bh-x';x.type='button';x.textContent='✕ 나가기';x.title='5락실로 돌아가기';x.setAttribute('aria-label','5락실로 돌아가기');
 // 판을 두는 중이면 두 번 눌러야 나간다: 처음엔 이 단추 글만 '한 번 더!'로 2초 바뀜(크기 그대로)
 let arm=0;x.onclick=()=>{if(!inMatch()||Date.now()<arm){close();return}arm=Date.now()+2000;x.style.minWidth=x.offsetWidth+'px';x.textContent='한 번 더!';setTimeout(()=>{x.textContent='✕ 나가기'},2000)};
 ov.append(f,x);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 full(ov);f.addEventListener('load',()=>{try{f.contentWindow.focus()}catch(e){}});ov._chk=watch(f);dock(f,x)}
// ✕ 자리: 게임이 그린 단추·판(__bt.btns/panels)·보드 칸·말과 안 겹치는 곳을 골라 둔다(0.3초마다).
// 후보: 상대 띠(bandr) 아래 오른쪽 → 가운데 → 왼쪽 → 맨 위 가운데/왼쪽 → 아래 구석. 모두 겹치면 가장 덜 겹치는 곳.
function dock(f,x){const t=setInterval(()=>{if(!x.isConnected){clearInterval(t);return}try{const B=f.contentWindow.__bt;if(!B||!B.btns)return;
 // 규칙 창·이야기·결과 카드가 떠 있는 동안은 숨김(글을 가리지 않게). 창을 닫으면 다시 보임
 const mo=!!(B.modal&&B.modal());x.style.visibility=mo?'hidden':'';if(mo)return;
 const W=innerWidth,H=innerHeight,w=x.offsetWidth,h=x.offsetHeight,ps=B.panels?B.panels():[],rs=B.btns().concat(ps),band=ps.find(p=>p.label==='bandr'),tt=ps.find(p=>p.label==='title'),c=[];
 if(B.scr&&B.scr()==='game'&&B.screen&&B.S){const S=B.S(),n=(B.N&&B.N())||9,o=B.screen(0,0),e=B.screen(1,0),dx=Math.abs(e[0]-o[0])||20,dy=Math.abs(e[1]-o[1])||12;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=B.screen(i,j);rs.push({x:q[0]-dx,y:q[1]-dy,w:2*dx,h:2*dy})}
  for(const p of S.P||[]){const q=B.screen(p.x,p.y);rs.push({x:q[0]-dx*.7,y:q[1]-dy*4,w:dx*1.4,h:dy*4.5})}}
 if(tt){const Y=tt.y+tt.h+12;c.push([W-w-8,Y],[tt.x,Y],[W-w-8,Y+28])}
 if(band){const Y=band.y+band.h+6;c.push([band.x+band.w-w,Y],[band.x+band.w/2-w/2,Y],[band.x,Y])}c.push([W/2-w/2,6],[6,6],[W-w-6,H-h-6],[6,H-h-6],[W/2-w/2,H-h-6]);
 const cost=(X,Y)=>rs.reduce((a,r)=>a+Math.max(0,Math.min(X+w,r.x+r.w+4)-Math.max(X,r.x-4))*Math.max(0,Math.min(Y+h,r.y+r.h+4)-Math.max(Y,r.y-4)),0);
 let k=0,best=1/0;c.forEach((q,i)=>{const v=cost(q[0],q[1]);if(v<best-.5){best=v;k=i}});
 x.style.left=Math.round(Math.max(4,Math.min(W-w-4,c[k][0])))+'px';x.style.top=Math.round(c[k][1])+'px';x.dataset.at=k;x.dataset.cost=Math.round(best)}catch(e){}},300)}
// 판 수 기록: 본체(__bt.S().over)를 2초마다 보고, 판이 끝난 순간 한 번만 Bonus.played 를 부른다(다시 시작하면 다음 판도 잡힘).
// 오늘의 한 수는 순위 등록(submitScore)이 세므로 빼고, 고비부터 다시 둔 판은 진 때 이미 셌으므로 다시 세지 않는다.
// 닫기(close) 직전에도 한 번 더 본다(판 끝나고 2초 안에 닫아도 기록). 같은 판은 was 로 한 번만.
function watch(f){let was=false;const chk=()=>{try{const B=f.contentWindow.__bt;if(!B||B.replay()||B.tut()||B.mode()==='day')return;const s=B.S();const over=!!(s&&s.over);if(over&&!was&&!B.again()&&window.Bonus)Bonus.played('baramhansu');was=over;}catch(e){}};
 const t=setInterval(()=>{if(!f.isConnected){clearInterval(t);return}chk()},2000);return chk}
function gate(cb){const m=$('bh-msg');const run=()=>window.nrTester().then(ok=>{if(ok)cb();else m.textContent='아직 테스터 전용이에요. 테스터 프로필이나 관리자 기기에서만 열려요.'});
 if(window.nrTester)return run();const s=document.createElement('script');s.src='/js/tester.js';s.onload=run;s.onerror=()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'};document.head.appendChild(s)}
$('bh-go').addEventListener('click',()=>{$('bh-msg').textContent='확인 중…';gate(()=>{$('bh-msg').textContent='테스터·관리자 기기에서만 열려요. PC는 마우스, 휴대폰은 터치로 해요.';open()})});
})();
