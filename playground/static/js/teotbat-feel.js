/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 손놀이의 '딱 맞는 때' 단계: 간 보기(요리) · 지지기(파전) · 떡살 누르기 · 뻥튀기 돌리기, 그리고 먹는 사람 얼굴 한 장.
   규칙은 하나: 누르고 있으면 차오르고, 떼면 멈춘다. 눈금 대신 얼굴·떡·바늘이 때를 알려 준다. 넘쳐도 벌이 없고 다른 웃긴 말이 나올 뿐.
   단계 = {tip,down(x,y),move(x,y),up(),upd(dt),draw(U),bot(dt)} · K = teotbat-play.js 가 주는 연장(화면 크기·소리·조각·끝내기)
   뻥튀기 사람은 화가의 FarmArt3.popCrew(귀 막은 도윤·손잡이 돌리는 봉구)를 쓰고, 없으면 있는 인물로 그린다 */
(function(){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,q)=>a+(b-a)*q,rnd=(a,b)=>a+Math.random()*(b-a),INK='#3d2027',CREAM='#fff7e2';
const rn=(i,k)=>{const v=Math.sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)};
const FA=()=>window.FarmArt3,ART=()=>window.TBDraw||{},MEM={},mem=(k,f)=>{if(MEM[k])return MEM[k];let c=null;try{c=f()}catch(e){}if(c)MEM[k]=c;return c};
const blob=(g,x,y,rx,ry,c)=>{g.fillStyle=c;for(let j=-ry|0;j<=ry;j++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-(j/ry)**2)));g.fillRect(Math.round(x-w),Math.round(y+j),w*2,1)}};
// 요리마다 누가 맛보고, 무엇을 넣나. T 알맞은 자리 · v 차는 빠르기 · acc 갈수록 빨라짐
const EAT={
 namul:{w:'sunja',how:'pinch',c:['#ffffff','#e6f3ff','#fff7e2'],T:.52,v:.3,acc:.2,tip:'소금을 솔솔. 할머니 얼굴이 풀리면 손을 떼요.',low:['아직 풀이다.','밥 생각이 안 나.','조금만. 겁내지 말고.'],ok:['…밥 퍼라.','어. 밥 생각 난다.'],over:'물! 물!',fix:'밥이랑 먹으니 또 들어가네.'},
 dallae:{w:'jeongho',how:'pour',c:['#5c2a18','#8a4420','#3d2027'],T:.5,v:.24,acc:1.3,tip:'간장을 쪼르르. 기사님이 웃으면 손을 떼요.',low:['향만 지나갔습니다.','아직 출발 전입니다.','한 정거장만 더요.'],ok:['정시 도착입니다.','이거예요. 이 맛입니다.'],over:'종점까지 갔습니다…',fix:'밥을 더 비비니 딱 돌아왔네요.'},
 soup:{w:'manseok',how:'scoop',c:['#b0622c','#cf8640','#8a4420'],T:.56,v:.34,acc:.1,tip:'된장을 조금씩 풀어요. 아저씨 얼굴이 풀리면 떼요.',low:['맹물이 구수한 척하네.','한 숟갈만 더!','냉이가 수영하겠다.'],ok:['크으. 이거지!','이 냄비, 내가 산다!'],over:'어이쿠! 바다다, 바다!',fix:'물 한 바가지 붓고, 두 그릇 먹지 뭐.'},
 pajeon:{w:'mikyung',how:'fry',c:['#ffd980','#ffc94e','#fff0a0'],T:.6,v:.27,acc:.5,tip:'뒤집개로 꾹. 가장자리가 노릇할 때 떼요.',low:['아직 허옇다. 더 눌러!','기름이 심심하대!','젓가락이 푹 들어가잖아.'],ok:['바삭! 들었어? 바삭!','소리부터 맛있네!'],over:'와자작! 이가 놀랐다!',fix:'탄 데가 제일 고소해. 내 거야.'},
 beomuri:{w:'sunja',how:'pinch',c:['#ffffff','#fffbe0','#ffe9b0'],T:.6,v:.36,acc:-.2,tip:'설탕을 솔솔. 할머니 얼굴이 풀리면 손을 떼요.',low:['쑥만 씩씩하다.','쓴데? 쑥이 이겼다.','조금 더. 봄이잖아.'],ok:['꽃 피겠다.','음. 하나 더 집을란다.'],over:'이가 다 달다!',fix:'커피랑 먹으면 되지. 믹스로.'},
 geotjeori:{w:'bonggu',how:'pinch',c:['#d8262a','#f0592a','#a31420'],T:.46,v:.42,acc:.3,tip:'고춧가루를 살살. 아저씨 얼굴이 풀리면 손을 떼요.',low:['열무가 아직 잔다.','허여멀겋다. 더!','살살 넣어도 넣긴 넣어야지.'],ok:['캬. 봄이 맵다!','이 맛에 소매를 걷지!'],over:'뻥이요! 내 머리가!',fix:'귀마개를 입에 할걸 그랬다.'}};

// ───────── 그림: 도구 몇 개
function tool(how,c0,on){const A=FA();if(!A||!A._)return null;return mem('t'+how+c0+on,()=>{const {Px,P}=A,{ell,rr,cap}=A._,fl=(...c)=>{const h=A._.hx;return {l:h(c[0]),c:c.slice(1).map(h)}},a=on?(how==='pour'?-.95:-.5):-.08,c=Math.cos(a),n=Math.sin(a),s=new Px(96,84),T=f=>(x,y)=>f((x-40)*c+(y-44)*n+40,-(x-40)*n+(y-44)*c+44);
 if(how==='pour'){s.part(T((x,y)=>y>28&&ell(40,30,24,30)(x,y)),P.cream||P.white,{r:6,k:1.6,base:.6});s.part(T(rr(20,42,40,5,2)),P.sky,{r:1,base:.5});s.part(T(ell(40,29,25,7)),P.cream||P.white,{r:2,base:.85});s.part(T(ell(40,30,20,4.6)),fl('#2a1010','#3d1a12','#5c2a18','#7a3c20'),{r:2,base:.5});s.part(T(cap(62,42,76,40,4,4)),P.cream||P.white,{r:2,base:.6})}
 else{s.part(T(cap(52,42,90,30,3.4,4.4)),P.wood,{r:2,k:1.5,base:.6});s.part(T(ell(36,46,20,9)),P.wood,{r:3,base:.5});s.part(T(ell(36,43,16,5)),P.wood,{r:2,k:-1,base:.25});s.part(T((x,y)=>y<45&&ell(36,44,15,on?8:12)(x,y)),fl(...c0.split('|')),{r:4,k:1.6,base:.6})}
 return s.outline().cv()})}
