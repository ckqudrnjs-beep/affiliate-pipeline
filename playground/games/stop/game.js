// 딱 멈춰! v2 (2026-11-14 디자인 개편): 네온 게이지 오락기. 규칙·점수·같은 판 그대로(칸 위치 seeded('stop'+KST), 속도 38+단계×7 %/초).
// 그림·소리 모두 코드로 생성.
(function(){
window.__toastTop=true; /* 사이트 알림은 머리띠 바로 아래로: 아래쪽 '다시 도전' 버튼을 가리지 않게(build.py 공통 알림 규칙) */
const $=id=>document.getElementById(id),cab=$('st'),c=$('st-cv'),x=c.getContext('2d');
const FN='"Press Start 2P",monospace',FK='"Black Han Sans",system-ui,sans-serif';
let R,lv=0,score=0,pos=0,dir=1,speed=38,zw=26,zx=37,run=false,over=true,started=false,last=0,best=0;
let W=0,H=0,d=1,fx=[],texts=[],shake=0,flash=0,flashC='#fff',zAnim=1,ozx=37,ozw=26,trail=[],perf=0,BAR='',FX='',overAt=0,hsUntil=0,hsX=0,hsLag=null,hsD=40,ring=null,sPop=0,missD=-1,marks=[],zT=9,punchT=-1e9,bgP=0,sFrom=0,sT=1,tfD=0,hitT=-1e9,hitPf=0,missT=-1e9,chips=[],startAt=-1e9;
const oc=document.createElement('canvas'),ox=oc.getContext('2d'),gcv=document.createElement('canvas'),gcx=gcv.getContext('2d');let gK='',scK='';const scc=document.createElement('canvas');try{document.fonts.addEventListener('loadingdone',()=>{scK=''})}catch(e){}
try{best=+localStorage.getItem('st_best_'+KST)||0}catch(e){}
function size(){d=Math.min(devicePixelRatio||1,2);W=cab.clientWidth;H=cab.clientHeight;c.width=W*d;c.height=H*d}
/* 소리 */
let A=null;function ac(){if(!A){const C=window.AudioContext||window.webkitAudioContext;if(C)try{A=new C()}catch(e){}}if(A&&A.state!=='running')A.resume()}
function tone(f,dur,a,type,f2,dl){if(!A)return;const t=A.currentTime+(dl||0),o=A.createOscillator(),g=A.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur*.8);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.005);g.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(g);g.connect(A.destination);o.start(t);o.stop(t+dur+.02)}
const midi=n=>440*Math.pow(2,(n-69)/12),SC=[0,2,4,7,9,12,14,16,19,21,24];
function setZone(){ozx=zx;ozw=zw;zAnim=0;zT=0;zw=Math.max(5,26-lv*1.6);zx=5+R()*(90-zw);speed=38+lv*7}
function look(){BAR=window.Bonus?Bonus.gitem('stop','bar'):'';FX=window.Bonus?Bonus.gitem('stop','fx'):'';part('bar',BAR);part('fx',FX);if(run)late=1;else season()}
function start(){look();missD=-1;ring=null;hsUntil=0;R=seeded('stop'+KST);lv=0;score=0;pos=0;dir=1;over=false;started=true;perf=0;setZone();zAnim=1;zT=9;marks=[];sFrom=0;sT=1;run=true;last=startAt=performance.now();fx=[];texts=[];$('st-res').hidden=true;tone(523,.12,.1,'triangle');tone(784,.15,.1,'triangle',null,.08)}
// 화면 좌표: 게이지
function G(){const gx=W*.07,gw=W*.86,gy=H*.5,gh=Math.max(46,H*.11);return{gx,gw,gy,gh}}
function px(p){const g=G();return g.gx+g.gw*p/100}
function adv(s){pos+=dir*speed*s;let b=0;for(let i=0;i<8&&(pos>99||pos<0);i++){if(pos>99){pos=198-pos;dir=-1}else{pos=-pos;dir=1}b=1}return b}
function hit(){ac();if(over){if(performance.now()-overAt<700)return;start();return}
 if(performance.now()-startAt<400)return;/* 시작 단추를 두 번 누른 것: 둘째 누름을 판정하지 않는다. 첫 칸 가운데는 아무리 빨라도 0.47초 뒤라 제대로 누른 것은 막지 않음 */
 if(run){const n=performance.now();adv(Math.max(0,Math.min(.25,(n-last)/1000)));last=n}/* 느린 화면: 마지막으로 그린 자리가 아니라 누른 순간의 자리로 판정 */
 const cz=zx+zw/2,g=G(),bx=px(pos);
 if(pos>=zx&&pos<=zx+zw){const p=Math.round(100-Math.abs(pos-cz)/(zw/2)*60);sFrom=score;sT=0;score+=p;lv++;
  const pf=p>=90;perf=pf?perf+1:0;/* 판정은 한 줄로 합쳐 게이지 위 고정 자리: 남은 판정 글자는 바로 지움 */texts=[{s:pf?'PERFECT'+(perf>=2?' ×'+perf:'')+'  +'+p:'+'+p,col:pf?'#ffd23f':'#3ddc84',t:0,big:pf}];
  const n=SC[Math.min(SC.length-1,lv%11)];tone(midi(72+n),.16,.14,'triangle');if(pf){tone(midi(84+n),.22,.08,'sine',null,.05)}
  burst(bx,g.gy,pf?44:26,pf?'#ffd23f':'#b8ffd0');/* 보통 성공 입자는 밝은 민트: 칸 초록과 섞여 칸 폭을 잘못 읽히지 않게 */flash=pf?.8:.55;flashC=pf?'#ffd23f':'#3ddc84';if(pf){shake=Math.max(shake,.22);punchT=performance.now()}else shake=Math.max(shake,.08);bgP=pf?1:.6;marks.push({p:pos,pf});
  hsD=pf?60:40;hsUntil=performance.now()+hsD;hsX=pos;hsLag=null;hitT=performance.now();hitPf=pf;ring={a:zx,b:zx+zw,t:0,col:pf?'#ffd23f':'#3ddc84'};sPop=1;setZone();
  if(ozw>zw){const h=(ozw-zw)/2;chips.push({a:zx-h,b:zx,t:0},{a:zx+zw,b:zx+zw+h,t:0})}}
 else{run=false;over=true;overAt=performance.now();missT=overAt;texts=[];for(const p of fx)p.l=p.t<0?0:Math.min(p.l,p.t+.05);/* 방금 성공한 효과가 MISS 글자를 덮지 않게 얼른 지움 */missD=pos<zx?zx-pos:pos-(zx+zw);shake=.7;flash=.5;flashC='#ff4d4d';tone(160,.4,.18,'sawtooth',60);burst(bx,g.gy,36,'#ff4d4d');
  const nb=score>best;if(nb){best=score;try{localStorage.setItem('st_best_'+KST,score)}catch(e){}}
  $('st-rs').innerHTML='<span class="l1">'+(nb&&score?'<b class="nb">NEW BEST</b> ':'')+'<b class="sc">'+score+'</b></span><span class="l2">'+lv+'단계 성공 · 오늘 최고 '+best+'</span>';$('st-res').hidden=false;
  if(window.submitScore&&location.hash!=='#stdebug')submitScore(score)}}
function burst(X,Y,n,col){const bad=col==='#ff4d4d',big=n>30;if(OF[FX]&&!bad)return OF[FX].pop(X,Y,big);if(FX==='pouch'&&!bad)return pouchPop(X,Y,big);if(FX==='spark'&&!bad)return sparkPop(X,Y,big);
 if((FX==='heart'||FX==='star')&&!bad){const k=FX==='heart'?'h':'s';for(let i=0;i<(big?22:13);i++){/* 다음 초록 칸을 가리지 않게 위로만 솟음 */const a=-Math.PI/2+(Math.random()-.5)*(big?3.5:3),v=210+Math.random()*(big?300:220);fx.push({x:X,y:Y-G().gh*.4,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,t:0,l:.6+Math.random()*.5,col:'#fff',sh:'f',k,i:i%3,s:[5,7,9,12][(i*7)%4],a:(Math.random()-.5)*1.4,w:(Math.random()-.5)*(k==='s'?9:3),g:.55})}
  for(let i=0;i<(big?14:7);i++){const a=Math.random()*6.283,v=60+Math.random()*240;fx.push({x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,t:0,l:.45+Math.random()*.5,col:k==='h'?'#ffd9ea':'#fff6c8',sh:'g',s:4+Math.random()*6,g:.3})}
  if(big&&!(H<400&&W>H))fx.push({x:clamp(X,40,W-40),y:H*.335,vx:0,vy:-34,t:0,l:.7,col:'#fff',sh:'f',k,i:0,s:Math.min(26,H*.05),a:0,w:0,g:.05,B:1});return}
 for(let i=0;i<n;i++){const a=Math.random()*6.283,v=80+Math.random()*260;fx.push({x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,t:0,l:.5+Math.random()*.5,col,sh:'',s:3})}}
