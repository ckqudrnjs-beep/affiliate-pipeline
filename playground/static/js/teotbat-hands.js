/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 손놀이 둘째 묶음(teotbat-feel.js 다음에 읽는다. 단계 모양·연장 K 는 그 파일과 같다)
   bury 7일 준호와 비닐 끝 묻기: 풀이 누우면 꾹, 바람이 자면 떼고 한 걸음 옆으로. 못 밟으면 준호가 엎드려 막는다
   root 12일 마른 뿌리 번갈아 뽑기: 준호가 당기면 쉬고, 준호가 숨 쉬면 꾹. 어긋나면 둘 다 엉덩방아. 뿌리는 어차피 뽑힌다
   dry  14일 젖은 사진 눌러 말리기 · pack 6일 버스 창에서 짐 받기 · plant 24일 할머니와 감자 심기
   지는 일이 없다. 때는 눈금이 아니라 풀·바람 소리·사람 몸짓이 알려 준다 */
(function(){'use strict';
const FE=window.TBFeel;if(!FE||!FE.kit)return;
const {clamp,lerp,rnd,rn,blob,mem,FA,ART,side,puffs,faceJobs,INK,CREAM}=FE.kit,WARM=FE.MORE={};
// ───────── 사람: 일꾼이 굽는 몸짓이 아직 안 왔으면 잠깐 앞 몸짓으로 버틴다(그 자리에서 굽느라 멈칫하지 않게)
const LASTF={},T0={};function man(g,n,q,x,y,o){o=o||{};const A=FA();if(!A||!A.fig)return;const id=['fig',n,JSON.stringify(q)].join(),C=A._&&A._.cache;let f=null;
 if(C&&!C[id]&&window.TBBake&&TBBake.on&&LASTF[n]){T0[id]=T0[id]||performance.now();if(performance.now()-T0[id]<1500)f=LASTF[n]}
 if(!f)try{f=A.fig(n,q)}catch(e){}if(!f||!f.c)return;LASTF[n]=f;const cx=f.cx||f.c.width/2,ft=f.foot||f.c.height;if(!o.ns)blob(g,x+4,y,o.sw||30,(o.sw||30)*.24,'rgba(43,20,64,.34)');
 if(o.rot){g.save();g.translate(Math.round(x),Math.round(y-(o.dy||0)));g.rotate(o.rot);g.drawImage(f.c,-Math.round(cx),-Math.round(ft));g.restore()}else g.drawImage(f.c,Math.round(x-cx),Math.round(y-ft-(o.dy||0)))}
const figJobs=l=>{if(window.TBBake&&TBBake.on){TBBake.figs(l.map(([n,q])=>['fig',n,q]));return []}return l.map(([n,q])=>()=>{const A=FA();if(!A||!A.fig)return 1;A.fig(n,q)})};
const px=(k,w,h,f)=>{const A=FA();return A&&A._?mem(k,()=>{const s=new A.Px(w,h);f(s,A.P,A._);return s.outline().cv()}):null};
const ramp=(A,...c)=>({l:A.hx(c[0]),c:c.slice(1).map(A.hx)});
// 바람 줄기: q 세기
function gale(g,W,H,t,q){if(q<.08)return;g.fillStyle='#ffffff';const n=Math.round(26*q);for(let i=0;i<n;i++){const v=300+rn(i,41)*320,x=(rn(i,42)*(W+240)+t*v)%(W+240)-120,y=H*(.12+rn(i,43)*.72)+Math.sin(t*3+i)*7,l=20+rn(i,44)*60*q;g.globalAlpha=.35+.3*q;g.fillRect(Math.round(x),Math.round(y),Math.round(l),1);g.fillRect(Math.round(x+l*.6),Math.round(y)-1,Math.round(l*.35),2)}
 for(let i=0;i<7*q;i++){const v=240+rn(i,51)*160,x=(rn(i,52)*(W+100)+t*v)%(W+100)-50,y=H*(.3+rn(i,53)*.5)+Math.sin(t*5+i*2)*16;g.globalAlpha=1;g.fillStyle=INK;g.fillRect(Math.round(x)-1,Math.round(y)-1,8,5);g.fillStyle=i%2?'#c9a24e':'#8ab85a';g.fillRect(Math.round(x),Math.round(y),6,3)}g.globalAlpha=1}
// 풀 한 포기: a 눕는 만큼(0 곧게 ~ 1 거의 눕기)
function tuft(g,x,y,a,i,t){for(let b=0;b<6;b++){const h=15+rn(i,b+1)*13,sp=(b-2.5)*3.4,q=a*1.15+Math.sin(t*(4+a*13)+i+b)*(.05+.1*a);let X=x+sp,Y=y;const c=(i+b)%4===0?'#c9a24e':b%2?'#5f9a45':'#86bd5c';for(const [col,o] of [[INK,1],[c,0]]){g.fillStyle=col;for(let s=0;s<9;s++){const u=s/9,k=u*u*.95+u*.35,Xx=X+sp*u*.7+k*h*q,Yy=Y-h*u*(1-.5*Math.min(1,q*u*1.1));g.fillRect(Math.round(Xx)-o,Math.round(Yy)-3-o,(s>6?2:3)+o*2,4+o*2)}}}}

// ───────── 7일. 비닐 끝 묻기
const ks=P2=>P2?1.25:1.35,BM={walk:P=>({k:ks(P),turn:1,legs:'stand',mood:'smile',arms:'down'}),set:P=>({k:ks(P),turn:1,legs:'stand',mood:'look',arms:'hips'}),press:P=>({k:ks(P),turn:1,legs:'squat',mood:'firm',arms:'hips',lean:5}),joy:P=>({k:ks(P),turn:1,legs:'stand',mood:'laugh',arms:'up'})},
 BJ={hold:P=>({k:ks(P),turn:-1,legs:'squat',mood:'tense',arms:'plant'}),easy:P=>({k:ks(P),turn:-1,legs:'squat',mood:'smile',arms:'plant'}),call:P=>({k:ks(P),turn:-1,legs:'stand',mood:'oh',arms:'waveL'}),dive:P=>({k:ks(P),turn:-1,legs:'stand',mood:'tense',arms:'up'}),joy:P=>({k:ks(P),turn:-1,legs:'stand',mood:'laugh',arms:'up'})};
const leaf=()=>px('buryleaf',46,34,(s,P,{ell,rot,cap})=>{for(const [a,x,y] of [[-.9,11,17],[.9,35,17],[-.35,17,11],[.4,29,11],[0,23,17]])s.part(rot(x,y,6,11,a),P.leaf,{r:3,k:1.7,base:.55});s.part(ell(23,24,5,5),P.red,{r:2,k:1.8,base:.55});s.part(cap(20,19,26,19,2,2),P.lime,{r:1})});
const mound=()=>px('burymound',74,30,(s,P,{ell,or})=>{s.part(or(ell(37,18,33,9),ell(24,14,16,9),ell(50,14,17,9)),P.soil,{r:5,k:1.7,base:.62});for(const [x,y] of [[14,17],[31,10],[47,18],[60,14]])s.part(ell(x,y,4,2.6),P.soil,{r:1,base:.85})});
WARM.bury=P2=>{const J=figJobs([['me',BM.walk(P2)],['junho',BJ.easy(P2)],['me',BM.press(P2)],['junho',BJ.hold(P2)],['me',BM.set(P2)],['junho',BJ.call(P2)],['junho',BJ.dive(P2)],['me',BM.joy(P2)],['junho',BJ.joy(P2)]]);J.push(()=>{if(!leaf())return 1},()=>{mound()},...faceJobs('junho',['wait','near','wow','glad','laugh']));return J};
FE.bury=K=>{const {cy,P2,W,H}=K,N=4,gy=cy+(P2?84:78),x0=P2?W*.15:W*.13,gap=P2?W*.19:W*.137,xs=[0,1,2,3].map(i=>x0+gap*i),S={st:'calm',i:0,t:0,age:0,on:0,w:.05,x:xs[0],jx:xs[0]+gap,q:[0,0,0,0],p:0,open:0,fl:0,miss:0,best:0,face:'wait',ft:9,line:'',lt:0,chew:0,lean:0,dive:-1,gu:0,hx:0,fin:0};
 const face=f=>{if(S.face!==f){S.face=f;S.ft=0}},talk=(s,t)=>{S.line=s;S.lt=t||1.4;S.chew=.6},go=st=>{S.st=st;S.t=0},calm=()=>[.95,.8,1.15,.7][S.i%4],GU=[1.25,1.35,1.05,1.5];
 const step=()=>{go('step');S.on=0;S.fx=S.x;K.snd('step');if(S.i+1<N)K.snd('note',S.i*2+1)};
 const sit=()=>{S.q[S.i]=S.fl?.7:1;if(!S.fl){if(S.nice)S.best++;K.snd('plant');K.snd('note',S.i*2+2);K.stars(S.x,gy-8,S.nice?9:5);if(S.nice)K.snd('ready');face('glad')}};
 return {S,tip:null,down(){if(S.on||S.fin)return;S.on=1;S.hx=.2;K.snd('thunk');K.bump(.35);K.burst(S.x,gy+4,7,['#8a5340','#6f4034','#c9a67a'],60);if(S.st==='gust')S.nice=S.t<.42;if(S.st==='warn')S.nice=1},move(){},up(){if(!S.on)return;S.on=0;K.snd('press')},
  bot(){if((S.st==='gust')&&!S.on&&!S.fl)this.down();else if(S.on&&S.st==='let')this.up()},
  upd(dt){S.t+=dt;S.age+=dt;S.ft+=dt;S.lt-=dt;S.chew-=dt;S.hx=Math.max(0,S.hx-dt);S.lean=lerp(S.lean,S.face==='near'?1.2:0,Math.min(1,dt*9));
   const tw=S.st==='gust'?1:S.st==='warn'?.42:S.st==='fake'?.5*Math.sin(Math.min(1,S.t/.55)*3.14):S.st==='last'?(S.t<1.15?1:.1):.05;S.w=lerp(S.w,tw,Math.min(1,dt*(tw>S.w?7:4.5)));
   if(S.w>.3){S.gu-=dt;if(S.gu<=0){S.gu=.34;K.snd('gust',S.w)}}
   if(S.st==='calm'){if(S.t>calm()){if(S.i===1&&!S.fk){S.fk=1;go('fake');talk('지금이에요!',1);face('wow');K.snd('gust',.3)}else{go('warn');face('near')}}}
   else if(S.st==='fake'){if(S.t>.95){go('warn');talk('…아니, 지금요!',1.5);face('near')}}
   else if(S.st==='warn'){if(S.t>.36){go('gust');S.open=0;S.fl=0;S.p=0;face('wow');if(S.on)S.nice=1}}
   else if(S.st==='gust'){if(S.on){S.p=Math.min(1,S.p+dt/GU[S.i]*1.15);S.tk=(S.tk||0)-dt;if(S.tk<=0){S.tk=.16;K.snd('root',S.p);K.burst(S.x+rnd(-16,16),gy+2,2,['#8a5340','#c9a67a'],40)}}else if(!S.fl){S.open+=dt;if(S.open>(S.miss>=2?.95:S.miss?.75:.62)){S.fl=1;S.miss++;S.dv=0;K.snd('brush');K.snd('bounce');K.bump(.8);face('laugh');K.say(['준호가 몸으로 막았다!','또 엎드렸다!','오늘은 준호가 이불이다!'][(S.miss-1)%3],1.3)}}
     if(S.fl){const o=S.dv;S.dv=Math.min(1,S.dv+dt*4);if(o<1&&S.dv>=1){K.snd('thunk');K.burst(S.x+6,gy+2,16,['#8a5340','#c9a67a',CREAM],110)}}
     if(S.t>GU[S.i]+(S.fl?.25:0)){if(S.on){go('let');face('glad');K.snd('ready');if(!S.i)K.say('바람이 잔다. 떼고 옆으로!',1.3)}else{sit();step()}}}
   else if(S.st==='let'){if(!S.on||S.t>1.7){sit();step()}}
   else if(S.st==='step'){const u=clamp(S.t/.4,0,1);if(S.i+1<N)S.x=lerp(xs[S.i],xs[S.i+1],u);if(u>=1){S.fl=0;S.p=0;if(S.i+1<N){S.i++;S.x=xs[S.i];go('calm');face('wait')}else{go('last');face('near')}}const j=xs[Math.min(N-1,S.i+1)]+gap;S.jx=lerp(S.jx,j,Math.min(1,dt*9))}
   else if(S.st==='last'&&S.t>1.5&&!S.fin){S.fin=1;face('glad');K.snd('nice');K.done('안 날아간다!')}},
  draw(U){const {g,clock:t}=U,calm=U.calm,w=S.w*(calm?.5:1),A=FA(),lf=leaf(),md=mound(),bk=gy-(P2?66:60),end=xs[N-1]+gap*.5,joy=S.fin;
   // 이랑과 딸기 잎(비닐이 들리면 그대로 보인다)
   g.fillStyle=INK;g.fillRect(0,bk+22,W,gy-bk-12);g.fillStyle='#6f4034';g.fillRect(0,bk+24,W,gy-bk-16);g.fillStyle='#8a5340';for(let x=0;x<W;x+=22)g.fillRect(x+rn(x,2)*8|0,bk+30+rn(x,3)*22|0,9,3);
   if(lf)for(let i=0,x=6;x<W;x+=P2?44:52,i++)g.drawImage(lf,Math.round(x-23+rn(i,6)*8+w*4*Math.sin(t*9+i)),gy-40+(i%2)*5);
   const loose=x=>{if(x>end||x<xs[0]-gap*.5)return 0;const i=clamp(Math.round((x-xs[0])/gap),0,N-1);return S.q[i]?0:1},pin=x=>{let k=1;if(S.on||S.fl&&S.dv>=1)k=Math.min(k,clamp((Math.abs(x-S.x)-10)/46,0,1));if(S.st!=='step'&&!S.fl)k=Math.min(k,clamp((Math.abs(x-S.jx+16)-8)/40,0,1));return k};
   let pe=null;for(let x=0;x<W;x+=6){const u=loose(x)*pin(x),b=w*(8+6*Math.sin(x*.035-t*7))*(.35+.65*u)+Math.sin(x*.05+t*1.5)*1.2,top=Math.round(bk-b),lift=u*w*(24+13*Math.sin(x*.05-t*10)+6*Math.sin(x*.13-t*17)),e=Math.round(gy-2-Math.max(0,lift)),rib=x%78<6;
    g.globalAlpha=.9;g.fillStyle=INK;g.fillRect(x,top-2,6,2);g.globalAlpha=.94;g.fillStyle='#f3f8fb';g.fillRect(x,top,6,5);g.globalAlpha=.66;g.fillStyle=rib?'#ffffff':'#cfe0ef';g.fillRect(x,top+5,6,Math.max(0,e-top-5));
    g.globalAlpha=.6;g.fillStyle='#ffffff';const r1=top+14+((x*7)%23)+Math.sin(x*.08-t*6*w)*4;if(r1<e-4)g.fillRect(x,Math.round(r1),6,3);g.fillStyle='#8fb0d0';const r2=e-8-Math.sin(x*.1-t*8*w)*3;g.fillRect(x,Math.round(r2),6,2);g.globalAlpha=1;g.fillStyle=INK;g.fillRect(x,e,6,2);g.fillStyle='#6a8abb';g.fillRect(x,e-3,6,3);if(pe!==null&&Math.abs(pe-e)>2){g.fillStyle=INK;g.fillRect(x-1,Math.min(pe,e),2,Math.abs(pe-e))}pe=e}
   if(md){for(let x=xs[0]-gap;x>-60;x-=48)g.drawImage(md,Math.round(x-37),gy-16);for(let x=end+34;x<W+40;x+=48)g.drawImage(md,Math.round(x-37),gy-16);xs.forEach((x,i)=>{const p=S.q[i]||(i===S.i&&!S.fl?S.p*.8:0);if(p>.05){const h=Math.round(md.height*p);for(const d of [-gap*.28,gap*.28]){g.drawImage(md,0,0,md.width,Math.max(1,h),Math.round(x+d-37),gy+14-h,md.width,Math.max(1,h))}}})}
   // 사람
   const jw=Math.max(P2?345:470,0);let dv=null;const jx=Math.min(S.jx,jw),sq=S.on?(calm?0:Math.sin(t*34)*S.w*1.3):0;
   if(S.fl||S.st==='step'&&S.dv>0&&S.fl){const u=S.dv,X=lerp(jx,S.x+(P2?98:122),u),Y=gy+22-Math.sin(u*3.14)*46;dv=()=>man(g,'junho',BJ.dive(P2),X,Y,{rot:-1.5708*clamp(u*1.3,0,1),sw:u<.8?30:1})}
   else man(g,'junho',joy?BJ.joy(P2):S.st==='fake'||S.st==='warn'&&S.lt>0?BJ.call(P2):S.w>.4?BJ.hold(P2):BJ.easy(P2),jx,gy+14,{dy:joy?Math.abs(Math.sin(t*7))*9:0});
   man(g,'me',joy||dv&&S.dv<1?BM.joy(P2):S.on?BM.press(P2):S.st==='step'?BM.walk(P2):S.w>.3?BM.set(P2):BM.walk(P2),S.x-(S.on?4:14)+sq,gy+(S.on?12:16),{dy:dv?Math.sin(S.dv*3.14)*14:joy?Math.abs(Math.sin(t*7+1))*9:S.st==='step'?Math.abs(Math.sin(S.t*16))*5:0});
   if(dv)dv();
   // 앞쪽 풀: 바람을 미리 알려 준다
   for(let i=0,x=10;x<W;x+=P2?39:43,i++)tuft(g,x+rn(i,9)*12,gy+34+(i%3)*(P2?16:7),clamp(S.w*1.05,0,1),i,t);
   if(!calm)gale(g,W,H,t,S.w);else if(S.w>.3)gale(g,W,H,t*.4,S.w*.4);
   if(ART().icon&&!S.fin){const hot=S.st==='gust'&&!S.on&&!S.fl;if(hot||S.st==='warn'){ART().icon(g,'hand',S.x-24,gy-(P2?176:190)+Math.sin(t*(hot?14:6))*(hot?6:3),2)}else if(S.st==='let')ART().icon(g,'arrow',S.x+(P2?24:34),gy-62+Math.sin(t*10)*4,2)}
   if(!K.over())side(U,K,S,'junho')}}};

// ───────── 12일. 마른 뿌리 번갈아 뽑기
const kr=P2=>P2?1.3:1.4,RP={rest:(P,s)=>({k:kr(P),turn:s,legs:'stand',mood:s>0?'look':'oh',arms:s>0?[[-4,16,20,26],[20,16,28,24]]:[[-20,16,-28,24],[4,16,-20,26]],lean:s*5}),pull:(P,s)=>({k:kr(P),turn:s,legs:'stand',mood:'s3',arms:s>0?[[-2,12,22,20],[22,10,31,17]]:[[-22,10,-31,17],[2,12,-22,20]],lean:-s*9,tilt:-s*.1}),slip:(P,s)=>({k:kr(P),turn:s,legs:'stand',mood:'s2',arms:'up',lean:-s*8}),bump:(P,s)=>({k:kr(P),turn:s,mood:'laugh',arms:'rest'}),joy:(P,s)=>({k:kr(P),turn:s,legs:'stand',mood:'laugh',arms:s>0?'cheer':'waveL'})};
const rootC=()=>px('rootc',150,170,(s,P,A)=>{const {cap,ell,rot,or}=A,R=ramp(A,'#3d2027','#6f4034','#96603c','#c08a54','#e2b478'),D=ramp(A,'#6a4a24','#a5803e','#c9a24e','#e6c878','#f7e6a8');
 for(const [x,y,u,v,r,q] of [[70,84,38,112,6,2],[38,112,18,120,2.4,1],[38,112,34,136,2.4,1],[80,84,112,108,6,2],[112,108,134,112,2.4,1],[112,108,116,134,2.4,1],[72,100,62,146,5,2],[80,100,90,150,5,1.6],[62,146,52,160,1.8,1]])s.part(cap(x,y,u,v,r,q),R,{r:2,k:1.6,base:.5});
 s.part(or(cap(75,66,75,116,17,8),ell(75,72,21,14)),R,{r:7,k:1.7,base:.55});for(const [x,y] of [[64,84],[82,92],[72,104],[86,76]])s.part(cap(x-5,y,x+5,y+1,1,1),ramp(A,'#3d2027','#3d2027','#6f4034'),{r:1,line:false});
 for(let i=0;i<13;i++){const a=-1.57+(i-6)*.2,l=34+((i*7)%5)*6;s.part(cap(75+(i-6)*1.8,62,75+Math.cos(a)*l*1.1,62+Math.sin(a)*l,3,1),D,{r:1,k:1.6,base:i%2?.45:.65})}
 s.part(ell(75,60,17,7),D,{r:3,base:.5});for(const [x,y,r] of [[50,104,6],[98,98,7],[70,132,6],[84,118,5]])s.part(ell(x,y,r,r*.8),P.soil,{r:2,k:1.7,base:.6})});
// 옛 숟가락: 흙 묻은 놋숟가락. 12일에 뿌리에 딸려 나오고, 23일 상 위에 말없이 놓인다
const spoon=()=>px('oldspoon',66,24,(s,P,A)=>{const {cap,ell}=A,B=ramp(A,'#3d2a12','#7a5a24','#ac8434','#d6b454','#fbeeb0');s.part(cap(22,12,60,10,2,2.8),B,{r:2,k:1.7,base:.55});s.part(ell(13,12,11,8),B,{r:4,k:1.8,base:.6});s.part(ell(13,12.6,7.4,5),B,{r:3,k:-1.3,base:.42,line:false});s.part(ell(60,10,3.6,3.2),B,{r:1,base:.7})});
FE.spoon=spoon;
const clod=()=>px('rootclod',120,40,(s,P,{ell,or})=>{s.part(or(ell(60,24,54,13),ell(34,18,24,12),ell(88,18,24,12)),P.soil,{r:6,k:1.7,base:.6});for(const [x,y] of [[20,22],[44,14],[66,28],[82,14],[101,23]])s.part(ell(x,y,5.4,3.4),P.soil,{r:2,base:.85})});
WARM.root=P2=>{const J=figJobs([].concat(...['rest','pull','bump','slip','joy'].map(m=>[['me',RP[m](P2,1)],['junho',RP[m](P2,-1)]])));J.push(()=>{if(!rootC())return 1},()=>{spoon()},()=>{clod()},...puffs([1,1.5]),...faceJobs('junho',['wait','near','glad','laugh','wow']));return J};
FE.root=K=>{const {cx,cy,P2,W}=K,gy=cy+(P2?92:84),dx=P2?82:98,S={st:'his',t:0,age:0,on:0,n:0,r:0,miss:0,h:0,rise:0,wob:0,face:'near',ft:9,line:'',lt:0,chew:0,lean:0,pu:0,fin:0,cl:0};
 const face=f=>{if(S.face!==f){S.face=f;S.ft=0}},go=st=>{S.st=st;S.t=0},his=()=>[.95,.8,1.1,.75,.9][S.r%5],mine=()=>S.miss?1.5:1.2,need=()=>S.miss?.42:.55;
 const pop=()=>{S.on=0;S.bad=S.miss>=2;go('pop');face('wow');K.snd('pull');K.snd('poof');K.bump(1);K.burst(cx,gy-10,34,['#8a5340','#6f4034','#c9a67a','#c9a24e'],190);K.stars(cx,gy-60,12)};
 return {S,tip:null,down(){if(S.on||S.st==='pop')return;S.on=1;K.snd('press');K.bump(.3);if(S.st==='his'){S.cl=.45;S.cn=(S.cn||0)+1;K.snd('near');if(S.cn%2)K.say('같이 당기면 안 빠진다. 준호가 숨 쉴 때!',1.3)}},move(){},up(){if(!S.on)return;S.on=0},
  bot(){if(S.st==='his'&&S.on)this.up();else if(S.st==='mine'&&!S.on&&!S.ok)this.down();else if(S.ok&&S.on)this.up()},
  upd(dt){S.t+=dt;S.age+=dt;S.ft+=dt;S.lt-=dt;S.chew-=dt;S.cl=Math.max(0,S.cl-dt);S.wob=Math.max(0,S.wob-dt*3);S.lean=lerp(S.lean,S.st==='his'?1:0,Math.min(1,dt*9));
   const tr=S.st==='pop'?0:S.n+(S.st==='mine'?S.h/need()*.8:0);S.rise=lerp(S.rise,tr,Math.min(1,dt*10));S.tk=(S.tk||0)-dt;
   if(S.st==='his'){if(S.tk<=0){S.tk=.17;K.snd('root',.25+S.n*.2);K.burst(cx+rnd(-30,30),gy-6,2,['#8a5340','#c9a67a'],40)}if(S.t>his()){go('mine');S.h=0;S.ok=0;face('wait');S.line='후우…';S.lt=.9;S.chew=.4;K.snd('puff');S.pu=S.age}}
   else if(S.st==='mine'){if(S.on&&!S.ok){S.h+=dt;if(S.tk<=0){S.tk=.13;K.snd('root',.4+S.h);K.burst(cx+rnd(-34,34),gy-6,3,['#8a5340','#c9a67a','#c9a24e'],60)}if(S.h>=need()){S.ok=1;S.n++;S.wob=1;face('glad');K.snd('thunk');K.snd('note',S.n*2);K.bump(.8);K.burst(cx,gy-8,14,['#8a5340','#6f4034','#c9a67a'],110);if(S.n>=3){pop();return}K.say(['','들썩!','거의 다!'][S.n],.9)}}
     if(S.ok&&S.t>.45&&S.h>=need()&&(S.okT=(S.okT||0)+dt)>.32||S.t>mine()){S.okT=0;if(!S.ok){S.miss++;face('laugh');K.snd('nope')}S.r++;if(S.r>=5){pop();return}go('his');face('near');S.on=S.on&&0}}
   else if(S.st==='pop'){if(S.t>.22&&!S.th){S.th=1;K.snd('bounce');if(S.bad){K.snd('thunk');K.burst(cx-dx-24,gy,10,['#c9a67a',CREAM],80);K.burst(cx+dx+24,gy,10,['#c9a67a',CREAM],80)}}if(S.t>.62)face('glad');if(S.t>.85&&!S.sp){S.sp=1;K.snd('spoon');K.snd('ready')}if(S.t>2.15&&!S.fin){S.fin=1;K.snd('nice');K.done('쑥!',gy+(P2?56:30))}}},
  draw(U){const {g,clock:t}=U,calm=U.calm,rt=rootC(),cl=clod(),sp=spoon(),A=FA(),pop=S.st==='pop',hp=S.st==='his'&&S.t>.05,mp=S.on&&!pop,sh=calm?0:Math.sin(t*40),tug=hp?1:0,mt=mp&&S.st==='mine'&&!S.ok?1:0;
   const sway=(tug-mt)*4+(mp&&hp?sh*3:0)+(tug||mt?sh*.8:0),rise=S.rise*15,rx=cx+sway,kv=kr(P2);
   // 땅과 구멍
   blob(g,cx,gy+3,P2?84:98,13,'rgba(43,20,64,.3)');blob(g,cx,gy-2,48,9,INK);blob(g,cx,gy-1,45,7,'#4a2a24');
   // 당기는 줄기: 손에서 뿌리까지
   if(!pop){const Y1=gy-Math.round(34*kv),crown=gy-12-rise;for(const s of [-1,1]){const me=s<0,p=me?mt:tug,hx=cx+s*(dx-28*kv+(p?2:0)),hy=Y1+(p?-5*kv:0);for(let i=0;i<=13;i++){const u=i/13,x=lerp(rx+s*9,hx,u),y=lerp(crown,hy,u)+Math.sin(u*3.14)*(p?0:9);for(const [c,o] of [[INK,1],[i%3?'#c9a24e':'#e6c878',0]]){g.fillStyle=c;g.fillRect(Math.round(x)-3-o,Math.round(y)-2-o,6+o*2,5+o*2)}}}}
   if(!pop&&rt){g.save();g.beginPath();g.rect(0,0,W,gy+3);g.clip();g.drawImage(rt,Math.round(rx-75),Math.round(gy-66-rise));g.restore()}
   if(cl&&!pop){const k=S.n;g.drawImage(cl,Math.round(cx-60-k*5),gy-20-k);if(k)for(let i=0;i<k*3;i++){g.fillStyle=INK;const a=(i/(k*3)-.5)*2.4;g.fillRect(Math.round(cx+Math.sin(a)*56)-8,gy+8+(i%2)*5,16,2)}}
   const J=pop?Math.min(1,S.t/.3):0,off=pop?(S.bad?26:12)*J:0,fall=pop&&S.bad&&S.t>.2,joy=pop&&!S.bad&&S.t>.5,sl=S.cl>0&&hp;
   const pose=(s,p)=>pop?(fall?RP.bump(P2,s):joy?RP.joy(P2,s):RP.slip(P2,s)):p?RP.pull(P2,s):RP.rest(P2,s);
   const hop=pop?Math.sin(clamp(S.t/.3,0,1)*3.14)*20+(joy?Math.abs(Math.sin(t*7))*6:0):0;
   man(g,'junho',pose(-1,tug),cx+dx+tug*5+off+(tug?sh*1.2:0)+(sl?sh*2:0),gy+13,{dy:hop});man(g,'me',pose(1,mt||sl),cx-dx-mt*5-off+(mt?sh*1.2:0)+(sl?sh*2:0),gy+13,{dy:hop});
   if(S.st==='mine'&&S.t<.7&&A&&A.smoke){g.globalAlpha=1;const u=S.t/.7;for(const [a,b,r] of [[10,0,7],[20,-4,5],[28,2,4]]){g.globalAlpha=.85*(1-u);blob(g,cx+dx-26-a*(.5+u),gy-88*kv+22+b-u*10,r+u*4,r*.8+u*3,'#ffffff')}g.globalAlpha=1}
   if(pop&&rt){const u=clamp(S.t/.5,0,1),e=1-(1-u)**2,Y=lerp(gy-66,gy-(P2?250:214),e)+Math.sin(t*3)*3*(u>=1),a=(1-e)*.9*(S.bad?1:-1);g.save();g.translate(cx,Math.round(Y+70));if(Math.abs(a)>.02)g.rotate(a);g.drawImage(rt,-75,-70);g.restore();for(let i=0;i<4;i++){const q=(S.t*1.4+i*.27)%1;g.globalAlpha=1-q;blob(g,cx-28+i*19,Y+130+q*70,3,2.4,'#6f4034')}g.globalAlpha=1;if(cl)g.drawImage(cl,cx-60,gy-16);
    // 뿌리 끝에 걸린 숟가락
    if(sp){const w=calm?0:Math.sin(S.t*5)*.34*Math.max(.25,1.6-S.t*.6),X=cx+38,Yy=Math.round(Y+106);g.save();g.translate(X,Yy);g.rotate(1.35+w);g.scale(1.25,1.25);g.drawImage(sp,-60,-10);g.restore();if(S.t>.8){const q=(S.t*1.1)%1,s=Math.round(Math.sin(q*3.14)*9),gx=X-12-Math.round(w*52),gyy=Yy-0+66;g.fillStyle='#ffffff';g.fillRect(gx-s,gyy-1,s*2+1,3);g.fillRect(gx-1,gyy-s,3,s*2+1)}}}
   if(ART().icon&&S.st==='mine'&&!S.on&&!S.ok)ART().icon(g,'hand',cx-dx-10,gy-(P2?196:206)+Math.sin(t*12)*5,2);
   if(!K.over())side(U,K,S,'junho')}}};

// ───────── 14일. 젖은 사진 눌러 말리기: 천이 물을 다 먹으면 뗀다. 얼굴이 하나씩 나온다. 맨 끝 두 사람은 끝까지 축축하다(그림에도 누구인지 넣지 않는다)
const DG=P2=>P2?{w:352,h:240,k:1.42,s:62,e:88,ft:198}:{w:470,h:226,k:1.85,s:86,e:98,ft:204},FACES=[['jeongho',{mood:'smile',arms:'down',tilt:-.05}],['sunja',{mood:'smile',arms:'lap',blink:1,tilt:.12}],['halmoni',{mood:'laugh',arms:'lap'}],['bonggu',{mood:'laugh',arms:'up'}]],FQ=(i,P2)=>Object.assign({k:DG(P2).k,legs:'none'},FACES[i][1]);
const SEPIA=['#5a4038','#7d5c4a','#a3805f','#c6a67c','#e2caa0','#f5e6c4'].map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))),BY4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function photo(P2){const A=FA();if(!A||!A.fig)return null;return mem('dryph'+P2,()=>{const D=DG(P2),iw=D.w-24,ih=D.h-44,c=document.createElement('canvas');c.width=iw;c.height=ih;const g=c.getContext('2d',{willReadFrequently:true});
 g.fillStyle='#fff7e2';g.fillRect(0,0,iw,ih);g.fillStyle='#d9c6b0';for(let x=0;x<iw;x+=4)g.fillRect(x,ih*.3-Math.round(12*Math.sin(x*.02)+8*Math.sin(x*.07)),4,ih);const ry=Math.round(ih*.16),rh=Math.round(ih*.2);
 for(let y=0;y<rh;y++){const u=y/rh,x0=iw*.1-u*u*iw*.07;g.fillStyle=y%6<2?'#4a3a3a':'#7a6a66';g.fillRect(Math.round(x0),ry+y,Math.round(iw-x0*2),1)}g.fillStyle='#fff0d0';g.fillRect(iw*.08|0,ry+rh,iw*.84|0,ih*.3|0);g.fillStyle='#7d5c4a';for(let i=0;i<=5;i++)g.fillRect(Math.round(iw*(.08+.168*i))-2,ry+rh,5,ih*.3|0);g.fillStyle='#c9a67a';g.fillRect(0,Math.round(ih*.66),iw,ih);
 FACES.forEach(([n],i)=>{const f=A.fig(n,FQ(i,P2)),x=D.s*(i+.5)+4;g.drawImage(f.c,Math.round(x-f.cx),Math.round(D.ft-f.foot))});/* 끝의 두 사람은 누구인지 모를 덩어리로만 */const E=D.s*4+D.e*.5,hy=D.ft-D.k*47;for(const d of [-1,1]){blob(g,E+d*20,hy+4+d*3,15*D.k*.8,15*D.k*.8,'#6f625c');blob(g,E+d*22,D.ft+6,25*D.k*.8,34*D.k,'#8a7c74')}
 const d=g.getImageData(0,0,iw,ih);for(let i=0;i<d.data.length;i+=4){const x=(i/4)%iw,y=(i/4/iw)|0,l=(d.data[i]*.4+d.data[i+1]*.45+d.data[i+2]*.15)/255*1.34-.2,v=Math.max(0,Math.min(5,Math.round(l*5.3+(BY4[(y&3)*4+(x&3)]-8)/34))),q=SEPIA[v];d.data[i]=q[0];d.data[i+1]=q[1];d.data[i+2]=q[2]}g.putImageData(d,0,0);
 const o=document.createElement('canvas');o.width=D.w;o.height=D.h;const h=o.getContext('2d');h.fillStyle=INK;h.fillRect(0,0,D.w,D.h);h.fillStyle='#fff7e2';h.fillRect(2,2,D.w-4,D.h-4);h.fillStyle='#e8d6b4';h.fillRect(2,D.h-7,D.w-4,5);h.fillRect(D.w-6,2,4,D.h-4);h.fillStyle='#a3805f';h.fillRect(11,11,iw+2,ih+2);h.drawImage(c,12,12);return o})}