const HEAP={namul:'#8a94ae|#bcd3ea|#e6f3ff|#ffffff',beomuri:'#a98a5a|#ffe9b0|#fff7e2|#ffffff',geotjeori:'#5c0a14|#a31420|#d8262a|#f57a5a',soup:'#4a2010|#8a4420|#b0622c|#e2a850',dallae:'x',pajeon:'x'};
const turner=()=>{const A=FA();return A&&A._?mem('turner',()=>{const {Px,P}=A,{rr,cap}=A._,s=new Px(150,96);s.part(cap(66,50,142,12,5,6),P.wood,{r:3,k:1.6,base:.55});s.part(cap(50,57,72,47,4,4),P.silver||P.iron,{r:2,base:.6});s.part((x,y)=>rr(6,48,58,30,8)(x+(y-60)*.4,y),P.silver||P.iron,{r:3,base:.72});for(const d of [18,30,42])s.part((x,y)=>rr(d,55,4,16,2)(x+(y-60)*.4,y),P.iron,{r:1,k:-1,base:.15});return s.outline().cv()}):null};
// 떡살: 둥근 나무 도장
const stamp=()=>{const A=FA();return A&&A._?mem('stamp',()=>{const {Px,P}=A,{ell,rr,cap}=A._,s=new Px(92,96);s.part(cap(46,14,46,52,9,11),P.wood,{r:4,k:1.6,base:.62});s.part(ell(46,12,13,9),P.wood,{r:4,base:.7});s.part(rr(8,56,76,24,8),P.wood,{r:5,k:1.6,base:.42});s.part(ell(46,58,38,12),P.wood,{r:3,base:.7});return s.outline().cv()}):null};
const cake=(rx,ry,col)=>{const A=FA();rx=Math.round(rx/3)*3;ry=Math.round(ry/2)*2;return A&&A._?mem('cake'+rx+'_'+ry+col,()=>{const {Px,P}=A,{ell,or,rr}=A._,h=A._.hx,s=new Px(rx*2+8,ry*2+22),K=[{l:h('#a98a7a'),c:['#d9c6b0','#f3e6cf','#fff9ec','#ffffff'].map(h)},{l:h('#a85a72'),c:['#dc8fa4','#f5b4c2','#ffd3da','#fff0f0'].map(h)},{l:h('#5a7a3c'),c:['#8ab85a','#b0d47e','#d0e8a4','#eefbd0'].map(h)}][col],x=rx+4,y=ry+4;s.part(or(ell(x,y+12,rx,ry),(X,Y)=>Math.abs(X-x)<rx&&Y>=y&&Y<=y+12),K,{r:6,k:1.5,base:.42});s.part(ell(x,y,rx,ry),K,{r:7,k:1.4,base:.74});return s.outline().cv()}):null};
// 떡에 앉은 무늬: q 1 또렷 · 작으면 옅고 · over 면 퍼져서 웃는 얼굴이 된다
function pat(g,x,y,kind,q,over,col){const c=[['#c9a27a','#b58a62'],['#d0607c','#b84a68'],['#6f9a44','#5a8436']][col],d=(a,r,s,k)=>{g.fillStyle=c[k||0];g.fillRect(Math.round(x+Math.cos(a)*r*1.55)-s,Math.round(y+Math.sin(a)*r*.72)-(s>>1),s*2,s+1)};g.globalAlpha=clamp(q,.15,1);
 if(over){for(const s of [-1,1])blob(g,x+s*13,y-4,3,3,c[1]);for(let i=-6;i<=6;i++){g.fillStyle=c[1];g.fillRect(Math.round(x+i*2.4)-1,Math.round(y+8-i*i*.13),3,2)}for(const s of [-1,1])blob(g,x+s*24,y+3,4,2,'#f59aa8')}
 else if(kind===0){for(let i=0;i<6;i++){const a=i*1.047;for(let r=6;r<17;r+=2)d(a,r,r>8&&r<15?3:2,0)}blob(g,x,y,5,3,c[1])}
 else if(kind===1){for(let i=0;i<24;i++)d(i*.2618,17,2,1);for(let i=0;i<8;i++)for(let r=4;r<15;r+=2)d(i*.785,r,1,0);blob(g,x,y,4,2,c[1])}
 else{for(let i=0;i<5;i++){const a=i*1.2566-1.57;blob(g,x+Math.cos(a)*17,y+Math.sin(a)*8.4,8,4,c[0])}blob(g,x,y,7,4,['#fff9ec','#ffd3da','#d0e8a4'][col]);for(let i=0;i<5;i++)d(i*1.2566-1.57,8,1,1);blob(g,x,y,3,2,c[1])}g.globalAlpha=1}
// 튀밥 한 알
const KERN=[[[0,1,6,3],[1,0,3,5]],[[0,0,4,4],[2,2,4,3]],[[1,0,4,3],[0,2,6,3],[2,4,3,1]]];
const kern=(g,x,y,i,k)=>{const s=KERN[i%3];x=Math.round(x);y=Math.round(y);g.fillStyle='#c98f4e';for(const [a,b,w,h] of s)g.fillRect(x+a,y+b+1,w,h);g.fillStyle=k||(i%4?CREAM:'#ffe9b0');for(const [a,b,w,h] of s)g.fillRect(x+a,y+b,w,h);g.fillStyle='#ffffff';g.fillRect(x+1,y+1,2,1)};