/* 불꽃 팡팡: 막대 자리에서 금빛 불티가 한 번 퍼지고, 잠깐 뒤 판정 글자 양옆 하늘에서 작은 불꽃놀이가 이어서 터진다(다음 칸을 가리지 않게 위에서만). 완벽이면 세 발 */
const KC=['#fffbe0','#ffd84a','#ff962e','#ff4a1f'],SPK=[['#eafcff','#74e4ff','#2aa4ff','#3a5cff'],['#ffeaf7','#ff8fd4','#ff4aa8','#b03aff'],['#fffbe0','#ffd84a','#ff962e','#ff4a1f']];
function sparkPop(X,Y,big){fx.push({x:X,y:Y,vx:0,vy:0,t:0,l:.15,col:'#fffbe0',sh:'g',s:big?84:60,g:0});const n=big?52:32;for(let i=0;i<n;i++){const a=i/n*6.283+Math.random()*.2,v=(big?250:190)+Math.random()*(big?380:290);fx.push({x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.86-60,t:0,l:.45+Math.random()*.5,col:'#fff',sh:'k',s:1.1+Math.random()*1.1,g:.7,c:i%(big?5:6)===0})}
 const low=H<400&&W>H,k=low?.6:Math.min(1.25,Math.max(.85,W/420)),L=big?[[.2,.32,.12],[.8,.3,.24],[.16,.12,.36]]:[[.21,.31,.12],[.79,.29,.25]];
 L.forEach(([qx,qy,dl],b)=>{const cx=W*qx,cy=H*(low?.2+qy*.2:qy),m=low?16:big?30:24;fx.push({x:cx,y:cy,vx:0,vy:0,t:-dl,l:.1,col:'#ffffff',sh:'g',s:36*k,g:0});for(let i=0;i<m;i++){const a=i/m*6.283+(i%2)*.06,v=(i%2?330:232)*k*(.92+Math.random()*.16);fx.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:-dl,l:.62+Math.random()*.28,col:'#fff',sh:'k',s:.9+Math.random()*.7,g:.34,C:SPK[b]})}if(A)tone(b?640:540,.1,.045,'triangle',170,dl)})}
/* 복주머니 팡: 색동 종이가 팔랑이며 흩어지고 복주머니가 통통 솟는다. 완벽이면 큰 주머니가 가운데서 더 */
function pouchPop(X,Y,big){const n=big?46:28;for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()-.5)*(big?5.4:4.4),v=110+Math.random()*(big?330:240);fx.push({x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,t:0,l:.7+Math.random()*.6,col:SAEK[i%6],sh:'r',s:5+Math.random()*4,a:Math.random()*6.3,w:6+Math.random()*9,g:.62})}
 const m=big?6:3;for(let i=0;i<m;i++){const q=m>1?i/(m-1)-.5:0;fx.push({x:X+q*30,y:Y-10,vx:q*(big?600:300)+(Math.random()-.5)*50,vy:-(big?262:225)-Math.random()*60,t:0,l:big?1.05:.85,col:'#fff',sh:'p',i:i%3,s:big?(i===2||i===3?40:30):28,a:q*.7,w:q*3,g:1.5})}
 if(A)[0,.05,.1].forEach((q,i)=>tone([988,1319,1760][i],.12,.05,'triangle',null,q))}
$('st-again').onclick=e=>{e.stopPropagation();start()};
$('st-sh').onclick=e=>{e.stopPropagation();shareText('5락실 딱 멈춰! '+KST.slice(5)+'\n🎯 '+lv+'단계 성공 '+score+'점. 이겨 볼래?\n'+challengeUrl(score))};
cab.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;e.preventDefault();hit()});
addEventListener('keydown',e=>{if(e.code!=='Space')return;const ae=document.activeElement;if(!(ae===cab||((ae===document.body||!ae)&&(()=>{const b=cab.getBoundingClientRect(),v=Math.min(b.bottom,innerHeight)-Math.max(b.top,0);return v>=b.height*.5})())))return;e.preventDefault();if(!e.repeat)hit()}); // 입력 칸·스크롤 중엔 안 잡음(반응속도와 같은 규칙)
/* 꾸미기 그림(겉모습만, 판정은 pos 그대로): 윷가락 막대·복주머니·색동 조각은 미리 그려 두고 매 프레임 복사 */
const ART={};
function art(k,w,h,f){const q=k+'_'+w.toFixed(1)+'_'+h.toFixed(1)+'_'+d;if(ART[k]&&ART[k].q===q)return ART[k];const cv=document.createElement('canvas');cv.width=Math.ceil(w*d);cv.height=Math.ceil(h*d);const C=cv.getContext('2d');C.scale(cv.width/w,cv.height/h);f(C,w,h);return ART[k]={q,cv,w,h}}
/* 윷가락: 둥근 등(짙은 껍질에 불로 지진 X 무늬)과 평평한 배(뽀얀 나무 속살). 폭은 게이지 높이에 맞춰 9~17px → 좁은 칸도 안 가림 */
const yutW=g=>Math.max(9,Math.min(17,g.gh*.2)),yutH=g=>g.gh+24;
function yutPic(g,flat){return art('yut'+(flat?1:0),yutW(g)+4,yutH(g)+4,(C,w,h)=>{const W0=w-4,H0=h-4,r=W0*.5,body=()=>{C.beginPath();C.moveTo(2+r,2);C.quadraticCurveTo(2+W0,2,2+W0*.96,2+H0*.1);C.quadraticCurveTo(2+W0*1.04,2+H0*.5,2+W0*.96,2+H0*.9);C.quadraticCurveTo(2+W0,2+H0,2+r,2+H0);C.quadraticCurveTo(2,2+H0,2+W0*.04,2+H0*.9);C.quadraticCurveTo(2-W0*.04,2+H0*.5,2+W0*.04,2+H0*.1);C.quadraticCurveTo(2,2,2+r,2);C.closePath()};
  const g1=C.createLinearGradient(2,0,2+W0,0);if(flat){g1.addColorStop(0,'#c98f4e');g1.addColorStop(.16,'#ffe9bd');g1.addColorStop(.6,'#fff6de');g1.addColorStop(.86,'#f2cf93');g1.addColorStop(1,'#a8692f')}else{g1.addColorStop(0,'#8a4a1c');g1.addColorStop(.3,'#f0b56a');g1.addColorStop(.46,'#ffdc9e');g1.addColorStop(.72,'#cf8240');g1.addColorStop(1,'#6b3412')}
  C.fillStyle=g1;body();C.fill();C.save();body();C.clip();C.strokeStyle=flat?'rgba(176,112,52,.4)':'rgba(96,44,12,.34)';C.lineWidth=.7;for(let i=0;i<5;i++){const X=2+W0*(.16+i*.17);C.beginPath();C.moveTo(X,0);C.bezierCurveTo(X+W0*.12*(i%2?1:-1),h*.3,X-W0*.1*(i%2?1:-1),h*.66,X+W0*.05,h);C.stroke()}
  if(!flat){C.strokeStyle='#4a1f08';C.lineCap='round';C.lineWidth=Math.max(1.5,W0*.17);const n=4,z=W0*.27;for(let i=0;i<n;i++){const Y=2+H0*(.2+.2*i);C.beginPath();C.moveTo(2+r-z,Y-z);C.lineTo(2+r+z,Y+z);C.moveTo(2+r+z,Y-z);C.lineTo(2+r-z,Y+z);C.stroke()}}
  const eg=C.createLinearGradient(0,2,0,2+H0);eg.addColorStop(0,'rgba(74,31,8,.55)');eg.addColorStop(.06,'rgba(74,31,8,0)');eg.addColorStop(.94,'rgba(74,31,8,0)');eg.addColorStop(1,'rgba(74,31,8,.55)');C.fillStyle=eg;C.fillRect(0,0,w,h);C.restore();
  C.strokeStyle='rgba(58,24,6,.85)';C.lineWidth=1.1;body();C.stroke()})}