// 젖은 자리: 사진의 그 자리를 굵게 뭉개고 물빛을 섞는다. q 5(흠뻑)~1(거의 마름)로 갈수록 성글어진다. 끝자리(i 4)는 아래 그림부터가 누구인지 모를 덩어리다
const WR=(P2,i)=>{const D=DG(P2),w=i<4?D.s+16:D.e+14,h=P2?164:176,x=12+(i<4?D.s*(i+.5)+4:D.s*4+D.e*.5+6);return [Math.round(x-w/2),Math.round(12+D.ft-D.k*47-h*.46),w,h]};
const wet=(P2,i,q)=>q>0&&photo(P2)?mem('wet'+[P2,i,q],()=>{const [X0,Y0,w,h]=WR(P2,i),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#f5e6c4';g.fillRect(0,0,w,h);g.drawImage(photo(P2),-X0,-Y0);const m=g.getImageData(0,0,w,h),d=m.data,B=i<4?9:15,src=d.slice(),sd=i*1.7+1;
 const av=(x,y)=>{let R=0,G=0,b=0,n=0;for(let v=y*B;v<Math.min(h,y*B+B);v+=2)for(let u=x*B;u<Math.min(w,x*B+B);u+=2){const k=(v*w+u)*4;R+=src[k];G+=src[k+1];b+=src[k+2];n++}return n?[R/n,G/n,b/n]:[200,180,150]},T=[];for(let y=0;y<=h/B;y++)for(let x=0;x<=w/B;x++)T.push(av(x,y));const nx=Math.floor(w/B)+1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,u=(x/w-.5)*2,v=(y/h-.5)*2,a=Math.atan2(v,u),rr=Math.pow(Math.pow(Math.abs(u),3.4)+Math.pow(Math.abs(v),3.4),1/3.4)+.045*Math.sin(a*5+sd)+.03*Math.sin(a*9+sd*2),lim=.66+.062*q,n=(BY4[(y&3)*4+(x&3)]+.5)/16;if(rr>lim||q<5&&n>(q+.4)/5.2){d[k+3]=0;continue}
  // 물결처럼 어긋난 칸에서 색을 가져온다
  const sx=clamp(Math.floor((x+Math.sin(y*.11+sd)*4)/B+(n-.5)*.7),0,nx-1),sy=Math.max(0,Math.min(Math.floor(h/B),Math.floor((y+Math.sin(x*.09+sd)*4)/B+(n-.5)*.7))),t=T[sy*nx+sx]||T[0],edge=rr>lim-.035,m2=edge?.5:i<4?.34:.42,K=edge?[166,132,92]:[176,164,142];d[k]=t[0]*(1-m2)+K[0]*m2;d[k+1]=t[1]*(1-m2)+K[1]*m2;d[k+2]=t[2]*(1-m2)+K[2]*m2;d[k+3]=255}
 g.putImageData(m,0,0);return c}):null;
