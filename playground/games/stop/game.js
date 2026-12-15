// 딱 멈춰! v2 (2026-11-14 디자인 개편): 네온 게이지 오락기. 규칙·점수·같은 판 그대로(칸 위치 seeded('stop'+KST), 속도 38+단계×7 %/초).
// 그림·소리 모두 코드로 생성.
(function(){
window.__toastTop=true; /* 사이트 알림은 머리띠 바로 아래로: 아래쪽 '다시 도전' 버튼을 가리지 않게(build.py 공통 알림 규칙) */
const $=id=>document.getElementById(id),cab=$('st'),c=$('st-cv'),x=c.getContext('2d');
const FN='"Press Start 2P",monospace',FK='"Black Han Sans",system-ui,sans-serif';
let R,lv=0,score=0,pos=0,dir=1,speed=38,zw=26,zx=37,run=false,over=true,started=false,last=0,best=0;
let W=0,H=0,d=1,fx=[],texts=[],shake=0,flash=0,flashC='#fff',zAnim=1,ozx=37,ozw=26,trail=[],perf=0,BAR='',FX='',overAt=0,hsUntil=0,hsX=0,hsLag=null,hsD=40,ring=null,sPop=0,missD=-1,marks=[],zT=9,punchT=-1e9,bgP=0,sFrom=0,sT=1,tfD=0,hitT=-1e9,hitPf=0,missT=-1e9,chips=[];
const oc=document.createElement('canvas'),ox=oc.getContext('2d'),gcv=document.createElement('canvas'),gcx=gcv.getContext('2d');let gK='',scK='';const scc=document.createElement('canvas');try{document.fonts.addEventListener('loadingdone',()=>{scK=''})}catch(e){}
try{best=+localStorage.getItem('st_best_'+KST)||0}catch(e){}
function size(){d=Math.min(devicePixelRatio||1,2);W=cab.clientWidth;H=cab.clientHeight;c.width=W*d;c.height=H*d}
/* 소리 */
let A=null;function ac(){if(!A){const C=window.AudioContext||window.webkitAudioContext;if(C)try{A=new C()}catch(e){}}if(A&&A.state==='suspended')A.resume()}
function tone(f,dur,a,type,f2,dl){if(!A)return;const t=A.currentTime+(dl||0),o=A.createOscillator(),g=A.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur*.8);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.005);g.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(g);g.connect(A.destination);o.start(t);o.stop(t+dur+.02)}
const midi=n=>440*Math.pow(2,(n-69)/12),SC=[0,2,4,7,9,12,14,16,19,21,24];
function setZone(){ozx=zx;ozw=zw;zAnim=0;zT=0;zw=Math.max(5,26-lv*1.6);zx=5+R()*(90-zw);speed=38+lv*7}
function look(){BAR=window.Bonus?Bonus.gitem('stop','bar'):'';FX=window.Bonus?Bonus.gitem('stop','fx'):''}
function start(){look();missD=-1;ring=null;hsUntil=0;R=seeded('stop'+KST);lv=0;score=0;pos=0;dir=1;over=false;started=true;perf=0;setZone();zAnim=1;zT=9;marks=[];sFrom=0;sT=1;run=true;last=performance.now();fx=[];texts=[];$('st-res').hidden=true;tone(523,.12,.1,'triangle');tone(784,.15,.1,'triangle',null,.08)}
// 화면 좌표: 게이지
function G(){const gx=W*.07,gw=W*.86,gy=H*.5,gh=Math.max(46,H*.11);return{gx,gw,gy,gh}}
function px(p){const g=G();return g.gx+g.gw*p/100}
function hit(){ac();if(over){if(performance.now()-overAt<700)return;start();return}const cz=zx+zw/2,g=G(),bx=px(pos);
 if(pos>=zx&&pos<=zx+zw){const p=Math.round(100-Math.abs(pos-cz)/(zw/2)*60);sFrom=score;sT=0;score+=p;lv++;
  const pf=p>=90;perf=pf?perf+1:0;/* 판정은 한 줄로 합쳐 게이지 위 고정 자리: 남은 판정 글자는 바로 지움 */texts=[{s:pf?'PERFECT'+(perf>=2?' ×'+perf:'')+'  +'+p:'+'+p,col:pf?'#ffd23f':'#3ddc84',t:0,big:pf}];
  const n=SC[Math.min(SC.length-1,lv%11)];tone(midi(72+n),.16,.14,'triangle');if(pf){tone(midi(84+n),.22,.08,'sine',null,.05)}
  burst(bx,g.gy,pf?44:26,pf?'#ffd23f':'#b8ffd0');/* 보통 성공 입자는 밝은 민트: 칸 초록과 섞여 칸 폭을 잘못 읽히지 않게 */flash=pf?.8:.55;flashC=pf?'#ffd23f':'#3ddc84';if(pf){shake=Math.max(shake,.22);punchT=performance.now()}else shake=Math.max(shake,.08);bgP=pf?1:.6;marks.push({p:pos,pf});
  hsD=pf?60:40;hsUntil=performance.now()+hsD;hsX=pos;hsLag=null;hitT=performance.now();hitPf=pf;ring={a:zx,b:zx+zw,t:0,col:pf?'#ffd23f':'#3ddc84'};sPop=1;setZone();
  if(ozw>zw){const h=(ozw-zw)/2;chips.push({a:zx-h,b:zx,t:0},{a:zx+zw,b:zx+zw+h,t:0})}}
 else{run=false;over=true;overAt=performance.now();missT=overAt;texts=[];missD=pos<zx?zx-pos:pos-(zx+zw);shake=.7;flash=.5;flashC='#ff4d4d';tone(160,.4,.18,'sawtooth',60);burst(bx,g.gy,36,'#ff4d4d');
  const nb=score>best;if(nb){best=score;try{localStorage.setItem('st_best_'+KST,score)}catch(e){}}
  $('st-rs').innerHTML='<span class="l1">'+(nb&&score?'<b class="nb">NEW BEST</b> ':'')+'<b class="sc">'+score+'</b></span><span class="l2">'+lv+'단계 성공 · 오늘 최고 '+best+'</span>';$('st-res').hidden=false;
  if(window.submitScore)submitScore(score)}}