/* 복주머니: 주름 잡힌 입·금빛 매듭끈·술·가운데 '복' */
const PCH=[['#ff8a78','#ea2f48','#8a0f2e'],['#7fc4ff','#2a6df0','#152f8f'],['#ffe27a','#f5a51c','#a8570a']];
function pouchPic(i,s){return art('pch'+i+'_'+s,s*1.3,s*1.34,(C,w,h)=>{const u=s/40,p=PCH[i];C.translate(w/2,h*.5);C.lineJoin='round';C.lineCap='round';
  C.strokeStyle='#ffd23f';C.lineWidth=2*u;for(const m of [-1,1]){C.beginPath();C.moveTo(m*3*u,-9*u);C.quadraticCurveTo(m*17*u,-14*u,m*18*u,-3*u);C.stroke();C.fillStyle='#ffd23f';C.beginPath();C.moveTo(m*16*u,-3*u);C.lineTo(m*20*u,-3*u);C.lineTo(m*20.6*u,6*u);C.lineTo(m*15.4*u,6*u);C.closePath();C.fill()}
  const g1=C.createRadialGradient(-6*u,1*u,1*u,0,6*u,22*u);g1.addColorStop(0,p[0]);g1.addColorStop(.5,p[1]);g1.addColorStop(1,p[2]);C.fillStyle=g1;C.beginPath();C.moveTo(-6*u,-9*u);C.bezierCurveTo(-10*u,-5*u,-22*u,3*u,-18*u,16*u);C.quadraticCurveTo(-16*u,23*u,0,23*u);C.quadraticCurveTo(16*u,23*u,18*u,16*u);C.bezierCurveTo(22*u,3*u,10*u,-5*u,6*u,-9*u);C.closePath();C.fill();C.strokeStyle='rgba(40,6,20,.55)';C.lineWidth=1.4*u;C.stroke();
  C.strokeStyle='rgba(40,6,20,.28)';C.lineWidth=1.2*u;for(const q of [-9,-4,4,9]){C.beginPath();C.moveTo(q*.55*u,-8*u);C.quadraticCurveTo(q*1.1*u,-3*u,q*1.35*u,4*u);C.stroke()}
  C.fillStyle=p[1];C.beginPath();C.moveTo(-13*u,-20*u);C.quadraticCurveTo(-9*u,-15*u,-6*u,-20*u);C.quadraticCurveTo(-3*u,-24*u,0,-19*u);C.quadraticCurveTo(3*u,-24*u,6*u,-20*u);C.quadraticCurveTo(9*u,-15*u,13*u,-20*u);C.quadraticCurveTo(10*u,-12*u,6.4*u,-8.4*u);C.lineTo(-6.4*u,-8.4*u);C.quadraticCurveTo(-10*u,-12*u,-13*u,-20*u);C.closePath();C.fill();C.strokeStyle='rgba(40,6,20,.5)';C.lineWidth=1.2*u;C.stroke();
  C.fillStyle='#ffe07a';C.beginPath();C.roundRect?C.roundRect(-8*u,-10.6*u,16*u,4.4*u,2.2*u):C.rect(-8*u,-10.6*u,16*u,4.4*u);C.fill();C.strokeStyle='#a8570a';C.lineWidth=.9*u;C.stroke();
  C.fillStyle=i===2?'#fff6d6':'#ffd95a';C.beginPath();C.arc(0,8.6*u,9*u,0,7);C.fill();C.fillStyle=p[2];C.font=`${12.5*u}px ${FK}`;C.textAlign='center';C.textBaseline='middle';C.fillText('복',0,9.2*u);
  C.fillStyle='rgba(255,255,255,.5)';C.beginPath();C.ellipse(-11*u,2*u,2.4*u,5.4*u,.5,0,7);C.fill()})}
/* 금·무지개·얼음 막대: 색만 바꾼 막대가 아니라 재질을 그림. 판정 자리는 언제나 한가운데라 폭은 좁게 유지 */
const barW=g=>Math.max(8,Math.min(13,g.gh*.15)),barH=g=>g.gh+26;
function goldPic(g){const B=barW(g),L=barH(g);return art('gold',B+16,L+24,(C,w,h)=>{const m=w/2,a=m-B/2,t=20,b=t+L,R=B*.42;C.lineJoin='round';
  C.fillStyle='#341702';rr(a-1.5,t-1.5,B+3,L+3,R+1.5,C);C.fill();const G1=C.createLinearGradient(a,0,a+B,0);[[0,'#7c4506'],[.16,'#ffd052'],[.34,'#fffce6'],[.5,'#ffe07a'],[.76,'#dd9318'],[1,'#6d3a03']].forEach(q=>G1.addColorStop(q[0],q[1]));C.fillStyle=G1;rr(a,t,B,L,R,C);C.fill();
  C.save();rr(a,t,B,L,R,C);C.clip();for(let y=t+13;y<b-10;y+=B*.62){C.strokeStyle='rgba(104,52,2,.55)';C.lineWidth=B*.15;C.beginPath();C.moveTo(a-1,y+B*.42);C.lineTo(a+B+1,y-B*.42);C.stroke();C.strokeStyle='rgba(255,255,240,.6)';C.lineWidth=B*.07;C.beginPath();C.moveTo(a-1,y+B*.56);C.lineTo(a+B+1,y-B*.28);C.stroke()}C.restore();/* 꽈배기 새김 */
  for(const y of [t+5,b-9]){C.fillStyle='#341702';rr(a-2.6,y-3.2,B+5.2,8.4,2.6,C);C.fill();C.fillStyle=G1;rr(a-1.6,y-2.2,B+3.2,6.4,2,C);C.fill();C.fillStyle='rgba(255,255,240,.75)';C.fillRect(a-.4,y-1.2,B+.8,1)}
  /* 꼭대기 루비: 아래로 뾰족해 자리를 가리킴 */const J=(f,q,l)=>{C.beginPath();q.forEach((p,i)=>i?C.lineTo(m+p[0],p[1]):C.moveTo(m+p[0],p[1]));C.closePath();if(l){C.strokeStyle='#341702';C.lineWidth=l;C.stroke()}C.fillStyle=f;C.fill()};
  J('#ffc93a',[[-6.6,1.6],[6.6,1.6],[8.6,7],[0,19],[-8.6,7]],2.4);J('#d4133a',[[-5,3.2],[5,3.2],[6.6,7.2],[0,16.4],[-6.6,7.2]]);J('#ff6f86',[[-5,3.2],[0,3.2],[-2,7.2],[-6.6,7.2]]);J('#ffc2cb',[[0,3.2],[5,3.2],[2,7.2],[-2,7.2]]);J('#8c0626',[[2,7.2],[6.6,7.2],[0,16.4]]);J('#f2355a',[[-2,7.2],[2,7.2],[0,16.4]])})}
/* 무지개: 색띠 한 장을 위아래로 흘려 그림. 위아래 끝은 구름에서 나온다 */
function rainPic(g){const B=barW(g),L=barH(g);return art('rain',B,L*2,(C,w,h)=>{const q=C.createLinearGradient(0,0,0,h),c=['#ff4d5e','#ff9a3d','#ffe24d','#4fe88a','#3fc4ff','#6a7bff','#d06bff'];for(let i=0;i<=14;i++)q.addColorStop(i/14,c[i%7]);C.fillStyle=q;C.fillRect(0,0,w,h)})}
function cloudPic(z){return art('cl'+z,z*1.3,z*.86,(C,w,h)=>{const u=z/24;C.translate(w/2,h*.56);const P=[[-8,1,5],[8,1,5],[-2.6,-3.4,6.4],[4,-2,5.6]];for(const [k,e] of [['#2b2f6e',1.4],['#ffffff',0]]){C.fillStyle=k;C.beginPath();for(const p of P){C.moveTo((p[0]+p[2]+e)*u,p[1]*u);C.arc(p[0]*u,p[1]*u,(p[2]+e)*u,0,7)}C.rect((-9-e)*u,-1*u,(18+e*2)*u,(7+e)*u);C.fill()}
  const s=C.createLinearGradient(0,-8*u,0,7*u);s.addColorStop(0,'rgba(255,255,255,0)');s.addColorStop(1,'rgba(150,170,255,.75)');C.save();C.beginPath();for(const p of P){C.moveTo((p[0]+p[2])*u,p[1]*u);C.arc(p[0]*u,p[1]*u,p[2]*u,0,7)}C.rect(-9*u,-1*u,18*u,7*u);C.clip();C.fillStyle=s;C.fillRect(-w,-h,w*2,h*2);C.restore();C.fillStyle='#3b3f86';for(const m of [-1,1]){C.beginPath();C.ellipse((m*3.2+.6)*u,.4*u,1*u,1.5*u,0,0,7);C.fill()}C.strokeStyle='#3b3f86';C.lineWidth=.9*u;C.lineCap='round';C.beginPath();C.arc(.6*u,1.8*u,1.5*u,.3,2.84);C.stroke();C.fillStyle='rgba(255,120,170,.6)';for(const m of [-1,1]){C.beginPath();C.ellipse((m*5.8+.6)*u,2.6*u,1.5*u,.9*u,0,0,7);C.fill()}})}
