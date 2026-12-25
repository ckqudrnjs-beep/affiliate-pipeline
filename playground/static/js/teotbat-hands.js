/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 손놀이 둘째 묶음(teotbat-feel.js 다음에 읽는다. 단계 모양·연장 K 는 그 파일과 같다)
   bury 7일 준호와 비닐 끝 묻기: 풀이 누우면 꾹, 바람이 자면 떼고 한 걸음 옆으로. 못 밟으면 준호가 엎드려 막는다
   root 12일 마른 뿌리 번갈아 뽑기: 준호가 당기면 쉬고, 준호가 숨 쉬면 꾹. 어긋나면 둘 다 엉덩방아. 뿌리는 어차피 뽑힌다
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
})();