const cloth=()=>px('drycloth',112,84,(s,P,{rr,cap,ell,or})=>{s.part(rr(6,18,100,60,9),P.cream||P.white,{r:5,k:1.4,base:.72});s.part(rr(6,18,100,28,9),P.white,{r:4,k:1.3,base:.8});for(const y of [58,64])s.part(rr(8,y,96,3,1),P.pink,{r:1,base:.6,line:false});for(const d of [0,1]){const x=d?74:26;s.part(cap(x+(d?16:-16),4,x+(d?4:-4),20,9,8),P.must,{r:3,base:.6});s.part(ell(x,27,13,10),P.skin,{r:4,k:1.5,base:.66});for(let i=0;i<4;i++)s.part(cap(x-9+i*6,28,x-9+i*6,40-(i===0||i===3?3:0),2.8,2.5),P.skin,{r:1,base:.72})}});
WARM.dry=P2=>{const D=DG(P2),J=figJobs(FACES.map(([n],i)=>[n,FQ(i,P2)])),t0=performance.now();J.push(()=>{const A=FA(),C=A&&A._&&A._.cache;if(!C||!A.paint)return 1;if(window.TBBake&&TBBake.on&&performance.now()-t0<3000&&!FACES.every(([n],i)=>C[['fig',n,JSON.stringify(FQ(i,P2))].join()]))return 1},...FACES.map(([n],i)=>()=>{FA().fig(n,FQ(i,P2)).c}),()=>{photo(P2)},()=>{cloth()},()=>{wet(P2,4,5)});for(let i=0;i<4;i++)for(const q of [5,4,3,2,1])J.push(()=>{wet(P2,i,q)});return J};
FE.dry=K=>{const {cx,cy,P2,W}=K,D=DG(P2),X=Math.round(cx-D.w/2),Y=Math.round(cy-D.h/2)-(P2?0:8),fx=i=>X+12+(i<4?D.s*(i+.5)+4:D.s*4+D.e*.5+8),fy=Y+12+D.ft-D.k*47,wh=P2?164:176,wy=Math.round(fy-wh*.46),need=[1.05,.8,1.3,.95],S={st:'pick',t:0,age:0,on:0,i:0,n:0,p:[0,0,0,0],d:[0,0,0,0],r:[0,0,0,0],c:0,dr:0,x:cx,y:cy,sw:0,end:0,best:0,fin:0},next=()=>S.d.findIndex(v=>!v),q=i=>S.d[i]?0:Math.max(1,Math.ceil((1-S.p[i])*5));
 const lift=()=>{S.on=0;const i=S.i;if(i===4){K.snd('drop');K.say('여기는 아직 많이 축축하다',1.3);S.c=0;S.sw=.3;return}if(S.p[i]>=.92){S.d[i]=1;S.n++;if(S.c<1.45)S.best++;K.snd('brush');K.snd('note',i*2+1);K.snd('ready');K.bump(.7);K.stars(fx(i),fy-20,8);K.burst(fx(i),fy+10,10,['#bcd3ea','#e6f3ff','#ffffff'],80);if(S.n>=4){S.st='end';S.t=0}}else{K.snd('near');K.say(['아직 촉촉하다. 한 번 더 꾹','물이 덜 배었다. 조금만 더'][(S.lo=(S.lo||0)+1)%2],1.1)}S.c=0;S.sw=.3};
 return {S,tip:null,down(x,y){if(S.on||S.st!=='pick')return;let b=next(),bd=D.s*.62;if(x!=null&&y>Y-20&&y<Y+D.h+20){if(x>fx(3)+D.s*.55)b=4;else for(let i=0;i<4;i++){const d=Math.abs(x-fx(i));if(d<bd&&!S.d[i]){bd=d;b=i}}}if(b<0)return;if(b<4)S.p[b]=Math.min(1,S.p[b]+.16);/* 짧게 톡톡만 눌러도 조금씩 마른다 */S.i=b;S.on=1;S.au=0;S.c=b<4?S.p[b]*.5:0;S.sg=0;K.snd('plant');K.snd('rub',.2);K.bump(.35)},move(x,y){S.mx=x;S.my=y},up(){if(S.on)lift()},
  bot(){if(S.st!=='pick'||S.sw>0)return;if(!S.on){const i=next();if(i>=0)this.down(fx(i),fy)}else if(S.p[S.i]>=1)this.up()},
  upd(dt){S.t+=dt;S.age+=dt;S.sw=Math.max(0,S.sw-dt);for(let i=0;i<4;i++)if(S.d[i])S.r[i]=Math.min(1,S.r[i]+dt*3);
   // 가만히 있으면 5초 뒤 손이 알아서 대 준다
   if(S.on)S.id=0;else if(S.st==='pick'&&(S.id=(S.id||0)+dt)>(S.au?.5:5)){const i=next();if(i>=0){this.down(fx(i),fy);S.au=1}}
   if(S.on){const i=S.i;S.c+=dt/(i<4?need[i]:.9);if(i<4)S.p[i]=Math.min(1,S.p[i]+dt/need[i]);S.tk=(S.tk||0)-dt;if(S.tk<=0){S.tk=.15;K.snd('rub',Math.min(1,S.c)*.7)}if(i<4&&S.p[i]>=1&&!S.sg){S.sg=1;K.snd('drop');K.snd('ready')}if(S.sg||i===4&&S.c>.8){S.dr-=dt;if(S.dr<=0){S.dr=.22;K.snd('drop');K.burst(fx(i)+rnd(-34,34),fy+42,2,['#7fb0dd','#bcd9f2'],16,-10)}}if(S.c>(i<4?2.3:1.5))lift()}
   const ti=S.on?S.i:S.st==='end'?-1:Math.max(0,next()),tx=ti<0?(P2?cx+D.w*.3:X+D.w+34):fx(ti),ty=ti<0?(P2?Y+D.h+64:Y+D.h-24):S.on?fy:fy+(P2?86:66);S.x=lerp(S.x,tx,Math.min(1,dt*(S.on?24:11)));S.y=lerp(S.y,ty,Math.min(1,dt*(S.on?24:11)));
   if(S.st==='end'&&S.t>1.05&&!S.fin){S.fin=1;K.snd('nice');K.done('얼굴이 보인다!',P2?Y-60:Y+D.h+10)}},
  draw(U){const {g,clock:t}=U,calm=U.calm,ph=photo(P2);g.fillStyle='rgba(43,20,64,.3)';g.fillRect(X+8,Y+9,D.w,D.h);if(!ph)return;g.drawImage(ph,X,Y);
   for(let i=0;i<4;i++){const lv=q(i);if(lv){const c=wet(P2,i,lv),R=WR(P2,i);if(c)g.drawImage(c,X+R[0],Y+R[1])}else if(S.r[i]<1){g.globalAlpha=(1-S.r[i])*.8;g.fillStyle='#fffdf2';g.fillRect(Math.round(fx(i)-D.s/2),Y+12,D.s,D.h-44);g.globalAlpha=1}
    if(!lv&&!calm&&S.r[i]<1)for(let j=0;j<4;j++){g.globalAlpha=.5*(1-S.r[i]);blob(g,fx(i)-24+j*16,fy-20-S.r[i]*40-j%2*10,5,5,'#ffffff')}g.globalAlpha=1}
   const ec=wet(P2,4,5),R4=WR(P2,4);if(ec)g.drawImage(ec,X+R4[0],Y+R4[1]);for(let j=0;j<3;j++){const u=(t*.28+j*.37)%1;g.globalAlpha=1-u;g.fillStyle='#dbe8f4';g.fillRect(Math.round(fx(4)-26+j*24),Math.round(wy+26+u*(wh-50)),3,7)}g.globalAlpha=1;
   if(S.st==='pick'&&!S.on&&ART().mark){const i=next();if(i>=0)ART().mark(g,Math.round(fx(i)-D.s*.42),Math.round(fy-D.s*.55),Math.round(D.s*.84),Math.round(D.s*1.05),.45+.35*Math.sin(t*5))}
   const c=cloth();if(c){const full=S.on&&(S.sg||S.c>1),sh=full&&!calm?Math.round(Math.sin(t*36)*1.4):0,k=P2?.82:1,w=Math.round(c.width*k),h=Math.round(c.height*k*(S.on?.95:1)),x=Math.round(S.x-w/2+sh),y=Math.round(S.y-h*.55+(S.on?0:Math.sin(t*3)*3));if(!S.on)blob(g,S.x,S.y+h*.44,w*.42,7,'rgba(43,20,64,.3)');g.drawImage(c,x,y,w,h);
    // 천에 물이 번진다
    if(S.on){const m=Math.min(1,S.c);g.globalAlpha=.55;blob(g,S.x+sh,S.y+h*.16,w*.43*m,h*.24*Math.min(1,m*1.3),'#7f9fbd');g.globalAlpha=.5;if(m>.35)blob(g,S.x+sh,S.y+h*.18,w*.34*m,h*.17*m,'#5d86ad');g.globalAlpha=1}}}}};