/* 얼음: 각진 수정 기둥(면마다 밝기가 다름) + 위에 돋은 작은 결정 */
function icePic(g){const B=barW(g)+1,L=barH(g);return art('ice',B+20,L+22,(C,w,h)=>{const m=w/2,t=12,b=t+L+6,a=m-B/2,e=m+B/2,J=(f,q,l)=>{C.beginPath();q.forEach((p,i)=>i?C.lineTo(p[0],p[1]):C.moveTo(p[0],p[1]));C.closePath();if(l){C.strokeStyle=l;C.lineWidth=2.6;C.stroke()}if(f){C.fillStyle=f;C.fill()}};C.lineJoin='round';
  const V=(y0,y1,p,q,r)=>{const k=C.createLinearGradient(0,y0,0,y1);k.addColorStop(0,p);k.addColorStop(.5,q);k.addColorStop(1,r);return k};
  for(const [X,Y,z,r] of [[-6.6,13,8.4,-.5],[6.8,12.4,9,.52],[-4.4,L+7,6,-2.5],[4.8,L+6.4,6.4,2.5]]){C.save();C.translate(m+X*.72,t+Y);C.rotate(r);J('#7fd2ff',[[-2.5,2],[-2.5,-z*.5],[0,-z],[2.5,-z*.5],[2.5,2]],'#0c3563');J('#eafcff',[[-2.5,2],[-2.5,-z*.5],[0,-z],[0,2]]);C.restore()}
  J(null,[[m,t-8],[e,t+3],[e,b-10],[m,b],[a,b-10],[a,t+3]],'#0c3563');J(V(t,b,'#d6f8ff','#8fdcff','#c4f2ff'),[[m,t-8],[m-B*.2,t+5],[m-B*.2,b-12],[m,b],[a,b-10],[a,t+3]]);J(V(t,b,'#5cb8f5','#2f86dc','#7fd0ff'),[[m,t-8],[e,t+3],[e,b-10],[m,b],[m+B*.24,b-12],[m+B*.24,t+5]]);J(V(t,b,'#ffffff','#d9f7ff','#ffffff'),[[m,t-8],[m+B*.24,t+5],[m+B*.24,b-12],[m,b],[m-B*.2,b-12],[m-B*.2,t+5]]);
  C.strokeStyle='rgba(255,255,255,.95)';C.lineWidth=.9;C.beginPath();C.moveTo(a+.6,t+3.4);C.lineTo(a+.6,b-10.4);C.moveTo(m-B*.2,t+5);C.lineTo(m-B*.2,b-12);C.stroke();C.strokeStyle='rgba(20,90,170,.5)';C.lineWidth=.8;C.beginPath();for(const [p,q] of [[.24,1],[.46,-1],[.71,1]]){const Y=t+L*p;C.moveTo(a+1,Y);C.lineTo(m,Y+3.4*q);C.lineTo(m+B*.1,Y+8*q);C.moveTo(m,Y+3.4*q);C.lineTo(e-1,Y+1.5*q)}C.stroke()})}
const glint=(X,Y,s,a,c)=>{x.globalAlpha=Math.max(0,Math.min(1,a));x.fillStyle=c||'#ffffff';x.beginPath();for(let i=0;i<8;i++){const q=i*.7854,R=i%2?s*.17:s;x.lineTo(X+Math.cos(q)*R,Y+Math.sin(q)*R)}x.closePath();x.fill();x.globalAlpha=1};
const flake=(X,Y,s,a)=>{x.globalAlpha=Math.max(0,a);x.strokeStyle='#f2fdff';x.lineWidth=Math.max(.9,s*.26);x.lineCap='round';x.beginPath();for(let i=0;i<3;i++){const q=i*1.0472+.4,C=Math.cos(q)*s,S=Math.sin(q)*s;x.moveTo(X-C,Y-S);x.lineTo(X+C,Y+S)}x.stroke();x.lineCap='butt';x.globalAlpha=1};
/* 재질 막대 한 개 그리기(가운데 = 판정 자리) */
function drawBar(g,r,bx,T,dead){const B=barW(g),L=barH(g),y0=g.gy-L/2;
  if(BAR==='gold'){const p=goldPic(g);x.drawImage(p.cv,bx-p.w/2,y0-20,p.w,p.h);if(!dead){const k=(T*.55)%1,Y=y0+L*(k*1.5-.25);x.save();x.beginPath();x.rect(bx-B/2,y0,B,L);x.clip();x.globalCompositeOperation='lighter';const q=x.createLinearGradient(0,Y-16,0,Y+16);q.addColorStop(0,'rgba(255,255,220,0)');q.addColorStop(.5,'rgba(255,255,220,.75)');q.addColorStop(1,'rgba(255,255,220,0)');x.fillStyle=q;x.fillRect(bx-B/2,Y-16,B,32);x.restore();
     for(let i=0;i<5;i++){const a=(T*.8+i*.37)%1,X=trail.length>2?trail[Math.max(0,trail.length-1-i)]:bx+(i%2?9:-9);glint(X+((i*37)%11-5),y0+((i*61+Math.floor(T*.8+i*.37)*29)%100)/100*L,3+5.5*Math.sin(a*3.1416),Math.sin(a*3.1416),'#fff3b0')}}}
  else if(BAR==='rainbow'){const p=rainPic(g),o=((T*.45)%1)*L;x.fillStyle='#ffffff';rr(bx-B/2-1.6,y0-1.6,B+3.2,L+3.2,4);x.fill();x.save();rr(bx-B/2,y0,B,L,3);x.clip();x.drawImage(p.cv,0,(L-o)*p.cv.height/(L*2),p.cv.width,p.cv.height/2,bx-B/2,y0,B,L);x.fillStyle='rgba(255,255,255,.45)';x.fillRect(bx-B*.3,y0,B*.18,L);x.fillStyle='rgba(30,10,80,.2)';x.fillRect(bx+B*.28,y0,B*.22,L);x.restore();
     const c=cloudPic(W<480?21:26);for(const [Y,k] of [[y0-4,1],[y0+L+(W<480?-4:5),-1]]){/* 세로 휴대폰은 아래 구름을 테두리 위로(단계 점을 안 가리게) */x.save();x.translate(bx+(k<0?1:0),Y+Math.sin(T*3+k)*1.1);x.scale(k<0?-.8:1,k<0?.8:1);x.drawImage(c.cv,-c.w/2,-c.h/2,c.w,c.h);x.restore()}}
  else{const p=icePic(g);x.drawImage(p.cv,bx-p.w/2,y0-12,p.w,p.h);if(!dead){for(let i=0;i<6;i++){const a=(T*.6+i/6)%1,sd=(i%2?1:-1)*(8+i*2.2);flake(bx+sd+Math.sin(T*2+i)*3-(run?dir*a*16:0),y0+a*(L+26),2.2+(i%3),(1-a)*Math.min(1,a*6)*.95)}glint(bx-B*.2,y0+L*(.18+.5*((T*.3)%1)),6.5*Math.abs(Math.sin(T*3)),.95)}}
  if(dead){x.save();x.globalCompositeOperation='multiply';x.fillStyle='#ff5a4a';rr(bx-B/2-1.5,y0-1.5,B+3,L+3,3);x.fill();x.restore()}}
/* 하트·별: 윤이 나는 그림(크기·색별로 한 번만 그림) */
const FXC={h:[['#ffe3f0','#ff5fa8','#b3125a'],['#ffffff','#ffb3d6','#e0588f'],['#ffc2c8','#ff3b52','#97102a']],s:[['#fffbe0','#ffd23f','#d9830c'],['#ffffff','#fff0a8','#e8ae2c'],['#eafffb','#7ff0e0','#1f9d98']]};
function fxPic(k,i,s){return art('fx'+k+i+'_'+s,s*2.5,s*2.5,(C,w)=>{const c=FXC[k][i];C.translate(w/2,w/2);C.lineJoin='round';const B=()=>{C.beginPath();if(k==='h'){C.moveTo(0,s*.92);C.bezierCurveTo(-s*1.5,-s*.12,-s*.72,-s*1.22,0,-s*.42);C.bezierCurveTo(s*.72,-s*1.22,s*1.5,-s*.12,0,s*.92)}else for(let j=0;j<10;j++){const a=-Math.PI/2+j*.62832,R=j%2?s*.52:s*1.06;C.lineTo(Math.cos(a)*R,Math.sin(a)*R)}C.closePath()};
  C.strokeStyle='rgba(50,4,30,.6)';C.lineWidth=s*.3;B();C.stroke();const q=C.createRadialGradient(-s*.3,-s*.42,s*.06,0,s*.05,s*1.25);q.addColorStop(0,c[0]);q.addColorStop(.42,c[1]);q.addColorStop(1,c[2]);C.fillStyle=q;C.strokeStyle=q;C.lineWidth=s*.12;B();C.fill();C.stroke();
  if(k==='s'){C.save();B();C.clip();C.fillStyle='rgba(255,255,255,.34)';for(let j=0;j<5;j++){const a=-Math.PI/2+j*1.25664;C.beginPath();C.moveTo(0,0);C.lineTo(Math.cos(a)*s*1.1,Math.sin(a)*s*1.1);C.lineTo(Math.cos(a-.62832)*s*.54,Math.sin(a-.62832)*s*.54);C.closePath();C.fill()}C.restore()}C.fillStyle='rgba(255,255,255,.85)';C.beginPath();C.ellipse(-s*.42,-s*.42,s*.2,s*.12,-.7,0,7);C.fill()})}