// ───────── 얼굴
const mood={normal:'normal',near:'near',ok:'glad',low:'sad',over:'wow'};   // near 숟가락을 기다리며 다가오는 얼굴 · glad 두 손 번쩍
function bust(w,m,t,o){const Q=window.Portraits;try{const b=Q&&Q.bustAt&&Q.bustAt(w,m,t,o||{});return b&&b.c?b:null}catch(e){return null}}
function warmFaces(w){const L=[[w,'normal'],[w,'smile'],[w,'sad'],[w,'wow'],[w,'near'],[w,'glad'],[w,'laugh']];let n=0;if(window.TBBake&&TBBake.on){TBBake.warm(L.flatMap(([w,m])=>[{},{talk:1},{talk:2},{blink:1}].map(op=>['bust',w,m,op])),4);return}const f=()=>{const Q=window.Portraits;if(!Q||!Q.bustPrep||n++>200)return;try{if(!Q.bustPrep(L,5))setTimeout(f,40)}catch(e){}};setTimeout(f,120)}
function bubble(U,s,x,y,w,px){const F=U.L.f,ls=U.wrap(s,F.m,w-20),W=Math.min(w,Math.max(...ls.map(q=>U.tw(q,F.m)))+20),h=Math.round(ls.length*F.m*1.32+12);if(px==='c')x=Math.round(x-W/2);U.panel(x,y,W,h,'paper');ls.forEach((q,i)=>U.tx(q,x+W/2,y+6+i*F.m*1.32,F.m,INK,'center'));return h}
// 맛보는 사람: 요리하는 동안 곁에서 들여다본다
function side(U,K,S,w){const {g,L}=U,P2=K.P2,m=mood[S.face],b=bust(w,m,U.clock,{talking:S.chew>0,since:U.calm?9:S.ft}),pw=P2?150:148,ph=P2?142:126,near=S.face==='near'?1:0,x=P2?14:L.W-pw-12,y=P2?96:50,sh=U.calm?0:S.face==='over'?Math.round(Math.sin(U.clock*46)*2):0;
 U.panel(x,y,pw,ph,'paper');g.save();g.beginPath();g.rect(x+5,y+5,pw-10,ph-10);g.clip();g.fillStyle=S.face==='ok'?'#ffe9a8':S.face==='over'?'#f7b8a0':'#cfe3d0';g.fillRect(x,y,pw,ph);if(S.face==='ok'){g.fillStyle='#fff7d8';for(let i=0;i<10;i++){const a=i*.628+U.clock*.5;for(let r=40;r<96;r+=5)g.fillRect(Math.round(x+pw/2+Math.cos(a)*r)-3,Math.round(y+ph/2+Math.sin(a)*r)-3,6,6)}}
 if(b){const lean=S.lean||0;g.drawImage(b.c,Math.round(x+pw/2-b.c.width/2+sh),Math.round(y+8+(U.calm?0:b.dy)-lean*7+near))}else ART().face(g,w,x+pw/2-40,y+20,80);g.restore();
 if(S.line&&S.lt>0){if(P2)bubble(U,S.line,x+pw+8,y+26,L.W-x-pw-20);else bubble(U,S.line,x+pw/2,y+ph+5,pw+14,'c')}}
// 끝: 먹은 사람 얼굴 한 장
function react(U,K,r){const {g,L}=U,P2=K.P2,k=P2?1.5:1,e=clamp(r.t/.22,0,1),b=bust(r.w,r.m,U.clock,{talking:r.t<1.1,since:U.calm?9:r.t}),fw=(P2?224:190),fh=(P2?264:176),x=Math.round((L.W-fw)/2),y=Math.round(L.H*(P2?.17:.09)+(1-e)*(U.calm?0:14));g.globalAlpha=.34*e;g.fillStyle='#2b1440';g.fillRect(0,0,L.W,L.H);g.globalAlpha=1;
 const X=x+fw/2,Y=y+fh/2;g.fillStyle=r.best?'#ffe486':CREAM;for(let i=0;i<16;i++){const a=i*.3927+(U.calm?0:U.clock*.25),r1=fw*.56,r2=r1+(i%2?14:26)*e;for(let q=r1;q<r2;q+=5)g.fillRect(Math.round(X+Math.cos(a)*q*1.06)-2,Math.round(Y+Math.sin(a)*q)-2,5,5)}
 U.panel(x,y,fw,fh,'paper');g.save();g.beginPath();g.rect(x+5,y+5,fw-10,fh-10);g.clip();g.fillStyle='#ffe9a8';g.fillRect(x,y,fw,fh);if(b)g.drawImage(b.c,Math.round(X-b.c.width*k/2),Math.round(y+fh-Math.min(b.c.height,172)*k+(U.calm?0:b.dy)),b.c.width*k,b.c.height*k);else ART().face(g,r.w,X-60,y+30,120);g.restore();
 if(r.top)r.top(g,X,y,fw,fh);bubble(U,r.line,X,y+fh+8,Math.min(L.W-24,P2?320:360),'c')}