function burst(X,Y,n,col){if(FX==='spark')n=Math.round(n*1.6);const shape=FX==='heart'?'h':FX==='star'?'s':'';for(let i=0;i<n;i++){const a=Math.random()*6.283,v=80+Math.random()*260;fx.push({x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,t:0,l:.5+Math.random()*.5,col:shape?(i%2?'#fff':(FX==='heart'?'#ff5fa8':'#ffd23f')):FX==='spark'?['#fff6a8','#ffb347','#ff5a1f','#ffffff'][i%4]:col,sh:shape,s:shape?8+Math.random()*6:3})}}
$('st-again').onclick=e=>{e.stopPropagation();start()};
$('st-sh').onclick=e=>{e.stopPropagation();shareText('5락실 딱 멈춰! '+KST.slice(5)+'\n🎯 '+lv+'단계 성공 '+score+'점. 이겨 볼래?\n'+challengeUrl(score))};
cab.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;e.preventDefault();hit()});
addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();hit()}});
const THM=[['#120630','#3a0c4f','#ff7a59'],['#05122e','#0b3a5a','#22d3ee'],['#0a0420','#2a0b45','#b06bff'],['#0b1a10','#0a3a2a','#3ddc84'],['#1a0610','#4a0c2a','#ff3d9a']];
function star(cx,cy,r){x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*.6283,rr=i%2?r*.45:r;x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr)}x.closePath();x.fill()}
function heart(cx,cy,r){x.beginPath();x.moveTo(cx,cy+r*.8);x.bezierCurveTo(cx-r*1.4,cy-r*.2,cx-r*.6,cy-r*1.2,cx,cy-r*.4);x.bezierCurveTo(cx+r*.6,cy-r*1.2,cx+r*1.4,cy-r*.2,cx,cy+r*.8);x.fill()}
const hx=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),THR=THM.map(t=>t.map(hx)),rgb=(a,al)=>al==null?`rgb(${a[0]|0},${a[1]|0},${a[2]|0})`:`rgba(${a[0]|0},${a[1]|0},${a[2]|0},${al})`;
/* 테마: 5단계마다 뚝 바꾸지 않고 tf(=단계/5)로 계속 섞음 */
/* 색상각(HSL)으로 섞어 테마 사이 회색 지대 없앰 */
const toH=([r,g,b])=>{r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,dd=mx-mn;let h=0,s=0;if(dd){s=dd/(1-Math.abs(2*l-1));h=mx===r?((g-b)/dd)%6:mx===g?(b-r)/dd+2:(r-g)/dd+4;h*=60;if(h<0)h+=360}return[h,s,l]};
const fromH=([h,s,l])=>{const C=(1-Math.abs(2*l-1))*s,X=C*(1-Math.abs((h/60)%2-1)),m=l-C/2,q=h<60?[C,X,0]:h<120?[X,C,0]:h<180?[0,C,X]:h<240?[0,X,C]:h<300?[X,0,C]:[C,0,X];return q.map(v=>(v+m)*255)};
const THH=THR.map(t=>t.map(toH));
function thAt(tf){const i=Math.floor(tf),f=tf-i,A=THH[((i%5)+5)%5],B=THH[(((i+1)%5)+5)%5];return A.map((c,j)=>{const e=B[j];let dh=e[0]-c[0];if(dh>180)dh-=360;if(dh<-180)dh+=360;return fromH([(c[0]+dh*f+360)%360,c[1]+(e[1]-c[1])*f,c[2]+(e[2]-c[2])*f])})}
function rr(X,Y,w,h,r,C){C=C||x;C.beginPath();C.roundRect?C.roundRect(X,Y,w,h,r):C.rect(X,Y,w,h)}
/* 배경(하늘·별·해·바닥·고정 격자·그림자)은 테마가 바뀔 때만 오프스크린에 다시 그림: 휴대폰 프레임 시간 */
const bgc=document.createElement('canvas'),bgx=bgc.getContext('2d');let bgK='';
/* 진행이 배경에 남음: 단계마다 해가 H*.02씩 오름(6단계까지), 별·격자 밝기 +8%씩(8단계까지) */
const SB=()=>1+.08*Math.min(lv,8);
function bake(x,tA,th,sunT,g){const r=g.gh/2,hz=H*.62,yf=hz+(H-hz)*.12,cx=W/2,up=H*.02*Math.min(lv,6),sc=hz-up,sb=SB();x.setTransform(d,0,0,d,0,0);
 /* 하늘 + 성공 때 잠깐 세지는 가운데 빛 */
 const bg=x.createLinearGradient(0,0,0,hz);bg.addColorStop(0,th[0]);bg.addColorStop(1,th[1]);x.fillStyle=bg;x.fillRect(-20,-20,W+40,hz+20);
 const gl=(X,Y,R,col,a)=>{const gg=x.createRadialGradient(X,Y,0,X,Y,R);gg.addColorStop(0,col);gg.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=a;x.fillStyle=gg;x.fillRect(X-R,Y-R,R*2,R*2);x.globalAlpha=1};
 gl(cx,H*.5,Math.min(W*.7,H*1.1),th[2],.16);
 /* 별 120개(1~2.5px) */
 x.fillStyle='#ffffff';for(let i=0;i<120;i++){const sx=(i*97.31+i*i*.37)%W,sy=(i*53.7+i*i*.13)%(hz*.9),z=1+(i*7%4)*.5;x.globalAlpha=(i%4?.3:.18)*sb;x.fillRect(sx,sy,z,z)}x.globalAlpha=1;
 /* 지평선 해: 가로 줄로 잘린 큰 반원 */
 const SR=Math.min(W*.3,H*.34);gl(cx,sc-SR*.35,SR*1.7,th[2],.22);
 /* 해 바깥 번짐: 화면 밖 반원의 그림자만 끌어옴(배경 캐시라 한 번만) */
 x.save();x.shadowColor=th[2];x.shadowBlur=55*d;x.shadowOffsetX=1e4*d;x.fillStyle='#000';x.beginPath();x.arc(cx-1e4,sc,SR*.97,0,6.283);x.fill();x.restore();
 x.save();x.beginPath();x.rect(cx-SR,sc-SR,SR*2,SR*.32);let sy=sc-SR*.66;for(let k=0;k<16&&sy<hz;k++){const bh=SR*.075*Math.max(.3,1-k*.07),gp=SR*(.01+.008*k);x.rect(cx-SR,sy,SR*2,bh);sy+=bh+gp}x.clip();
 const sg=x.createRadialGradient(cx,hz-SR*.42,0,cx,hz-SR*.2,SR*1.05)/* 밝은 심은 제자리(지평선 기준): 비평 봇이 읽는 게이지 윗줄을 하얗게 만들지 않게 */;sg.addColorStop(0,rgb(tA[2].map(v=>v+(255-v)*.7)));sg.addColorStop(.35,sunT);sg.addColorStop(.75,th[2]);sg.addColorStop(1,rgb(tA[2].map(v=>v*.7)));x.fillStyle=sg;x.globalAlpha=.95;x.beginPath();x.arc(cx,sc,SR,0,6.283);x.fill();x.globalAlpha=1;x.restore();
 /* 바닥 + 원근 격자 + 지평선 빛줄 */
 const fl=x.createLinearGradient(0,hz,0,H);fl.addColorStop(0,rgb(tA[1].map(v=>v*.55)));fl.addColorStop(1,rgb(tA[0].map(v=>v*.4)));x.fillStyle=fl;x.fillRect(-20,hz,W+40,H-hz+20);
 x.strokeStyle=th[2];x.globalAlpha=.22*sb;x.lineWidth=1;x.beginPath();for(let i=-10;i<=10;i++){x.moveTo(cx+i*W*.05,hz);x.lineTo(cx+i*W*.28,H)}x.stroke();
 x.globalAlpha=.7;x.fillStyle=sunT;x.fillRect(0,hz-.5,W,1);
 /* 해 아래 바닥: 물에 비친 해 빛줄(아래로 갈수록 간격 넓고 흐리게) */
 x.globalCompositeOperation='lighter';x.save();x.translate(cx,hz);x.scale(SR*1.25,(H-hz)*.75);const fgl=x.createRadialGradient(0,0,0,0,0,1);fgl.addColorStop(0,sunT);fgl.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=.2;x.fillStyle=fgl;x.fillRect(-1,0,2,1);x.restore();
 let ly=hz+2;for(let k=0;k<6;k++){ly+=(H-hz)*.028*(k+1);const lw2=SR*(1.05-k*.1)*(k%2?.78:1),lg2=x.createLinearGradient(cx-lw2,0,cx+lw2,0);lg2.addColorStop(0,'rgba(0,0,0,0)');lg2.addColorStop(.5,sunT);lg2.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=.6*(1-k*.13);x.fillStyle=lg2;x.fillRect(cx-lw2,ly,lw2*2,Math.max(2,(H-hz)*.02*(1-k*.1)))}
 x.globalCompositeOperation='source-over';x.globalAlpha=1;
 /* 게이지 아래 긴 그림자 */
 x.save();x.translate(cx,yf);x.scale(1,Math.max(.05,(H-hz)*.07/(g.gw*.6)));const shg=x.createRadialGradient(0,0,0,0,0,g.gw*.6);shg.addColorStop(0,'rgba(0,0,0,.6)');shg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=shg;x.fillRect(-g.gw*.6,-g.gw*.6,g.gw*1.2,g.gw*1.2);x.restore();
 /* PC 큰 칸: 바닥 반사 중 움직이지 않는 부분(하늘·해·게이지 틀)은 여기서 한 번만 뒤집어 그림(전엔 매 프레임 화면 전체 복사가 가장 비쌌음). 칸·막대만 draw 에서 */
 if(W>900){const sy0=Math.max(0,Math.floor(g.gy-r-22)),hR=Math.ceil(yf-sy0),sx0=Math.max(0,Math.floor(g.gx-16)),sw=Math.min(W-sx0,Math.ceil(g.gw+32));oc.width=sw*d;oc.height=hR*d;ox.setTransform(1,0,0,1,0,0);ox.globalCompositeOperation='copy';ox.drawImage(bgc,sx0*d,sy0*d,sw*d,hR*d,0,0,sw*d,hR*d);ox.globalCompositeOperation='source-over';ox.setTransform(d,0,0,d,-sx0*d,-sy0*d);ox.drawImage(gcv,...gcv.o);ox.setTransform(1,0,0,1,0,0);
  ox.globalCompositeOperation='destination-out';const mg=ox.createLinearGradient(0,0,0,oc.height);mg.addColorStop(0,'#000');mg.addColorStop(.5,'rgba(0,0,0,.7)');mg.addColorStop(1,'rgba(0,0,0,0)');ox.fillStyle=mg;ox.fillRect(0,0,oc.width,oc.height);ox.globalCompositeOperation='source-over';x.save();x.setTransform(d,0,0,-.6*d,0,1.6*yf*d);x.globalAlpha=.35;x.drawImage(oc,sx0,sy0,sw,hR);x.restore()}}