const SAEK=['#ff5a5f','#ffd23f','#3ddc84','#4fb4ff','#ffffff','#ff8fd0'];
const THM=[['#120630','#3a0c4f','#ff7a59'],['#05122e','#0b3a5a','#22d3ee'],['#0a0420','#2a0b45','#b06bff'],['#0b1a10','#0a3a2a','#3ddc84'],['#1a0610','#4a0c2a','#ff3d9a']];
const hx=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),THR=THM.map(t=>t.map(hx)),rgb=(a,al)=>al==null?`rgb(${a[0]|0},${a[1]|0},${a[2]|0})`:`rgba(${a[0]|0},${a[1]|0},${a[2]|0},${al})`;
/* 테마: 5단계마다 뚝 바꾸지 않고 tf(=단계/5)로 계속 섞음 */
/* 색상각(HSL)으로 섞어 테마 사이 회색 지대 없앰 */
const toH=([r,g,b])=>{r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,dd=mx-mn;let h=0,s=0;if(dd){s=dd/(1-Math.abs(2*l-1));h=mx===r?((g-b)/dd)%6:mx===g?(b-r)/dd+2:(r-g)/dd+4;h*=60;if(h<0)h+=360}return[h,s,l]};
const fromH=([h,s,l])=>{const C=(1-Math.abs(2*l-1))*s,X=C*(1-Math.abs((h/60)%2-1)),m=l-C/2,q=h<60?[C,X,0]:h<120?[X,C,0]:h<180?[0,C,X]:h<240?[0,X,C]:h<300?[X,0,C]:[C,0,X];return q.map(v=>(v+m)*255)};
const THH=THR.map(t=>t.map(toH));
/* 계절 옷(배경만, 저절로): Bonus.season 이 그 계절 이름을 주면('winter'…, 껐거나 받는 중이면 '') static/js/skin/stop-s-<계절>.js 가 하늘·산·바닥을 그린다. 막대·초록 칸·유리관·판정은 그대로이고, 노는 중에는 바꾸지 않는다. 노는 중에 옷이 왔으면(late) 결과 카드가 뜨고 0.5초 뒤에 갈아입는다 */
let SE=null,SQ=null,TH=THH,bud=0,miss=0,wm=0,late=0;const SES={},nx=document.createElement('canvas').getContext('2d');
function season(){const n=window.Bonus&&Bonus.season?Bonus.season('stop'):'',F=n&&window.NRS&&NRS['stop-s-'+n],e=F?SES[n]||(SES[n]=F(Object.create(STA,{x:{get:()=>wm?nx:x},art:{value:(k,w,h,f)=>{const o=ART[k];if((wm?performance.now()>bud:o)&&(o||{}).q!==k+'_'+w.toFixed(1)+'_'+h.toFixed(1)+'_'+d){miss=1;return{cv:o?o.cv:nx.canvas,w,h}}const{cv}=art(k,w,h,f);return{cv,w:cv.width/d,h:cv.height/d}}}}))):null;SQ=null;if(e!==SE)e?SQ=e:wear(e)}
function wear(e){SE=e;SQ=null;TH=e?e.th.map(t=>t.map(hx).map(toH)):THH;gK='';bgc.width=0}
/* 갈아입기 전에 그림을 한 장면에 8ms 어치씩만 굽는다(느린 폰에서 한 번에 멈추지 않게). 굽는 동안은 지금 모습 그대로이고, 빈 종이(nx)에 그려 본다. 입은 채 화면 크기가 바뀌면(돌리기·전체 화면) 먼저 전 크기 그림을 늘여 쓰고 같은 길로 다시 굽는다 */
function warm(){const e=SQ||SE,K={th:e.th[0]};miss=0;wm=1;bud=performance.now()+8;e.land(nx,K);e.floor(nx,K);e.live(0,0);e.front(0);wm=0;if(!miss)wear(e)}
function thAt(tf){const i=Math.floor(tf),f=tf-i,A=TH[((i%5)+5)%5],B=TH[(((i+1)%5)+5)%5];return A.map((c,j)=>{const e=B[j];let dh=e[0]-c[0];if(dh>180)dh-=360;if(dh<-180)dh+=360;return fromH([(c[0]+dh*f+360)%360,c[1]+(e[1]-c[1])*f,c[2]+(e[2]-c[2])*f])})}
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
 const sg=x.createRadialGradient(cx,hz-SR*.42,0,cx,hz-SR*.2,SR*1.05)/* 밝은 심은 제자리(지평선 기준): 비평 봇이 읽는 게이지 윗줄을 하얗게 만들지 않게 */;sg.addColorStop(0,rgb(tA[2].map(v=>v+(255-v)*.7)));sg.addColorStop(.35,sunT);sg.addColorStop(.75,th[2]);sg.addColorStop(1,rgb(tA[2].map(v=>v*.7)));x.fillStyle=sg;x.globalAlpha=.95;x.beginPath();x.arc(cx,sc,SR,0,6.283);x.fill();x.globalAlpha=1;x.restore();const K={g,r,cx,hz,sc,SR,th,sunT};if(SE)SE.land(x,K);
 /* 바닥 + 원근 격자 + 지평선 빛줄 */
 const fl=x.createLinearGradient(0,hz,0,H);fl.addColorStop(0,rgb(tA[1].map(v=>v*.55)));fl.addColorStop(1,rgb(tA[0].map(v=>v*.4)));x.fillStyle=fl;x.fillRect(-20,hz,W+40,H-hz+20);
 x.strokeStyle=th[2];x.globalAlpha=.22*sb;x.lineWidth=1;x.beginPath();for(let i=-10;i<=10;i++){x.moveTo(cx+i*W*.05,hz);x.lineTo(cx+i*W*.28,H)}x.stroke();
 x.globalAlpha=.7;x.fillStyle=sunT;x.fillRect(0,hz-.5,W,1);
 /* 해 아래 바닥: 물에 비친 해 빛줄(아래로 갈수록 간격 넓고 흐리게) */
 x.globalCompositeOperation='lighter';x.save();x.translate(cx,hz);x.scale(SR*1.25,(H-hz)*.75);const fgl=x.createRadialGradient(0,0,0,0,0,1);fgl.addColorStop(0,sunT);fgl.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=.2;x.fillStyle=fgl;x.fillRect(-1,0,2,1);x.restore();
 let ly=hz+2;for(let k=0;k<6;k++){ly+=(H-hz)*.028*(k+1);const lw2=SR*(1.05-k*.1)*(k%2?.78:1),lg2=x.createLinearGradient(cx-lw2,0,cx+lw2,0);lg2.addColorStop(0,'rgba(0,0,0,0)');lg2.addColorStop(.5,sunT);lg2.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=.6*(1-k*.13);x.fillStyle=lg2;x.fillRect(cx-lw2,ly,lw2*2,Math.max(2,(H-hz)*.02*(1-k*.1)))}
 x.globalCompositeOperation='source-over';x.globalAlpha=1;if(SE)SE.floor(x,K);
 /* 게이지 아래 긴 그림자 */
 x.save();x.translate(cx,yf);x.scale(1,Math.max(.05,(H-hz)*.07/(g.gw*.6)));const shg=x.createRadialGradient(0,0,0,0,0,g.gw*.6);shg.addColorStop(0,'rgba(0,0,0,.6)');shg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=shg;x.fillRect(-g.gw*.6,-g.gw*.6,g.gw*1.2,g.gw*1.2);x.restore();
 /* PC 큰 칸: 바닥 반사 중 움직이지 않는 부분(하늘·해·게이지 틀)은 여기서 한 번만 뒤집어 그림(전엔 매 프레임 화면 전체 복사가 가장 비쌌음). 칸·막대만 draw 에서 */
 if(W>900||SE){const sy0=Math.max(0,Math.floor(g.gy-r-22)),hR=Math.ceil(yf-sy0),sx0=SE?0:Math.max(0,Math.floor(g.gx-16)),sw=SE?W:Math.min(W-sx0,Math.ceil(g.gw+32));oc.width=sw*d;oc.height=hR*d;ox.setTransform(1,0,0,1,0,0);ox.globalCompositeOperation='copy';ox.drawImage(bgc,sx0*d,sy0*d,sw*d,hR*d,0,0,sw*d,hR*d);ox.globalCompositeOperation='source-over';ox.setTransform(d,0,0,d,-sx0*d,-sy0*d);ox.drawImage(gcv,...gcv.o);ox.setTransform(1,0,0,1,0,0);
  ox.globalCompositeOperation='destination-out';const mg=ox.createLinearGradient(0,0,0,oc.height);mg.addColorStop(0,'#000');mg.addColorStop(.5,'rgba(0,0,0,.7)');mg.addColorStop(1,'rgba(0,0,0,0)');ox.fillStyle=mg;ox.fillRect(0,0,oc.width,oc.height);ox.globalCompositeOperation='source-over';x.save();x.setTransform(d,0,0,-.6*d,0,1.6*yf*d);x.globalAlpha=.35;x.drawImage(oc,sx0,sy0,sw,hR);x.restore()}IC=null;if(SE&&SE.ice){SE.floor(x,K,1);IC=SE.ic=SE.ic||ice(SE.ice)}}