// ───────── 1. 간 보기 · 지지기
function taste(id,K){const C=EAT[id];if(!C)return null;const j=rn(K.day||1,id.length*3.1),T=C.T+(j-.5)*.16,v=C.v*(.9+.25*rn(K.day||1,7)),S={lv:0,on:0,face:'normal',ft:9,lt:0,line:'',chew:.6,lean:0,low:0,end:0,tk:0,age:0,x:K.cx};
 const z=()=>S.low>=3?.2:S.low>=1?.13:.1,B=()=>K.bowl(),face=f=>{if(S.face!==f){S.face=f;S.ft=0}},talk=(s,t)=>{S.line=s;S.lt=t||1.6;S.chew=.55},q0=()=>B().y-(C.how==='fry'?4:K.P2?16:22);
 const drop=n=>{const b=B(),x=clamp(S.x,b.x-70,b.x+70);for(let i=0;i<n;i++)S.bits.push([x+rnd(-26,26),q0()+rnd(-20,14),C.c[Math.random()*3|0]]);if(S.bits.length>190)S.bits.splice(0,S.bits.length-190)};S.bits=[];warmFaces(C.w);
 const pinch=()=>{const b=B(),x=clamp(S.x,b.x-70,b.x+70);if(C.how==='pour'){K.snd('drop');K.burst(x,q0(),3,C.c,50,40)}else if(C.how==='fry'){K.snd('sim',.5+S.lv*.5);if(Math.random()<.6)K.snd('sizzle');K.burst(b.x+rnd(-110,110),b.y+rnd(-20,40),3,C.c,70,60)}else{K.snd(C.how==='scoop'?'bubble2':'brush',.3+S.lv*.4);drop(C.how==='scoop'?3:6);K.burst(x,q0()-34,3,C.c,26,-30)}K.bump(.22+S.lv*.2)};
 const judge=()=>{if(S.end||S.lv<=0)return;const d=S.lv-T;if(d<-z()){S.low++;face('low');S.back=1;talk(C.low[(S.low-1)%3]);K.snd('near');return}
  if(d<=z()){const best=Math.abs(d)<z()*.55;face('ok');S.end=1;S.hold=.42;S.best=best;K.snd('spoon');K.snd(best?'nice':'note',4);K.bump(1);const b=B();K.stars(b.x,b.y-20,best?14:8);S.res={w:C.w,m:best?'glad':'laugh',line:C.ok[best?0:1],best};return}
  over()};
 const over=()=>{S.on=0;face('over');S.end=2;S.hold=1.25;talk(C.over,1.5);K.snd('nope');K.bump(1);S.res={w:C.w,m:'laugh',line:C.fix,best:0}};
 return {S,tip:C.tip,T,down(x){if(S.end)return;S.on=1;S.x=x;S.lv+=.012;S.tk=.1;pinch();if(S.face==='low')face('normal');S.lt=Math.min(S.lt,.2)},move(x){S.x=x},up(){if(!S.on)return;S.on=0;judge()},
  bot(){if(S.end)return;if(!S.on&&S.lv<T)this.down(K.cx);else if(S.on&&S.lv>=T)this.up()},
  upd(dt){S.age+=dt;S.ft+=dt;S.lt-=dt;S.chew-=dt;if(S.age<.05)talk(C.how==='fry'?'이제 지진다!':C.w==='jeongho'?'맛 좀 보겠습니다.':'간 보자.',1.4);
   if(S.end){S.hold-=dt;if(S.end===2&&S.hold<.7&&!S.fix){S.fix=1;K.snd('plant');const b=B();K.burst(b.x,b.y-24,26,['#ffffff',CREAM,'#e6f3ff'],110)}if(S.hold<=0)K.finish(S.res);return}
   if(S.on){S.lv+=v*(1+C.acc*S.lv)*dt*(C.how==='pinch'?.75+.5*(Math.sin(S.age*9)>0):1);S.tk-=dt;if(S.tk<=0){S.tk=C.how==='pour'?.09:.13;pinch()}const d=S.lv-T;face(d>z()?'over':d>=-z()?'ok':d>-z()-.16?'near':'normal');if(S.face==='ok'&&!S.sg){S.sg=1;K.snd('ready')}if(d>z()+.2)over()}
   S.lean=lerp(S.lean,S.face==='near'?1.4:S.face==='ok'?.6:S.on?.6:0,Math.min(1,dt*9))},
  draw(U){const {g}=U,b=B(),A=FA(),lv=S.lv/T,x=clamp(S.x,b.x-(K.P2?74:96),b.x+(K.P2?74:96));
   if(C.how==='pour'){if(lv>0){g.globalAlpha=.5;for(let i=0;i<9;i++){const q=clamp(lv*1.5-i*.13,0,1);if(q>0)blob(g,b.x+(rn(i,3)-.5)*150,q0()+(rn(i,4)-.5)*42,22*q,7*q,'#4a2010')}g.globalAlpha=1}}
   else if(C.how==='scoop'){g.globalAlpha=clamp(lv*.42,0,.6);blob(g,b.x,b.y+3,K.P2?132:140,K.P2?44:46,'#8a3c14');g.globalAlpha=1}
   else if(C.how==='fry'){const n=64,rx=K.P2?131:134,ry=K.P2?51:52,q=clamp(lv,0,1.6),Y0=b.y-(K.P2?16:17),c=q<.45?'#fff0b0':q<.8?'#ffd062':q<1.18?'#f0a030':'#7a3a18',c2=q<.45?'#ffe486':q<.8?'#f0b040':q<1.18?'#b85a18':'#3d1a12';
    // 가장자리: 허옇다가 노릇, 더 두면 까맣게
    for(const [col,dy,e] of [[c2,3,1.5],[c,0,0]])for(let i=0;i<n;i++){const a=i/n*6.283,r=1+(rn(i,2)-.5)*.07,up=Math.sin(a)<0;g.globalAlpha=clamp(q*1.8,0,up?.75:1);blob(g,b.x+4+Math.cos(a)*rx*r,Y0+dy+Math.sin(a)*ry*r+(up?0:8),6+rn(i,4)*4+e,up?2:4,col)}
    if(q>.5)for(let i=0;i<26;i++){g.globalAlpha=clamp((q-.5)*1.3,0,.75);blob(g,b.x+4+(rn(i,5)-.5)*rx*1.45,Y0+(rn(i,6)-.5)*ry*1.3,5+rn(i,7)*7,2+rn(i,7)*2,q>1.2?'#6a3014':'#d98a2a')}g.globalAlpha=1;
    if(S.on&&A&&A.smoke)for(const d of [-90,10,90])A.smoke(g,b.x+d,b.y-30,U.clock+d,2.4+lv*2,7)}
   for(const [X,Y,c] of S.bits){g.fillStyle='rgba(61,32,39,.45)';g.fillRect(Math.round(X),Math.round(Y)+1,3,2);g.fillStyle=c;g.fillRect(Math.round(X),Math.round(Y),3,2)}
   if(!S.end||S.end===2&&!S.fix){if(C.how==='fry'){const t=turner(),X=x+34,Y=b.y-16+(S.on?-4+Math.sin(U.clock*40)*(U.calm?0:1):-34+Math.sin(U.clock*3)*3);blob(g,x,b.y-4,34,10,'rgba(43,20,64,.32)');if(t)g.drawImage(t,Math.round(X-40),Math.round(Y-62))}
    else{const c=tool(C.how,HEAP[id],S.on?1:0),Y=q0()-(K.P2?74:58)+(S.on?6:Math.sin(U.clock*3)*4),sh=S.on&&C.how==='pinch'&&!U.calm?Math.round(Math.sin(U.clock*38)*3):0;if(S.on){const tx=x-(C.how==='pour'?14:18),n=C.how==='pour'?1:7;if(C.how==='pour'){const w=2+Math.round(S.lv*7);g.fillStyle='#3d1a12';g.fillRect(Math.round(tx)-w,Math.round(Y+14),w*2,Math.round(q0()-Y-14));g.fillStyle='#8a4420';g.fillRect(Math.round(tx)-w+1,Math.round(Y+14),2,Math.round(q0()-Y-14))}else for(let i=0;i<n*3;i++){const u=(U.clock*2.6+rn(i,8))%1;g.fillStyle=C.c[i%3];g.fillRect(Math.round(tx+(rn(i,9)-.5)*34),Math.round(lerp(Y+14,q0(),u*u)),3,3)}}if(c)g.drawImage(c,Math.round(x-40+sh),Math.round(Y-44))}}
   if(S.fix){const n=clamp((.7-S.hold)*3.4,0,1);if(C.how!=='fry')for(let i=0;i<34;i++){const a=rn(i,1)*6.28,r=Math.sqrt(rn(i,2)),X=b.x+Math.cos(a)*r*46,Y=q0()-12-(1-r)*16+Math.sin(a)*r*12-(1-n)*90;g.fillStyle='#d9c6b0';g.fillRect(Math.round(X),Math.round(Y)+2,7,4);g.fillStyle='#ffffff';g.fillRect(Math.round(X),Math.round(Y),7,4)}}
   if(!K.over())side(U,K,S,C.w)}}}

