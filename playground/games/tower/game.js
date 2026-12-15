window.__toastBottom=8; // 결과·게임 중 사이트 알림을 화면 맨 아래(8px)로 붙여 탑을 덜 가림(build.py 가 읽음)
(function(){
// 하늘 탑 쌓기: 5락실 창작 원터치 타이밍 탑 쌓기. 블록·배경·소리 모두 코드로 생성(외부 파일 없음).
const $=id=>document.getElementById(id);
const cab=$('tw-cab'),cv=$('tw-c'),cx=cv.getContext('2d');
const COARSE=matchMedia('(pointer: coarse)').matches,IOS=/iP(hone|od|ad)/.test(navigator.userAgent);
const DEBUG=location.hash.indexOf('twdebug')>=0;
// ── 월드 단위: 화면 폭 360 기준. 블록 높이 BH, 처음 폭 BW, 퍼펙트 허용 PERF
const VW=360,BH=34,BW=210,PERF=5,GROW=8,A=158;
let W=0,H=0,dpr=1,S=1,S0=1,Z=1;
const DX=BH*0.5,DH=BH*0.35; // 입체: 옆면 폭·윗면 높이(월드 단위)
function size(){const r=cv.getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);W=Math.max(1,r.width);H=Math.max(1,r.height);
 cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);S0=W>H*1.2?Math.min(W/VW,H/400):Math.min(W/VW,H/560);S=S0*Z;}
// ── 꾸미기(겉모습만)
let SK,DES='base',THM='base',TRL='',CHIP=false;
function look(){const B=window.Bonus;SK=(B&&B.skin().c)||['#e9fdff','#22d3ee','#0e7490'];DES=B?B.design('tower'):'base';THM=B?B.theme('tower'):'base';TRL=B?B.trail():'';CHIP=!!(B&&B.sound())}
// ── 색: 한 판 안에서 천천히 흐르는 파스텔(층당 5도, 내 스킨 색에서 출발). 테마가 색을 정하면 그 테마 색 범위 안에서만 천천히 출렁임
const TH_HUE={sunset:22,blossom:335,aurora:165,snow:208};let windT=0,BOT='#000000',H0=190,PH=0,PC={},skyH=200,markT=0,markF=0;
function hueOf(c){const[r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx===mn||c.length<7)return 200;const e=mx-mn;return 60*(mx===r?(g-b)/e+(g<b?6:0):mx===g?(b-r)/e+2:(r-g)/e+4)}
function palSeed(){H0=hueOf(SK[1])+(Math.random()*50-25);PH=Math.random()*6.28;PC={}}
function hueAt(f){const c=TH_HUE[THM];return c!==undefined?c+22*Math.sin(f*0.18+PH):H0+f*5}
function pal(f){const k=THM+f;if(PC[k])return PC[k];const h=Math.round(((hueAt(f)%360)+360)%360);return PC[k]={t:`hsl(${h},60%,81%)`,f:`hsl(${h},56%,66%)`,s:`hsl(${h},48%,47%)`}}
// ── 소리(웹오디오 합성)
let AC=null,MUTE=false;try{MUTE=localStorage.getItem('nr_tw_mute')==='1'}catch(e){}
function ac(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function tone(type,f,a,dur,f2,delay){if(MUTE||!AC)return;if(CHIP){type='square';a*=0.45}const t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();
 o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+dur+0.02)}
const SCALE=[0,2,4,7,9,12,14,16,19,21,24],PCOL=['#ffffff','#ffd23f','#ff7ab6','#3ddcff','#b06bff'];
function sPlace(perf,combo){if(perf){const n=SCALE[Math.min(SCALE.length-1,combo-1)];const f=523*Math.pow(2,n/12);tone('sine',f,0.22,0.22);tone('triangle',f*2,0.08,0.18,0,0.03)}else{tone('triangle',190,0.28,0.14,90);tone('sine',420,0.05,0.06)}}
function sCut(){tone('sawtooth',300,0.05,0.18,80)}
function sOver(){tone('triangle',330,0.25,0.6,70);tone('sine',165,0.2,0.7,50,0.08)}
function sGrow(){tone('sine',784,0.12,0.12,1175)}
// ── 상태
let phase='idle',stack,cur,falls,parts,rings,pops,R,score,shake=0,flash=0,squash=0,glow=0,iosShown=false,combo,perfs,camY,camT,T,overT,pauseUsed,cnt,windOn,best=0,bestF=0,newBest=false,lastRun=null;
const fl=()=>stack.length-1;
function bestLoad(){try{best=+localStorage.getItem('nr_best_tower_'+KST)||0;bestF=+localStorage.getItem('nr_tw_bf_'+KST)||0}catch(e){}}
function reset(){R=seeded('tower'+KST);stack=[{x:0,w:BW,f:0,p:0}];falls=[];parts=[];rings=[];pops=[];score=0;combo=0;perfs=0;camY=-BH*2.5;camT=camY;T=0;pauseUsed=false;cnt=0;Z=1;S=S0;markT=0;palSeed();skyH=hueAt(0);spawn()}
// 층마다 R() 를 정확히 3번 써서, 오늘 모두 같은 순서·속도가 된다.
function spawn(){const n=stack.length,top=stack[n-1],side=R()<0.5?-1:1,jit=0.9+0.2*R(),wr=R();
 const v=(140+3.4*Math.min(n,50)+1.1*Math.max(0,Math.min(n,160)-50))*jit;
 windOn=n>=20&&wr<0.3;if(windOn)windT=0.8;cur={x:side*A,w:top.w,dir:-side,v,wind:windOn,ph:wr*6.28,f:n}}
function emit(x,y,w,kind){const k=TRL||'base';if(k==='base'&&kind){for(let i=0;i<16;i++){const sd=i%2?1:-1;parts.push({x:x+sd*(w/2-Math.random()*w*0.3),y:y+BH*(0.6+Math.random()*0.5),vx:sd*(8+Math.random()*30),vy:40+Math.random()*50,l:0.4,t:0,k:'glint',s:1.5+Math.random()*2,c:i%3===0,g:0})}return}
 for(let i=0;i<14;i++){const ex=x+(i%2?1:-1)*w/2;parts.push({x:ex,y:y,vx:(i%2?1:-1)*(20+Math.random()*70),vy:40+Math.random()*90,l:0.7+Math.random()*0.4,t:0,k,h:(i*40+T*90)%360,big:kind,s:1.5+Math.random()*1.5,g:1})}}