// ───────── 6일. 버스 창에서 내려 주는 짐 받기: 내복은 둥실, 메주는 쿵, 달걀판은 살살
const kp=P2=>P2?1.25:1.3,PM={up:P=>({k:kp(P),turn:1,legs:'stand',mood:'oh',arms:[[-20,2,-13,-9],[20,2,15,-9]],tilt:-.06}),hop:P=>({k:kp(P),turn:1,legs:'stand',mood:'oh',arms:'up'}),hug:P=>({k:kp(P),turn:1,legs:'stand',mood:'laugh',arms:[[-19,12,-9,15],[19,12,9,15]]}),heavy:P=>({k:kp(P),turn:1,legs:'squat',mood:'s3',arms:[[-19,12,-9,18],[19,12,9,18]]}),soft:P=>({k:kp(P),turn:1,legs:'stand',mood:'tense',arms:[[-19,12,-9,15],[19,12,9,15]]}),oops:P=>({k:kp(P),turn:1,legs:'stand',mood:'worry',arms:'hips',look:1}),dig:P=>({k:kp(P),turn:-1,legs:'squat',mood:'firm',arms:'plant'}),up0:P=>({k:kp(P),turn:1,legs:'stand',mood:'smile',arms:'down'})},
 PJ={dig:P=>({k:kp(P),turn:-1,legs:'squat',mood:'smile',arms:'plant'}),up0:P=>({k:kp(P),turn:-1,legs:'stand',mood:'smile',arms:'down'}),hold:P=>({k:kp(P),turn:-1,legs:'none',mood:'smile',arms:[[-24,4,-34,4],[-2,12,-28,10]],lean:-4}),lift:P=>({k:kp(P),turn:-1,legs:'none',mood:'tense',arms:[[-23,-2,-28,-14],[4,2,-14,-14]]}),let:P=>({k:kp(P),turn:-1,legs:'none',mood:'laugh',arms:'waveL'}),oops:P=>({k:kp(P),turn:-1,legs:'none',mood:'oh',arms:'mouth'})};