/* 계절 옷의 눈 둔덕(길: 너비 ±100, 지평선 0~맨 아래 100): 흐르는 바닥 줄이 둔덕을 뚫고 지나가지 않게 높이마다 얼음이 트인 왼쪽·오른쪽 끝을 재 둔다 */
let IC=null;function ice(L){const P=L.map(s=>new Path2D(s)),T=[];nx.setTransform(1,0,0,1,0,0);for(let y=0;y<=100;y++){let a=-100,b=100;for(const p of P)for(const f of[-1,1])if(nx.isPointInPath(p,f*99,y)){let u=99,v=0;for(let n=0;n<8;n++){const m=(u+v)/2;nx.isPointInPath(p,f*m,y)?u=m:v=m}f<0?a=Math.max(a,-u):b=Math.min(b,u)}T.push([.5+a/200,.5+b/200])}return T}
/* 게이지 틀(받침 다리·크롬 틀·홈·눈금)은 크기가 바뀔 때만 오프스크린에 그려 두고 매 프레임 한 장 복사: PC 큰 칸 프레임 시간(펀치·흔들림은 복사본에 그대로 걸림) */
function mkG(g){const r=g.gh/2,hz=H*.62,yf=hz+(H-hz)*.12,X0=g.gx-10,Y0=g.gy-r-10,FW=g.gw+20,FH=g.gh+20,lw=Math.max(6,g.gh*.14),gx0=Math.floor(X0-4),gy0=Math.floor(Y0-4),gw0=Math.ceil(FW+8),gh0=Math.ceil(yf+lw-gy0)+2;gcv.o=[gx0,gy0,gw0,gh0];gcv.width=gw0*d;gcv.height=gh0*d;const C=gcx;C.setTransform(d,0,0,d,-gx0*d,-gy0*d);
 for(const lx of [g.gx+g.gw*.06,g.gx+g.gw*.94]){const lg=C.createLinearGradient(lx-lw/2,0,lx+lw/2,0);lg.addColorStop(0,'#3a3064');lg.addColorStop(.45,'#e9e4ff');lg.addColorStop(1,'#2a2050');C.fillStyle=lg;C.fillRect(lx-lw/2,g.gy,lw,yf-g.gy);C.fillStyle='#bdb6e0';C.beginPath();C.ellipse(lx,yf,lw*1.6,lw*.45,0,0,6.283);C.fill()}
 if(SE&&SE.leg)SE.leg(C,g,yf,lw);
 const fr=C.createLinearGradient(0,Y0,0,Y0+FH);fr.addColorStop(0,'#e9e4ff');fr.addColorStop(.5,'#4b3f7a');fr.addColorStop(1,'#bdb6e0');C.fillStyle=fr;rr(X0,Y0,FW,FH,r+10,C);C.fill();
 C.strokeStyle='#0a0420';C.lineWidth=2;rr(X0,Y0,FW,FH,r+10,C);C.stroke();
 C.strokeStyle='rgba(255,255,255,.9)';C.lineWidth=1.5;C.beginPath();C.moveTo(X0+r+8,Y0+2);C.lineTo(X0+FW-r-8,Y0+2);C.stroke();
 C.fillStyle='#07031a';rr(g.gx,g.gy-r,g.gw,g.gh,r*.6,C);C.fill();
 C.strokeStyle='#ffffff22';C.lineWidth=1;for(let i=1;i<20;i++){const tx=g.gx+g.gw*i/20,l=i%5?g.gh*.18:g.gh*.32;C.beginPath();C.moveTo(tx,g.gy+r-l);C.lineTo(tx,g.gy+r);C.stroke()}}