// ───────── 2. 떡살 누르기: 떡 셋의 무르기가 다 다르다. 떡이 볼록해지고 뽀득 소리가 날 때 뗀다
function tteok(K){const {cx,cy,P2}=K,gap=P2?112:138,y0=cy+(P2?8:4),r0=(K.day||5)%3,L3=[0,1,2].map(i=>({x:cx+(i-1)*gap,y:y0,lv:0,T:.56+(rn(i+r0,3)-.5)*.14,v:[.34,.52,.27][(i+r0)%3],k:(i+r0)%3,col:[0,1,2][i],d:0,low:0,o:0,lift:1})),S={i:0,on:0,wait:0,lv:0,over:0,best:0};warmFaces('sunja');
 const z=q=>q.low>=2?.2:.115,cur=()=>L3[S.i],next=()=>{S.wait=.42;S.on=0};
 const rel=()=>{const q=cur();if(!q||!S.on)return;S.on=0;const d=q.lv-q.T;if(d<-z(q)){q.low++;K.say(['무늬가 수줍다. 조금 더 꾹!','아직 말랑하다. 더 꾹!'][(q.low-1)%2],1.2);K.snd('near');return}
  q.d=1;q.o=d>z(q)?1:0;const best=Math.abs(d)<z(q)*.55;if(q.o){S.over++;K.say(['어, 웃는다!','납작해도 떡이다!','호떡 아니고 떡!'][S.i],1.2);K.snd('bounce')}else{if(best)S.best++;K.say(best?'꽃이 앉았다!':'예쁘다!',1.1);K.snd('flip2');K.snd('note',2+S.i*2);if(best)K.snd('nice')}K.bump(best?1:.7);K.ring(q.x,q.y,'#ffe486',44);K.burst(q.x,q.y-6,q.o?12:18,['#ffffff',CREAM,['#f3e6cf','#ffd3da','#d0e8a4'][q.col]],90);if(!q.o)K.stars(q.x,q.y-10,best?10:6);next()};
 return {S,L3,tip:null,down(){const q=cur();if(!q||S.wait>0||S.end)return;S.on=1;q.lv=Math.max(q.lv,.03)+.02;K.snd('plant');K.bump(.4);K.burst(q.x,q.y+10,5,['#ffffff',CREAM],50)},move(){},up(){rel()},bot(){const q=cur();if(!q||S.wait>0)return;if(!S.on)this.down();else if(q.lv>=q.T)rel()},
  upd(dt){for(const q of L3)q.lift=lerp(q.lift,S.on&&q===cur()?0:1,Math.min(1,dt*(S.on?22:12)));
   if(S.wait>0){S.wait-=dt;if(S.wait<=0&&++S.i>=3){S.end=1;const n=S.over;K.finish({w:'sunja',m:n?'laugh':S.best>=2?'glad':'smile',best:S.best>=2,line:n===0?'꽃이 아까워서 못 먹겠네. …하나만.':n===1?'이 웃는 놈은 내 거다.':n===2?'얘네는 왜 날 보고 웃어?':'떡이 다 웃네. 잔칫집 떡 맞다.'})}return}
   if(S.on){const q=cur();q.lv+=q.v*dt*(1.1-.35*q.lv);S.tk=(S.tk||0)-dt;if(S.tk<=0){S.tk=.15;K.snd('root',clamp(q.lv/q.T*.8,0,1))}if(q.lv>=q.T-z(q)&&!q.sg){q.sg=1;K.snd('ready');K.burst(q.x,q.y+12,6,['#ffffff',CREAM],60)}if(q.lv>q.T+.3)rel()}},
  draw(U){const {g,clock}=U;const A=FA(),bw=gap*2+(P2?104:150),brd=A&&A._?mem('brd'+bw,()=>{const {Px,P}=A,{rr,vn}=A._,s=new Px(bw+4,122);s.part(rr(1,14,bw,104,14),P.wood,{r:4,base:.22});s.part(rr(1,1,bw,104,14),P.wood,{r:4,base:.6,fn:(x,y)=>(vn(x/40,y/4,5)>.62?-.16:0)});return s.outline().cv()}):null;blob(g,cx+8,y0+64,bw*.5,14,'rgba(43,20,64,.3)');if(brd)g.drawImage(brd,Math.round(cx-bw/2-2),Math.round(y0-46));
   L3.forEach((q,i)=>{const me=i===S.i&&!S.end,r=q.lv/q.T,zz=z(q),inn=me&&S.on&&q.lv>=q.T-zz&&q.lv<=q.T+zz,wob=S.on&&me&&!U.calm?Math.sin(clock*30)*(inn?2:.6):0,rx=32+Math.min(1.5,r)*(q.o?15:10)+(inn?3:0)+wob,ry=18+Math.min(1.5,r)*3,hgt=1-Math.min(1.5,r)*.42,c=cake(P2?rx*.98:rx*1.14,ry,q.col),lift=q.d||!me?0:1;
    if(me&&!S.on){ART().mark&&ART().mark(g,q.x-44,q.y-28,88,62,.35+.25*Math.sin(clock*5))}
    blob(g,q.x+4,q.y+16,rx*1.1,9,'rgba(61,32,39,.35)');if(c)g.drawImage(c,Math.round(q.x-c.width/2),Math.round(q.y-c.height/2+6));if(q.lv>.05&&(!me||!S.on||q.lift>.4))pat(g,q.x,q.y+(c?0:0),q.k,q.d?(q.o?1:.95):r*.6,q.o,q.col);
    if(inn)for(const s of [-1,1])blob(g,q.x+s*(rx+3),q.y+6,5,7,['#fff9ec','#ffd3da','#d0e8a4'][q.col]);
    if(lift&&S.wait<=0){const st=stamp(),Y=q.y-82+(1-q.lift)*(44+Math.min(1.3,r)*12)+(q.lift>.5?Math.sin(clock*3)*4:0);if(st)g.drawImage(st,Math.round(q.x-46+(U.calm?0:wob*.4)),Math.round(Y-34))}})}}}