const bus=P2=>px('packbus'+P2,P2?250:360,P2?300:250,(s,P,{rr,ell,rect})=>{const w=s.w,h=s.h,wy=P2?52:40,wh=P2?104:92,by=h-34;s.part(rr(4,8,w+30,by-8,20),P.cream,{r:8,k:1.5,base:.7});s.part(rect(5,Math.round(by*.66),w,24),P.red,{r:3,base:.56,line:false});s.part(rect(5,Math.round(by*.66)-6,w,4),P.must,{r:1,base:.6,line:false});
 const nav=(x,W)=>{s.part(rr(x-5,wy-5,W+10,wh+10,8),P.white,{r:2,base:.7});s.part(rr(x,wy,W,wh,5),P.navy,{r:3,k:-1,base:.35})};nav(P2?26:34,P2?116:112);if(P2)nav(162,100);else{nav(170,100);nav(294,100)}for(const x of P2?[190]:[250]){s.part(ell(x,by,36,34),P.black,{r:4,base:.35});s.part(ell(x,by+2,29,29),P.black,{r:4,k:1.6,base:.5});s.part(ell(x,by+2,14,14),P.iron,{r:3,k:1.8,base:.65})}s.part(rr(-20,by-8,w+60,9,2),P.iron,{r:2,base:.5});s.part(ell(14,by-34,7,9),P.must,{r:2,base:.8})});
const ITM=[()=>px('pknebok',86,96,(s,P,{rr,cap,ell,or,poly})=>{const R=P.red;s.part(or(rr(26,6,34,42,6),cap(30,14,10,40,7,5),cap(56,14,76,40,7,5)),R,{r:4,k:1.6,base:.58});s.part(or(cap(33,46,29,86,9,6),cap(53,46,57,86,9,6)),R,{r:4,k:1.6,base:.52});s.part(rr(37,5,12,5,2),P.white,{r:1,base:.7});for(const x of [31,55]){s.part(rr(x-6,60,12,12,2),P.pink,{r:1,base:.7});s.part(ell(x,66,2.2,2.2),P.must,{r:1,line:false})}for(const y of [16,24,32])s.part(ell(43,y,1.5,1.5),P.white,{r:1,line:false})}),
 ()=>px('pkmeju',76,64,(s,P,{rr,cap,ell})=>{s.part(rr(6,14,62,42,9),P.wood,{r:7,k:1.7,base:.5});for(let i=0;i<16;i++)s.part(ell(14+rn(i,1)*46,22+rn(i,2)*27,3,2.4),P.must,{r:1,base:.45,line:false});for(const x of [24,50])s.part(cap(x,12,x,57,2.4,2.4),P.straw,{r:1,base:.65});s.part(cap(6,35,68,35,2.4,2.4),P.straw,{r:1,base:.65});s.part(cap(24,12,37,3,2,2),P.straw,{r:1});s.part(cap(50,12,37,3,2,2),P.straw,{r:1})}),
 ()=>px('pkegg',92,50,(s,P,{rr,ell})=>{for(let r=0;r<2;r++)for(let i=0;i<5;i++)s.part(ell(15+i*15.5+r*3,16+r*8,7,9),i%3===1?P.white:P.skin,{r:3,k:1.6,base:.66});s.part(rr(4,27,84,17,5),P.stone,{r:3,k:1.5,base:.62});for(let i=0;i<5;i++)s.part(ell(14+i*16,30,6,3),P.stone,{r:1,k:-1,base:.35,line:false})})];