/* 판정 자리를 가리키는 세모: 해가 노랑·연두로 바뀌는 단계에서도 보이게 흰 바탕에 짙은 테두리 */
function tipAt(X,Y,dead){x.save();x.beginPath();x.moveTo(X-6.5,Y);x.lineTo(X+6.5,Y);x.lineTo(X,Y+10.5);x.closePath();x.lineJoin='round';x.strokeStyle='#160b40';x.lineWidth=3.4;x.stroke();x.fillStyle=dead?'#ff4d4d':'#ffffff';x.fill();x.restore()}
function draw(now){requestAnimationFrame(draw);const rdt=Math.max(0,(now-last)/1000),dt=Math.min(.05,rdt);last=now;if(cab.clientWidth!==W||cab.clientHeight!==H)size();
 if(!run&&now-missT>500){if(late){late=0;season()}if(SQ)warm()}if(!SQ&&SE&&miss)warm();
 if(run&&adv(Math.min(rdt,.25)))tone(1800,.03,.03,'square');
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
 const SRf=Math.min(W*.3,H*.34),scf=hz-H*.02*Math.min(lv,6);x.fillStyle='#ffffff';for(let i=0;i<120;i+=4){const sx=(i*97.31+i*i*.37)%W,sy=(i*53.7+i*i*.13)%(hz*.9),z=1+(i*7%4)*.5;if((sx-cx)**2+(sy-scf)**2<SRf*SRf*1.1||SE&&sy>SE.sky)continue;x.globalAlpha=(.2+.3*(.5+.5*Math.sin(T*1.6+i*1.7)))*SB();x.fillRect(sx,sy,z,z)}x.globalAlpha=1;
 x.strokeStyle=th[2];x.globalAlpha=.22*SB();x.lineWidth=1;x.beginPath();for(let k=0;k<6;k++){const yy=hz+(H-hz)*Math.pow(((k+T*.5)%6)/6,2),q=IC?IC[Math.round((yy-hz)/(H-hz)*100)]:[0,1];x.moveTo(W*q[0],yy);x.lineTo(W*q[1],yy)}x.stroke();x.globalAlpha=1;if(SE)SE.live(T,dt);/* 유리관 뒤: 떨어지는 것·새·연기 */
 /* 위쪽 정보: 점수는 0.25초 동안 세어 올라감 */
 x.textAlign='center';x.textBaseline='middle';
 sT+=dt;const sv=sT>=.25?score:Math.round(sFrom+(score-sFrom)*sT/.25);
 sPop=Math.max(0,sPop-dt*4);/* 휴대폰 가로(낮은 판): 점수 H*.09, STAGE 는 점수 바로 아래, 판정은 바 아래, 단계 점은 바 위 */
 const LS=H<400&&W>H,fS=LS?H*.09:Math.min(W,H)*.07,yS=LS?H*.11:H*.14,yG=LS?yS+fS*.7+10:H*.22;x.font=`${Math.round(fS*(1+.4*Math.sin(Math.PI*(1-sPop))*(sPop>0)))}px ${FN}`;x.fillStyle=sPop>0?'#fff3b0':'#ffd23f';x.shadowColor='#ffd23f';x.shadowBlur=14+16*sPop;if(sPop>0)x.fillText(sv,cx,yS);else{/* 가만있는 점수는 번진 글자를 한 장 그려 두고 복사(번짐 매 프레임 계산 안 함) */const k=sv+'_'+x.font+'_'+d;if(k!==scK){scK=k;const tw=Math.ceil(x.measureText(sv).width+60),th=Math.ceil(fS*1.4+60);scc.width=tw*d;scc.height=th*d;const C=scc.getContext('2d');C.setTransform(d,0,0,d,0,0);C.font=x.font;C.textAlign='center';C.textBaseline='middle';C.fillStyle='#ffd23f';C.shadowColor='#ffd23f';C.shadowBlur=14;C.fillText(sv,tw/2,th/2)}x.drawImage(scc,cx-scc.width/d/2,yS-scc.height/d/2,scc.width/d,scc.height/d)}x.shadowBlur=0;
 x.font=`${Math.max(12,Math.round(H*.028))}px ${FN}`;x.fillStyle='#cfc8ff';if(!(LS&&over&&started)){/* 해가 밝은 단계에서도 읽히게 판정 글자처럼 어두운 테두리 */const s='STAGE '+(lv+1)+(best?'   BEST '+best:'');x.lineJoin='round';x.strokeStyle='rgba(10,4,32,.85)';x.lineWidth=4;x.strokeText(s,cx,yG);x.fillText(s,cx,yG)}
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
 const dead=over&&started,OW=OB[BAR],bc=dead?'#ff4d4d':OW?OW.c:BAR==='gold'?'#ffd23f':BAR==='rainbow'?`hsl(${(T*160)%360},100%,70%)`:BAR==='ice'?'#e6fbff':BAR==='yut'?'#ffdc9e':'#ffffff',bg2=OW?OW.glow:BAR==='gold'?'#ffb000':BAR==='rainbow'?'#ff7ad9':BAR==='ice'?'#7fd8ff':BAR==='yut'?'#ff9d3d':'#22d3ee';const bg3=dead?'#ff4d4d':bg2;
 x.globalCompositeOperation='lighter';{const rb=BAR==='rainbow'&&!dead?rainPic(g):null;trail.forEach((tx,i)=>{x.globalAlpha=(i+1)/trail.length*(rb?.42:.25);if(rb)x.drawImage(rb.cv,0,rb.cv.height*((T*.45+.5)%1)*.5,rb.cv.width,rb.cv.height/2,tx-4,g.gy-r-6,8,g.gh+12);else{x.fillStyle=bg2;x.fillRect(tx-3,g.gy-r-6,6,g.gh+12)}})}x.globalAlpha=1;gl(bx,g.gy,g.gh*1.1,bg3,.55);x.globalCompositeOperation='source-over';
 if(!OW&&(dead||!/^(yut|gold|rainbow|ice)$/.test(BAR))){x.fillStyle=bg3;x.globalAlpha=.35;rr(bx-8,g.gy-r-14,16,g.gh+28,8);x.fill();x.globalAlpha=1}/* 그림이 있는 막대는 뒤에 네모 빛이 비쳐 보여서 둥근 빛(gl)만. 파일로 된 막대는 놓치면 부러지거나 비어서, 빈 통처럼 남지 않게 놓쳤을 때도 안 그림 */
 if(BAR==='yut'){/* 맞힐 때마다 윷가락이 한 바퀴 뒤집힘(등 → 배 → 등, 0.32초), 움직이는 쪽으로 살짝 기움. 놓치면 배를 보이며 넘어진 채 멈춤 */
  const q=(hn-hitT)/320,fl=dead||(q>=0&&q<1&&Math.cos(q*6.283)<0),k=q>=0&&q<1?Math.max(.16,Math.abs(Math.cos(q*6.283))):1,yp=yutPic(g,fl),yh=yp.h;x.save();x.translate(bx,g.gy);if(run&&!hsOn)x.rotate(dir*.035);x.scale(k,1);x.drawImage(yp.cv,-yp.w/2,-yh/2,yp.w,yh);x.restore();
  if(dead){/* 놓치면 분홍으로 뜨지 않고 검붉게 */x.save();x.globalCompositeOperation='multiply';x.fillStyle='#e0402f';rr(bx-yp.w/2+1.6,g.gy-yh/2+1.6,yp.w-3.2,yh-3.2,yp.w*.4);x.fill();x.restore()}
  /* 판정 자리는 언제나 한가운데: 위쪽 바늘 끝으로 보여 줌 */tipAt(bx,g.gy-r-23,dead)}
 else if(BAR==='gold'||BAR==='rainbow'||BAR==='ice')drawBar(g,r,bx,T,dead);
 else if(OW){const q=(hn-hitT)/320;OW.draw(bx,g,T,{dead,q:q>=0&&q<1?q:-1,on:run&&!hsOn,dir});/* 판정 자리는 언제나 한가운데 */tipAt(bx,g.gy-r-23,dead)}
 else{const tp=()=>{x.beginPath();x.moveTo(bx-9,g.gy-r-18);x.lineTo(bx+9,g.gy-r-18);x.lineTo(bx,g.gy-r-8);x.closePath()};/* 세모는 눈밭·구름 앞에서도 보이게 짙은 테두리 */tp();x.lineJoin='round';x.strokeStyle='#160b40';x.lineWidth=2.8;x.stroke();x.fillStyle=bc;rr(bx-4,g.gy-r-10,8,g.gh+20,4);x.fill();tp();x.fill()}
 x.restore();
 /* 판 기록: 게이지 아래 지난 단계마다 빛나는 점(줄바꿈, 최대 3줄) */
 if(marks.length){const sp=14,per=Math.max(5,Math.floor(g.gw*.7/sp)),s0=Math.max(0,marks.length-per*3),y0=LS?g.gy-r-32:g.gy+r+10+Math.max(9,(yf-g.gy-r-10)*.3);
  for(let i=s0;i<marks.length;i++){const j=i-s0,row=Math.floor(j/per),inRow=Math.min(per,marks.length-s0-row*per),col=j-row*per,dx=cx+(col-(inRow-1)/2)*sp,dy=y0+(LS?-row:row)*12,c2=marks[i].pf?'#ffd23f':'#3ddc84';
   x.fillStyle=c2;if(marks[i].pf){x.shadowColor='#ffd23f';x.shadowBlur=8}x.beginPath();x.arc(dx,dy,4.5,0,6.283);x.fill();x.shadowBlur=0}}
 /* 바닥 반사: 게이지 줄을 위아래 뒤집어 alpha .35, 아래로 흐려지게(오프스크린 한 장 복사) */
 {const sy0=Math.max(0,Math.floor(g.gy-r-22)),hR=Math.ceil(yf-sy0),sx0=SE?0:Math.max(0,Math.floor(g.gx-16)),sw=SE?W:Math.min(W-sx0,Math.ceil(g.gw+32)),q=.5,ow=Math.ceil(sw*q),oh=Math.ceil(hR*q);if(oh>4&&(W>900||SE)){/* PC 큰 칸: 화면 복사 없이 움직이는 칸·막대만 뒤집어 6줄로 나눠 아래로 갈수록 흐리게(나머지 반사는 bake 에) */x.save();x.setTransform(d,0,0,-.6*d,0,1.6*yf*d);const N=6,yb=(y,a,b)=>[Math.max(y,a),Math.min(y+hR/N,b)];for(let k=0;k<N;k++){const t=(k+.5)/N,y=sy0+hR*k/N;x.globalAlpha=.35*(t<.5?.6*t:.3+1.4*(t-.5));let [u,v]=yb(y,g.gy-r,g.gy+r);if(v>u&&zb-za>.5){x.fillStyle='#3ddc84';x.fillRect(za,u,zb-za,v-u)}[u,v]=yb(y,g.gy-r-10,g.gy+r+10);if(v>u){x.fillStyle=bc;x.fillRect(bx-4,u,8,v-u)}}x.restore()}else if(oh>4){if(oc.width!==ow||oc.height!==oh){oc.width=ow;oc.height=oh}
  ox.setTransform(1,0,0,1,0,0);ox.globalCompositeOperation='copy';ox.drawImage(c,sx0*d,sy0*d,sw*d,hR*d,0,0,ow,oh);ox.globalCompositeOperation='destination-out';const mg=ox.createLinearGradient(0,0,0,oh);mg.addColorStop(0,'#000');mg.addColorStop(.5,'rgba(0,0,0,.7)');mg.addColorStop(1,'rgba(0,0,0,0)');ox.fillStyle=mg;ox.fillRect(0,0,ow,oh);ox.globalCompositeOperation='source-over';
  x.save();x.setTransform(d,0,0,-.6*d,0,1.6*yf*d);x.globalAlpha=.35;x.drawImage(oc,sx0,sy0,sw,hR);x.restore()}}
 /* 막대 빛이 바닥에 세로로 번짐 */
 {const fg=x.createLinearGradient(0,yf,0,H);fg.addColorStop(0,bg3);fg.addColorStop(1,'rgba(0,0,0,0)');x.globalCompositeOperation='lighter';x.globalAlpha=.22;x.fillStyle=fg;x.fillRect(bx-10,yf,20,(H-yf)*.8);x.globalAlpha=.35;x.fillRect(bx-1.5,yf,3,(H-yf)*.8);x.globalAlpha=1;x.globalCompositeOperation='source-over'}
 if(SE)SE.front(T);/* 맨 앞 두 귀퉁이: 흐르는 바닥 줄·막대 빛·떨어지는 것보다 앞 */
 /* 안내 글자 */
 x.font=`${Math.max(14,Math.round(H*.038))}px ${FK}`;x.fillStyle='#e9e4ff';x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=4;x.lineJoin='round';
 {const gt=!started?'눌러서 시작 (PC는 스페이스)':run&&lv===0?'막대가 초록 칸에 오면 누르세요!':'';if(gt){x.strokeText(gt,cx,H*.9);x.fillText(gt,cx,H*.9)}}
 x.shadowBlur=0;if(over&&started){/* MISS: 판정 자리(게이지 윗변 위), 아깝다는 같은 줄 오른쪽. 휴대폰 가로는 게이지 아래 틈이 결과판과 붙어 STAGE 줄 자리로 */const fm=Math.round(Math.min(W,H)*.06),my=LS?yG-2:g.gy-r-22-fm*.6,ft=`${Math.max(14,Math.round(H*.034))}px ${FK}`,am=missD>=0&&missD<4?'아깝다! '+Math.max(.1,missD).toFixed(1)+'%':'';
  x.font=`${fm}px ${FN}`;const mw=x.measureText('MISS!').width;x.font=ft;const aw=am?x.measureText(am).width+12:0,x0=cx-(mw+aw)/2;x.textAlign='left';x.lineJoin='round';
  x.font=`${fm}px ${FN}`;x.strokeStyle='rgba(10,4,32,.85)';x.lineWidth=5;x.strokeText('MISS!',x0,my);x.fillStyle='#ff4d4d';x.shadowColor='#ff4d4d';x.shadowBlur=14;x.fillText('MISS!',x0,my);x.shadowBlur=0;
  if(am){x.font=ft;x.strokeText(am,x0+mw+12,my);x.fillStyle='#ffb3b3';x.fillText(am,x0+mw+12,my)}x.textAlign='center'}
 /* 입자·글자 */
 const pdt=hn<hsUntil?0:dt,more=[];for(const p of fx){p.t+=pdt;if(p.t<0)continue;p.x+=p.vx*pdt;p.y+=p.vy*pdt;p.vy+=400*(p.g??1)*pdt;const a=1-p.t/p.l;if(a<=0)continue;x.globalAlpha=a;x.fillStyle=p.col;if(p.f){/* 꾸미기 파일의 조각: 스스로 그림. 마지막 값은 STAGE 글자에 닿기 전에 옅어지는 정도 */x.save();x.translate(p.x,p.y);p.f(x,p,a,pdt,clamp((p.y-yG-16)/22,0,1));x.restore()}else if(p.sh==='r'){/* 색동 종이: 공기 저항으로 느려지며 뒤집힘 */p.vx*=1-1.6*pdt;x.globalAlpha=Math.min(1,a*2.4);x.save();x.translate(p.x,p.y);x.rotate(p.a+p.t*p.w*.4);x.scale(1,Math.cos(p.t*p.w+p.a));x.fillRect(-p.s,-p.s*.42,p.s*2,p.s*.84);x.restore()}else if(p.sh==='p'){const q=pouchPic(p.i,p.s),k=Math.min(1,p.t/.12)*(1+.12*Math.sin(p.t*16)*(1-p.t/p.l));x.globalAlpha=Math.min(1,a*4);x.save();x.translate(p.x,p.y);x.rotate(p.a+p.w*p.t);x.scale(k,k);x.drawImage(q.cv,-q.w/2,-q.h/2,q.w,q.h);x.restore()}else if(p.sh==='f'){p.vx*=1-1.5*pdt;const q=fxPic(p.k,p.i,p.s),o=Math.min(1,p.t/.1),k=o*(1+(p.B?.5*p.t:0)+.16*Math.sin(Math.min(1,p.t/.26)*3.1416));x.globalAlpha=Math.min(1,a*(p.B?1.7:3))*(p.B?.92:clamp((p.y-yG-16)/22,0,1));/* STAGE 글자에 닿기 전에 옅어짐 */if(x.globalAlpha<.02)continue;x.save();x.translate(p.x,p.y);x.rotate(p.a+p.w*p.t);x.scale(k,k);x.drawImage(q.cv,-q.w/2,-q.h/2,q.w,q.h);x.restore()}else if(p.sh==='g'){glint(p.x,p.y,p.s*(p.l<.3?.5+p.t/p.l:.6+.4*Math.abs(Math.sin(p.t*14))),a,p.col)}else if(p.sh==='k'){/* 불티: 하얗게 시작해 노랑·주황·빨강으로 식음 */const f=1-2.6*pdt;p.vx*=f;p.vy*=f;const e=p.t/p.l,q=(p.C||KC)[e<.18?0:e<.45?1:e<.72?2:3],l=.115*(1-e*.45),tx=p.vx*l,ty=p.vy*l;x.globalCompositeOperation='lighter';x.lineCap='round';x.strokeStyle=q;x.globalAlpha=Math.min(1,a*2.2)*.34;x.lineWidth=p.s*2.6;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-tx*.55,p.y-ty*.55);x.stroke();x.globalAlpha=Math.min(1,a*2.2)*.5;x.lineWidth=p.s*.7;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-tx,p.y-ty);x.stroke();x.globalAlpha=Math.min(1,a*2.2);x.lineWidth=p.s;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-tx*.42,p.y-ty*.42);x.stroke();x.lineCap='butt';x.globalCompositeOperation='source-over';if(p.c&&e>.8){p.c=0;more.push(p)}}else x.fillRect(p.x-p.s/2,p.y-p.s/2,p.s,p.s)}x.globalAlpha=1;for(const p of more){fx.push({x:p.x,y:p.y,vx:0,vy:0,t:0,l:.18,col:'#fff3b0',sh:'g',s:15,g:0});for(let i=0;i<7;i++){const a=i*.8976+p.x,v=90+(i*31%50);fx.push({x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,l:.26+(i%3)*.06,col:'#fff',sh:'k',s:1.2,g:.6})}}fx=fx.filter(p=>p.t<p.l);
 /* 판정 한 줄: 게이지 윗변 위 고정 자리, 처음 0.12초 튐. 터지는 효과를 산 사람은 효과가 바로 그 자리에서 터지므로 게이지 아래(단계 점 밑)로 내려 서로 안 가리게 */
 const tyF=LS||!FX?0:g.gy+r+10+Math.max(9,(yf-g.gy-r-10)*.3)+Math.min(2,Math.max(0,Math.ceil(marks.length/Math.max(5,Math.floor(g.gw*.7/14)))-1))*12+14;
 for(const t of texts){t.t+=dt;x.globalAlpha=t.t<.55?1:Math.max(0,1-(t.t-.55)/.35);const fs=t.big?Math.max(16,Math.round(H*.042)):Math.max(14,Math.round(H*.034)),pp=t.t<.12?1+.25*Math.sin(Math.PI*t.t/.12):1,ty=LS?g.gy+r+H*.08:tyF?tyF+fs*.55:g.gy-r-22-fs*.6;x.font=`${Math.round(fs*pp)}px ${FN}`;{const tw=x.measureText(t.s).width;if(tw>W-14)x.font=`${Math.floor(fs*pp*(W-14)/tw)}px ${FN}`}/* 좁은 폰: 튀는 순간에도 양끝이 안 잘리게 */x.lineJoin='round';x.strokeStyle='rgba(10,4,32,.85)';x.lineWidth=5;x.strokeText(t.s,cx,ty);x.fillStyle=t.col;x.shadowColor=t.col;x.shadowBlur=12;x.fillText(t.s,cx,ty);x.shadowBlur=0}x.globalAlpha=1;texts=texts.filter(t=>t.t<.9);
 x.restore();if(flash>0){x.globalCompositeOperation='lighter';x.globalAlpha=flash*.07;x.fillStyle=flashC;x.fillRect(0,0,W,H);x.globalAlpha=1;x.globalCompositeOperation='source-over';flash=Math.max(0,flash-dt*2.5)}}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* 꾸미기 하나에 파일 하나(static/js/skin/stop-*.js, 고른 사람만 받음: build.py 의 Bonus.part): 파일이 window.NRS 에 적어 둔 함수에 그리기 도구(STA)를 건네고, 돌려받은 막대는 OB, 터지는 효과는 OF 에 끼운다. 겉모습만이고 판정은 언제나 pos 그대로. 쓰는 법은 docs/SHOP_CALENDAR.md */