function drop(){if(phase!=='play')return;const n=stack.length,top=stack[n-1],d=cur.x-top.x,y=(n)*BH;let perf=false,x=cur.x,w=cur.w;
 if(Math.abs(d)<=PERF){perf=true;x=top.x;combo++;perfs++;if(combo>=3&&w<BW){const nw=Math.min(BW,w+GROW);w=nw;sGrow()}}
 else{const ov=w-Math.abs(d);if(ov<0.8){falls.push({x:cur.x,w:cur.w,y,vx:Math.sign(d)*60,vy:0,r:0,vr:Math.sign(d)*1.6,f:n});cur=null;over();return}
  combo=0;w=ov;x=top.x+d/2;const cw=Math.abs(d),cxp=d>0?x+w/2+cw/2:x-w/2-cw/2;falls.push({x:cxp,w:cw,y,vx:Math.sign(d)*50,vy:0,r:0,vr:Math.sign(d)*(1+Math.random()),f:n});sCut()}
 stack.push({x,w,f:n,p:perf?1:0});squash=0.16;shake=Math.max(shake,(perf?6+Math.min(combo,5):3)*S);if(perf){flash=Math.min(0.14,0.06+0.02*combo);glow=0.45}score+=10+(perf?5*Math.min(combo,5):0);sPlace(perf,combo);emit(x,y,w,perf);
 if(perf)rings.push({x,y,w,t:0,c:combo});
 if(n%10===0){markF=n;markT=1.4}
 if(fl()===30&&window.Bonus&&!DEBUG)Bonus.ach('tw30');
 spawn()}
function over(){phase='over';overT=0;sOver();shake=Math.max(shake,9*S);const f=fl();newBest=false;
 if(f>bestF){bestF=f;try{localStorage.setItem('nr_tw_bf_'+KST,f)}catch(e){}}
 if(score>best){newBest=score>0;best=score}
 lastRun={f,score,perfs};
 if(!DEBUG){if(window.Bonus)Bonus.played('tower');if(score>0&&window.submitScore)submitScore(score)}
 if(IOS&&!navigator.standalone&&!iosShown){iosShown=true;setTimeout(()=>{if(phase!=='over')return;const p=$('tw-ios');p.style.display='block';setTimeout(()=>p.style.display='none',5000)},2200)}
 setTimeout(()=>{if(phase==='over'&&overT>1.2){$('tw-go').textContent='↻ 다시 쌓기';$('tw-go').style.display='';$('tw-ov').style.display='flex'}},1600);
 $('tw-msg').textContent='이번 판 '+f+'층 · '+score+'점'+(newBest?' · 오늘 최고 기록!':'')}
// ── 시작·전체화면
function full(on){if(on){cab.classList.add('on');document.body.style.overflow='hidden';
  if(!IOS&&cab.requestFullscreen&&!document.fullscreenElement){cab.requestFullscreen({navigationUI:'hide'}).then(()=>{try{COARSE&&screen.orientation&&screen.orientation.lock&&screen.orientation.lock('portrait').catch(()=>{})}catch(e){}}).catch(()=>{})}
}
 else{cab.classList.remove('on');document.body.style.overflow='';if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{})}
 setTimeout(size,60);size()}
function start(){ac();look();bestLoad();full(true);reset();phase='play';$('tw-go').style.display='none';$('tw-ov').style.display='none';$('tw-ios').style.display='none';$('tw-go').style.top='';ovPos=-1;$('tw-pa').style.opacity=1;$('tw-msg').textContent='블록이 아래 블록과 겹칠 때 누르세요!'}
function act(){if(phase==='idle')start();else if(phase==='play'){if(T>=0.3)drop()}else if(phase==='pause')resume()} // 다시 시작 직후 0.3초는 입력 무시(시작 탭이 놓기로 먹히지 않게)
function pause(auto){if(phase!=='play')return;if(!auto){if(pauseUsed)return;pauseUsed=true;$('tw-pa').style.opacity=0.35}phase='pause';$('tw-go').textContent='▶ 이어 하기';$('tw-go').style.display=''}
function resume(){if(phase!=='pause')return;phase='count';cnt=3;$('tw-go').style.display='none'}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&cab.classList.contains('on')&&!IOS){pause(true);cab.classList.remove('on');document.body.style.overflow='';setTimeout(size,60)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});addEventListener('blur',()=>pause(true));
cab.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;e.preventDefault();act()});
const cabSeen=()=>{const r=cab.getBoundingClientRect();return r.bottom>60&&r.top<innerHeight-60};
addEventListener('keydown',e=>{if(!cab.classList.contains('on')&&phase==='idle'&&!(cabSeen()&&(e.key===' '||e.key==='Enter')))return;const k=e.key;
 if(k===' '||k==='ArrowUp'||k==='Enter'){e.preventDefault();if(e.repeat)return;if(phase==='over'){if(overT>1.5)start()}else act()}
 else if(k==='p'||k==='P'){if(phase==='play')pause(false);else if(phase==='pause')resume()}
 else if(k==='Escape'&&phase!=='play')full(false)});
$('tw-go').onclick=()=>{if(phase==='pause')resume();else start()};
$('tw-pa').onclick=()=>{if(phase==='play')pause(false);else if(phase==='pause')resume()};
$('tw-x').onclick=()=>{if(phase==='play')pause(true);full(false)};
const muIc=()=>{$('tw-mu').textContent=MUTE?'🔇':'🔊'};muIc();
$('tw-mu').onclick=()=>{MUTE=!MUTE;muIc();try{localStorage.setItem('nr_tw_mute',MUTE?'1':'0')}catch(e){}};
$('tw-sh').onclick=()=>{const r=lastRun||{f:0,score:0};shareText('5락실 하늘 탑 쌓기 '+KST.slice(5)+'\n🏗️ 오늘 탑 '+r.f+'층 · '+r.score+'점 쌓았어요. 이겨 볼래?\n'+challengeUrl(r.score))};
$('tw-rk').onclick=()=>{full(false);const r=$('rankbox');if(r)setTimeout(()=>r.scrollIntoView({behavior:'smooth'}),120)};
addEventListener('resize',()=>setTimeout(size,50));
addEventListener('bonus-look',()=>{if(phase==='idle'||phase==='over')look()});
// ── 배경(높이에 따라 도시(블록 색 따라 파랑·보라 하늘) → 구름 위 → 별빛 → 우주). 테마는 색만 바꿈
const SKY={base:[[0,'#1a1045','#ff5e9a'],[18,'#0e1a4a','#5a5fe0'],[40,'#070b2c','#232a80'],[75,'#020109','#120a33']],
 sunset:[[0,'#3a0f3d','#ff9a3d'],[18,'#4a1650','#ff6a5a'],[40,'#1e0b38','#8a2a6a'],[75,'#07020f','#2a0b2e']],
 blossom:[[0,'#ffb3cf','#fff0f6'],[18,'#ff8fbf','#ffe0ef'],[40,'#6a3a8a','#e58ac0'],[75,'#1a0b2e','#5a2a6a']],
 aurora:[[0,'#04121c','#0d4d4a'],[18,'#031a24','#0b5d63'],[40,'#020c18','#08304a'],[75,'#01040a','#061a2a']],
 snow:[[0,'#2a3550','#9fb4d8'],[18,'#1d2a48','#5f78a8'],[40,'#0f1630','#2e3d6e'],[75,'#04060f','#141a33']]};