WARM.pack=P2=>{const J=figJobs([...['up','hug','hop','heavy','soft','oops','dig','up0'].map(m=>['me',PM[m](P2)]),...['hold','lift','let','oops','dig','up0'].map(m=>['jeongho',PJ[m](P2)])]);J.push(()=>{if(!bus(P2))return 1},...ITM.map(f=>()=>{f()}),()=>{mound2()},...faceJobs('jeongho',['laugh']));return J};
const mound2=()=>px('packsnow',84,30,(s,P,{ell,or})=>{s.part(or(ell(42,19,38,9),ell(26,14,16,8),ell(58,15,17,8)),P.snow||P.white,{r:5,k:1.5,base:.75})});
FE.pack=K=>{const {cx,cy,P2,W}=K,gy=cy+(P2?92:86),kv=kp(P2),mx=P2?W*.3:W*.29,bx=P2?W-236:W-318,by=gy-(P2?300:250)+(P2?30:32),jx=bx+(P2?84:90),jy=by+(P2?156:132),hx=jx-43*kv,hy=jy-46*kv,ty=gy-62*kv,slot=P2?[-84,-52,20]:[-112,-72,56],T=[2.7,.62,2.9],WIN=[.34,.19,.34],S={st:'show',i:0,t:0,age:0,got:[0,0,0],miss:0,hop:0,x:hx,y:hy,r:0,best:0,fin:0};
 const go=st=>{S.st=st;S.t=0},win=()=>WIN[S.i]*(S.miss?1.35:1)+(S.er>1?.1:0),show=()=>[.7,1.05,.8][S.i];
 // 떨어지는 길: 0 창 → 1 내 손
 const path=(i,u)=>{if(i===0){const e=u;return [lerp(hx,mx+4,e)+Math.sin(u*11)*(P2?30:40)*(1-u*.8),lerp(hy-10,ty,e)-Math.sin(u*3.14)*26+Math.cos(u*22)*4*(1-u),Math.sin(u*11+1)*.5*(1-u*.7)]}if(i===1)return [lerp(hx,mx+4,u),lerp(hy-40,ty,u*u),u*.5];const s=u<.3?u/.3*.36:u<.5?.36:u<.72?.36+(u-.5)/.22*.34:u<.84?.7:.7+(u-.84)/.16*.3;return [lerp(hx,mx+4,Math.min(1,s*1.25)),lerp(hy-10,ty,s),Math.sin(u*40)*.05]};
 const take=()=>{const i=S.i,d=Math.abs(S.t-T[i]);S.got[i]=1;if(d<win()*.45)S.best++;go('got');K.snd(i===1?'thunk':'catch');K.snd('note',i*2+2);K.bump([.4,1,.5][i]);if(i===1){K.snd('bounce');K.burst(mx,gy+4,18,['#ffffff','#e6f3ff','#bcd3ea'],130)}K.stars(mx,ty,8);K.say(['둥실… 폭!','쿵! 팔이 땅에 닿겠다','살살, 하나도 안 깨졌다'][i],1.1)};
 return {S,tip:null,down(){S.tp=1;if(S.dg!=null)return;if(S.st==='fall'){const d=S.t-T[S.i];if(Math.abs(d)<=win())take();else{S.er=(S.er||0)+1;S.hop=.3;K.snd('press');if(d<0&&d>-1.2)K.say('손에 닿으면!',.7)}}else{K.snd('press');S.hop=.3}},move(){},up(){},
  bot(){if(S.st==='fall'&&S.t>=T[S.i]-.05)this.down()},
  upd(dt){S.t+=dt;S.age+=dt;S.hop=Math.max(0,S.hop-dt);const i=S.i;
   if(S.dg!=null){S.dg=S.t;const k=Math.floor((S.dg-.7)/.8);if(k>=0&&k<3&&!S.got[k]){S.got[k]=1;K.snd('pull');K.burst(mx+slot[k],gy+4,14,['#ffffff','#e6f3ff','#bcd3ea'],90)}if(S.dg>3.3&&!S.dd){S.dd=1;K.done('눈에서 하나씩 같이 꺼냈다',gy+(P2?70:40),1)}return}
   if(S.st==='show'){S.x=hx;S.y=hy-(i===1?Math.min(1,S.t/.6)*40:10);S.r=i===1?Math.sin(S.age*40)*.04:0;if(S.t>show()){go('fall');S.wn=0;K.snd(['brush','pull','give'][i])}}
   else if(S.st==='fall'){const u=S.t/T[i];if(u<=1)[S.x,S.y,S.r]=path(i,u);else{const v=S.t-T[i];S.x=lerp(mx+4,mx+slot[i],Math.min(1,v/.34));S.y=Math.min(gy-6,ty+v*(i===1?420:i===0?120:150))}if(S.t>T[i]-win()&&!S.wn){S.wn=1;K.snd('ready')}if(i===0&&Math.floor(S.t*2.4)!==S.fl){S.fl=Math.floor(S.t*2.4);K.snd('brush')}if(i===2&&(u>.3&&u<.33||u>.72&&u<.75)&&S.t-(S.cr||-1)>.3){S.cr=S.t;K.snd('near')}
     if(S.t>T[i]+win()&&S.y>=gy-(i===1?12:20)){S.miss++;go('snow');S.sx=S.x;K.snd('plant');K.snd('thunk');K.bump(.5);K.burst(S.x,gy+2,22,['#ffffff','#e6f3ff','#bcd3ea'],120);K.say(['내복이 눈에 누웠다','메주가 눈에 폭 박혔다','눈이 달걀을 받았다'][i],1.1)}}
   else if(S.t>(S.st==='got'?1.05:1.15)){if(S.st==='got')S.dn=(S.dn||0)+1;else{S.sn=S.sn||[];S.sn[i]=S.sx}if(S.i<2){S.i++;S.er=0;S.cr=null;go('show')}else if(!S.fin){S.fin=1;S.all=1;const n=S.miss;if(n===3&&!S.tp){S.dg=0;S.t=0}else if(n)K.finish({w:'jeongho',m:'laugh',best:0,line:n===1?'하나는 눈이 받았네요.':n===2?'둘은 눈이 받았네요.':'눈이 다 받았네요. 안 깨졌죠?'});else{K.snd('nice');K.done('다 받았다!',gy-(P2?250:196))}}}},
  draw(U){const {g,clock:t}=U,calm=U.calm,A=FA(),b=bus(P2),i=S.i,fall=S.st==='fall',md=mound2(),spr=j=>ITM[j]();
   // 눈 쌓인 길
   for(let x=0;x<W;x+=6){const a=Math.round(gy-26+Math.sin(x*.03)*4+Math.sin(x*.011+2)*5),e=Math.round(gy+44+Math.sin(x*.025+1)*5);g.fillStyle='#8fb0d0';g.fillRect(x,a-2,6,e-a+5);g.fillStyle='#e6f3ff';g.fillRect(x,a,6,e-a);g.fillStyle='#ffffff';g.fillRect(x,a,6,5);if((x/6|0)%4!==3){g.fillStyle='#c4d8ea';g.fillRect(x,gy+20,6,3);g.fillRect(x,gy+32,6,3)}}for(let i=0;i<22;i++){g.fillStyle=i%2?'#ffffff':'#cfe0ef';g.fillRect(Math.round(rn(i,61)*W),Math.round(gy-14+rn(i,62)*54),5,2)}
   blob(g,bx+(P2?130:180),gy+10,P2?150:200,14,'rgba(43,20,64,.3)');const jig=calm?0:Math.round(Math.sin(t*22)*.6);if(b)g.drawImage(b,Math.round(bx),Math.round(by)+jig);
   // 창 안의 정호 기사님
   if(S.dg==null){g.save();g.beginPath();g.rect(0,by+(P2?52:40)-60,W,(P2?104:92)+60+jig);g.clip();const jp=S.dg!=null?PJ.hold:S.st==='snow'?PJ.oops:fall?(i===2&&S.t<T[2]*.5?PJ.hold:PJ.let):S.st==='got'?PJ.let:i===1&&S.t>.35?PJ.lift:PJ.hold;man(g,'jeongho',jp(P2),jx+4,jy+42*kv*.25+(S.st==='show'&&i===1?Math.sin(t*36)*1:0),{ns:1});g.restore()}
   // 이미 받은 짐은 발치에, 못 받은 짐은 눈에 꽂혀 있다
   let n=0;for(let j=0;j<3;j++){if(j===i&&!S.all)continue;const c=spr(j);if(!c)continue;if(S.dg!=null&&S.got[j]){const u=clamp((S.dg-.7-j*.8)/.5,0,1),X=mx+(S.sn[j]-mx)+0,k=.92-(P2?.42:.3)*u;blob(g,X,gy+14,24,5,'rgba(43,20,64,.3)');g.drawImage(c,Math.round(X-c.width*k/2),Math.round(gy+14-Math.sin(u*3.14)*40-c.height*k),Math.round(c.width*k),Math.round(c.height*k));continue}if(S.got[j]&&(j<i||S.all)){const X=mx+slot[j],k=P2?.5:.62;n++;blob(g,X,gy+11+n*7,24,5,'rgba(43,20,64,.3)');g.drawImage(c,Math.round(X-c.width*k/2),Math.round(gy+12+(n-1)*7-c.height*k),Math.round(c.width*k),Math.round(c.height*k))}else if(S.sn&&S.sn[j]!=null)stuck(j,S.sn[j])}
   function stuck(j,x){const c=spr(j);if(!c)return;g.save();g.beginPath();g.rect(0,0,W,gy+10);g.clip();g.translate(Math.round(x),gy+6);g.rotate([.5,-.35,.12][j]);g.drawImage(c,-(c.width>>1),-Math.round(c.height*.8));g.restore();if(md)g.drawImage(md,Math.round(x-42),gy-6)}
   const got=S.st==='got'&&!S.all,sq=got&&i===1?Math.max(0,.3-S.t)*20:0,pose=S.dg!=null?(S.dg<3.1?PM.dig:PM.up0):S.all?(S.miss?PM.oops:PM.hug):got?[PM.hug,PM.heavy,PM.soft][i]:S.st==='snow'?PM.oops:S.hop>0?PM.hop:PM.up;
   // 그림자가 떨어질 자리를 알려 준다
   if(fall){const u=clamp(S.t/T[i],0,1);blob(g,mx+4,gy+14,16+22*u,5+4*u,'rgba(43,20,64,'+(.15+.25*u)+')')}
   if(S.dg!=null){const u=clamp(S.dg/.6,0,1);man(g,'jeongho',(S.dg<3.1&&u>=1?PJ.dig:PJ.up0)(P2),lerp(bx+(P2?40:60),mx+(P2?78:112),u),gy+16)}man(g,'me',pose(P2),mx,gy+14+sq,{dy:S.hop>0?Math.sin((.3-S.hop)/.3*3.14)*12:0});
   if(!S.all){if(S.st==='snow')stuck(i,S.sx);else{const c=spr(i);if(c){let x=S.x,y=S.y,r=S.r;if(got){x=mx+2;y=gy+14-(64-15)*kv+(i===1?30*kv:0)+(i===2?Math.sin(t*20)*Math.max(0,.6-S.t)*4:0);r=0}if(i===2&&fall&&S.t<T[2]*.99){/* 달걀은 끈에 매어 살살 내린다 */for(let j=0;j<16;j++){const u=j/16;for(const [c2,o] of [[INK,1],['#e6c878',0]]){g.fillStyle=c2;g.fillRect(Math.round(lerp(x,hx+16,u))-o,Math.round(lerp(y-12,hy+6,u))-o,3+o*2,3+o*2)}}}const k=got?.8:.92,w=c.width*k*(i===0&&fall?1+.12*Math.sin(t*9):1);g.save();g.translate(Math.round(x),Math.round(y));if(r)g.rotate(r);g.drawImage(c,-Math.round(w/2),-Math.round(c.height*k/2),Math.round(w),Math.round(c.height*k));g.restore();
}}}
   if(fall&&Math.abs(S.t-T[i])<=win()&&ART().ring)ART().ring(g,mx+4,ty,34,1,true);if(fall&&S.t>T[i]-.5&&ART().icon)ART().icon(g,'hand',mx-52*kv,ty-20+Math.sin(t*12)*4,2);
   if(!calm)for(let j=0;j<26;j++){const v=26+rn(j,3)*30,y=(rn(j,4)*K.H+t*v)%K.H,x=(rn(j,5)*W+Math.sin(t+j)*14+W)%W;g.fillStyle='#ffffff';g.globalAlpha=.85;g.fillRect(Math.round(x),Math.round(y),2+j%2,2+j%2)}g.globalAlpha=1}}};