const OB={},OF={},burn=(X,Y,w,h,q)=>{x.save();x.globalCompositeOperation='multiply';x.fillStyle='#e0402f';rr(X,Y,w,h,q||3);x.fill();x.restore()};
const STA={art,rr,glint,flake,barW,barH,yutW,yutH,hx,rgb,clamp,burn,SAEK,FK,FN,tone,G,px,get x(){return x},get W(){return W},get H(){return H},get d(){return d},get fx(){return fx},get trail(){return trail},get run(){return run},get bar(){return BAR}/* 지금 낀 막대: 효과가 막대 꼭대기를 가리지 않게 자리를 비울 때 */,get zone(){return[px(zx),px(zx+zw)]}};
function part(k,id){if(!id||(k==='bar'?OB:OF)[id])return;const F=window.NRS&&window.NRS['stop-'+k+'-'+id];if(F)(k==='bar'?OB:OF)[id]=F(STA)}
size();look();addEventListener('load',look);addEventListener('bonus-look',look);/* 시작 화면부터 고른 꾸미기로, 상점에서 바꾸면 바로 */requestAnimationFrame(t=>{last=t;draw(t)});
try{document.fonts&&document.fonts.load('10px "Press Start 2P"');document.fonts&&document.fonts.load('10px "Black Han Sans"','눌러서시작PC는스페이막대가초록칸에오면누르세요!아깝다복')}catch(e){}
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy=()=>{try{return run&&!over}catch(e){return false}};
// 테스트·상점 그림용: 주소 끝 #stdebug → window.__st (순위에 안 올림)
if(location.hash==='#stdebug')window.__st={start,hit,get:()=>({pos,zx,zw,run,over,lv}),at(p){pos=p==null?zx+zw/2:p;last=performance.now()/* 바쁜 컴퓨터에서도 놓은 자리 그대로 판정 */}};
})();