const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
function mix(a,b,t){const A_=hx(a),B_=hx(b);return 'rgb('+A_.map((v,i)=>Math.round(v+(B_[i]-v)*t)).join(',')+')'}
function skyAt(alt){const L=SKY[THM]||SKY.base;let i=0;while(i<L.length-1&&alt>L[i+1][0])i++;if(i>=L.length-1)return [L[i][1],L[i][2]];const t=Math.min(1,Math.max(0,(alt-L[i][0])/(L[i+1][0]-L[i][0])));return [mix(L[i][1],L[i+1][1],t),mix(L[i][2],L[i+1][2],t)]}
const STARS=[];for(let i=0;i<140;i++)STARS.push({x:Math.random(),y:Math.random(),s:Math.random()*1.6+0.4,p:Math.random()*6.28});
const CLOUDS=[];for(let i=0;i<26;i++)CLOUDS.push({x:(Math.random()-0.5)*900,a:10+Math.random()*42,w:70+Math.random()*120,sp:4+Math.random()*10});
const CITY=[];{let x=-700;while(x<700){const w=26+Math.random()*44,h=40+Math.random()*150;CITY.push({x,w,h,c:Math.random()});x+=w+2+Math.random()*8}}
const PETALS=[];for(let i=0;i<34;i++)PETALS.push({x:Math.random(),y:Math.random(),v:0.03+Math.random()*0.05,s:3+Math.random()*3,p:Math.random()*6.28});
const sy=y=>H-(y-camY)*S, sx=x=>W/2+(x-DX/2)*S;
const FAR=[];for(let i=0;i<22;i++){const sd=i%2?1:-1;FAR.push({x:sd*(170+Math.random()*560),a:i*7+Math.random()*5,w:200+Math.random()*220,sp:1+Math.random()*2})}
const FAR2=[];for(let i=0;i<16;i++){const sd=i%2?1:-1;FAR2.push({x:sd*(240+Math.random()*620),a:i*9+Math.random()*6,w:260+Math.random()*260,isl:i%4<2,r:Math.random(),s:0.6+Math.random()*0.6})}
const GC={k:'',g:null},IC={k:'',c:''};
function ISLC(){if(IC.k===BOT)return IC.c;IC.k=BOT;let r=150,g=160,b=200;const m=/^#([0-9a-f]{6})$/i.exec(BOT);if(m){const v=parseInt(m[1],16);r=v>>16;g=v>>8&255;b=v&255}else{const h=/hsl\((\d+),(\d+)%,(\d+)%/.exec(BOT);if(h){IC.c=`hsl(${h[1]},${h[2]}%,${Math.max(18,+h[3]-12)}%)`;return IC.c}}const k=0.88;IC.c=`rgb(${Math.round(r*k)},${Math.round(g*k)},${Math.round(b*k)})`;return IC.c}
const tw=(h,k)=>{h=((h%360)+360)%360;const d=((245-h+540)%360)-180;return Math.round(h+d*k)}; // 높을수록 밤하늘 남색 쪽으로
function drawBg(){const alt=Math.max(0,camY/BH),kk=Math.min(1,alt/110),hh=Math.round(skyH),BASE=!TH_HUE[THM]&&!(THM in SKY&&THM!=='base');
 // 기본 하늘: 지금 블록 색과 같은 계열(명도 낮춤)로 같이 흐름 → 한 장면 한 색. 높아질수록 밤하늘로
 const [top,bot]=BASE?[`hsl(${tw(hh+28,kk)},${Math.round(42-10*kk)}%,${Math.round(46-34*kk)}%)`,`hsl(${tw(hh-14,kk*0.6)},${Math.round(52-18*kk)}%,${Math.round(74-46*kk)}%)`]:skyAt(alt);
 BOT=bot;const key=top+bot+H;if(GC.k!==key){const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,top);g.addColorStop(1,bot);GC.g=g;GC.k=key}cx.fillStyle=GC.g;cx.fillRect(0,0,W,H);
 // 가장 먼 층(시차 0.2): 옅은 안개 구름 띠 + 떠 있는 작은 섬 실루엣(좌우 빈 하늘)
 for(const c of FAR2){const yy=H-(c.a*BH-camY*0.2)*S*0.5,xx=W/2+c.x*S*0.75+Math.sin(T*0.03+c.a)*12*S,ww=c.w*S*0.55;if(yy<-80||yy>H+80||xx+ww<0||xx-ww>W)continue;
  if(c.isl){const iw=ww*0.3*c.s,ia=phase==='over'?0.25*Math.max(0,1-overT*1.5):0.25;if(ia<=0.01)continue;cx.globalAlpha=ia;cx.fillStyle=ISLC();
   // 둥근 언덕(윗면) + 아래로 둥글게 처진 바위(역삼각 X) → 멀리 떠 있는 작은 섬
   cx.beginPath();cx.moveTo(xx-iw,yy);cx.bezierCurveTo(xx-iw*0.7,yy-iw*0.2,xx-iw*0.25,yy-iw*(0.24+c.r*0.1),xx+iw*0.1,yy-iw*0.2);cx.bezierCurveTo(xx+iw*0.5,yy-iw*0.16,xx+iw*0.8,yy-iw*0.1,xx+iw,yy);
   cx.bezierCurveTo(xx+iw*0.8,yy+iw*0.3,xx+iw*0.25,yy+iw*(0.42+c.r*0.1),xx-iw*0.05,yy+iw*0.4);cx.bezierCurveTo(xx-iw*0.5,yy+iw*0.36,xx-iw*0.85,yy+iw*0.22,xx-iw,yy);cx.fill();
   cx.globalAlpha=ia*1.6;cx.strokeStyle=THM==='blossom'?'#b8f0a8':'#a8e6a0';cx.lineWidth=2;cx.beginPath();cx.moveTo(xx-iw*0.92,yy-iw*0.04);cx.bezierCurveTo(xx-iw*0.7,yy-iw*0.2,xx-iw*0.25,yy-iw*(0.24+c.r*0.1),xx+iw*0.1,yy-iw*0.2);cx.bezierCurveTo(xx+iw*0.5,yy-iw*0.16,xx+iw*0.8,yy-iw*0.1,xx+iw*0.92,yy-iw*0.03);cx.stroke()}
  else{cx.globalAlpha=THM==='aurora'?0.03:0.06;cx.fillStyle='#fff';cx.beginPath();cx.ellipse(xx,yy,ww,ww*0.06,0,0,7);cx.ellipse(xx+ww*0.2,yy-ww*0.04,ww*0.45,ww*0.07,0,0,7);cx.fill()}}cx.globalAlpha=1;
 // 먼 구름 띠(좌우 빈 하늘 채움, 시차 0.35)
 cx.fillStyle='#ffffff';for(const c of FAR){const yy=H-(c.a*BH-camY*0.35)*S*0.6;if(yy<-120||yy>H+120)continue;const xx=W/2+(c.x+Math.sin(T*0.05*c.sp+c.a)*30)*S*0.8;if(xx+c.w*S<0||xx-c.w*S>W)continue;cx.globalAlpha=THM==='aurora'?0.04:0.09;
  cx.beginPath();cx.ellipse(xx,yy,c.w*S*0.5,c.w*S*0.1,0,0,7);cx.ellipse(xx-c.w*S*0.15,yy-c.w*S*0.06,c.w*S*0.26,c.w*S*0.1,0,0,7);cx.ellipse(xx+c.w*S*0.17,yy-c.w*S*0.04,c.w*S*0.2,c.w*S*0.08,0,0,7);cx.fill()}cx.globalAlpha=1;
 // 별: 25층 위부터 서서히
 const sa=Math.min(1,Math.max(0,BASE?(alt-35)/45:(alt-14)/26))*(THM==='blossom'?0.6:1);if(sa>0||THM==='aurora'){const a0=THM==='aurora'?Math.max(sa,0.5):sa;cx.fillStyle='#fff';
  for(const s of STARS){const yy=((s.y*H+camY*S*0.05)%H+H)%H;cx.globalAlpha=a0*(0.45+0.55*Math.abs(Math.sin(T*1.3+s.p)));cx.fillRect(s.x*W,yy,s.s,s.s)}cx.globalAlpha=1}
 if(THM==='aurora'){for(let k=0;k<3;k++){cx.beginPath();const yb=H*(0.18+k*0.1);cx.moveTo(0,yb);for(let x=0;x<=W;x+=20)cx.lineTo(x,yb+Math.sin(x*0.01+T*(0.5+k*0.2)+k)*22);cx.lineTo(W,yb+70);cx.lineTo(0,yb+70);cx.closePath();
  const ag=cx.createLinearGradient(0,yb-20,0,yb+70);ag.addColorStop(0,k===1?'#b06bff00':'#3ddc8400');ag.addColorStop(0.3,k===1?'#b06bff44':'#3ddc8455');ag.addColorStop(1,'#22d3ee00');cx.fillStyle=ag;cx.fill()}}
 // 행성·달: 60층 위
 const pa=Math.min(1,Math.max(0,(alt-50)/25));if(pa>0){cx.globalAlpha=pa;const px=W*0.78,py=H*0.22,pr=Math.min(W,H)*0.09;const pg=cx.createRadialGradient(px-pr*0.4,py-pr*0.4,pr*0.1,px,py,pr);pg.addColorStop(0,'#ffd9a8');pg.addColorStop(1,'#b0507a');cx.fillStyle=pg;cx.beginPath();cx.arc(px,py,pr,0,7);cx.fill();
  cx.strokeStyle='#ffe6c8aa';cx.lineWidth=Math.max(2,pr*0.08);cx.beginPath();cx.ellipse(px,py,pr*1.7,pr*0.4,-0.35,0,7);cx.stroke();cx.globalAlpha=1}
 else if(alt<20&&THM!=='blossom'&&phase!=='over'){const ma=1-alt/20;cx.globalAlpha=ma*0.9;cx.fillStyle=THM==='sunset'?'#ffcf6a':'#fff4d6';const mr=Math.min(W,H)*0.06;cx.beginPath();cx.arc(W*0.8,H*0.17+(camY/BH)*4,mr,0,7);cx.fill();cx.globalAlpha=1}
 // 구름: 10~50층 높이에 걸쳐(시차 0.7)
 cx.fillStyle=THM==='blossom'?'#fff':'#ffffff';for(const c of CLOUDS){const yy=H-(c.a*BH-camY*0.7)*S*0.9;if(yy<-60||yy>H+60)continue;const xx=W/2+(((c.x+T*c.sp)%900+900)%900-450)*S;cx.globalAlpha=THM==='aurora'?0.08:0.16;
  cx.beginPath();cx.ellipse(xx,yy,c.w*S*0.5,c.w*S*0.16,0,0,7);cx.ellipse(xx+c.w*S*0.18,yy-c.w*S*0.1,c.w*S*0.25,c.w*S*0.14,0,0,7);cx.fill()}cx.globalAlpha=1;
 // 도시 실루엣(시차 0.45)
 const gy=H-(0-camY*0.45)*S;if(gy>-10&&gy<H+260){for(const b of CITY){const bx=W/2+b.x*S*0.8,bw=b.w*S*0.8,bh=b.h*S*0.8;if(bx+bw<0||bx>W)continue;cx.fillStyle=THM==='blossom'?'#c46a9a':THM==='aurora'?'#03141d':BASE?`hsl(${hh+20},26%,${b.c<0.5?30:24}%)`:'#160b33';cx.fillRect(bx,gy-bh,bw,bh+400);
   cx.fillStyle=THM==='blossom'?'#ffe0ef':BASE?'#fff3cf':b.c<0.5?'#ffd23f':'#22d3ee';cx.globalAlpha=BASE?0.35:0.55;for(let wy=gy-bh+8;wy<gy-6;wy+=12)for(let wx=bx+5;wx<bx+bw-6;wx+=10)if(((wx*7+wy*13)|0)%5<2)cx.fillRect(wx,wy,3.5,5);cx.globalAlpha=1}}
 if(THM==='snow'){cx.fillStyle='#fff';for(const p of PETALS){const yy=((p.y+T*p.v*0.7)%1)*H,xx=((p.x+Math.sin(T*0.6+p.p)*0.02)%1+1)%1*W;cx.globalAlpha=0.75;cx.beginPath();cx.arc(xx,yy,p.s*0.55,0,7);cx.fill()}cx.globalAlpha=1}
 if(THM==='blossom'){cx.fillStyle='#ff9ec8';for(const p of PETALS){const yy=((p.y+T*p.v)%1)*H,xx=((p.x+Math.sin(T*0.8+p.p)*0.03)%1+1)%1*W;cx.globalAlpha=0.8;cx.beginPath();cx.ellipse(xx,yy,p.s,p.s*0.55,T+p.p,0,7);cx.fill()}cx.globalAlpha=1}}