// ───────── 24일. 할머니와 감자 심기: 가리키는 손 → 씨감자 받기 → 눈을 위로 → 흙 덮기. 다섯 번이 저마다 다르다
//   0 "거기 말고 옆에" 손이 옮겨 간다 · 1 할머니가 톡톡 다독인다 · 2 두 손을 포개 같이 누른다 · 3 할머니가 먼저 흙을 모아 준다 · 4 할머니는 손을 거두고 내가 자리를 고른다
const kl=P2=>P2?1.35:1.4,LB=P=>[[-17,8,-6,16],[9,6,5,10]],LM=P=>[[-9,6,-5,10],[17,8,6,16]],PH={look:P=>({k:kl(P),turn:1,legs:'squat',mood:'smile',arms:LB(P)}),laugh:P=>({k:kl(P),turn:1,legs:'squat',mood:'laugh',arms:LB(P)}),rest:P=>({k:kl(P),turn:1,legs:'squat',mood:'smile',arms:'lap'}),glad:P=>({k:kl(P),turn:1,legs:'squat',mood:'laugh',arms:'lap'})},
 PN={look:P=>({k:kl(P),turn:-1,legs:'squat',mood:'smile',arms:LM(P)}),firm:P=>({k:kl(P),turn:-1,legs:'squat',mood:'firm',arms:LM(P)}),laugh:P=>({k:kl(P),turn:-1,legs:'squat',mood:'laugh',arms:LM(P)})};
// 큰 손: 손목이 위, 손끝이 아래. old 는 마디가 굵고 주름진 할머니 손
const hand=(old,k)=>px('plhand'+old+k,64,70,(s,P,{ell,cap,or})=>{const S0=P.skin,f=(a,b,c,d,r)=>s.part(cap(a,b,c,d,r,r*.86),S0,{r:3,k:1.6,base:old?.5:.64}),n=old?5.2:4.6,ln=(a,b,c,d)=>s.part(cap(a,b,c,d,.8,.8),S0,{r:1,base:.18,line:false}),nail=(x,y)=>s.part(ell(x,y,2,2.3),S0,{r:1,base:.95,line:false});
 if(k==='point'){f(20,24,12,34,n);f(41,28,41,37,n);f(35,30,35,41,n);s.part(ell(31,20,14,13),S0,{r:5,k:1.6,base:old?.52:.64});f(26,27,24,56,n);nail(24,56)}
 else if(k==='open'){f(16,20,6,30,n);for(const [x,X,y] of [[20,17,46],[28,27,50],[36,37,49],[43,46,43]])f(x,26,X,y,n);s.part(ell(31,20,17,13),S0,{r:6,k:1.5,base:old?.56:.7});s.part(ell(31,21,9,6),S0,{r:3,k:-1,base:.42,line:false})}
 else{f(15,18,7,32,n);for(const [x,X,y] of [[21,19,50],[29,28,54],[37,37,53],[44,46,47]]){f(x,24,X,y,n);nail(X,y+1)}s.part(ell(32,18,17,13),S0,{r:5,k:1.6,base:old?.52:.64})}
 if(old){for(const [a,b] of k==='point'?[[27,18],[34,17],[24,42]]:k==='open'?[[24,14],[36,15]]:[[21,28],[29,29],[37,28],[44,27],[27,14],[36,15]])ln(a-3,b,a+3,b+1);if(k!=='open')for(const x of [26,34])ln(x,8,x+1,17)}});