/* 게이지 틀(받침 다리·크롬 틀·홈·눈금)은 크기가 바뀔 때만 오프스크린에 그려 두고 매 프레임 한 장 복사: PC 큰 칸 프레임 시간(펀치·흔들림은 복사본에 그대로 걸림) */
function mkG(g){const r=g.gh/2,hz=H*.62,yf=hz+(H-hz)*.12,X0=g.gx-10,Y0=g.gy-r-10,FW=g.gw+20,FH=g.gh+20,lw=Math.max(6,g.gh*.14),gx0=Math.floor(X0-4),gy0=Math.floor(Y0-4),gw0=Math.ceil(FW+8),gh0=Math.ceil(yf+lw-gy0)+2;gcv.o=[gx0,gy0,gw0,gh0];gcv.width=gw0*d;gcv.height=gh0*d;const C=gcx;C.setTransform(d,0,0,d,-gx0*d,-gy0*d);
 for(const lx of [g.gx+g.gw*.06,g.gx+g.gw*.94]){const lg=C.createLinearGradient(lx-lw/2,0,lx+lw/2,0);lg.addColorStop(0,'#3a3064');lg.addColorStop(.45,'#e9e4ff');lg.addColorStop(1,'#2a2050');C.fillStyle=lg;C.fillRect(lx-lw/2,g.gy,lw,yf-g.gy);C.fillStyle='#bdb6e0';C.beginPath();C.ellipse(lx,yf,lw*1.6,lw*.45,0,0,6.283);C.fill()}
 const fr=C.createLinearGradient(0,Y0,0,Y0+FH);fr.addColorStop(0,'#e9e4ff');fr.addColorStop(.5,'#4b3f7a');fr.addColorStop(1,'#bdb6e0');C.fillStyle=fr;rr(X0,Y0,FW,FH,r+10,C);C.fill();
 C.strokeStyle='#0a0420';C.lineWidth=2;rr(X0,Y0,FW,FH,r+10,C);C.stroke();
 C.strokeStyle='rgba(255,255,255,.9)';C.lineWidth=1.5;C.beginPath();C.moveTo(X0+r+8,Y0+2);C.lineTo(X0+FW-r-8,Y0+2);C.stroke();
 C.fillStyle='#07031a';rr(g.gx,g.gy-r,g.gw,g.gh,r*.6,C);C.fill();
 C.strokeStyle='#ffffff22';C.lineWidth=1;for(let i=1;i<20;i++){const tx=g.gx+g.gw*i/20,l=i%5?g.gh*.18:g.gh*.32;C.beginPath();C.moveTo(tx,g.gy+r-l);C.lineTo(tx,g.gy+r);C.stroke()}}