// ── 블록 그리기(디자인별, 크기·판정 동일)
function rr(x,y,w,h,r){r=Math.min(r,w/2,h/2);cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
// 입체: 정면(X,Y,w,h) 위에 윗면 평행사변형, 오른쪽에 옆면. 모든 디자인 공통(정면 무늬는 디자인별)
// 면 명암: 0~1 단위 공간에 한 번만 만든 그라데이션을 transform 으로 면에 씌움(매 프레임 새로 만들지 않음, 모든 디자인·테마 공통)
let UG=null;function ug(){if(UG)return UG;const L=(x1,y1,st)=>{const g=cx.createLinearGradient(0,0,x1,y1);st.forEach(s=>g.addColorStop(s[0],s[1]));return g};
 return UG={top:L(1,0,[[0,'rgba(255,255,255,.26)'],[1,'rgba(255,255,255,.08)']]),side:L(0,1,[[0,'rgba(0,0,0,.02)'],[1,'rgba(0,0,0,.2)']]),front:L(0,1,[[0,'rgba(255,255,255,.12)'],[0.45,'rgba(255,255,255,0)'],[1,'rgba(0,0,0,.14)']])}}
function faces(X,Y,w,h,top,side,plain){const dx=DX*S,dh=DH*S;
 cx.fillStyle=side;cx.beginPath();cx.moveTo(X+w,Y);cx.lineTo(X+w+dx,Y-dh);cx.lineTo(X+w+dx,Y+h-dh);cx.lineTo(X+w,Y+h);cx.closePath();cx.fill();
 if(!plain){const g=ug();cx.save();cx.transform(dx,-dh,0,h,X+w,Y);cx.fillStyle=g.side;cx.fill();cx.restore()}
 cx.fillStyle=top;cx.beginPath();cx.moveTo(X,Y);cx.lineTo(X+w,Y);cx.lineTo(X+w+dx,Y-dh);cx.lineTo(X+dx,Y-dh);cx.closePath();cx.fill();
 if(!plain){const g=ug();cx.save();cx.transform(w,0,-dx,dh,X+dx,Y-dh);cx.fillStyle=g.top;cx.fill();cx.restore();
  cx.strokeStyle='rgba(255,255,255,.22)';cx.lineWidth=1;cx.beginPath();cx.moveTo(X+dx+0.5,Y-dh+0.5);cx.lineTo(X+w+dx-0.5,Y-dh+0.5);cx.stroke()}}
// 정면 마감: 세로 명암 + 위 모서리 흰 1px + 옆면 경계 어두운 1px
const RAD={cake:4,ice:5,crystal:3,honey:6};
function front(X,Y,w,h){const r=(RAD[DES]||0)*S;cx.save();if(r)rr(X,Y,w,h,r);else{cx.beginPath();cx.rect(X,Y,w,h)}cx.transform(w,0,0,h,X,Y);cx.fillStyle=ug().front;cx.fill();cx.restore();
 cx.fillStyle='rgba(255,255,255,.35)';cx.fillRect(X+r*0.6,Y,w-r*1.2,1);cx.fillStyle='rgba(0,0,0,.2)';cx.fillRect(X+w-1,Y,1,h)}
const FACE={cake:f=>['#fff6fb',f%2?'#4f2612':'#c9955a'],brick:()=>['#d27a5c','#7a3220'],ice:()=>['#f0fcffee','#3f9cc8dd'],honey:()=>['#fff0a8','#bf8200'],
 crystal:f=>{const h=(f*6+190)%360;return[`hsl(${h},60%,84%)`,`hsl(${(h+40)%360},45%,44%)`]}};
// 아래 블록 윗면에 위 블록 그림자(빛은 왼쪽 위 → 오른쪽으로 살짝)
function shadow(Xl,Yl,wl,Xu,wu,a){const dx=DX*S,dh=DH*S,o=7*S;cx.save();cx.beginPath();cx.moveTo(Xl,Yl);cx.lineTo(Xl+wl,Yl);cx.lineTo(Xl+wl+dx,Yl-dh);cx.lineTo(Xl+dx,Yl-dh);cx.closePath();cx.clip();
 cx.fillStyle=`rgba(0,0,0,${a})`;cx.beginPath();cx.moveTo(Xu+o,Yl+1);cx.lineTo(Xu+wu+o,Yl+1);cx.lineTo(Xu+wu+o+dx,Yl-dh);cx.lineTo(Xu+o+dx,Yl-dh);cx.closePath();cx.fill();cx.restore()}
function block(b,X,Y,w,h,mov){body(b,X,Y,w,h,mov);front(X,Y,w,h)}
function body(b,X,Y,w,h,mov){const f=b.f;
 {const F=FACE[DES];if(F){const c=F(f);faces(X,Y,w,h,c[0],c[1])}else{const p=pal(f);faces(X,Y,w,h,p.t,p.s)}}
 if(DES==='cake'){const lay=f%2?'#7a3f22':'#f2c98a';cx.fillStyle=lay;rr(X,Y,w,h,4*S);cx.fill();cx.fillStyle='#fff6fb';cx.fillRect(X,Y,w,h*0.28);
  for(let dx=X+6*S;dx<X+w-4*S;dx+=14*S){cx.beginPath();cx.arc(dx,Y+h*0.28,Math.min(4*S,(X+w-dx)/2),0,3.15);cx.fill()}
  cx.fillStyle=f%2?'#5a2c16':'#e8b26a';cx.fillRect(X,Y+h*0.62,w,h*0.08);if(b.p||mov){cx.fillStyle='#ff3d5a';for(let dx=X+10*S;dx<X+w-8*S;dx+=26*S){cx.beginPath();cx.arc(dx,Y-2*S,3.6*S,0,7);cx.fill()}}
  cx.strokeStyle='#00000033';cx.lineWidth=1;rr(X,Y,w,h,4*S);cx.stroke();return}
 if(DES==='brick'){cx.fillStyle=f%3===0?'#b5523b':f%3===1?'#a8492f':'#bd5c40';cx.fillRect(X,Y,w,h);cx.strokeStyle='#5c2618';cx.lineWidth=Math.max(1,1.4*S);cx.beginPath();
  cx.moveTo(X,Y+h/2);cx.lineTo(X+w,Y+h/2);const bw=26*S,o=(f%2)*bw/2;for(let r=0;r<2;r++){const off=(r?o+bw/2:o);for(let bx=X+((off)%bw);bx<X+w;bx+=bw){cx.moveTo(bx,Y+r*h/2);cx.lineTo(bx,Y+(r+1)*h/2)}}cx.stroke();
  cx.fillStyle='#ffffff1c';cx.fillRect(X,Y,w,2*S);if(mov){cx.fillStyle='#8f3a26';const cw=10*S;for(let bx=X;bx<X+w-cw*0.5;bx+=cw*2)cx.fillRect(bx,Y-6*S,Math.min(cw,X+w-bx),6*S)}cx.strokeRect(X,Y,w,h);return}
 if(DES==='ice'){const g=cx.createLinearGradient(X,Y,X+w,Y+h);g.addColorStop(0,'#e6fbffdd');g.addColorStop(0.5,'#8fdcf5aa');g.addColorStop(1,'#4fb3e0cc');cx.fillStyle=g;rr(X,Y,w,h,5*S);cx.fill();
  cx.strokeStyle='#ffffffcc';cx.lineWidth=Math.max(1,1.5*S);cx.stroke();cx.strokeStyle='#ffffff88';cx.beginPath();for(let dx=X+12*S;dx<X+w-6*S;dx+=34*S){cx.moveTo(dx,Y+h-4*S);cx.lineTo(Math.min(X+w-2,dx+14*S),Y+4*S)}cx.stroke();
  cx.fillStyle='#fff';for(let k=0;k<3;k++){const px=X+((f*37+k*53)%100)/100*w,py=Y+((f*17+k*29)%100)/100*h;cx.globalAlpha=0.5+0.5*Math.sin(T*3+k+f);cx.fillRect(px,py,2*S,2*S)}cx.globalAlpha=1;return}
 if(DES==='crystal'){const h1=(f*6+190)%360,h2=(h1+40)%360;cx.fillStyle=`hsl(${h1},60%,68%)`;rr(X,Y,w,h,3*S);cx.fill();
  cx.save();rr(X,Y,w,h,3*S);cx.clip();cx.fillStyle=`hsla(${h2},55%,45%,.35)`;cx.beginPath();cx.moveTo(X+w*0.55,Y+h);cx.lineTo(X+w,Y);cx.lineTo(X+w,Y+h);cx.fill();cx.fillStyle='rgba(255,255,255,.28)';cx.beginPath();cx.moveTo(X+w*0.18,Y+h);cx.lineTo(X+w*0.18+h*0.9,Y);cx.lineTo(X+w*0.18+h*1.4,Y);cx.lineTo(X+w*0.18+h*0.5,Y+h);cx.fill();cx.restore();
  cx.strokeStyle='rgba(255,255,255,.18)';cx.lineWidth=Math.max(1,1.2*S);cx.beginPath();for(let dx=X;dx<X+w;dx+=22*S){cx.moveTo(dx,Y);cx.lineTo(Math.min(X+w,dx+11*S),Y+h);cx.moveTo(Math.min(X+w,dx+22*S),Y);cx.lineTo(Math.min(X+w,dx+11*S),Y+h)}cx.stroke();
  
  cx.fillStyle='#fff';for(let k=0;k<2;k++){const tw=Math.sin(T*4+f*1.7+k*2);if(tw<0.3)continue;const px=X+((f*41+k*61)%100)/100*w,py=Y+h*0.3+k*h*0.3,r=(tw-0.3)*5*S;cx.beginPath();cx.moveTo(px,py-r);cx.lineTo(px+r*0.3,py);cx.lineTo(px,py+r);cx.lineTo(px-r*0.3,py);cx.closePath();cx.fill()}return}
 if(DES==='honey'){const g=cx.createLinearGradient(0,Y,0,Y+h);g.addColorStop(0,'#ffe27a');g.addColorStop(1,'#e8a200');cx.fillStyle=g;rr(X,Y,w,h,6*S);cx.fill();
  cx.strokeStyle='#a86a00aa';cx.lineWidth=Math.max(1,1.2*S);const r=6*S;for(let row=0;row<2;row++)for(let dx=X+r+(row%2)*r*0.9+(f%2)*r*0.5;dx<X+w-r;dx+=r*1.8){const cy=Y+h*(0.3+row*0.42);cx.beginPath();for(let k=0;k<6;k++){const a=k*1.0472+0.5236;cx.lineTo(dx+Math.cos(a)*r*0.85,cy+Math.sin(a)*r*0.85)}cx.closePath();cx.stroke()}
  if(b.p||mov){cx.fillStyle='#ffcf33';for(let dx=X+14*S;dx<X+w-10*S;dx+=40*S){cx.beginPath();cx.ellipse(dx,Y+h+2*S,3*S,5*S,0,0,7);cx.fill()}}
  cx.fillStyle='#ffffff55';cx.fillRect(X+4*S,Y+2*S,w-8*S,2*S);cx.strokeStyle='#8a5200';cx.lineWidth=1;rr(X,Y,w,h,6*S);cx.stroke();return}
 // 기본: 네온 유리 빌딩(내 네온 색)
 const p=pal(f);cx.fillStyle=p.f;cx.fillRect(X,Y,w,h)}
const toA=(c,a)=>c[0]==='#'?`rgba(${hx(c).join(',')},${a})`:c.replace(/^(hsl|rgb)\(/,'$1a(').replace(/\)$/,','+a+')');
const FOG={k:'',g:null};function drawFog(){const k=BOT+H;if(FOG.k!==k){const g=cx.createLinearGradient(0,H*0.75,0,H);g.addColorStop(0,toA(BOT,0));g.addColorStop(1,toA(BOT,0.25));FOG.g=g;FOG.k=k}cx.fillStyle=FOG.g;cx.fillRect(0,H*0.75,W,H*0.25+1)}
function drawWorld(){
 // 땅·받침
 const gy=sy(0);if(gy<H+10){cx.fillStyle=THM==='blossom'?'#7a3a6a':(TH_HUE[THM]||THM in SKY&&THM!=='base')?'#0b0620':`hsl(${Math.round(skyH)+20},24%,15%)`;cx.fillRect(0,gy,W,H-gy+2);cx.fillStyle='#ffffff22';cx.fillRect(0,gy,W,2)}
 // 층선: 지금 높이 근처 10층 단위 1개만 옅게, 글자는 그 층에 놓은 직후 잠깐
 const HS=Math.min(S0,2.2),f0=fl();cx.font=`800 ${Math.round(13*HS)}px sans-serif`;cx.textAlign='right';
 if(phase!=='over'){if(markT>0&&markF){const y2=sy(markF*BH+BH);cx.globalAlpha=Math.min(1,markT*2);cx.fillStyle='rgba(255,255,255,.3)';for(let x=0;x<W;x+=14)cx.fillRect(x,y2,7,1);cx.fillStyle='#fff';cx.shadowColor='rgba(0,0,0,.35)';cx.shadowBlur=3;cx.lineJoin='round';cx.lineWidth=3;cx.strokeStyle='rgba(0,0,0,.5)';cx.strokeText(markF+'층',W-12,y2-6);cx.fillText(markF+'층',W-12,y2-6);cx.shadowBlur=0;cx.globalAlpha=1}
  if(bestF>0&&Math.abs(bestF-f0)<=3){const by=sy(bestF*BH+BH);if(by>-10&&by<H+10){cx.fillStyle='rgba(255,210,63,.45)';for(let x=0;x<W;x+=10)cx.fillRect(x,by,6,1.5);cx.textAlign='left';cx.fillStyle='rgba(255,226,140,.9)';cx.fillText('오늘 최고 '+bestF+'층',8,by-7)}}}
 let pX=0,pY=0,pW=0;
 for(let i=0;i<stack.length;i++){const b=stack[i],Y=sy((i+1)*BH),X=sx(b.x-b.w/2),w=b.w*S;if(Y>H+BH*S){pX=X;pY=Y;pW=w;continue}if(Y<-BH*S*2)break;
  if(i>0){shadow(pX,pY,pW,X,w,0.2);cx.fillStyle='rgba(0,0,0,.16)';cx.fillRect(pX,pY,pW,4*S)}
  if(i===stack.length-1&&i>0&&squash>0){const q=Math.sin(Math.PI*Math.min(1,(0.16-squash)/0.16))*(squash/0.16+0.3),sqh=BH*S*(1-0.22*q),sqw=b.w*S*(1+0.08*q);block(b,sx(b.x)-sqw/2,Y+BH*S-sqh,sqw,sqh,false)}else block(b,X,Y,w,BH*S,false);
  if(i===stack.length-1&&glow>0){cx.globalAlpha=glow*0.7;cx.fillStyle='#fff';cx.fillRect(X,Y,w,BH*S);faces(X,Y,w,BH*S,'#fff','#fff',1);cx.globalAlpha=1}
  pX=X;pY=Y;pW=w}
 for(const p of falls){cx.save();cx.translate(sx(p.x)+DX*S/2,sy(p.y+BH/2));cx.rotate(p.r);block(p,-p.w*S/2-DX*S/2,-BH*S/2,p.w*S,BH*S,false);cx.restore()}
 if(cur&&(phase==='play'||phase==='count'||phase==='idle')){const Y=sy((stack.length+1)*BH),X=sx(cur.x-cur.w/2),w=cur.w*S;const t=stack[stack.length-1];shadow(sx(t.x-t.w/2),Y+BH*S,t.w*S,X,w,0.16);block(cur,X,Y,w,BH*S,true);
  if(windT>0&&phase==='play'){const d=cur.dir,ex=d>0?X-6*S:X+w+DX*S+6*S,q=1-windT/0.8;cx.globalAlpha=Math.min(1,windT*3)*0.8;cx.strokeStyle='#fff';cx.lineWidth=Math.max(1.5,2*Math.min(S,1.6));cx.lineCap='round';cx.beginPath();
   for(let k=0;k<3;k++){const yy=Y+BH*S*(0.2+k*0.3),L=(22+k%2*12)*S,o=(q*30+k*9)%30*S;const x1=ex-d*(o+L),x2=ex-d*o;cx.moveTo(x1,yy);cx.lineTo(x2,yy);cx.moveTo(x2-d*5*S,yy-4*S);cx.lineTo(x2,yy);cx.lineTo(x2-d*5*S,yy+4*S)}cx.stroke();cx.lineCap='butt';cx.globalAlpha=1}}
 // 퍼펙트: 윗면 윤곽을 따라 퍼지는 흰 물결(연속 수만큼 1~3개)
 // 퍼펙트: 윗면이 흰빛으로 잠깐 차올랐다 퍼짐(0.3초, 1→1.25배, α .35→0) + 1px 선 하나
 for(const r of rings){const L=0.3;if(r.t>=L)continue;const q=r.t/L,sc=1+0.25*q,X=sx(r.x-r.w/2),Y=sy(r.y+BH),w=r.w*S,dx=DX*S,dh=DH*S,cX=X+(w+dx)/2,cY=Y-dh/2;
  const P=[[X,Y],[X+w,Y],[X+w+dx,Y-dh],[X+dx,Y-dh]].map(p=>[cX+(p[0]-cX)*sc,cY+(p[1]-cY)*sc]);cx.beginPath();cx.moveTo(P[0][0],P[0][1]);for(let k=1;k<4;k++)cx.lineTo(P[k][0],P[k][1]);cx.closePath();
  cx.fillStyle=`rgba(255,255,255,${0.35*(1-q)})`;cx.fill();cx.strokeStyle=`rgba(255,255,255,${0.6*(1-q)})`;cx.lineWidth=1;cx.stroke()}
 for(const p of parts){const a=1-p.t/p.l;if(a<=0)continue;cx.globalAlpha=a;const X=sx(p.x),Y=sy(p.y);
  if(p.k==='heart'){cx.fillStyle='#ff5fa8';cx.font=`${Math.round(12*S)}px sans-serif`;cx.fillText('♥',X,Y)}else if(p.k==='star'){cx.fillStyle='#ffd23f';cx.font=`${Math.round(12*S)}px sans-serif`;cx.fillText('★',X,Y)}
  else if(p.k==='rainbow'){cx.fillStyle=`hsl(${p.h},95%,62%)`;cx.fillRect(X-3*S,Y-3*S,6*S,6*S)}else if(p.k==='spark'){cx.fillStyle='#fff8c8';cx.fillRect(X-1.5*S,Y-4*S,3*S,8*S);cx.fillRect(X-4*S,Y-1.5*S,8*S,3*S)}
  else{const r=p.s*Math.min(S,1.6);cx.fillStyle='#fff';if(p.c){const L=r*2.2*(1-p.t/p.l)+r;cx.fillRect(X-L,Y-0.5,L*2,1.2);cx.fillRect(X-0.6,Y-L,1.2,L*2)}cx.beginPath();cx.arc(X,Y,p.c?r*0.6:r,0,7);cx.fill()}}cx.globalAlpha=1}
function drawHint(){if(phase!=='play'||!cur||fl()>1)return;const top=stack[stack.length-1],near=Math.abs(cur.x-top.x)<40,Y=sy((stack.length+1)*BH)-30*S,on=near||Math.sin(T*9)>-0.2;if(!on)return;
 cx.textAlign='center';cx.font=`900 ${Math.round((near?20:16)*S)}px sans-serif`;const s=near?(COARSE?'👆 지금 탭!':'👆 지금! 스페이스·클릭'):(COARSE?'겹칠 때 화면을 탭!':'겹칠 때 스페이스·클릭!');
 cx.lineWidth=4*S;cx.strokeStyle='#000a';cx.strokeText(s,W/2,Y);cx.fillStyle=near?'#ffd23f':'#fff';cx.fillText(s,W/2,Y)}
function drawHud(){drawHint();cx.textAlign='center';const f=fl(),HS=Math.min(S0,2.2);cx.fillStyle='#fff';cx.shadowColor='rgba(0,0,0,.4)';cx.shadowBlur=6;cx.shadowOffsetY=2;
 cx.font=`800 ${Math.round(38*HS)}px sans-serif`;cx.lineJoin='round';cx.lineWidth=Math.max(3,4*HS);cx.strokeStyle='rgba(0,0,0,.5)';cx.strokeText(f+'층',W/2,58*HS);cx.fillText(f+'층',W/2,58*HS);cx.font=`700 ${Math.round(14*HS)}px sans-serif`;
 cx.fillStyle='#fff';cx.shadowColor='rgba(0,0,0,.35)';cx.shadowBlur=3;cx.shadowOffsetY=2;const st=score+'점';cx.lineWidth=Math.max(2,3*HS);cx.strokeStyle='rgba(0,0,0,.5)';cx.strokeText(st,W/2,80*HS);cx.fillText(st,W/2,80*HS);
 if(combo>=3){const tw=cx.measureText(st).width,bx=W/2+tw/2+7*HS,bh=16*HS,bt='✦'+combo;cx.font=`800 ${Math.round(11*HS)}px sans-serif`;const bw=cx.measureText(bt).width+12*HS;cx.shadowColor='transparent';cx.fillStyle='rgba(255,210,63,.92)';rr(bx,80*HS-12.5*HS,bw,bh,bh/2);cx.fill();cx.fillStyle='#4a2a00';cx.textAlign='left';cx.fillText(bt,bx+6*HS,80*HS-0.5*HS);cx.textAlign='center'}
 cx.shadowBlur=0;cx.shadowOffsetY=0;cx.shadowColor='transparent'}
// 결과: 화면 위쪽 작은 패널 + 그 아래 버튼, 탑은 아래쪽에 전체가 보이게(패널이 탑을 덮지 않음)
let ovPos=-1;function overBox(){const s=Math.min(S0,1.5),t=Math.max(H*0.05,62),h=118*s;return{s,t,h,b:t+h}}
function drawOver(){const a=Math.min(1,Math.max(0,(overT-1.2)/0.35));if(a<=0)return;const o=overBox(),S=o.s,T0=o.t;
 const gb=Math.round(o.b+12+23);if(gb!==ovPos){ovPos=gb;$('tw-go').style.top=gb+'px';$('tw-ov').style.top=(gb+33)+'px';$('tw-ios').style.top=(gb+33+54)+'px'}
 cx.fillStyle=`rgba(5,2,20,${0.12*a})`;cx.fillRect(0,0,W,H);cx.globalAlpha=a;cx.fillStyle='rgba(10,4,30,.62)';rr(W/2-118*S,T0,236*S,o.h,14*S);cx.fill();cx.textAlign='center';cx.fillStyle='#fff';const r=lastRun||{f:0,score:0,perfs:0};
 cx.font=`800 ${Math.round(17*S)}px sans-serif`;cx.fillText('탑이 무너졌어요!',W/2,T0+24*S);cx.font=`900 ${Math.round(46*S)}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText(r.f+'층',W/2,T0+68*S);
 cx.fillStyle='#fff';cx.font=`700 ${Math.round(13*S)}px sans-serif`;cx.fillText(r.score+'점 · 퍼펙트 '+r.perfs+'번',W/2,T0+89*S);
 cx.font=`700 ${Math.round(12*S)}px sans-serif`;cx.fillStyle=newBest?'#3ddc84':'#ffffffaa';cx.fillText(newBest?'🎉 오늘 최고 점수!':'오늘 최고 '+best+'점',W/2,T0+107*S);cx.globalAlpha=1}
function drawPause(){cx.fillStyle='#0b0620';cx.fillRect(0,0,W,H);cx.textAlign='center';cx.fillStyle='#fff';cx.font=`800 ${Math.round(24*S)}px sans-serif`;cx.fillText('일시정지',W/2,H*0.4);
 cx.font=`600 ${Math.round(13*S)}px sans-serif`;cx.fillStyle='#ffffffaa';cx.fillText(pauseUsed?'손으로 멈추기는 이번 판에 다 썼어요':'',W/2,H*0.4+28*S)}
function drawIdle(){cx.textAlign='center';cx.fillStyle='#fff';cx.shadowColor='#000a';cx.shadowBlur=8;cx.font=`900 ${Math.round(34*S)}px sans-serif`;cx.fillText('하늘 탑 쌓기',W/2,H*0.26);
 cx.font=`600 ${Math.max(14,Math.round(15*S))}px sans-serif`;cx.fillText('딱 맞게 눌러서 하늘 끝까지!',W/2,H*0.26+28*S);cx.fillStyle='#bfefff';cx.font=`700 ${Math.max(13,Math.round(14*S))}px sans-serif`;cx.fillText(COARSE?'블록이 겹칠 때 화면을 탭':'블록이 겹칠 때 스페이스바·클릭',W/2,H*0.26+(bestF?74:52)*S);cx.font=`600 ${Math.max(13,Math.round(14*S))}px sans-serif`;if(bestF){cx.fillStyle='#ffd23f';cx.fillText('오늘 내 최고 '+bestF+'층 · '+best+'점',W/2,H*0.26+50*S)}cx.shadowBlur=0}
// ── 루프
let last=performance.now();
function step(dt){T+=dt;
 if(phase==='play'||phase==='idle'){const m=cur.wind?1+0.5*Math.sin(T*2.4+cur.ph):1;cur.x+=cur.dir*cur.v*m*dt*(phase==='idle'?0.6:1);if(cur.x>A){cur.x=A;cur.dir=-1}if(cur.x<-A){cur.x=-A;cur.dir=1}}
 if(phase==='count'){cnt-=dt;if(cnt<=0)phase='play'}
 shake=Math.max(0,shake-dt*40*S);flash=Math.max(0,flash-dt*1.6);squash=Math.max(0,squash-dt);glow=Math.max(0,glow-dt);markT=Math.max(0,markT-dt);windT=Math.max(0,windT-dt);skyH+=(hueAt(fl())-skyH)*Math.min(1,dt*1.5);
 if(phase==='over')overT+=dt;
 if(phase!=='pause'){for(const p of falls){p.vy-=900*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt}falls=falls.filter(p=>p.y>camY-BH*12);
  for(const p of parts){p.t+=dt;p.vy-=260*dt*p.g;p.x+=p.vx*dt;p.y+=p.vy*dt}parts=parts.filter(p=>p.t<p.l);rings.forEach(r=>r.t+=dt);rings=rings.filter(r=>r.t<0.8)}
 const n=stack.length;
 // 게임 끝: 무너지는 조각을 0.3초 보여 준 뒤 카메라를 뒤로 빼 탑 전체를 한 화면에
 if(phase==='over'&&overT>0.3){const GB=Math.max(H*0.07,92),av=Math.max(H*0.3,H-GB-(overBox().b+128+(IOS?70:0)));const tz=Math.max(0.12,Math.min(1,av/((n+2.5)*BH*S0)));Z+=(tz-Z)*Math.min(1,dt*3);S=S0*Z;camT=-GB/S;camY+=(camT-camY)*Math.min(1,dt*3.2);return}
 camT=(n+1)*BH-(H*0.6)/S;camT=Math.max(-BH*2.5,camT);camY+=(camT-camY)*Math.min(1,dt*5)}
function frame(now){const dt=Math.min(0.05,(now-last)/1000);last=now;
 if(DEBUG&&DBG.bot&&phase==='play'){const top=stack[stack.length-1],e=DBG.err;if(Math.abs(cur.x-(top.x+cur.tgt))<=Math.max(2,cur.v*dt*0.6)){drop();if(cur)cur.tgt=(Math.random()*2-1)*e}else if(cur.tgt===undefined)cur.tgt=(Math.random()*2-1)*e}
 const k=DEBUG&&DBG.fast?DBG.fast:1;for(let i=0;i<k;i++)step(dt);
 if(!W)size();cx.setTransform(dpr,0,0,dpr,0,0);
 if(phase==='pause'){drawPause()}else{const sh=shake>0.2?shake:0;if(sh)cx.setTransform(dpr,0,0,dpr,(Math.random()*2-1)*sh*dpr,(Math.random()*2-1)*sh*dpr);drawBg();drawWorld();if(sh)cx.setTransform(dpr,0,0,dpr,0,0);drawFog();if(flash>0){cx.fillStyle=`rgba(255,255,255,${flash})`;cx.fillRect(0,0,W,H)}if(phase==='idle')drawIdle();else if(phase!=='over')drawHud();if(phase==='count'){cx.fillStyle='#0008';cx.fillRect(0,0,W,H);cx.fillStyle='#fff';cx.textAlign='center';cx.font=`900 ${Math.round(64*S)}px sans-serif`;cx.fillText(Math.ceil(cnt),W/2,H*0.5)}if(phase==='over')drawOver()}
 requestAnimationFrame(frame)}
const DBG={bot:false,err:0,fast:0};
if(DEBUG)window.__tw={dbg:DBG,start,drop,state:()=>({phase,floors:stack?fl():0,score,combo,w:cur&&cur.w}),setLook(d,t){DES=d||'base';THM=t||'base'},build(n,e){for(let i=0;i<n&&phase==='play';i++){cur.x=stack[stack.length-1].x+(Math.random()*2-1)*(e||0);drop()}camY=camT=(stack.length+1)*BH-(H*0.6)/S},look:()=>({DES,THM,TRL})};
look();bestLoad();size();reset();requestAnimationFrame(frame);
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy=()=>{try{return phase==='play'||phase==='pause'||phase==='count'}catch(e){return false}};
})();