// 뻥튀기 사람 몸짓: 미리 굽는 것과 그리는 것이 같은 표를 쓴다. s 0 보통 1 귀 막음(외침) 2 귀 막음 3 웃음
const EARS=[[-23,-2,-15,-11],[23,-2,15,-11]],POSE={kid:(k,s)=>({k,turn:1,legs:'stand',mood:['smile','tense','laugh','oh'][s],arms:s===1?EARS:s===2?'up':'down'}),bonggu:(k,s,q)=>{const a=q/6*6.283;return {k,turn:-1,legs:'stand',mood:['smile','oh','smile','laugh'][s],arms:s===1||s===2?EARS:s===3?'hips':[[-20,9,-27,Math.round(8+Math.sin(a)*5)],[18,12,10,Math.round(16+Math.sin(a)*4)]]}}};
// 장면이 시작될 때 조금씩 구워 둔다(누르는 순간 멈칫하지 않게)
const DONE={};function warm(id,P2){if(DONE[id+P2])return;DONE[id+P2]=1;const J=[],k=P2?1.2:1.3;
 if(id==='popcorn'&&window.TBBake&&TBBake.on){/* 사람 몸짓은 일꾼이 굽는다 */warmFaces('doyun');const c=[[0,0,0],[.4,0,0],[0,.9,0],[.4,.9,0],[0,0,1],[.25,0,1]].map(([t,m,hit])=>['popCrew',null,0,0,640,t,{m,hit,phone:P2?1:0}]);TBBake.figs(c);return}
 const fg=(n,q)=>J.push(()=>{const A=FA();if(!A||!A.fig)return 1;A.fig(n,q)});
 if(id==='popcorn'){warmFaces('doyun');J.push(()=>{const A=FA();if(!A||!A.fig)return 1;if(!A.popCrew)return;const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d');J.push(...[[0,0,0],[.4,0,0],[0,.9,0],[.4,.9,0],[0,0,1],[.25,0,1]].map(([t,m,hit])=>()=>{A.popCrew(g,0,0,640,t,{m,hit,phone:P2?1:0})}));return});if(!(FA()||{}).popCrew)for(const s of [0,3,1,2])fg('kid',POSE.kid(k,s));for(let q=0;q<6;q++)fg('bonggu',POSE.bonggu(k,0,q));for(const s of [1,2,3])fg('bonggu',POSE.bonggu(k,s,0))}
 else if(id==='tteok'){warmFaces('sunja');J.push(stamp)}else if(EAT[id]){warmFaces(EAT[id].w);if(EAT[id].how==='fry')J.push(turner);else for(const o of [0,1])J.push(()=>{tool(EAT[id].how,HEAP[id],o)})}
 let n=0;const f=()=>{if(!J.length||n++>120)return;try{if(J[0]()!==1)J.shift()}catch(e){J.shift()}setTimeout(f,60)};setTimeout(f,150)}

// ───────── 3. 뻥튀기: 고르게 빙빙 돌리다가, 봉구가 "뻥이—" 하면 손을 떼고 귀를 막는다
function popcorn(K){const {cx,cy,P2,W,H}=K,S={a:0,w:0,heat:0,on:0,mv:0,ev:0,evn:0,st:'spin',t:0,tk:0,age:0,cov:0,k:[],sh:0,turn:0,warn:0,px:0,py:0},gy=cy+80,CAP=360*(P2?.85:1);warmFaces('doyun');const T=.8+.05*rn(K.day||5,4);
 const pump=d=>{S.mv+=d};
 const bang=cov=>{S.st='boom';S.t=0;S.cov=cov;const best=S.best=cov&&S.evn/Math.max(.1,S.ev)>.5;K.snd('poof');K.snd('pop');K.bump(1);const n=best?300:cov?190:220;for(let i=0;i<n;i++){const m=i%5<3,q=rnd(-1,1);S.k.push(m?{x:cx-84+rnd(-14,24),y:cy+rnd(-20,20),vx:q*rnd(20,150)*(P2?.8:1),vy:-rnd(60,400),g:gy+(P2?52:36)-Math.max(0,1-Math.abs(q))*rnd(0,best?34:18),i,b:0}:{x:cx-70+rnd(-20,30),y:cy-10+rnd(-20,20),vx:rnd(-190,P2?190:380)*(P2?.72:1),vy:-rnd(90,430),g:gy+rnd(0,P2?84:54),i,b:0})};K.stars(cx,cy-30,14)};
 return {S,tip:null,down(x,y){if(S.st!=='spin')return;S.on=1;S.px=x;S.py=y;pump(46);K.snd('shake');K.bump(.25)},move(x,y){if(!S.on)return;pump(Math.min(90,Math.hypot(x-S.px,y-S.py)));S.px=x;S.py=y},
  up(){if(!S.on)return;S.on=0;if(S.st!=='spin')return;if(S.warn){S.st='hush';S.t=0;S.cov=1;K.snd('catch')}else if(S.heat>.12){if((S.eu=(S.eu||0)+1)%2)K.say('아직! 더 돌려!',1.1);K.snd('near')}},
  bot(){if(S.st!=='spin')return;if(S.warn)this.up();else{S.on=1;pump(75)}},
  upd(dt){S.age+=dt;S.t+=dt;
   for(const k of S.k){if(k.b>3)continue;k.vy+=560*dt;k.x+=k.vx*dt;k.y+=k.vy*dt;if(k.y>k.g&&k.vy>0){k.y=k.g;k.vy*=-.34;k.vx*=.5;k.b++}}
   if(S.st==='spin'){const v=S.mv/Math.max(dt,.008);S.mv=0;S.w=lerp(S.w,Math.min(1400,v+(S.on?110:0)),Math.min(1,dt*5));const r=S.w/CAP,good=r>.4&&r<1.9,fast=r>=1.9;S.a+=S.w/70*dt*(P2?1.15:1);S.r=r;S.fast=fast&&S.on;
    if(S.on||r>.3){S.ev+=dt;if(good)S.evn+=dt;S.heat+=dt*(good?.14:fast?.115:.055)}else S.heat=Math.max(0,S.heat-dt*.025);
    if(fast&&S.on&&(S.fs=(S.fs||0)+dt)>.5&&S.age-(S.fa||-9)>2.2){S.fa=S.age;S.fs=0;K.say(['살살! 팔 빠진다!','고르게, 고르게!'][S.fn=(S.fn||0)^1],1.1);K.burst(cx+110,cy,10,['#ffc94e','#ffe486','#ffffff'],120)}
    const T2=Math.floor(S.a/3.14);if(T2!==S.turn){S.turn=T2;K.snd('shake');if(S.heat>.4)K.snd('root',S.heat);K.bump(.14+S.heat*.2)}
    if(!S.warn&&S.heat>=T){S.warn=1;S.wt=0;K.snd('whistle');K.snd('ready')}
    if(S.warn){S.heat=Math.max(S.heat,T);S.wt+=dt;if(!S.on){S.st='hush';S.t=0;S.cov=1;K.snd('catch')}else if(S.wt>1.5)bang(0)}}
   else if(S.st==='hush'){S.w=0;if(S.t>.55)bang(1)}
   else if(S.st==='boom'&&S.t>1.5&&!S.fin){S.fin=1;K.finish({w:'doyun',m:S.cov?'glad':'laugh',best:S.best,line:!S.cov?'귀 안 막았죠! 머리에 튀밥 앉았어요!':S.best?'하늘에서 밥이 와요! 엄청 와요!':'와, 하나도 안 무서웠어요. 진짜로요.',top:(g,x,y,w)=>{for(let i=0;i<(S.cov?5:12);i++)kern(g,x-w*.3+rn(i,3)*w*.6,y+10+rn(i,4)*22,i)}})}},
  draw(U){const {g,clock}=U,A=FA(),h=S.heat,calm=U.calm,hot=S.warn&&S.st==='spin',sh=calm||S.st==='boom'?0:Math.round(Math.sin(clock*(hot?70:44))*(hot?3:S.w/CAP*1.6*h)),dy=S.st==='hush'?3:0,x=cx+sh-(P2?8:0),y=cy+6+dy;
   const fig=(n,q)=>{try{return A&&A.fig?A.fig(n,q):null}catch(e){return null}},who=(n,q,X,Y)=>{blob(g,X+5,Y,28,7,'rgba(43,20,64,.34)');const f=fig(n,q);if(f&&f.c)g.drawImage(f.c,Math.round(X-(f.cx||f.c.width/2)),Math.round(Y-(f.foot||f.c.height)))};
   const joy=S.st==='boom'&&S.t>=.35,k=P2?1.2:1.3,bx=cx+(A&&A.popCrew?P2?134:168:P2?W*.36:W*.226),yell=hot||S.st==='hush'||S.st==='boom'&&!joy;
   if(A&&A.popCrew)A.popCrew(g,x,cy,W,S.st==='spin'?(S.a/6.283)*2/3+(S.on?0:clock*.05):clock,{m:yell?.9:h*.62,hit:joy?1:0,phone:P2?1:0,hx:P2?92:97});
   else{who('kid',POSE.kid(k,yell?1:joy?2:h>.45?3:0),P2?cx-W*.37:cx-W*.27,gy+6);who('bonggu',POSE.bonggu(k,yell?1:joy?3:0,Math.floor(((S.a%6.283)+6.283)%6.283/6.283*6)),bx,gy+2)}
   blob(g,cx+6,cy+76,96,12,'rgba(43,20,64,.34)');g.fillStyle='#5c3330';for(let i=0;i<5;i++)g.fillRect(Math.round(cx-42+i*17),cy+66-(i%2)*4,22,7);
   if(S.st!=='boom')for(let i=0;i<11;i++){const f=(9+h*16)*(1+.5*Math.sin(clock*9+i*2.3))+(S.on&&S.r<.4?6:0),X=cx-44+i*8;g.fillStyle='#ea4a2c';g.fillRect(X,Math.round(cy+66-f),7,Math.round(f));g.fillStyle='#ffc94e';g.fillRect(X+2,Math.round(cy+66-f*.55),4,Math.round(f*.55))}
   g.fillStyle=INK;for(const d of [-68,58]){g.fillRect(x+d,y+22,10,52);}g.fillStyle='#6f6478';for(const d of [-66,60])g.fillRect(x+d,y+22,3,52);
   const open=S.st==='boom'&&S.t>.02,mc=A&&A._?mem('drum'+(open?1:0),()=>{const {Px,P}=A,{ell,rr}=A._,q=new Px(196,120);q.part(rr(22,20,150,80,34),P.iron,{r:14,k:1.6,base:.5});q.part(ell(38,60,17,38),P.iron,{r:4,base:.68});if(open)q.part(ell(35,60,13,31),{l:A._.hx('#1c0a12'),c:['#1c0a12','#2b1440','#4a1319'].map(A._.hx)},{r:4,k:-1,base:.3});else{q.part(ell(33,60,6,8),P.iron,{r:2,base:.85})}q.part(ell(158,60,15,36),P.iron,{r:4,base:.6});return q.outline().cv()}):null,s1=1+(calm?0:(K.bp()*.03+(hot?.02+.015*Math.sin(clock*30):0)));
   if(mc)g.drawImage(mc,Math.round(x-98*s1),Math.round(y-60*s1),mc.width*s1,mc.height*s1);
   /* 도는 통: 못 자국이 위에서 아래로 흐른다. 달수록 배가 붉어진다 */ if(S.st!=='boom')for(let i=0;i<18;i++){g.globalAlpha=clamp((h-.25)*1.1,0,.75)*(i/18)**2;g.fillStyle=i>12?'#ff8a3a':'#ea4a2c';g.fillRect(Math.round(x-54+(i>14?(i-14)*4:0)),Math.round(y+2+i*2),108-(i>14?(i-14)*8:0),2)}g.globalAlpha=1;for(let i=0;i<8;i++){const a=S.a*.9+i*.785,c=Math.cos(a);if(c<.12)continue;const Y=y+Math.sin(a)*32;for(const d of [-38,0,38]){g.fillStyle=INK;g.fillRect(Math.round(x+d)-3,Math.round(Y)-1,7,Math.max(2,Math.round(5*c)));g.fillStyle=c>.7?'#dbe8f4':'#a99fb4';g.fillRect(Math.round(x+d)-2,Math.round(Y)-1,5,Math.max(1,Math.round(3*c)))}}
   /* 손잡이 */ const hx=x+74,hy=y,ex=hx+18+Math.cos(S.a)*7,ey=hy+Math.sin(S.a)*27;g.fillStyle=INK;g.fillRect(hx-4,hy-5,20,10);g.fillStyle='#8f86a0';g.fillRect(hx-3,hy-4,18,4);for(let i=0;i<=8;i++){const u=i/8;g.fillStyle=INK;g.fillRect(Math.round(lerp(hx+14,ex,u))-4,Math.round(lerp(hy,ey,u))-4,8,8)}for(let i=0;i<=8;i++){const u=i/8;g.fillStyle='#8f86a0';g.fillRect(Math.round(lerp(hx+14,ex,u))-2,Math.round(lerp(hy,ey,u))-3,4,5)}g.fillStyle=INK;g.fillRect(Math.round(ex)-3,Math.round(ey)-7,24,14);g.fillStyle='#c9713e';g.fillRect(Math.round(ex)-1,Math.round(ey)-5,20,10);g.fillStyle='#f0a868';g.fillRect(Math.round(ex)-1,Math.round(ey)-5,20,3);
   if(S.st==='spin'&&!S.on&&S.heat<.12){const a=clock*3.4;ART().icon&&ART().icon(g,'hand',ex+4+Math.cos(a)*10,ey+2+Math.sin(a)*16,2)}
   /* 압력 바늘: 붉은 데까지 가면 터진다 */ const dx=Math.round(x-4),dg=Math.round(y-64);g.fillStyle=INK;g.fillRect(dx-4,dg+16,9,14);blob(g,dx,dg,24,23,INK);blob(g,dx,dg,21,20,CREAM);for(let i=0;i<=22;i++){const u=i/22,a=lerp(2.5,6.92,u);g.fillStyle=u>=T-.02?'#d8262a':u>.5?'#f3c24f':'#8ab85a';g.fillRect(Math.round(dx+Math.cos(a)*16)-2,Math.round(dg+Math.sin(a)*15)-2,5,5)}const na=lerp(2.5,6.92,clamp(h,0,1))+(calm?0:Math.sin(clock*40)*(hot?.12:.03*h));for(let r=0;r<14;r+=1.5){g.fillStyle=INK;g.fillRect(Math.round(dx+Math.cos(na)*r)-1,Math.round(dg+Math.sin(na)*r)-1,3,3)}blob(g,dx,dg,3,3,'#bd343b');
   if(A&&A.smoke&&S.st!=='boom'){A.smoke(g,x+44,y-46,clock,1.2+h*2.6,8);if(hot)for(const d of [-60,-20,70])A.smoke(g,x+d,y-40,clock*1.8+d,3,8)}
   if(S.st==='boom'&&A&&A.smoke&&S.t<2)for(let i=0;i<5;i++)A.smoke(g,x-110+i*14,y+10-i*9,clock*1.3+i,3.6,9);
   for(const q of S.k)kern(g,q.x,q.y,q.i);if(joy&&!S.cov)for(let i=0;i<7;i++)kern(g,bx-16+rn(i,2)*30,gy-(P2?136:146)+rn(i,3)*10,i);
   if(hot||S.st==='hush'){const F=U.L.f,t=S.st==='hush'?'귀 막아!':'뻥이—',X=P2?cx+W*.2:bx-10,Y=gy-(P2?200:186)+(calm?0:Math.sin(clock*24)*2);U.tx(t,X,Y,F.x,'#ffe486','center',{ol:INK})}
   if(S.st==='hush'){const q=clamp(S.t*5,0,1);for(const s of [0,1])for(let i=0;i<7;i++){g.globalAlpha=.13*q;g.fillStyle='#2b1440';const w=W*(.05+.035*i);g.fillRect(s?W-w:0,0,w,H)}g.globalAlpha=1}
   if(S.st==='boom'){if(S.t<.22&&!calm){g.globalAlpha=1-S.t*4.5;g.fillStyle=CREAM;g.fillRect(0,0,W,H);g.globalAlpha=1}if(S.t<1.35){const F=U.L.f,z=S.t<.14?1.7-S.t*5:1;U.tx('뻥!',cx,cy-(P2?170:146),F.x*1.5*z,CREAM,'center',{ol:INK})}}}}}
window.TBFeel={EAT,taste:(id,K)=>taste(id,K),tteok,popcorn,react,warm};
})();