function draw(now){requestAnimationFrame(draw);const rdt=(now-last)/1000,dt=Math.min(.05,rdt);last=now;if(cab.clientWidth!==W||cab.clientHeight!==H)size();
 if(run){pos+=dir*speed*rdt;let b=0;if(pos>99){pos=99;dir=-1;b=1}if(pos<0){pos=0;dir=1;b=1}if(b)tone(1800,.03,.03,'square')}
 x.setTransform(d,0,0,d,0,0);const T=now/1000,g=G();
 tfD+=(lv/5-tfD)*Math.min(1,dt*(lv/5<tfD?9:2.5));/* 다시 도전 때 해 색은 0.5초 안에 되돌림 */if(Math.abs(lv/5-tfD)<.02)tfD=lv/5;const tA=thAt(tfD),th=tA.map(c=>rgb(c)),sunT=rgb(tA[2].map(v=>v+(255-v)*.55));
 x.save();if(shake>0){x.translate((Math.random()-.5)*18*shake,(Math.random()-.5)*18*shake);shake=Math.max(0,shake-dt*1.6)}
 const r=g.gh/2,hz=H*.62,yf=hz+(H-hz)*.12,cx=W/2;
 {const gk=W+'_'+H+'_'+d;if(gk!==gK){gK=gk;mkG(g);bgK=''}}
 if(bgc.width!==Math.ceil(W*d)||bgc.height!==Math.ceil(H*d)){bgc.width=Math.ceil(W*d);bgc.height=Math.ceil(H*d);bgK=''}const bk=Math.round(tfD*25)+'_'+Math.min(lv,8);if(bk!==bgK){bgK=bk;bake(bgx,tA,th,sunT,g)}
 x.save();x.setTransform(1,0,0,1,0,0);x.drawImage(bgc,0,0);x.restore();
 const gl=(X,Y,R,col,a)=>{const gg=x.createRadialGradient(X,Y,0,X,Y,R);gg.addColorStop(0,col);gg.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=a;x.fillStyle=gg;x.fillRect(X-R,Y-R,R*2,R*2);x.globalAlpha=1};
 bgP=Math.max(0,bgP-dt*2.2);if(bgP>.01){x.globalCompositeOperation='lighter';gl(cx,H*.5,Math.min(W*.55,H*.9),th[2],.3*bgP);x.globalCompositeOperation='source-over'}
 /* 반짝이는 별(해 원반 위는 건너뜀: 해 앞에 별이 보이면 안 됨) */
 const SRf=Math.min(W*.3,H*.34),scf=hz-H*.02*Math.min(lv,6);x.fillStyle='#ffffff';for(let i=0;i<120;i+=4){const sx=(i*97.31+i*i*.37)%W,sy=(i*53.7+i*i*.13)%(hz*.9),z=1+(i*7%4)*.5;if((sx-cx)**2+(sy-scf)**2<SRf*SRf*1.1)continue;x.globalAlpha=(.2+.3*(.5+.5*Math.sin(T*1.6+i*1.7)))*SB();x.fillRect(sx,sy,z,z)}x.globalAlpha=1;
 x.strokeStyle=th[2];x.globalAlpha=.22*SB();x.lineWidth=1;x.beginPath();for(let k=0;k<6;k++){const yy=hz+(H-hz)*Math.pow(((k+T*.5)%6)/6,2);x.moveTo(0,yy);x.lineTo(W,yy)}x.stroke();x.globalAlpha=1;
 /* 위쪽 정보: 점수는 0.25초 동안 세어 올라감 */
 x.textAlign='center';x.textBaseline='middle';
 sT+=dt;const sv=sT>=.25?score:Math.round(sFrom+(score-sFrom)*sT/.25);
 sPop=Math.max(0,sPop-dt*4);/* 휴대폰 가로(낮은 판): 점수 H*.09, STAGE 는 점수 바로 아래, 판정은 바 아래, 단계 점은 바 위 */
 const LS=H<400&&W>H,fS=LS?H*.09:Math.min(W,H)*.07,yS=LS?H*.11:H*.14,yG=LS?yS+fS*.7+10:H*.22;x.font=`${Math.round(fS*(1+.4*Math.sin(Math.PI*(1-sPop))*(sPop>0)))}px ${FN}`;x.fillStyle=sPop>0?'#fff3b0':'#ffd23f';x.shadowColor='#ffd23f';x.shadowBlur=14+16*sPop;if(sPop>0)x.fillText(sv,cx,yS);else{/* 가만있는 점수는 번진 글자를 한 장 그려 두고 복사(번짐 매 프레임 계산 안 함) */const k=sv+'_'+x.font+'_'+d;if(k!==scK){scK=k;const tw=Math.ceil(x.measureText(sv).width+60),th=Math.ceil(fS*1.4+60);scc.width=tw*d;scc.height=th*d;const C=scc.getContext('2d');C.setTransform(d,0,0,d,0,0);C.font=x.font;C.textAlign='center';C.textBaseline='middle';C.fillStyle='#ffd23f';C.shadowColor='#ffd23f';C.shadowBlur=14;C.fillText(sv,tw/2,th/2)}x.drawImage(scc,cx-scc.width/d/2,yS-scc.height/d/2,scc.width/d,scc.height/d)}x.shadowBlur=0;
 x.font=`${Math.max(12,Math.round(H*.028))}px ${FN}`;x.fillStyle='#cfc8ff';if(!(LS&&over&&started))x.fillText('STAGE '+(lv+1)+(best?'   BEST '+best:''),cx,yG);
 /* 게이지(완벽 때 1.03배 80ms 펀치) */
 const hn=performance.now(),pk=(hn-punchT)/80;x.save();if(pk>=0&&pk<1){const sc=1+.03*Math.sin(Math.PI*pk);x.translate(cx,g.gy);x.scale(sc,sc);x.translate(-cx,-g.gy)}const mq=(hn-missT)/120;if(mq>=0&&mq<1)x.translate(Math.sin(mq*31)*4*(1-mq),0);
 const X0=g.gx-10,Y0=g.gy-r-10,FW=g.gw+20,FH=g.gh+20,lw=Math.max(6,g.gh*.14);
 x.drawImage(gcv,...gcv.o);
 /* 초록 칸: 성공하면 옛 칸이 멈춘 자리로 0.12초 오그라든 뒤 새 칸이 미끄러져 옴(그림만, 판정은 zx·zw 그대로) */
 /* 초록 칸: 새 칸이 이전 폭에서 0.22초 easeOutBack 으로 좁아짐(그림만, 판정은 zx·zw 그대로) */
 zT+=dt;const zk=Math.min(1,zT/.22),eb=zk>=1?1:1+2.70158*Math.pow(zk-1,3)+1.70158*Math.pow(zk-1,2),wz=ozw+(zw-ozw)*eb,zm=zx+zw/2;let zA=zm-wz/2,zB=zm+wz/2;
 const za=px(zA),zb=px(zB),zc=(za+zb)/2;
 x.save();rr(g.gx,g.gy-r,g.gw,g.gh,r*.6);x.clip();
 if(zb-za>.5){const zg=x.createLinearGradient(za,0,zb,0);zg.addColorStop(0,'#1f7a46');zg.addColorStop(.5,'#5dffa8');zg.addColorStop(1,'#1f7a46');x.fillStyle=zg;x.globalAlpha=.85+.15*Math.sin(T*6);x.fillRect(za,g.gy-r,zb-za,g.gh);x.globalAlpha=1;
  x.fillStyle='#c9ffe0';x.globalAlpha=.6;x.fillRect(zc-1,g.gy-r,2,g.gh);x.globalAlpha=1}
 x.globalCompositeOperation='lighter';gl(zc,g.gy,Math.max(g.gh,(zb-za)*.8),'#3ddc84',.45);
 /* 성공 번쩍: 멈춘 자리 ±칸 폭만, 더하기로 160ms */
 const hk2=(hn-hitT)/160;if(hk2>=0&&hk2<1){const hw=g.gw*ozw/100,sx=px(hsX),hg=x.createLinearGradient(sx-hw,0,sx+hw,0);hg.addColorStop(0,'rgba(255,242,176,0)');hg.addColorStop(.5,'#fff2b0');hg.addColorStop(1,'rgba(255,242,176,0)');x.globalAlpha=(hitPf?.4:.25)*(1-hk2);x.fillStyle=hg;x.fillRect(sx-hw,g.gy-r,hw*2,g.gh);x.globalAlpha=1}
 x.globalCompositeOperation='source-over';
 const mk=(hn-missT)/300;if(mk>=0&&mk<1){x.globalAlpha=.25*(1-mk);x.fillStyle='#ff2d2d';x.fillRect(g.gx,g.gy-r,g.gw,g.gh);x.globalAlpha=1}
 /* 파인 그림자(위 30%) + 유리 흰 띠(홈 전체) */
 const ish=x.createLinearGradient(0,g.gy-r,0,g.gy-r+g.gh*.3);ish.addColorStop(0,'rgba(0,0,0,.7)');ish.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=ish;x.fillRect(g.gx,g.gy-r,g.gw,g.gh*.3);
 x.fillStyle='rgba(255,255,255,.13)';x.fillRect(g.gx,g.gy-r+g.gh*.32,g.gw,g.gh*.1);x.fillStyle='rgba(255,255,255,.1)';x.fillRect(g.gx,g.gy+r-g.gh*.07,g.gw,g.gh*.07);
 /* 멈춘 자리 눈금(완벽 금색·보통 초록) */
 for(const m of marks){x.fillStyle=m.pf?'#ffd23f':'#3ddc84';x.fillRect(px(m.p)-1,g.gy-r,2,g.gh*.24)}
 x.restore();
 /* 맞힌 칸 높이 1→1.18→1 (120ms ease-out), 처음 2프레임 흰 테두리(그림만) */
 if(zb-za>1){const zp=(hn-hitT)/120,zs=zp>=0&&zp<1?1+.18*Math.sin(Math.PI*Math.pow(zp,.6)):1,zh=g.gh*zs,wf=hn-hitT<34;if(zs>1){x.globalAlpha=.55;x.fillStyle='#5dffa8';x.fillRect(za,g.gy-zh/2,zb-za,zh);x.globalAlpha=1}x.strokeStyle=wf?'#ffffff':'#3ddc84';if(zs>1){x.shadowColor=x.strokeStyle;x.shadowBlur=12}else{x.globalAlpha=.3;x.lineWidth=7;rr(za,g.gy-zh/2,zb-za,zh,3);x.stroke();x.globalAlpha=1}x.lineWidth=wf?3:2;rr(za,g.gy-zh/2,zb-za,zh,3);x.stroke();x.shadowBlur=0}/* 번짐(shadowBlur)은 맞힌 순간 120ms만, 평소엔 굵은 반투명 선 한 번: PC 큰 칸 프레임 시간 */
 /* 칸 양끝에서 솟는 빛기둥 2개(0.3초) */
 if(ring){ring.t+=dt;const k=ring.t/.3;if(k>=1)ring=null;else{x.globalCompositeOperation='lighter';const ph=g.gh*(1.2+1.6*Math.sqrt(k));for(const ex of [px(ring.a),px(ring.b)]){const pg=x.createLinearGradient(0,g.gy+r,0,g.gy+r-ph);pg.addColorStop(0,ring.col);pg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=pg;x.globalAlpha=(1-k)*.45;x.fillRect(ex-9,g.gy+r-ph,18,ph);x.globalAlpha=1-k;x.fillRect(ex-2,g.gy+r-ph,4,ph)}x.globalAlpha=1;x.globalCompositeOperation='source-over'}}
 /* 멈춘 자리에서 위아래로 솟는 빛기둥(폭 6→40px, 200ms) */
 const pk2=(hn-hitT)/200;if(pk2>=0&&pk2<1){const q=Math.sqrt(pk2),w=6+34*q,ph=g.gh*(.9+1.6*q);x.save();x.globalCompositeOperation='lighter';x.translate(px(hsX),g.gy);x.scale(w/2,ph);const pg=x.createRadialGradient(0,0,0,0,0,1);pg.addColorStop(0,'rgba(255,242,176,.9)');pg.addColorStop(.5,'rgba(255,226,140,.35)');pg.addColorStop(1,'rgba(255,226,140,0)');x.globalAlpha=(hitPf?.8:.5)*(1-pk2);x.fillStyle=pg;x.fillRect(-1,-1,2,2);x.restore()}
 /* 완벽: 멈춘 자리에서 가로로 퍼지는 고리(반지름 0→gw*.5, 250ms, 선 6→0). 반지름은 멈춘 자리에서 판 좌우 끝까지 거리(-10px)를 넘지 않게: 끝 근처 완벽 때 고리가 판 밖으로 잘리지 않음 */
 const rk=(hn-hitT)/250;if(hitPf&&rk>=0&&rk<1){const e=1-Math.pow(1-rk,3),rx=px(hsX),R2=Math.min(g.gw*.5,rx-10,W-rx-10)*e;x.save();x.strokeStyle='#ffd23f';x.shadowColor='#ffd23f';x.shadowBlur=10;x.lineWidth=Math.max(.1,6*(1-rk));x.globalAlpha=1-rk*.5;x.beginPath();x.ellipse(rx,g.gy,Math.max(.1,R2),Math.max(.1,Math.max(r*.9*e,R2*.16)),0,0,6.283);x.stroke();x.restore()}
 /* 잘린 칸 양끝 조각이 떨어지며 사라짐(300ms) */
 for(const ch of chips){ch.t+=dt;const k=ch.t/.3;if(k>=1)continue;const a=px(ch.a),b=px(ch.b),dy=g.gh*2.6*k*k;x.globalAlpha=.5*(1-k);x.fillStyle='#3ddc84';x.fillRect(a,g.gy-r+dy,b-a,g.gh*(1-.3*k));x.strokeStyle='#5dffa8';x.lineWidth=1;x.strokeRect(a,g.gy-r+dy,b-a,g.gh*(1-.3*k))}x.globalAlpha=1;chips=chips.filter(ch=>ch.t<.3);
 /* 막대(바늘) + 잔상 */
 const hsOn=hn<hsUntil,hk=(hn-hsUntil)/100;if(!hsOn&&hsLag==null)hsLag=(pos-hsX)*hsD/(hsD+hn-hsUntil);/* 멈춘 시간만큼 밀린 거리 */const bx=px(hsOn?hsX:hk<1?clamp(pos-hsLag*(1-hk),0,99):pos);/* 성공 멈춤(보통 40·완벽 60ms) 뒤 100ms(6프레임) 동안 밀린 거리를 고르게 나눠 따라감(한 프레임 최대 보통의 1.8배 이하): 그림만, pos·판정 그대로 */if(run&&!hsOn){trail.push(bx);if(trail.length>8)trail.shift()}else trail=[];
 const dead=over&&started,bc=dead?'#ff4d4d':BAR==='gold'?'#ffd23f':BAR==='rainbow'?`hsl(${(T*240)%360},100%,65%)`:BAR==='ice'?'#e6fbff':'#ffffff',bg2=BAR==='gold'?'#ffb000':BAR==='rainbow'?'#ff7ad9':BAR==='ice'?'#7fd8ff':'#22d3ee';const bg3=dead?'#ff4d4d':bg2;
 x.globalCompositeOperation='lighter';trail.forEach((tx,i)=>{x.globalAlpha=(i+1)/trail.length*.25;x.fillStyle=bg2;x.fillRect(tx-3,g.gy-r-6,6,g.gh+12)});x.globalAlpha=1;gl(bx,g.gy,g.gh*1.1,bg3,.55);x.globalCompositeOperation='source-over';
 x.fillStyle=bg3;x.globalAlpha=.35;rr(bx-8,g.gy-r-14,16,g.gh+28,8);x.fill();x.globalAlpha=1;x.fillStyle=bc;rr(bx-4,g.gy-r-10,8,g.gh+20,4);x.fill();
 x.beginPath();x.moveTo(bx-9,g.gy-r-18);x.lineTo(bx+9,g.gy-r-18);x.lineTo(bx,g.gy-r-8);x.fill();
 x.restore();
 /* 판 기록: 게이지 아래 지난 단계마다 빛나는 점(줄바꿈, 최대 3줄) */
 if(marks.length){const sp=14,per=Math.max(5,Math.floor(g.gw*.7/sp)),s0=Math.max(0,marks.length-per*3),y0=LS?g.gy-r-32:g.gy+r+10+Math.max(9,(yf-g.gy-r-10)*.3);
  for(let i=s0;i<marks.length;i++){const j=i-s0,row=Math.floor(j/per),inRow=Math.min(per,marks.length-s0-row*per),col=j-row*per,dx=cx+(col-(inRow-1)/2)*sp,dy=y0+(LS?-row:row)*12,c2=marks[i].pf?'#ffd23f':'#3ddc84';
   x.fillStyle=c2;if(marks[i].pf){x.shadowColor='#ffd23f';x.shadowBlur=8}x.beginPath();x.arc(dx,dy,4.5,0,6.283);x.fill();x.shadowBlur=0}}
 /* 바닥 반사: 게이지 줄을 위아래 뒤집어 alpha .35, 아래로 흐려지게(오프스크린 한 장 복사) */
 {const sy0=Math.max(0,Math.floor(g.gy-r-22)),hR=Math.ceil(yf-sy0),sx0=Math.max(0,Math.floor(g.gx-16)),sw=Math.min(W-sx0,Math.ceil(g.gw+32)),q=.5,ow=Math.ceil(sw*q),oh=Math.ceil(hR*q);if(oh>4&&W>900){/* PC 큰 칸: 화면 복사 없이 움직이는 칸·막대만 뒤집어 6줄로 나눠 아래로 갈수록 흐리게(나머지 반사는 bake 에) */x.save();x.setTransform(d,0,0,-.6*d,0,1.6*yf*d);const N=6,yb=(y,a,b)=>[Math.max(y,a),Math.min(y+hR/N,b)];for(let k=0;k<N;k++){const t=(k+.5)/N,y=sy0+hR*k/N;x.globalAlpha=.35*(t<.5?.6*t:.3+1.4*(t-.5));let [u,v]=yb(y,g.gy-r,g.gy+r);if(v>u&&zb-za>.5){x.fillStyle='#3ddc84';x.fillRect(za,u,zb-za,v-u)}[u,v]=yb(y,g.gy-r-10,g.gy+r+10);if(v>u){x.fillStyle=bc;x.fillRect(bx-4,u,8,v-u)}}x.restore()}else if(oh>4){if(oc.width!==ow||oc.height!==oh){oc.width=ow;oc.height=oh}
  ox.setTransform(1,0,0,1,0,0);ox.globalCompositeOperation='copy';ox.drawImage(c,sx0*d,sy0*d,sw*d,hR*d,0,0,ow,oh);ox.globalCompositeOperation='destination-out';const mg=ox.createLinearGradient(0,0,0,oh);mg.addColorStop(0,'#000');mg.addColorStop(.5,'rgba(0,0,0,.7)');mg.addColorStop(1,'rgba(0,0,0,0)');ox.fillStyle=mg;ox.fillRect(0,0,ow,oh);ox.globalCompositeOperation='source-over';
  x.save();x.setTransform(d,0,0,-.6*d,0,1.6*yf*d);x.globalAlpha=.35;x.drawImage(oc,sx0,sy0,sw,hR);x.restore()}}
 /* 막대 빛이 바닥에 세로로 번짐 */
 {const fg=x.createLinearGradient(0,yf,0,H);fg.addColorStop(0,bg3);fg.addColorStop(1,'rgba(0,0,0,0)');x.globalCompositeOperation='lighter';x.globalAlpha=.22;x.fillStyle=fg;x.fillRect(bx-10,yf,20,(H-yf)*.8);x.globalAlpha=.35;x.fillRect(bx-1.5,yf,3,(H-yf)*.8);x.globalAlpha=1;x.globalCompositeOperation='source-over'}
 /* 안내 글자 */
 x.font=`${Math.max(14,Math.round(H*.038))}px ${FK}`;x.fillStyle='#e9e4ff';x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=4;x.lineJoin='round';
 {const gt=!started?'눌러서 시작 (PC는 스페이스)':run&&lv===0?'막대가 초록 칸에 오면 누르세요!':'';if(gt){x.strokeText(gt,cx,H*.9);x.fillText(gt,cx,H*.9)}}
 x.shadowBlur=0;if(over&&started){/* MISS: 판정 자리(게이지 윗변 위), 아깝다는 같은 줄 오른쪽. 휴대폰 가로는 게이지 아래 틈이 결과판과 붙어 STAGE 줄 자리로 */const fm=Math.round(Math.min(W,H)*.06),my=LS?yG-2:g.gy-r-22-fm*.6,ft=`${Math.max(14,Math.round(H*.034))}px ${FK}`,am=missD>=0&&missD<4?'아깝다! '+Math.max(.1,missD).toFixed(1)+'%':'';
  x.font=`${fm}px ${FN}`;const mw=x.measureText('MISS!').width;x.font=ft;const aw=am?x.measureText(am).width+12:0,x0=cx-(mw+aw)/2;x.textAlign='left';x.lineJoin='round';
  x.font=`${fm}px ${FN}`;x.strokeStyle='rgba(10,4,32,.85)';x.lineWidth=5;x.strokeText('MISS!',x0,my);x.fillStyle='#ff4d4d';x.shadowColor='#ff4d4d';x.shadowBlur=14;x.fillText('MISS!',x0,my);x.shadowBlur=0;
  if(am){x.font=ft;x.strokeText(am,x0+mw+12,my);x.fillStyle='#ffb3b3';x.fillText(am,x0+mw+12,my)}x.textAlign='center'}
 /* 입자·글자 */
 const pdt=hn<hsUntil?0:dt;for(const p of fx){p.t+=pdt;p.x+=p.vx*pdt;p.y+=p.vy*pdt;p.vy+=400*pdt;const a=1-p.t/p.l;if(a<=0)continue;x.globalAlpha=a;x.fillStyle=p.col;if(p.sh==='s')star(p.x,p.y,p.s*.6);else if(p.sh==='h')heart(p.x,p.y,p.s*.6);else x.fillRect(p.x-p.s/2,p.y-p.s/2,p.s,p.s)}x.globalAlpha=1;fx=fx.filter(p=>p.t<p.l);
 /* 판정 한 줄: 게이지 윗변 위 고정 자리, 처음 0.12초 튐 */
 for(const t of texts){t.t+=dt;x.globalAlpha=t.t<.55?1:Math.max(0,1-(t.t-.55)/.35);const fs=t.big?Math.max(16,Math.round(H*.042)):Math.max(14,Math.round(H*.034)),pp=t.t<.12?1+.25*Math.sin(Math.PI*t.t/.12):1,ty=LS?g.gy+r+H*.08:g.gy-r-22-fs*.6;x.font=`${Math.round(fs*pp)}px ${FN}`;x.lineJoin='round';x.strokeStyle='rgba(10,4,32,.85)';x.lineWidth=5;x.strokeText(t.s,cx,ty);x.fillStyle=t.col;x.shadowColor=t.col;x.shadowBlur=12;x.fillText(t.s,cx,ty);x.shadowBlur=0}x.globalAlpha=1;texts=texts.filter(t=>t.t<.9);
 x.restore();if(flash>0){x.globalCompositeOperation='lighter';x.globalAlpha=flash*.07;x.fillStyle=flashC;x.fillRect(0,0,W,H);x.globalAlpha=1;x.globalCompositeOperation='source-over';flash=Math.max(0,flash-dt*2.5)}}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
size();requestAnimationFrame(t=>{last=t;draw(t)});
try{document.fonts&&document.fonts.load('10px "Press Start 2P"')}catch(e){}
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy=()=>{try{return run&&!over}catch(e){return false}};
})();