const spud=()=>px('plspud',52,46,(s,P,{ell,cap,or})=>{for(const [x,y,X,Y] of [[19,14,16,6],[27,12,28,3],[35,15,38,8]]){s.part(cap(x,y,X,Y,2.6,2),P.white,{r:2,k:1.4,base:.6});s.part(ell(X,Y,2.3,2.3),P.lime,{r:1,base:.7,line:false})}s.part(or(ell(24,27,18,14),ell(33,28,14,12)),P.wood,{r:7,k:1.7,base:.74});for(const [x,y] of [[14,28],[24,34],[36,33],[40,25]])s.part(ell(x,y,1.8,1.2),P.wood,{r:1,base:.3,line:false});for(const x of [19,27,35])s.part(ell(x,17,3,1.6),P.wood,{r:1,base:.35,line:false})});
const pit=()=>px('plpit',78,34,(s,P,{ell})=>{s.part(ell(39,17,34,13),P.soil,{r:3,k:1.6,base:.85});s.part(ell(39,17,28,9),P.soil,{r:5,k:-1.6,base:.12,line:false})});
const heapS=i=>px('plheap'+i,60,34,(s,P,{ell,or})=>{s.part(or(ell(30,21,24,10),ell(i?37:23,14,14,9)),P.soil,{r:5,k:1.7,base:.68});for(const [x,y] of [[16,20],[30,11],[43,20]])s.part(ell(x,y,3.6,2.4),P.soil,{r:1,base:.92})});
// 덮은 자리: 손자국 하나(k 1 이면 큰 손자국이 포개져 있다)
const done1=k=>px('pldone'+k,88,40,(s,P,{ell,cap,or})=>{s.part(or(ell(44,24,38,12),ell(44,18,28,11)),P.soil,{r:6,k:1.7,base:.72});const pr=(x,y,q)=>{for(const [a,b] of [[-7,6],[-2.4,8],[2.4,8],[7,6]])s.part(cap(x+a*q,y,x+a*1.15*q,y+b*q,1.7*q,1.4*q),P.soil,{r:1,k:-1,base:.3,line:false});s.part(ell(x,y-2*q,8*q,4.4*q),P.soil,{r:2,k:-1,base:.3,line:false})};if(k){pr(36,17,1.05);pr(52,17,.9)}else pr(44,17,1)});
WARM.plant=P2=>{const J=figJobs([...['look','laugh','rest','glad'].map(m=>['halmoni',PH[m](P2)]),...['look','firm','laugh'].map(m=>['me',PN[m](P2)])]);for(const o of [1,0])for(const k of o?['point','open','press']:['open','press'])J.push(()=>{if(!hand(o,k))return 1});J.push(()=>{spud()},()=>{pit()},()=>{heapS(0)},()=>{heapS(1)},()=>{done1(0)},()=>{done1(1)});return J};
const sleeve=(g,x0,y0,x1,y1,b,w,c)=>{const n=26,at=u=>{const v=1-u;return [v*v*x0+2*v*u*((x0+x1)/2+b)+u*u*x1,v*v*y0+2*v*u*((y0+y1)/2-4)+u*u*y1]};for(const [d,col] of [[2,INK],[0,c[0]],[-w*.34,c[1]]])for(let i=0;i<=n;i++){const [x,y]=at(i/n),r=w+d;blob(g,x-(d<0?w*.28:0),y-(d<0?1:0),r,r,i>n-3&&d>=0&&d<2?c[2]:col)}};
FE.plant=K=>{const {cx,cy,P2,W}=K,hs=P2?1:1.1,gap=P2?W*.148:62,gy=cy+(P2?116:82),py=cy+(P2?30:14),X=i=>cx+(i-2.5)*gap,fy=gy-26,dg=P2?84:104,G0=x=>clamp(x-dg,P2?44:60,W-(P2?44:60)-dg*2+(P2?20:0)),SEQ=[2,3,4,0,-1],S={st:'point',i:0,t:0,age:0,on:0,at:X(1),a:0,p:0,id:0,ng:0,tp:0,gx:G0(X(1)),hx:X(1)-40,hy:gy-70,qx:X(1)+60,qy:gy-60,d:[],line:'',lt:0,pick:-1,sx:0,sy:0,fin:0},
  go=st=>{S.st=st;S.t=0;S.id=0},say=(s,t)=>{S.line=s;S.lt=t||1.6},tgt=()=>S.at,rot0=[2.3,-1.9,1.6,3.1,-2.6],idle=()=>S.tp?2.6:S.i?1.15:1.7;
 const choose=x=>{const F=[1,5];let b=1,bd=1e9;for(const k of F){const d=Math.abs(x-X(k));if(d<bd){bd=d;b=k}}S.pick=b;S.at=X(b);K.snd('plant');K.snd('note',4);K.burst(S.at,gy,8,['#e8b878','#a9643f'],60);K.bump(.4);say(b===1?'거기? …그래, 거기도 되겠다.':'그래, 거기.',1.9);go('give')},
  take=()=>{K.snd('give');K.bump(.3);S.a=rot0[S.i];go('turn')},press=()=>{if(S.st==='cover'){K.snd('root',.4+S.p*.5);K.burst(tgt()+rnd(-24,24),gy-4,5,['#a9643f','#e8b878','#8a5340'],50);K.bump(.35)}};
 return {S,tip:null,down(x,y){if(x!=null)S.tp=1;S.id=0;S.on=1;if(S.st==='pick'){choose(x==null?X(1):x);S.on=0}else if(S.st==='give'&&S.t>.35)take();else if(S.st==='turn'){S.sp=.3;K.snd('rub',.4)}else if(S.st==='cover'){S.p=Math.min(1,S.p+.16);press()}else K.snd('press')},move(){},up(){S.on=0;S.id=0},
  bot(){S.on=1;S.b=1;if(S.st==='give'&&S.t>.4)take();else if(S.st==='pick'&&S.t>.8)choose(X(1))},
  upd(dt){S.t+=dt;S.age+=dt;S.lt-=dt;S.sp=Math.max(0,(S.sp||0)-dt);if(!S.on)S.id+=dt;const i=S.i,au=S.id>idle(),st=S.st;
   if(st==='point'){if(i===0&&S.t>1.35&&!S.mv){S.mv=1;say('거기 말고, 옆에.',1.9);K.snd('near')}if(i===0&&S.mv)S.at=lerp(S.at,X(2),Math.min(1,dt*3.4));else if(i)S.at=X(SEQ[i]);if(S.t>(i?.85:2.7)){S.at=X(SEQ[i]);K.snd('plant');K.burst(S.at,gy,7,['#e8b878','#a9643f'],50);if(i===3)say('눈이 두 개다. 잘 놔.',1.6);go('give')}}
   else if(st==='away'){if(S.t>.8)go('pick')}
   else if(st==='pick'){if(au)choose(X(1))}
   else if(st==='give'){if(au&&S.t>.6)take()}
   else if(st==='turn'){if(S.on||S.sp>0||au){const v=Math.min(Math.abs(S.a),dt*3.6);S.a-=Math.sign(S.a)*v;S.tk=(S.tk||0)-dt;if(S.tk<=0){S.tk=.16;K.snd('rub',.35)}}if(Math.abs(S.a)<.02){S.a=0;K.snd('ready');K.snd('note',i+2);K.stars(tgt(),gy-54,5);go('set')}}
   else if(st==='set'){if(S.t>.5){K.snd('thunk');K.bump(.4);S.p=i===3?.35:0;if(i===2)say('같이.',1.4);go('cover')}}
   else if(st==='cover'){if(S.on||au){S.p=Math.min(1,S.p+dt*(i===2?.95:.78));S.tk=(S.tk||0)-dt;if(S.tk<=0){S.tk=.24;press()}}if(S.p>=1){S.d.push({x:tgt(),k:i===2?1:0});K.snd('plant');K.snd('thunk');K.bump(.7);K.burst(tgt(),gy,14,['#a9643f','#e8b878','#8a5340'],70);if(i===4)say('…잘 심네.',2);go('pat')}}
   else if(st==='pat'){if((i===1||i===3)&&S.t>.25+.3*(S.pt||0)&&(S.pt||0)<2){S.pt=(S.pt||0)+1;K.snd('plant');K.bump(.2)}if(S.t>(i===4?1.7:i===1||i===3?1.05:.6)&&!S.fin){S.pt=0;if(i===4){S.fin=1;K.done('다섯 알, 다 묻었다',P2?gy+60:gy+44,1)}else{S.i++;S.p=0;if(S.i===4){say('이번엔 네가 골라.',2.4);go('away')}else go('point')}}}
   // 손이 가는 데
   const x=tgt(),n=S.i,T=S.st;if(n<4||S.pick>=0){const v=G0(n===0?X(2):x)-S.gx;S.gx+=clamp(v,-dt*150,dt*150);S.mvx=Math.abs(v)>2}const gx=S.gx,mx=gx+dg*2-(P2?20:0);let hx=gx+30,hy=gy-46,mxx=mx-32,myy=gy-46;
   if(T==='point'){hx=x;hy=gy-62+Math.sin(S.age*6)*3}else if(T==='give'){hx=x-26;hy=gy-74;mxx=x+46;myy=gy-60}else if(T==='turn'||T==='set'){hx=n===4?gx+30:x-62;hy=n===4?gy-46:gy-56;mxx=x+4;myy=gy-84+(T==='set'?Math.min(1,S.t/.4)*26:0)}
   else if(T==='cover'){const q=Math.sin(S.p*19)*5*(1-S.p);mxx=x+(n===2?10:4);myy=gy-60+S.p*14+(S.on||au?4+q:0);if(n===2){hx=x-6;hy=myy-8}else if(n===3){hx=x-54+S.p*20;hy=gy-52}else{hx=n===4?gx+30:x-62;hy=n===4?gy-46:gy-56}}
   else if(T==='pat'){mxx=x+52;myy=gy-70;if(n===1||n===3){hx=x;hy=gy-52+Math.abs(Math.sin(S.t*10))*-12}else if(n===2){hx=x-34;hy=gy-70}}
   const e=Math.min(1,dt*11);S.hx=lerp(S.hx,hx,e);S.hy=lerp(S.hy,hy,e);S.qx=lerp(S.qx,mxx,e);S.qy=lerp(S.qy,myy,e)},
  draw(U){const {g,clock:t,tx,L}=U,calm=U.calm,i=S.i,gx=S.gx,mx=gx+dg*2-(P2?20:0),jog=S.mvx&&!calm?Math.abs(Math.sin(t*9))*4:0,x=tgt(),T=S.st,pt=pit(),sp=spud(),put=(c,X0,Y0,k,r,al)=>{if(!c)return;k=k||1;g.save();if(al!=null)g.globalAlpha=al;g.translate(Math.round(X0),Math.round(Y0));if(r)g.rotate(r);g.drawImage(c,-Math.round(c.width*k/2),-Math.round(c.height*k/2),Math.round(c.width*k),Math.round(c.height*k));g.restore()};
   const rest=i===4&&T!=='point'&&T!=='give',gm=S.lt>0||T==='pat'?(rest?PH.glad:PH.laugh):rest?PH.rest:PH.look;man(g,'halmoni',gm(P2),gx,fy,{sw:34,dy:jog});man(g,'me',(T==='cover'&&(S.on||S.id>idle())?PN.firm:T==='pat'?PN.laugh:PN.look)(P2),mx,fy,{sw:34,dy:jog});
   for(const q of S.d){blob(g,q.x+4,gy+10,40,9,'rgba(43,20,64,.25)');put(done1(q.k),q.x,gy,.74)}
   // 처음 말한 자리와 고를 수 있는 자리는 흙에 손끝 자국만
   const dot=(X0,a)=>{blob(g,X0,gy+2,11,5,'rgba(61,32,39,'+a+')');blob(g,X0,gy+1,6,2.4,'rgba(43,20,64,'+a+')')};if(i>0&&S.pick<0||S.mv&&i===0)dot(X(1),.55);if(T==='pick'){dot(X(5),.55);if(ART().mark)for(const k of [1,5])ART().mark(g,Math.round(X(k)-28),gy-20,56,40,.45+.35*Math.sin(t*5))}
   if(T==='give'||T==='turn'||T==='set'||T==='cover'){put(pt,x,gy,.85);if(T==='cover'){put(sp,x,gy-9,.95,0,1);const q=S.p;put(heapS(0),x-38*(1-q),gy-2+q*2,.8+.15*q);put(heapS(1),x+38*(1-q),gy-2+q*2,.8+.15*q)}else for(const s of [0,1])put(heapS(s),x+(s?38:-38),gy-2,.8)}
   else if(T==='point')dot(x,.3+.1*Math.sin(t*6));
   const held=T==='give'&&S.t>.12;
   const arm=(o,X0,Y0,k)=>{const m=o?-1:1,c=hand(o?1:0,k);if(!c)return;const sx=o?gx+17:mx-17,sy=fy-41,w=8,ro=(k==='point'?.42:.75)*(o?-1:1);sleeve(g,sx,sy,X0+24*hs*Math.sin(ro),Y0-24*hs*Math.cos(ro),0,w,o?['#6fae4e','#a8d47a','#d6ea9c']:['#f3ead6','#ffffff','#e6b23c']);g.save();g.translate(Math.round(X0),Math.round(Y0));g.rotate(ro);g.scale(m*-hs,hs);g.drawImage(c,-31,-26);g.restore()};
   const me=T!=='point'&&T!=='away'&&T!=='pick',gr=!rest||T==='give';
   if(T==='turn'||T==='set'){put(sp,x,T==='set'?lerp(gy-52,gy-9,Math.min(1,S.t/.4)):gy-52+(calm?0:Math.sin(t*4)*1.5),1.15,S.a);if(T==='turn'&&ART().mark&&!S.on)ART().mark(g,Math.round(x-34),gy-84,68,62,.4+.3*Math.sin(t*5))}
   if(gr&&T==='cover'&&i===2){if(me)arm(0,S.qx,S.qy,'press');arm(1,S.hx,S.hy,'press')}
   else{if(gr)arm(1,S.hx,S.hy,T==='point'?'point':T==='give'?'open':T==='cover'||T==='pat'?'press':'open');if(held)put(sp,S.hx,S.hy-6,1.05,rot0[i]);if(me)arm(0,S.qx,S.qy,T==='give'?'open':'press')}
   if(T==='give'&&ART().mark&&S.t>.3)ART().mark(g,Math.round(S.hx-32),Math.round(S.hy-26),64,58,.4+.35*Math.sin(t*5));
   if(T==='cover'&&!S.on&&ART().mark)ART().mark(g,Math.round(x-52),gy-26,104,52,.4+.3*Math.sin(t*5));
   if(S.lt>0&&U.panel){const f=L.f.m,w=U.tw(S.line,f)+22,h=Math.round(f*1.5+10),bx=Math.max(8,Math.min(W-w-8,gx-w*.35)),by=Math.round(fy-(P2?118:118)-f);U.panel(Math.round(bx),by,Math.round(w),h,'paper');tx(S.line,bx+w/2,by+6,f,'#3d2027','center')}}}};
})();
