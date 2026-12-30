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
function look(){const B=window.Bonus;SK=(B&&B.skin().c)||['#e9fdff','#22d3ee','#0e7490'];DES=B?B.design('tower'):'base';THM=B?B.theme('tower'):'base';TRL=B?B.trail():'';CHIP=!!(B&&B.sound());part('d',DES);part('h',THM)}
// ── 색: 한 판 안에서 천천히 흐르는 파스텔(층당 5도, 내 스킨 색에서 출발). 테마가 색을 정하면 그 테마 색 범위 안에서만 천천히 출렁임
const TH_HUE={sunset:22,blossom:335,aurora:165,snow:208,lantern:262};let windT=0,BOT='#000000',H0=190,PH=0,PC={},skyH=200,markT=0,markF=0;
function hueOf(c){const[r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx===mn||c.length<7)return 200;const e=mx-mn;return 60*(mx===r?(g-b)/e+(g<b?6:0):mx===g?(b-r)/e+2:(r-g)/e+4)}
function palSeed(){H0=hueOf(SK[1])+(Math.random()*50-25);PH=Math.random()*6.28;PC={}}
function hueAt(f){const c=TH_HUE[THM];return c!==undefined?c+22*Math.sin(f*0.18+PH):H0+f*5}
function pal(f){const k=THM+f;if(PC[k])return PC[k];const h=Math.round(((hueAt(f)%360)+360)%360);return PC[k]={t:`hsl(${h},60%,81%)`,f:`hsl(${h},56%,66%)`,s:`hsl(${h},48%,47%)`}}
// ── 소리(웹오디오 합성)
let AC=null,MUTE=false;try{MUTE=localStorage.getItem('nr_tw_mute')==='1'}catch(e){}
function ac(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state!=='running')try{AC.resume()}catch(e){};return AC}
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
function bestLoad(){best=Math.max(best,dayBest('tower'));try{bestF=Math.max(bestF,+localStorage.getItem('nr_tw_bf_'+KST)||0)}catch(e){}}/* 오늘 최고: 순위 서버가 아직 안 받은 기록까지(build.py dayBest) */
function reset(){R=seeded('tower'+KST);stack=[{x:0,w:BW,f:0,p:0}];falls=[];parts=[];rings=[];pops=[];score=0;combo=0;perfs=0;camY=-BH*2.5;camT=camY;T=0;pauseUsed=false;cnt=0;Z=1;S=S0;markT=0;palSeed();skyH=hueAt(0);spawn()}
// 층마다 R() 를 정확히 3번 써서, 오늘 모두 같은 순서·속도가 된다.
function spawn(){const n=stack.length,top=stack[n-1],side=R()<0.5?-1:1,jit=0.9+0.2*R(),wr=R();
 const v=(140+3.4*Math.min(n,50)+1.1*Math.max(0,Math.min(n,160)-50))*jit;
 windOn=n>=20&&wr<0.3;if(windOn)windT=0.8;cur={x:side*A,w:top.w,dir:-side,v,wind:windOn,ph:wr*6.28,f:n}}
function emit(x,y,w,kind){const k=TRL||'base';if(kind&&SKN[DES]&&SKN[DES].bit)for(let i=0;i<12;i++){const sd=i%2?1:-1;parts.push({x:x+sd*w*(0.18+Math.random()*0.34),y:y+BH*(0.5+Math.random()*0.6),vx:sd*(30+Math.random()*130),vy:90+Math.random()*150,l:0.75+Math.random()*0.35,t:0,k:'own',s:3.4+Math.random()*3.6,g:SKN[DES].bitG===undefined?1:SKN[DES].bitG,i,r:Math.random()*6,vr:sd*(2+Math.random()*5)})}if(kind&&DES==='crystal'){const h=cryHue(stack.length-1).h;for(let i=0;i<12;i++){const sd=i%2?1:-1;parts.push({x:x+sd*w*(0.18+Math.random()*0.34),y:y+BH*(0.5+Math.random()*0.6),vx:sd*(30+Math.random()*130),vy:90+Math.random()*150,l:0.75+Math.random()*0.35,t:0,k:'gem',s:3.4+Math.random()*3.6,c:0,g:1,h:h+(i%4)*16,r:Math.random()*6,vr:sd*(3+Math.random()*7)})}}if(k==='base'&&kind){for(let i=0;i<16;i++){const sd=i%2?1:-1;parts.push({x:x+sd*(w/2-Math.random()*w*0.3),y:y+BH*(0.6+Math.random()*0.5),vx:sd*(8+Math.random()*30),vy:40+Math.random()*50,l:0.4,t:0,k:'glint',s:1.5+Math.random()*2,c:i%3===0,g:0})}return}
 for(let i=0;i<14;i++){const ex=x+(i%2?1:-1)*w/2;parts.push({x:ex,y:y,vx:(i%2?1:-1)*(TRL?26+Math.random()*150:20+Math.random()*70),vy:(TRL?70:40)+Math.random()*(TRL?170:90),l:0.7+Math.random()*0.4,t:0,k,i,big:kind,s:1.5+Math.random()*1.5,g:1})}}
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
 try{bestF=Math.max(bestF,+localStorage.getItem('nr_tw_bf_'+KST)||0)}catch(e){}if(f>bestF){bestF=f;try{localStorage.setItem('nr_tw_bf_'+KST,f)}catch(e){}}
 if(score>best){newBest=score>0;best=score}
 lastRun={f,score,perfs};
 if(!DEBUG){if(window.Bonus)Bonus.played('tower');if(score>0&&window.submitScore)submitScore(score)}
 if(IOS&&!navigator.standalone&&!iosShown){iosShown=true;setTimeout(()=>{if(phase!=='over')return;const p=$('tw-ios');p.style.display='block';setTimeout(()=>p.style.display='none',5000)},2200)}
 $('tw-msg').textContent='이번 판 '+f+'층 · '+score+'점'+(newBest?' · 오늘 최고 기록!':'')}
// ── 시작·전체화면
function full(on){if(on){cab.classList.add('on');document.body.style.overflow='hidden';
  if(!IOS&&cab.requestFullscreen&&!document.fullscreenElement){cab.requestFullscreen({navigationUI:'hide'}).then(()=>{try{COARSE&&screen.orientation&&screen.orientation.lock&&screen.orientation.lock('portrait').catch(()=>{})}catch(e){}}).catch(()=>{})}
}
 else{cab.classList.remove('on');document.body.style.overflow='';if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{})}
 setTimeout(size,60);size()}
function start(){ac();look();bestLoad();full(true);reset();phase='play';$('tw-go').style.display='none';$('tw-ov').style.display='none';$('tw-ios').style.display='none';$('tw-go').style.top='';ovPos=-1;$('tw-pa').style.opacity=1;$('tw-msg').textContent='블록이 아래 블록과 겹칠 때 누르세요!'}
let lastDrop=0;function act(){ac();if(phase==='idle')start();else if(phase==='play'){const n=performance.now();if(T>=0.3&&n-lastDrop>120){lastDrop=n;drop()}}else if(phase==='pause')resume();else if(phase==='over'&&overT>1.5)start()} // 다시 시작 직후 0.3초는 입력 무시(시작 탭이 놓기로 먹히지 않게)
function pause(auto){if(phase!=='play')return;if(!auto){if(pauseUsed)return;pauseUsed=true;$('tw-pa').style.opacity=0.35}phase='pause';$('tw-go').textContent='▶ 이어 하기';$('tw-go').style.display=''}
function resume(){if(phase!=='pause')return;phase='count';cnt=3;$('tw-go').style.display='none'}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&cab.classList.contains('on')&&!IOS){pause(true);cab.classList.remove('on');document.body.style.overflow='';setTimeout(size,60)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});addEventListener('blur',()=>pause(true));
cab.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;e.preventDefault();if(e.isPrimary===false)return;act()});
const cabSeen=()=>{const r=cab.getBoundingClientRect();return r.bottom>60&&r.top<innerHeight-60};
addEventListener('keydown',e=>{const tg=e.target;if(tg&&(/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)||tg.isContentEditable))return;if(!cab.classList.contains('on')&&!((phase==='idle'||phase==='over')&&cabSeen()&&(e.key===' '||e.key==='Enter')))return;const k=e.key;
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
 sunset:[[0,'#3a0f3d','#ff9a3d'],[18,'#4a1650','#ff6a5a'],[40,'#1e0b38','#8a2a6a'],[75,'#14051f','#5a1c40']],
 blossom:[[0,'#ffb3cf','#fff0f6'],[18,'#ff8fbf','#ffe0ef'],[40,'#6a3a8a','#e58ac0'],[75,'#241040','#8a3f8c']],
 aurora:[[0,'#04121c','#0d4d4a'],[18,'#031a24','#0b5d63'],[40,'#020c18','#08304a'],[75,'#01040a','#061a2a']],
 snow:[[0,'#2a3550','#9fb4d8'],[18,'#1d2a48','#5f78a8'],[40,'#0f1630','#2e3d6e'],[75,'#071026','#28427e']],
 lantern:[[0,'#10153f','#8a4f86'],[18,'#0d1238','#4a3a86'],[40,'#080b2a','#26306f'],[75,'#03040f','#12163a']]};
const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
function mix(a,b,t){const A_=hx(a),B_=hx(b);return 'rgb('+A_.map((v,i)=>Math.round(v+(B_[i]-v)*t)).join(',')+')'}
function skyAt(alt){const L=SKY[THM]||SKY.base;let i=0;while(i<L.length-1&&alt>L[i+1][0])i++;if(i>=L.length-1)return [L[i][1],L[i][2]];const t=Math.min(1,Math.max(0,(alt-L[i][0])/(L[i+1][0]-L[i][0])));return [mix(L[i][1],L[i+1][1],t),mix(L[i][2],L[i+1][2],t)]}
const STARS=[];for(let i=0;i<140;i++)STARS.push({x:Math.random(),y:Math.random(),s:Math.random()*1.6+0.4,p:Math.random()*6.28});
const CLOUDS=[];for(let i=0;i<26;i++)CLOUDS.push({x:(Math.random()-0.5)*900,a:10+Math.random()*42,w:70+Math.random()*120,sp:4+Math.random()*10});
const CITY=[];{let x=-700;while(x<700){const w=26+Math.random()*44,h=40+Math.random()*150;CITY.push({x,w,h,c:Math.random()});x+=w+2+Math.random()*8}}
const PETALS=[];for(let i=0;i<34;i++)PETALS.push({x:Math.random(),y:Math.random(),v:0.03+Math.random()*0.05,s:3+Math.random()*3,p:Math.random()*6.28});
const sy=y=>H-(y-camY)*S, sx=x=>W/2+(x-DX/2)*S;
const FAR=[];for(let i=0;i<22;i++){const sd=i%2?1:-1;FAR.push({x:sd*(170+Math.random()*560),a:i*7+Math.random()*5,w:200+Math.random()*220,sp:1+Math.random()*2})}
const FAR2=[];for(let i=0;i<16;i++){const sd=i%2?1:-1;FAR2.push({x:sd*(240+Math.random()*620),a:i<2?14+i*2+Math.random()*4:i*9+Math.random()*6,w:260+Math.random()*260,isl:i%4<2,r:Math.random(),s:0.6+Math.random()*0.6})}
const GC={k:'',g:null};
// 기본 하늘의 위·아래 색: 블록과 같은 계열에서 시작해 높을수록 색상환을 돌아 밤하늘 남색 쪽으로.
// 노랑·연두 블록은 남색의 맞은편이라 위와 아래가 서로 반대로 돌아 '초록 하늘에 빨강 지평선'이 됐음 → 그 둘레에서는 돌리는 대신 남색을 섞는다
const hslA=(h,s,l)=>{h=((h%360)+360)%360;s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))};return [f(0),f(8),f(4)]},mixA=(a,b,t)=>'#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('');
function baseSky(hh,k0){const kk=Math.round(k0*110)/110,d=((418-hh)%360+360)%360-180,q=Math.max(0,Math.min(1,(180-Math.abs(d))/70)),r=q*q*(3-2*q),m=kk*(1-r);
 return [mixA(hslA(hh+28+d*kk*r,42-10*kk,46-34*kk),hslA(245,40,40-26*kk),m),mixA(hslA(hh-14+d*kk*0.6*r,52-18*kk,74-46*kk),hslA(262,38,62-34*kk),m*0.9)]}
// ── 풍등 밤하늘: 산 능선·기와 마을·초승달·떠오르는 풍등. 그림은 크기별로 한 번만 만들어 두고 붙인다
const PIC={q:0,m:{}};
function pic(id,w,h,fn){const q=Math.max(1,Math.min(4,S0*dpr));if(PIC.q!==q){PIC.q=q;PIC.m={};FIT.clear()}const o=PIC.m[id];if(o)return o;
 const c=document.createElement('canvas');c.width=Math.ceil(w*q);c.height=Math.ceil(h*q);const g=c.getContext('2d');g.scale(c.width/w,c.height/h);fn(g,w,h);return PIC.m[id]=c}
// 창 너비만큼 넓은 그림(땅 띠, 마을)은 지금 너비 것 한 장만 둔다. 열쇠에 너비를 넣고 모아 두면 PC에서 창을 끄는 동안 수백 장, 2GB까지 쌓인다
function wide(id,h,fn){const w=W/S0+4,n=Math.round(W),o=PIC.m[id];if(o&&o.n!==n){o.width=0;delete PIC.m[id]}const c=pic(id,w,h,g=>fn(g,w));c.n=n;return c}
// 붙이기: pic 은 제 크기라 화소에 딱 맞춰 붙인다(크기가 소수점만큼만 어긋나도 '늘려 붙이기'가 되어 GPU 없는 PC에서 한 겹에 2ms씩 더 든다)
const pxr=v=>Math.round(v*dpr)/dpr,putP=(im,x,y,t0=0)=>{const e=S0/PIC.q;cx.drawImage(im,0,t0,im.width,im.height-t0,pxr(x),pxr(y)+t0*e,im.width*e,(im.height-t0)*e)};
// 크기가 제각각인 구름은 그 크기로 한 장씩 만들어 두고 쓴다(최근 것 60장만. 한 화면에 보이는 수보다 작으면 매 장 새로 만들어 크게 느려진다). 판이 끝나 화면이 멀어지는 동안은 크기가 계속 바뀌니 그냥 늘려 붙임
const FIT=new Map();function putF(im,k,x,y,w,h){if(x+w<-9||x>W+9||y+h<-9||y>H+9)return;if(S!==S0){cx.drawImage(im,x,y,w,h);return}k+='|'+PIC.q+'|'+dpr+'|'+Math.round(w);let c=FIT.get(k);if(c)FIT.delete(k);else{c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*dpr));c.height=Math.max(1,Math.round(h*dpr));const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height)}FIT.set(k,c);if(FIT.size>60)FIT.delete(FIT.keys().next().value);cx.drawImage(c,pxr(x),pxr(y),c.width/dpr,c.height/dpr)}
const LTW=['복','꿈','소원','건강','웃음','행운'],LTW1=['복','꿈','달','별','봄','벗'];
// 풍등 하나: 둥근 종이 등, 아래쪽 불빛이 종이를 안에서 비춤. w = 등 너비(월드 단위). 둘레 빛(2.9w 네모)은 돌려도 같아서 따로 그려 화소에 맞춰 붙이고, 흔들리는 등 몸(1.2w × 1.45w)만 돌려 붙인다
const lanGlow=w=>pic('lag'+w,w*2.9,w*2.9,g=>{g.translate(w*1.45,w*1.45);g.scale(w,w);const r=g.createRadialGradient(0,0,0.1,0,0,1.42);r.addColorStop(0,'rgba(255,176,84,.5)');r.addColorStop(0.35,'rgba(255,140,60,.22)');r.addColorStop(0.7,'rgba(255,110,60,.07)');r.addColorStop(1,'rgba(255,110,60,0)');g.fillStyle=r;g.beginPath();g.arc(0,0,1.42,0,7);g.fill()});
function lanPic(w,v){return pic('lan'+w+'.'+v,w*1.2,w*1.45,g=>{g.translate(w*0.6,w*0.08);g.scale(w,w);let r;
 const B=()=>{g.beginPath();g.moveTo(-0.29,1.22);g.bezierCurveTo(-0.42,0.98,-0.52,0.7,-0.5,0.42);g.bezierCurveTo(-0.47,0.12,-0.25,0,0,0);g.bezierCurveTo(0.25,0,0.47,0.12,0.5,0.42);g.bezierCurveTo(0.52,0.7,0.42,0.98,0.29,1.22);g.closePath()};
 const c=[['#fff6c4','#ffd06a','#f58a35','#c4502c'],['#fff1cf','#ffb98a','#ee6f5a','#a83a4c'],['#fffbe0','#ffe08a','#f2ab45','#b8702c']][v%3];
 let l=g.createLinearGradient(0,1.22,0,0);l.addColorStop(0,c[0]);l.addColorStop(0.32,c[1]);l.addColorStop(0.72,c[2]);l.addColorStop(1,c[3]);B();g.fillStyle=l;g.fill();
 g.save();B();g.clip();r=g.createRadialGradient(0,1.05,0.02,0,0.95,0.62);r.addColorStop(0,'rgba(255,255,236,.95)');r.addColorStop(0.45,'rgba(255,240,170,.42)');r.addColorStop(1,'rgba(255,230,150,0)');g.fillStyle=r;g.fillRect(-0.6,0,1.2,1.3);
 l=g.createLinearGradient(-0.5,0,0.5,0);l.addColorStop(0,'rgba(110,30,20,.42)');l.addColorStop(0.22,'rgba(110,30,20,0)');l.addColorStop(0.72,'rgba(110,30,20,0)');l.addColorStop(1,'rgba(110,30,20,.5)');g.fillStyle=l;g.fillRect(-0.6,0,1.2,1.3);
 // 종이 이음선과 구김
 g.strokeStyle='rgba(130,50,20,.28)';g.lineWidth=0.018;for(const k of[-0.62,0,0.62]){g.beginPath();g.moveTo(k*0.42,1.22);g.bezierCurveTo(k*0.72,0.9,k*0.82,0.4,k*0.2,0.01);g.stroke()}
 g.strokeStyle='rgba(255,244,200,.35)';g.lineWidth=0.016;g.beginPath();g.moveTo(-0.44,0.4);g.bezierCurveTo(-0.38,0.18,-0.2,0.06,0,0.05);g.stroke();g.restore();
 // 아래 테두리와 불씨
 g.fillStyle='#6b2f18';g.beginPath();g.ellipse(0,1.22,0.29,0.055,0,0,7);g.fill();g.fillStyle='#fff7cf';g.beginPath();g.ellipse(0,1.2,0.17,0.035,0,0,7);g.fill();
 if(w>=30){g.save();g.scale(1/w,1/w);const t=w<40?LTW1[v%LTW1.length]:LTW[v%LTW.length],fs=w*(t.length>1?0.26:0.42);g.font=`800 ${fs}px serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(112,30,16,.72)';if(t.length>1){g.fillText(t[0],0,w*0.4);g.fillText(t[1],0,w*0.4+fs*1.05)}else g.fillText(t,0,w*0.52);g.restore()}})}
// 고르게 흩뿌림(황금비 간격): 큰 등은 좌우 가장자리에 번갈아, 작은 등은 화면 전체에
const LTN=[];for(let i=0;i<64;i++){const c=i%16,big=c>12,z=big?0.78+(c-13)*0.1:Math.pow(c/13,1.7)*0.66,u=(i*0.61803+0.13)%1,e=(i*0.41421+0.2)%1;
 LTN.push({x:big?((i>>4)+c)%2?0.05+e*0.15:0.8+e*0.15:e,y:big?((c-13)*4+(i>>4))*0.0833+0.04:u,w:[9,13,20,32,44][z<0.06?0:z<0.2?1:z<0.5?2:z<0.9?3:4],v:(i*7+(i>>4))%6,sp:big?15:5+z*14,p:i*2.4,z,o:big?0:1})}
LTN.sort((a,b)=>a.z-b.z);
let VIL=null;
function vil(){if(VIL)return VIL;const M=[],ridge=(A,s,k,base)=>{const p=new Path2D();p.moveTo(-1100,600);for(let x=-1100;x<=1100;x+=10){const y=A*(0.56+0.26*Math.sin(x*0.0052*k+s)+0.14*Math.sin(x*0.013*k+s*2.3)+0.05*Math.sin(x*0.037*k+s*4.1));p.lineTo(x,base-y)}p.lineTo(1100,600);p.closePath();return p};
 M.push([ridge(250,1.2,0.9,-20),'#4a3a80'],[ridge(190,3.4,1.15,-8),'#33296a'],[ridge(118,5.1,1.5,0),'#231c52']);
 // 마을: 언덕 세 줄에 처마가 들린 기와집이 층층이. 창에 불
 const rows=[];for(let r=0;r<3;r++){const h=new Path2D(),wn=new Path2D(),ln=new Path2D(),by0=[-66,-34,0][r],hy=x=>by0+Math.sin(x*0.011+r*2.1)*7+Math.sin(x*0.027+r)*3;
  h.moveTo(-1100,700);for(let x=-1100;x<=1100;x+=20)h.lineTo(x,hy(x));h.lineTo(1100,700);h.closePath();
  const roof=(x,y,w,rh)=>{h.moveTo(x-w*0.62,y-rh*0.05);h.quadraticCurveTo(x-w*0.5,y-rh*0.16,x-w*0.42,y-rh);h.quadraticCurveTo(x,y-rh*0.9,x+w*0.42,y-rh);h.quadraticCurveTo(x+w*0.5,y-rh*0.16,x+w*0.62,y-rh*0.05);h.quadraticCurveTo(x,y+rh*0.16,x-w*0.62,y-rh*0.05);ln.moveTo(x-w*0.43,y-rh);ln.quadraticCurveTo(x,y-rh*0.9,x+w*0.43,y-rh)};
  let x=-1080+r*23,i=r*5;while(x<1080){if((i*7+r)%9===4){const t=20+((i*11)%3)*5;const X=x+t*0.45,Y=hy(x);h.moveTo(X-1.2,Y+5);h.quadraticCurveTo(X+t*0.1,Y-t*0.4,X-t*0.05,Y-t*0.95);h.lineTo(X+1.6,Y-t*0.95);h.quadraticCurveTo(X+t*0.2,Y-t*0.4,X+2.4,Y+5);h.closePath();for(const [a,q,ww] of [[-0.26,0.62,0.4],[0.3,0.78,0.36],[-0.06,1.08,0.46]]){h.moveTo(X+a*t+ww*t,Y-q*t);h.ellipse(X+a*t,Y-q*t,ww*t,t*0.17,0,0,7)}x+=t+10;i++;continue}
   const big=(i+r)%7===3,w=(big?64:34+((i*37)%5)*6)*(0.8+r*0.12),bh=(big?17:12)*(0.8+r*0.12),rh=(big?14:10)*(0.8+r*0.12),by=hy(x)+3;h.rect(x-w*0.43,by-bh,w*0.86,bh+6);roof(x,by-bh,w,rh);if(big){h.rect(x+w*0.56,by-7,w*0.5,12);ln.moveTo(x+w*0.56,by-7);ln.lineTo(x+w*1.06,by-7)}
   const nw=big?4:2+(i%2);for(let k=0;k<nw;k++)if((i*5+k*3+r)%4){const ww=w*0.74/nw;wn.rect(x-w*0.37+k*ww+1.4,by-bh+4,ww-2.8,bh-7)}x+=w*0.78+14+((i*17)%5)*6;i++}
  rows.push([h,wn,ln,['#241a56','#1b1346','#120c33'][r]])}
 return VIL={M,rows}}
function lanternBg(alt){
 // 초승달
 if(alt<44&&phase!=='over'){const R=30,m=pic('moon',R*4.4,R*4.4,g=>{const c=R*2.2;let r=g.createRadialGradient(c+R*0.3,c+R*0.25,R*0.35,c,c,R*2.15);r.addColorStop(0,'rgba(255,236,190,.1)');r.addColorStop(0.2,'rgba(255,226,180,.18)');r.addColorStop(0.55,'rgba(255,220,180,.07)');r.addColorStop(1,'rgba(255,220,180,0)');g.fillStyle=r;g.beginPath();g.arc(c,c,R*2.15,0,7);g.fill();
   const t=document.createElement('canvas');t.width=t.height=R*8;const q=t.getContext('2d');q.scale(4,4);r=q.createLinearGradient(0,0,R*2,R*2);r.addColorStop(0,'#fffdf0');r.addColorStop(1,'#ffdf9a');q.fillStyle=r;q.beginPath();q.arc(R,R,R*0.86,0,7);q.fill();q.globalCompositeOperation='destination-out';q.beginPath();q.arc(R*0.62,R*0.78,R*0.8,0,7);q.fill();g.drawImage(t,c-R,c-R,R*2,R*2)});
  const k=S0,mx=W*0.8,my=H*0.17+sink(alt,4);putP(m,mx-R*2.2*k,my-R*2.2*k);cx.globalAlpha=1}
 // 능선 셋은 단순한 모양이라 바로 칠하고, 집이 많은 마을 셋은 한 장씩 그려 두고 화소에 맞춰 붙임(판이 끝나 화면이 멀어져도 먼 산은 크기 그대로)
 const V=vil(),rd=v=>Math.round(v*dpr)/dpr;V.M.forEach((m,i)=>{const y=H+camY*S*(0.3+i*0.05)-34*S0;if(y-222*S0>H)return;cx.save();cx.translate(W/2,y);cx.scale(S0*0.8,S0*0.8);cx.fillStyle=m[1];cx.fill(m[0]);cx.restore()});
 V.rows.forEach((v,r)=>{const up=130,y=rd(H+camY*S*(0.39+r*0.03)-(36+up)*S0);if(y>H)return;
  const im=wide('v'+r,up+14,(g,wu)=>{g.translate(wu/2,up);g.scale(0.8,0.8);g.fillStyle=v[3];g.fill(v[0]);g.strokeStyle='rgba(170,160,240,.34)';g.lineWidth=1.3;g.stroke(v[2]);g.fillStyle=['#e09a5a','#ffb860','#ffcb78'][r];g.fill(v[1])}),iw=im.width*S0/PIC.q,ih=im.height*S0/PIC.q;if(im.t0===undefined){im.t0=0;try{const d=im.getContext('2d').getImageData(0,0,im.width,im.height).data;let q=3;while(q<d.length&&!d[q])q+=4;im.t0=Math.floor((q>>2)/im.width)}catch(e){}}
  putP(im,(W-iw)/2,y,im.t0);if(y+ih-1<H&&r===2){cx.fillStyle=v[3];cx.fillRect(0,y+ih-1,W,H-y-ih+1)}});
 // 풍등: 멀리 있는 작은 것부터. 화면이 넓으면 더 많이
 const nar=W/S0<520,HH=H+150*S0,dim=phase==='idle'?0.42:1;let nb=0;
 for(let i=0;i<LTN.length;i++){const L=LTN[i];if(nar&&(L.o?i%5<3:nb++%2))continue;const w=L.w,p=lanPic(w,L.v),q=lanGlow(w),yy=(((L.y*HH-T*L.sp*S0+camY*S0*(0.05+L.z*0.14))%HH)+HH)%HH-60*S0,xx=L.x*W+Math.sin(T*0.35+L.p)*(6+w*0.3)*S0,r=Math.sin(T*0.6+L.p)*0.07;
  cx.globalAlpha=L.z<0.06?0.72:L.z<0.3?0.88+0.05*Math.sin(T*5+L.p*3):1;if(L.z<0.3){putP(q,xx-w*1.45*S0,yy-w*0.7*S0);cx.drawImage(p,xx-w*0.6*S0,yy-w*0.08*S0,w*1.2*S0,w*1.45*S0);continue}const up=(sy(0)-yy)/S0-w*0.8;if(up<=0)continue;cx.globalAlpha=Math.min(1,up/60)*dim;/* 큰 등은 땅에 잘려 보이지 않게 땅 위로 올라오며 켜진다 */putP(q,xx-(1.45+Math.sin(r)*0.75)*w*S0,yy+(Math.cos(r)*0.75-1.45)*w*S0);cx.save();cx.translate(xx,yy);cx.rotate(r);cx.drawImage(p,-w*0.6*S0,-w*0.08*S0,w*1.2*S0,w*1.45*S0);cx.restore()}cx.globalAlpha=1}
// ── 멀리 떠 있는 작은 섬: 풀밭 윗면 + 아래로 좁아지는 바위. v 0 소나무와 오두막, 1 큰 나무, 2 폭포, 3 돌탑
function islPic(v){return pic('isl'+v,200,130,g=>{const R=rs(v+31),top=62,P=[[6,top]];let x=6;const n=11;for(let i=1;i<n;i++){const u=i/n;P.push([6+188*u,top+5+Math.pow(1-Math.abs(u*2-1.04-v*0.04),1.15)*(50+v*2)+(i%2?3:-3)+R()*4])}P.push([194,top]);
  g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=lg(g,0,top,0,124,'#a08a92','#76688a','#554d78');g.fill();g.save();g.clip();
  for(let i=1;i<P.length-1;i++){const [a,b]=P[i],[c,d]=P[i+1],k=100+(a-100)*0.62;g.fillStyle=i%2?'rgba(255,236,220,.2)':'rgba(30,20,62,.2)';g.beginPath();g.moveTo(k,top-4);g.lineTo(a,b);g.lineTo(c,d);g.lineTo(100+(c-100)*0.62,top-4);g.closePath();g.fill()}
  g.fillStyle='rgba(40,28,70,.34)';g.fillRect(0,top,200,7);g.restore();
  const G=x=>top-9*Math.pow(1-Math.pow(Math.abs(x/100-1.0),2.4),0.8)*(1+0.24*Math.sin(x*0.05+v*2)); // 풀밭 윗선
  g.beginPath();g.moveTo(3,top+2);for(let x=5;x<=195;x+=5)g.lineTo(x,G(x));g.lineTo(197,top+2);for(let x=194,i=0;x>=6;x-=8,i++)g.quadraticCurveTo(x-2,top+6+R()*7,x-8,top+2+(i%2)*2);g.closePath();g.fillStyle=lg(g,0,top-12,0,top+10,'#a6e08a','#63b878','#3a8a6c');g.fill();
  g.strokeStyle='rgba(236,255,200,.75)';g.lineWidth=1.3;g.beginPath();for(let x=8;x<=192;x+=4)g.lineTo(x,G(x)+0.8);g.stroke();
  const pine=(x,h)=>{const y=G(x)+2;g.fillStyle='#6a4a3c';g.fillRect(x-1.2,y-h*0.2,2.4,h*0.2);for(let k=0;k<3;k++){const Y=y-h*(0.14+k*0.26),w=h*(0.27-k*0.06);g.fillStyle=['#2f7a62','#3b8e6c','#4ea678'][k];g.beginPath();g.moveTo(x-w,Y);g.quadraticCurveTo(x,Y+w*0.32,x+w,Y);g.lineTo(x,Y-h*0.36);g.closePath();g.fill()}},
   tree=(x,h)=>{const y=G(x)+2;g.strokeStyle='#6a4a3c';g.lineWidth=h*0.09;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-h*0.03,y-h*0.3,x+h*0.04,y-h*0.55);g.stroke();for(const [a,b,r,f] of[[-0.24,0.56,0.24,'#3a8f68'],[0.26,0.6,0.23,'#3a8f68'],[0,0.74,0.31,'#53ab74'],[-0.1,0.82,0.18,'#7ccb82']])oval(g,x+a*h,y-b*h,r*h,r*h*0.86,f)};
  if(v===0){pine(44,33);pine(61,44);pine(150,38);pine(165,27);const x=104,y=G(x)+2;g.fillStyle=lg(g,x-12,0,x+13,0,'#fff2da','#d8bfa6');g.fillRect(x-12,y-14,25,14);g.fillStyle='#8a4a3c';g.fillRect(x-3,y-9,6,9);g.fillStyle='#ffd978';g.fillRect(x+5.5,y-10,4.5,4.5);g.fillStyle=lg(g,0,y-27,0,y-12,'#e88a62','#b8523e');g.beginPath();g.moveTo(x-16.5,y-12.5);g.lineTo(x-8,y-25);g.lineTo(x+9,y-25);g.lineTo(x+17.5,y-12.5);g.closePath();g.fill();g.fillStyle='#9a6a5c';g.fillRect(x+6,y-30,3.6,7)}
  else if(v===1){tree(92,52);tree(150,30);for(const x of[40,54,126])oval(g,x,G(x)-1,7,5,'#4ba274')}
  else if(v===2){pine(140,41);pine(156,30);tree(52,32);const w=lg(g,0,top-6,0,126,'rgba(240,252,255,.95)','rgba(214,240,255,.8)','rgba(214,240,255,0)');g.fillStyle=w;g.beginPath();g.moveTo(92,G(92));g.lineTo(107,G(107));g.quadraticCurveTo(110,96,113,128);g.lineTo(90,128);g.quadraticCurveTo(93,96,92,G(92));g.fill();g.strokeStyle='rgba(120,180,220,.5)';g.lineWidth=1;g.beginPath();for(const x of[96,100.5,104]){g.moveTo(x,top);g.lineTo(x+(x-100)*0.4,112)}g.stroke()}
  else{tree(140,42);pine(166,28);for(const [x,s] of[[62,1],[84,0.66]]){const y=G(x)+2;let Y=y;for(const [a,b] of[[9,5],[7.4,4.4],[6,4],[4.4,3.4],[2.8,3]]){Y-=b*s;oval(g,x,Y,a*s,b*0.62*s,lg(g,x-a*s,0,x+a*s,0,'#e6dfe2','#8f86a0'));}}for(const x of[36,112])oval(g,x,G(x)-1,7,5,'#4ba274')}
  g.globalCompositeOperation='source-atop';g.fillStyle='rgba(150,170,226,.2)';g.fillRect(0,0,200,130);g.globalCompositeOperation='source-over'})}
// ── 구름 한 덩어리: 겹친 자국이 보이지 않게 따로 그려 두고 붙인다(위 색 a → 아래 색 b, 아래쪽은 옅게 사라짐)
function cloudPic(v,a,b){return pic('cl'+v+a+b,200,84,g=>{const R=rs(v+71),P=[];let x=34;while(x<168){const m=1-Math.abs(x-100)/92,r=9+m*17+R()*7;P.push([x,60-r*0.55-m*6*R(),r]);x+=r*(0.72+R()*0.3)}g.fillStyle=a;g.beginPath();for(const [X,Y,r] of P){g.moveTo(X+r,Y);g.arc(X,Y,r,0,7)}g.fill();g.beginPath();g.ellipse(100,60,64,9,0,0,7);g.fill();
  g.globalCompositeOperation='source-atop';g.fillStyle=lg(g,0,12,0,70,a,a,b);g.fillRect(0,0,200,84);for(const [X,Y,r] of P){const l=g.createRadialGradient(X-r*0.3,Y-r*0.4,r*0.1,X,Y,r);l.addColorStop(0,'rgba(255,255,255,.24)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(X-r,Y-r,r*2,r*2)}
  g.globalCompositeOperation='destination-out';g.fillStyle=lg(g,0,52,0,74,'rgba(0,0,0,0)','rgba(0,0,0,1)');g.fillRect(0,52,200,32)})}
// 땅 한 줄: 화면 폭만큼 그려 두고 카메라를 따라 천천히 내려간다. 빈 하늘은 잘라 내고 붙임
function strata(id,par,up,off,fill,draw){const rd=v=>Math.round(v*dpr)/dpr,y=rd(H+camY*S*par-(off+up)*S0);if(y>H)return;const im=wide(id,up+14,(g,wu)=>{g.translate(wu/2,up);draw(g,wu/2)}),iw=im.width*S0/PIC.q,ih=im.height*S0/PIC.q;
 if(im.t0===undefined){im.t0=0;try{const d=im.getContext('2d').getImageData(0,0,im.width,im.height).data;let q=3;while(q<d.length&&!d[q])q+=4;im.t0=Math.floor((q>>2)/im.width)}catch(e){}}
 putP(im,(W-iw)/2,y,im.t0);if(y+ih-1<H){cx.fillStyle=fill;cx.fillRect(0,y+ih-1,W,H-y-ih+1)}}
const hill=(g,w,f,fill)=>{g.beginPath();g.moveTo(-w-4,30);for(let x=-w-4;x<=w+8;x+=6)g.lineTo(x,-f(x));g.lineTo(w+8,30);g.closePath();g.fillStyle=fill;g.fill()};
const wav=(x,a,b,c,p)=>a*Math.sin(x*b+p)+a*0.45*Math.sin(x*b*2.37+p*2.1)+c*Math.sin(x*b*6.1+p*3.7);
const each=(w,st,fn)=>{for(let i=-Math.ceil(w/st)-1;i<=Math.ceil(w/st)+1;i++)fn(i*st,Math.abs(i*37+(i<0?11:0)),i)};
// 벚나무: 줄기 + 여러 겹 꽃구름
const cherry=(g,x,y,t,n)=>{const R=rs(n+5);g.strokeStyle='#6b3f45';g.lineCap='round';const L=(w,...p)=>{g.lineWidth=t*w;g.beginPath();g.moveTo(x+p[0]*t,y-p[1]*t);g.quadraticCurveTo(x+p[2]*t,y-p[3]*t,x+p[4]*t,y-p[5]*t);g.stroke()};L(0.1,0,-0.03,0.05,0.25,-0.03,0.5);L(0.055,0.01,0.3,0.12,0.42,0.3,0.56);L(0.055,0,0.34,-0.14,0.46,-0.32,0.6);L(0.045,-0.02,0.48,0.02,0.62,0.08,0.8);
 const K=[[-0.4,0.6,0.17],[0.4,0.57,0.16],[-0.2,0.52,0.13],[0.2,0.5,0.13],[-0.3,0.78,0.19],[0.3,0.76,0.19],[0,0.7,0.21],[-0.12,0.95,0.19],[0.14,0.93,0.18]];for(const [a,b,r] of K){const X=x+(a+(R()-0.5)*0.06)*t,Y=y-(b+(R()-0.5)*0.05)*t,q=r*t*1.12,puff=(c,k,dx,dy)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<7;i++){const z=i*0.9+n,X1=X+dx*q+Math.cos(z)*q*0.55*k,Y1=Y+dy*q+Math.sin(z)*q*0.42*k,r1=q*0.56*k;g.moveTo(X1+r1,Y1);g.arc(X1,Y1,r1,0,7)}g.fill()};puff('#e27aa4',1,0,0.12);puff('#f9a6c5',0.93,0,0);puff('#ffc9dc',0.68,-0.1,-0.16);puff('#ffeaf2',0.34,-0.18,-0.34)}
 if(t>26)for(let i=0;i<t*0.7;i++){const a=R()*6.28,q=Math.sqrt(R());oval(g,x+Math.cos(a)*q*t*0.5,y-t*0.72+Math.sin(a)*q*t*0.26,0.9,0.7,i%3?'#fff4f8':'#f07ba8')}};
// 전나무: 세 단, sn 이면 가지마다 눈
const fir=(g,x,y,t,c,sn)=>{g.fillStyle=c;g.fillRect(x-t*0.04,y-t*0.14,t*0.08,t*0.18);for(let k=0;k<4;k++){const b=y-t*(0.1+k*0.21),w=t*(0.31-k*0.062),h=t*0.33;g.fillStyle=c;g.beginPath();g.moveTo(x,b-h);g.quadraticCurveTo(x+w*0.5,b-h*0.3,x+w,b);g.quadraticCurveTo(x,b+t*0.045,x-w,b);g.quadraticCurveTo(x-w*0.5,b-h*0.3,x,b-h);g.fill();if(sn){g.fillStyle=sn;g.beginPath();g.moveTo(x,b-h);g.quadraticCurveTo(x+w*0.5,b-h*0.3,x+w,b);g.quadraticCurveTo(x+w*0.62,b-h*0.16,x+w*0.34,b-h*0.12);g.quadraticCurveTo(x+w*0.16,b-h*0.36,x-w*0.1,b-h*0.2);g.quadraticCurveTo(x-w*0.4,b-h*0.24,x-w*0.52,b-h*0.42);g.quadraticCurveTo(x-w*0.2,b-h*0.6,x,b-h);g.fill()}}};
const glowAt=(g,x,y,r,c,a)=>{const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,`rgba(${c},${a})`);l.addColorStop(1,`rgba(${c},0)`);g.fillStyle=l;g.fillRect(x-r,y-r,r*2,r*2)};
const disc=(id,R,k,c,glow,x,y,al)=>{const m=pic(id,R*k*2,R*k*2,g=>{const o=R*k;glowAt(g,o,o,o,glow,0.55);glowAt(g,o,o,R*1.7,glow,0.5);g.fillStyle=lg(g,0,o-R,0,o+R,...c);g.beginPath();g.arc(o,o,R,0,7);g.fill()});cx.globalAlpha=al;putP(m,x-R*k*S0,y-R*k*S0);cx.globalAlpha=1};
// 60층 위 행성: 하늘 테마마다 색과 무늬가 다름(줄무늬·그늘·앞뒤로 도는 고리)
const PLN={base:['#ffe3b8','#ff9a7a','#8c3466','#ffe6c8'],sunset:['#fff0b0','#ff9340','#9c2438','#ffd48a'],blossom:['#ffffff','#ffaccb','#b2518e','#ffe3ee'],snow:['#ffffff','#a5cdf2','#3a5c9e','#eaf6ff'],aurora:['#e2fff0','#54d6ae','#125a6c','#baffe2'],lantern:['#fff6d2','#ffbf62','#a5502a','#ffe6a8']};
function planet(){return pic('pln'+THM,132,132,g=>{const C=PLN[THM]||PLN.base,R=30;g.translate(66,66);glowAt(g,0,0,64,hx(C[1]).join(','),0.4);
 const ring=(s,e)=>{for(const [r,w,a] of [[1.62,5.2,0.28],[1.82,2.4,0.5],[1.5,1.1,0.75],[1.96,0.9,0.7]]){g.globalAlpha=a;g.strokeStyle=C[3];g.lineWidth=w;g.beginPath();g.ellipse(0,0,R*r,R*r*0.25,0,s,e);g.stroke()}g.globalAlpha=1};
 g.rotate(-0.35);ring(Math.PI,Math.PI*2);g.save();g.beginPath();g.arc(0,0,R,0,7);g.clip();g.fillStyle=lg(g,0,-R,0,R,C[0],C[1],C[2]);g.fillRect(-R,-R,R*2,R*2);
 [[-20,5,C[1],0.35],[-11,3.4,C[0],0.5],[-3,6,C[2],0.22],[6,3.6,C[0],0.36],[13,5.4,C[2],0.32],[22,4,C[1],0.4]].forEach(([y,h,c,a],i)=>{g.globalAlpha=a;g.fillStyle=c;g.beginPath();g.moveTo(-R,y);for(let x=-R;x<=R;x+=3)g.lineTo(x,y+Math.sin(x*0.16+i*1.7)*1.3);for(let x=R;x>=-R;x-=3)g.lineTo(x,y+h+Math.sin(x*0.13+i*2.3)*1.5);g.fill()});g.globalAlpha=1;
 if(THM==='snow'){g.globalAlpha=0.9;oval(g,-4,-29,20,7,'#ffffff');g.globalAlpha=1}else if(THM==='lantern')for(const [x,y,r] of [[-9,-8,5],[8,3,6.5],[-4,14,4],[14,-13,3.2]]){oval(g,x+0.8,y+0.8,r,r*0.8,'rgba(120,50,20,.3)');oval(g,x,y,r*0.86,r*0.68,'rgba(255,240,190,.3)')}else if(THM==='blossom')for(const [x,y,r] of [[-8,-6,7],[11,8,5.4],[7,-17,4]])for(let k=0;k<5;k++){const a=k*1.257+x;oval(g,x+Math.cos(a)*r*0.5,y+Math.sin(a)*r*0.5,r*0.42,r*0.27,'rgba(255,255,255,.62)',a)}else{oval(g,-8,8,6.4,3.1,'rgba(255,246,220,.5)');oval(g,-8,8,3.8,1.6,C[2])}
 let q=g.createRadialGradient(-R*0.5,-R*0.45,R*0.2,-R*0.25,-R*0.2,R*1.35);q.addColorStop(0,'rgba(12,2,32,0)');q.addColorStop(0.55,'rgba(12,2,32,.1)');q.addColorStop(1,'rgba(12,2,32,.78)');g.fillStyle=q;g.fillRect(-R,-R,R*2,R*2);g.globalAlpha=0.3;g.strokeStyle='#1a0630';g.lineWidth=3;g.beginPath();g.ellipse(0,-3,R*1.6,R*0.4,0,0.2,Math.PI-0.2);g.stroke();g.globalAlpha=1;g.restore();
 ring(0,Math.PI);if(THM==='blossom')for(let k=0;k<16;k++){const a=k*0.3927+0.1;if(a>Math.PI&&Math.abs(Math.cos(a))*R*1.8<R)continue;oval(g,Math.cos(a)*R*1.8,Math.sin(a)*R*0.45,2.3,1.4,k%2?'#fff4f9':'#ffb9d3',a*2)}else if(THM==='snow'||THM==='lantern')for(let k=0;k<14;k++){const a=k*0.4488+0.2;if(a>Math.PI&&Math.abs(Math.cos(a))*R*1.8<R)continue;const X=Math.cos(a)*R*1.8,Y=Math.sin(a)*R*0.45;if(THM==='snow')spark4(g,X,Y,k%3?1.8:3);else{glowAt(g,X,Y,5,'255,190,90',0.8);oval(g,X,Y,1.3,1.7,'#fff0b8')}}})}
const sink=(alt,v)=>(alt*v+Math.pow(Math.max(0,alt-18),2)*1.7)*S0; // 높이 올라갈수록 해·달이 아래로 멀어져 화면 밖으로 나감
const SCN={
 // 노을: 바다로 지는 해, 등대, 돛단배, 돌아가는 새
 sunset:{gd:['#4a1f46','#1c0a22'],cl:['#9a4a78','#ffbe86',0.9],sky(alt){if(alt<44&&phase!=='over'){disc('sun',36,3.8,['#fff6cf','#ffd268','#ff8d4d'],'255,190,110',W*0.8,H*0.27+sink(alt,5),1);
    if(alt<30)for(let i=0;i<6;i++){const x=((W*0.1+T*13*S0+i*26*S0+(i%2)*9*S0)%(W+160*S0))-60*S0,y=H*(0.2+0.018*((i*5)%4))+Math.sin(T*0.8+i)*5*S0+alt*3*S0,q=Math.sin(T*7+i*1.3),w=(5+i%3)*S0;cx.strokeStyle=`rgba(64,20,52,${0.8*Math.min(1,(30-alt)/8)})`;cx.lineWidth=1.5*S0;cx.lineCap='round';cx.beginPath();cx.moveTo(x-w,y-q*3.4*S0);cx.quadraticCurveTo(x-w*0.4,y-1.6*S0-q*S0,x,y);cx.quadraticCurveTo(x+w*0.4,y-1.6*S0-q*S0,x+w,y-q*3.4*S0);cx.stroke();cx.lineCap='butt'}}},
  land(){strata('ss1',0.3,150,34,'#c2566a',(g,w)=>hill(g,w,x=>66+wav(x,26,0.0092,3,1.1),lg(g,0,-120,0,14,'#ff9a6a','#c2566a')));
   strata('ss2',0.36,110,34,'#5d2450',(g,w)=>{hill(g,w,x=>44+wav(x,17,0.015,2.4,3.2),lg(g,0,-76,0,-20,'#c4506a','#8f3a64'));g.fillStyle=lg(g,0,-24,0,14,'#ffb066','#e0705e','#5d2450');g.fillRect(-w-4,-24,w*2+8,40);const R=rs(9);for(let i=0;i<150;i++){const y=-23+R()*34,q=(y+23)/34,x=(R()*2-1)*w,near=Math.exp(-Math.pow((x-w*0.6)/(26+q*40),2));g.fillStyle=`rgba(255,240,190,${0.12+0.62*near})`;g.fillRect(x,y,2+R()*9*(0.5+q),0.55+q*0.6)}
    each(w,168,(x0,n)=>{const x=x0-118,y=-15+n%6;if(Math.abs(x)>w)return;g.fillStyle='#4a1a44';g.beginPath();g.moveTo(x-8,y);g.lineTo(x+8,y);g.lineTo(x+5.4,y+3.4);g.lineTo(x-5.4,y+3.4);g.closePath();g.fill();g.fillStyle='#fff0d8';g.beginPath();g.moveTo(x+0.4,y-1);g.lineTo(x+0.4,y-17);g.quadraticCurveTo(x+9,y-8,x+7.4,y-1);g.closePath();g.fill();g.fillStyle='#ffd0a8';g.beginPath();g.moveTo(x-0.8,y-1);g.lineTo(x-0.8,y-14);g.lineTo(x-7,y-1);g.closePath();g.fill()})});
   strata('ss3',0.43,120,34,'#2a0f33',(g,w)=>{hill(g,w,x=>8+wav(x,8,0.021,1.4,0.6),lg(g,0,-30,0,14,'#5a2150','#2a0f33'));
    each(w,900,(x0)=>{const x=x0+146,y=-(8+wav(x,8,0.021,1.4,0.6))+2;if(Math.abs(x)>w+20)return;glowAt(g,x,y-57,34,'255,236,170',0.6);g.fillStyle=lg(g,x-6,0,x+6,0,'#fff6ea','#e3b7a4');g.beginPath();g.moveTo(x-6.6,y);g.lineTo(x-4,y-50);g.lineTo(x+4,y-50);g.lineTo(x+6.6,y);g.closePath();g.fill();g.fillStyle='#d8433f';for(const k of [0.12,0.44,0.76]){const a=6.6-2.6*k,b=6.6-2.6*(k+0.15);g.beginPath();g.moveTo(x-a,y-50*k);g.lineTo(x-b,y-50*(k+0.15));g.lineTo(x+b,y-50*(k+0.15));g.lineTo(x+a,y-50*k);g.closePath();g.fill()}g.fillStyle='#3a1438';g.fillRect(x-6,y-52,12,2.2);g.fillStyle='#fff3b0';g.fillRect(x-3.2,y-60,6.4,8);g.strokeStyle='#3a1438';g.lineWidth=0.8;g.strokeRect(x-3.2,y-60,6.4,8);g.fillStyle='#b8302e';g.beginPath();g.moveTo(x-5,y-60);g.quadraticCurveTo(x,y-69,x+5,y-60);g.closePath();g.fill()});
    each(w,61,(x0,n)=>{if(n%3===0)return;const x=x0+(n%5)*7-160+160,y=-(8+wav(x,8,0.021,1.4,0.6));if(Math.abs(x-146)<18)return;g.fillStyle='#2f1038';const t=13+n%9;for(const [a,b,c] of [[0,0.5,0.62],[-0.5,0.34,0.46],[0.52,0.3,0.44]]){g.beginPath();g.ellipse(x+a*t,y-b*t+2,c*t,c*t*0.8,0,0,7);g.fill()}})})}},
 // 벚꽃: 꽃나무 언덕과 정자, 날리는 꽃잎
 blossom:{gd:['#a9dba0','#5c9c70'],cl:['#ffffff','#ffc6de',0.92],sky(alt){if(alt<44&&phase!=='over')disc('bsun',24,4.4,['#ffffff','#fffbe8','#fff0d6'],'255,255,246',W*0.8,H*0.18+sink(alt,4),0.95)},
  land(){strata('bl1',0.3,150,34,'#f3a9c8',(g,w)=>hill(g,w,x=>62+wav(x,24,0.0098,2,2.2),lg(g,0,-110,0,14,'#ffd9e8','#f3a9c8')));
   strata('bl2',0.36,110,34,'#9fcf9e',(g,w)=>{const f=x=>38+wav(x,13,0.0146,1.4,0.4);hill(g,w,f,lg(g,0,-60,0,14,'#cfeabf','#9fcf9e'));each(w,23,(x0,n)=>{const x=x0+(n%7)*2;cherry(g,x,-f(x)+3+(n%3)*5,17+n%6,n)})});
   strata('bl3',0.43,130,34,'#6fae7c',(g,w)=>{const f=x=>9+wav(x,7,0.02,1,1.7);
    hill(g,w,f,lg(g,0,-24,0,14,'#b6e0a0','#6fae7c'));const R=rs(4);for(let i=0;i<w*1.1;i++){const x=(R()*2-1)*w,y=-f(x)+2+R()*18;oval(g,x,y,1.5,0.7,i%4?'rgba(255,214,230,.95)':'rgba(255,255,255,.9)',R()*3)}
    each(w,870,(x0)=>{const x=x0+147,y=-f(x)+3;if(Math.abs(x)>w+30)return;g.fillStyle='#b9b2a6';g.fillRect(x-17,y-3,34,5);g.fillStyle='#c5473a';for(const k of [-13,-4.6,3.4,11.6])g.fillRect(x+k,y-21,2,18.4);g.fillStyle='#8a2f28';g.fillRect(x-15,y-8,30,1.3);for(let k=-14;k<15;k+=3)g.fillRect(x+k,y-8,0.7,5);g.fillStyle='#2f9b78';g.fillRect(x-17,y-24,34,3.4);g.fillStyle='#ffd166';for(let k=-15;k<16;k+=5)oval(g,x+k,y-22.3,1,1,'#ffd166');g.fillStyle=lg(g,0,y-42,0,y-22,'#6f86a8','#35476a');g.beginPath();g.moveTo(x-25,y-25.6);g.quadraticCurveTo(x-13,y-29,x-6,y-41);g.lineTo(x+6,y-41);g.quadraticCurveTo(x+13,y-29,x+25,y-25.6);g.quadraticCurveTo(x+12,y-22,x,y-22);g.quadraticCurveTo(x-12,y-22,x-25,y-25.6);g.fill();g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=0.7;g.beginPath();for(let k=-4;k<=4;k++){g.moveTo(x+k*1.3,y-40.4);g.quadraticCurveTo(x+k*2.6,y-29,x+k*5,y-23.4)}g.stroke();g.fillStyle='#f3ead8';g.fillRect(x-7,y-42.4,14,1.9)});
    each(w,290,(x0,n)=>{cherry(g,x0-138,-f(x0-138)+5,56,n+3);cherry(g,x0+104,-f(x0+104)+4,40,n+8);cherry(g,x0-66,-f(x0-66)+4,34,n+13);cherry(g,x0+30,-f(x0+30)+4,37,n+17)})});
   // 오른쪽 위에서 드리운 꽃가지(올라가면 아래로 내려감)
   const by=H*0.115+(camY+BH*2.5)*S*0.55;if(by<H&&phase!=='over'){const im=pic('blb',150,120,g=>{const R=rs(21);g.strokeStyle='#5d3a3f';g.lineCap='round';const B=(a,b,c,d,e,f,w)=>{g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(c,d,e,f);g.stroke()};B(154,6,104,18,60,50,4.4);B(104,24,88,44,84,74,2.6);B(72,42,46,46,24,66,2.2);B(124,14,122,40,130,62,2.4);B(84,60,72,80,66,92,1.5);
     const T0=[[60,50],[84,74],[24,66],[130,62],[66,92],[46,54],[96,30],[112,20],[74,40],[88,54],[122,40],[36,60],[140,12],[78,80],[126,50],[54,58]];const F5=(x,y,r,ro,c)=>{for(let k=0;k<5;k++){const a=ro+k*1.257;g.save();g.translate(x,y);g.rotate(a);g.fillStyle=lg(g,0,0,0,-r,'#ff7fae',c);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-r*0.72,-r*0.35,-r*0.52,-r*1.05,-r*0.1,-r*0.98);g.lineTo(0,-r*0.82);g.lineTo(r*0.1,-r*0.98);g.bezierCurveTo(r*0.52,-r*1.05,r*0.72,-r*0.35,0,0);g.fill();g.restore()}oval(g,x,y,r*0.2,r*0.2,'#d6336c');g.fillStyle='#ffe27a';for(let k=0;k<5;k++){const a=ro+0.6+k*1.257;g.beginPath();g.arc(x+Math.cos(a)*r*0.36,y+Math.sin(a)*r*0.36,r*0.07,0,7);g.fill()}};
     for(const [x,y] of T0)for(let k=0;k<3;k++)F5(x+(R()-0.5)*18,y+(R()-0.5)*15,6.2+R()*2.8,R()*6,k%2?'#fff6fa':'#ffd9e7');for(let k=0;k<14;k++){const q=T0[k%T0.length];oval(g,q[0]+(R()-0.5)*26,q[1]+4+R()*12,1.7,2.3,'#f0558f')}}),sw=Math.sin(T*0.9)*0.02;cx.save();cx.translate(W+4*S0,by);cx.rotate(sw);cx.drawImage(im,-150*S0,-8*S0,150*S0,120*S0);cx.restore()}},
  front(){for(let i=0;i<PETALS.length;i++){const p=PETALS[i],big=i%8===0,sz=(big?11:p.s*1.25)*S0,yy=((p.y+T*p.v*(big?1.5:1))%1.06-0.03)*H,xx=((p.x+Math.sin(T*0.8+p.p)*0.03+T*0.006)%1+1)%1*W,im=pic('ptl'+(big?2:i%2),20,20,g=>{g.translate(10,10);if(big)g.globalAlpha=0.5;g.fillStyle=lg(g,0,-8,0,8,i%2?'#fff0f6':'#ffd9e7','#ff86b2');g.beginPath();g.moveTo(0,8.4);g.bezierCurveTo(-8.4,3,-6.4,-6.6,-1.6,-8);g.lineTo(0,-5.8);g.lineTo(1.6,-8);g.bezierCurveTo(6.4,-6.6,8.4,3,0,8.4);g.fill();if(!big){g.strokeStyle='rgba(230,80,140,.35)';g.lineWidth=0.6;g.beginPath();g.moveTo(0,7);g.lineTo(0,-3);g.stroke()}});
    cx.save();cx.translate(xx,yy);cx.rotate(T*(big?0.5:1.1)+p.p);cx.scale(1,0.35+0.65*Math.abs(Math.cos(T*1.7+p.p*2)));cx.drawImage(im,-sz,-sz,sz*2,sz*2);cx.restore()}}},
 // 눈 오는 밤: 눈 덮인 산과 전나무 숲, 불 켜진 오두막, 눈사람
 snow:{gd:['#f6faff','#a3b7da'],cl:['#dfe8fa','#93a8cf',0.5],sky(alt){if(alt<44&&phase!=='over')disc('nmoon',22,5,['#fffdf2','#fff3d2','#f6dfae'],'226,236,255',W*0.8,H*0.17+sink(alt,4),1)},
  land(){strata('sn1',0.3,170,34,'#6f86b4',(g,w)=>{const f=x=>{const q=((x*0.0125+0.35)%1+1)%1;return 58+46*(1-Math.abs(q*2-1))+wav(x,7,0.05,3,0.8)};hill(g,w,f,lg(g,0,-116,0,14,'#eaf1ff','#a9bbdc','#6f86b4'));g.fillStyle='rgba(74,98,150,.34)';for(let k=-Math.ceil(w/80)-1;k<=Math.ceil(w/80)+1;k++){const x=k*80+12;g.beginPath();g.moveTo(x,-f(x));for(let y=0;y<=9;y++)g.lineTo(x+3+y*4.4+(y%2)*4,-f(x)+y*6.2);g.lineTo(x+46,-40);g.lineTo(x+34,-34);for(let y=8;y>=0;y--)g.lineTo(x-1+y*1.7-(y%2)*3,-f(x)+y*7);g.closePath();g.fill()}});
   strata('sn2',0.36,120,34,'#7f95bf',(g,w)=>{const f=x=>34+wav(x,10,0.0162,1.4,2.6);hill(g,w,f,lg(g,0,-52,0,14,'#c3d1ec','#7f95bf'));each(w,17,(x0,n)=>{const x=x0+(n%5)*2;fir(g,x,-f(x)+4+(n%4)*4,30+(n%7)*3,n%2?'#2f4a66':'#26405c','#d9e6fa')})});
   strata('sn3',0.43,130,34,'#c3d2ec',(g,w)=>{const f=x=>9+wav(x,7,0.019,0.8,4.1);hill(g,w,f,lg(g,0,-24,0,14,'#ffffff','#c3d2ec'));
    each(w,300,(x0,n)=>{const H1=(x,t)=>{const y=-f(x)+4;glowAt(g,x,y-t*0.42,t*0.78,'255,190,90',0.7);g.fillStyle=lg(g,0,y-t*0.6,0,y,'#8a5a3c','#5e3822');g.fillRect(x-t*0.42,y-t*0.56,t*0.84,t*0.58);g.strokeStyle='rgba(40,20,10,.35)';g.lineWidth=0.7;g.beginPath();for(let k=1;k<6;k++){g.moveTo(x-t*0.42,y-t*0.1*k+0.5);g.lineTo(x+t*0.42,y-t*0.1*k+0.5)}g.stroke();g.fillStyle='#4a2a1a';g.fillRect(x+t*0.2,y-t*1.04,t*0.13,t*0.34);g.fillStyle='#fff';g.fillRect(x+t*0.18,y-t*1.08,t*0.17,t*0.07);
      g.fillStyle='#7fa0cf';g.beginPath();g.moveTo(x-t*0.6,y-t*0.45);g.lineTo(x,y-t*1.02);g.lineTo(x+t*0.6,y-t*0.45);g.closePath();g.fill();g.fillStyle='#fdfeff';g.beginPath();g.moveTo(x-t*0.62,y-t*0.5);g.quadraticCurveTo(x-t*0.24,y-t*0.98,x,y-t*1.09);g.quadraticCurveTo(x+t*0.24,y-t*0.98,x+t*0.62,y-t*0.5);g.quadraticCurveTo(x+t*0.52,y-t*0.4,x+t*0.4,y-t*0.52);g.quadraticCurveTo(x+t*0.3,y-t*0.46,x+t*0.2,y-t*0.6);g.quadraticCurveTo(x,y-t*0.7,x-t*0.2,y-t*0.6);g.quadraticCurveTo(x-t*0.3,y-t*0.46,x-t*0.4,y-t*0.52);g.quadraticCurveTo(x-t*0.52,y-t*0.4,x-t*0.62,y-t*0.5);g.fill();
      for(const k of [-0.24,0.08]){g.fillStyle='#ffd873';g.fillRect(x+t*k,y-t*0.4,t*0.18,t*0.2);g.strokeStyle='#4a2a1a';g.lineWidth=0.8;g.strokeRect(x+t*k,y-t*0.4,t*0.18,t*0.2);g.beginPath();g.moveTo(x+t*(k+0.09),y-t*0.4);g.lineTo(x+t*(k+0.09),y-t*0.2);g.stroke()}oval(g,x,y+2,t*0.6,2.4,'rgba(255,214,140,.5)')};
     if(n%3===0)H1(x0+146,40);else H1(x0+(n%2?146:-150),28);const M=(x,t)=>{const y=-f(x)+3;oval(g,x,y,t*0.5,1.6,'rgba(90,120,170,.4)');for(const [a,b] of [[0.3,0.42],[0.92,0.29]]){g.fillStyle=lg(g,x-t*b,y-t*a-t*b,x+t*b,y-t*a+t*b,'#ffffff','#b9cbe8');g.beginPath();g.arc(x,y-t*a,t*b,0,7);g.fill()}g.fillStyle='#22304a';for(const [a,b] of [[-0.1,1],[0.1,1],[0,0.5],[0,0.32]])oval(g,x+a*t,y-b*t,t*0.035,t*0.035,'#22304a');g.fillStyle='#ff8a3d';g.beginPath();g.moveTo(x,y-t*0.94);g.lineTo(x+t*0.26,y-t*0.88);g.lineTo(x,y-t*0.85);g.fill();g.strokeStyle='#e2434b';g.lineWidth=t*0.1;g.beginPath();g.moveTo(x-t*0.22,y-t*0.7);g.quadraticCurveTo(x,y-t*0.6,x+t*0.22,y-t*0.7);g.lineTo(x+t*0.28,y-t*0.44);g.stroke()};if(n%3===0){M(x0+112,17);M(x0-142,26)}fir(g,x0+176,-f(x0+176)+5,52,'#2a4663','#eef5ff');fir(g,x0-178,-f(x0-178)+5,58,'#2a4663','#eef5ff');fir(g,x0-30,-f(x0-30)+5,46,'#2a4663','#eef5ff');fir(g,x0+40,-f(x0+40)+5,40,'#2a4663','#eef5ff')})})},
  front(){for(let i=0;i<PETALS.length*1.7;i++){const p=PETALS[i%PETALS.length],o=i>=PETALS.length?0.47:0,k=i%9===0?2:i%5===1?1:0,v=k===2?1.5:k?0.75:0.8,yy=((p.y+o+T*p.v*v)%1.06-0.03)*H,xx=((p.x+o+Math.sin(T*0.6+p.p+o*9)*0.022)%1+1)%1*W,z=(k===2?9:k?5.6:p.s*0.62)*S0,im=pic('flk'+k,20,20,g=>{if(k===1){g.translate(10,10);g.strokeStyle='#ffffff';g.lineWidth=1.3;g.lineCap='round';for(let a=0;a<6;a++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-8.4);g.moveTo(0,-5);g.lineTo(-2.6,-7.2);g.moveTo(0,-5);g.lineTo(2.6,-7.2);g.moveTo(0,-2.7);g.lineTo(-1.7,-4.2);g.moveTo(0,-2.7);g.lineTo(1.7,-4.2);g.stroke()}}else{const l=g.createRadialGradient(10,10,0,10,10,9.6);l.addColorStop(0,'rgba(255,255,255,1)');l.addColorStop(k?0.25:0.6,'rgba(255,255,255,.85)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(0,0,20,20)}});
    cx.globalAlpha=k===2?0.3:k?0.85:0.9;if(k===1){cx.save();cx.translate(xx,yy);cx.rotate(T*0.5+p.p);cx.drawImage(im,-z,-z,z*2,z*2);cx.restore()}else cx.drawImage(im,xx-z,yy-z,z*2,z*2)}cx.globalAlpha=1}},
 // 오로라: 빛 커튼 세 겹이 흔들리고, 얼어붙은 호숫가에 불 켜진 텐트
 aurora:{gd:['#0c3a42','#010b12'],sky(){const Wn=360,Hn=190,HK=[1,1.15,0.9],bw=cv.width,bh=Math.round(H*0.62*dpr),tk=(T*60)|0,kk=bw+'.'+bh,all=this.k!==kk;
  /* 빛 커튼 그림을 세로 줄로 잘라 화면 크기 그림에 1:1 로 붙인다(늘리거나 거르지 않아 가볍고 또렷함). 한 번에 다 그리면 그 장만 튀어서 네 토막으로 나눠 돌아가며 새로 그림 */
  const F=k=>pic('aur'+k,Wn+8,Hn*HK[k],g=>{const q=PIC.q,nw=g.canvas.width,nh=g.canvas.height,C=[[80,255,170,60,220,255,150,90,255],[60,240,200,90,150,255,210,90,240],[130,255,150,60,230,210,90,110,255]][k],P=(x,a,p)=>Math.sin(x/Wn*6.2832*a+p),R=rs(31+k*7),ray=[];
   for(let i=0;i<96;i++){const x=R()*Wn;if(P(x,5,k*1.7)+R()*1.2>0.35)ray.push([x,0.32+R()*R()*1.5,0.35+R()*0.9])}
   for(let i=0;i<150;i++)ray.push([R()*Wn,Math.max(0.55/q,0.16+R()*0.2),0.3+R()*R()*1.5]);/* 가는 빛줄기 */
   /* 화소로 바로 적는다: 세로줄 2,200개마다 그라데이션을 만들면 느린 휴대폰에서 시작이 0.4초 늦다. 빛줄기는 닿는 줄에만 더함 */
   const B=new Float32Array(nw),I=g.createImageData(nw,nh),D=I.data,ST=[[0,0,0],[0.07,1,0],[0.3,0.62,0],[0.6,0.34,3],[0.85,0.2,6],[1,0,6]];/* 높이, 진하기, 색 자리 */
   for(const r of ray)for(const c of[r[0]-Wn,r[0],r[0]+Wn])for(let i=Math.max(0,Math.ceil((c-r[1]*3)*q)),e=Math.min(nw-1,(c+r[1]*3)*q);i<=e;i++){const d=i/q-c;B[i]+=r[2]*Math.exp(-d*d/(r[1]*r[1]))}
   for(let i=0;i<nw;i++){const x=i/q,n=0.5+0.28*P(x,3,k)+0.22*P(x,7,k*2.1),m=0.55+0.25*P(x,19,k)+0.2*P(x,43,1+k),h=0.42+0.5*n,a=Math.min(1,(0.2+0.62*n)*(0.45+0.55*m)*(1.08+B[i]*1.02))*255;let s=0;
    for(let j=nh-1;j>=0;j--){const t=(1-(j+0.5)/nh)/h;if(t>=1)break;while(t>ST[s+1][0])s++;const A=ST[s],Z=ST[s+1],u=(t-A[0])/(Z[0]-A[0]),o=(j*nw+i)*4;D[o]=C[A[2]]+(C[Z[2]]-C[A[2]])*u;D[o+1]=C[A[2]+1]+(C[Z[2]+1]-C[A[2]+1])*u;D[o+2]=C[A[2]+2]+(C[Z[2]+2]-C[A[2]+2])*u;D[o+3]=a*(A[1]+(Z[1]-A[1])*u)}}
   g.putImageData(I,0,0)});F(0);
  const q=PIC.q,e=S0*dpr/q,c=Math.max(2,Math.round(5*q)),n=Math.ceil(bw/(c*e)),X=i=>Math.min(bw,Math.round(i*c*e)),A=this.sl||(this.sl=[0,1,2,3].map(()=>document.createElement('canvas'))),I=p=>Math.floor(n*p/4);
  if(all||this.tk!==tk){this.tk=tk;this.k=kk;this.p=((this.p||0)+1)%4;for(let p=0;p<4;p++){if(!all&&p!==this.p)continue;const o=A[p],i0=I(p),i1=I(p+1),x0=X(i0);if(o.width!==X(i1)-x0||o.height!==bh){o.width=Math.max(1,X(i1)-x0);o.height=bh}const g=o.getContext('2d');g.globalCompositeOperation='copy';g.fillStyle='rgba(0,0,0,0)';g.fillRect(0,0,o.width,bh);g.globalCompositeOperation='lighter';
   for(let k=0;k<3;k++){const im=F(k),iw=Math.floor(Wn*q),yb=H*[0.2,0.36,0.5][k],tp=Math.floor(im.height*0.07),ih=im.height-tp,hh=Math.round(ih*e),so=Math.round((T*(5+k*3)+k*120)*q);g.globalAlpha=[0.95,0.75,0.6][k]*(0.82+0.18*Math.sin(T*0.7+k*2));
    for(let i=i0;i<i1;i++){const x=X(i),u=i*c/q,yy=yb+(Math.sin(u*0.0135+T*0.32+k*2.1)*20+Math.sin(u*0.031-T*0.45+k)*8)*S0;g.drawImage(im,(so+i*c)%iw,tp,c,ih,x-x0,Math.round(yy*dpr)-hh,X(i+1)-x,hh)}}g.globalAlpha=1}}
  for(let p=0;p<4;p++)cx.drawImage(A[p],X(I(p))/dpr,0,A[p].width/dpr,bh/dpr)},
  land(){strata('au1',0.3,170,34,'#0a3340',(g,w)=>{const f=x=>{const q=((x*0.0112+0.2)%1+1)%1;return 54+52*(1-Math.abs(q*2-1))+wav(x,7,0.047,3,2)};hill(g,w,f,lg(g,0,-118,0,14,'#4fb3a6','#1b5c66','#0a3340'));g.fillStyle='rgba(2,20,34,.45)';for(let k=-Math.ceil(w/89)-1;k<=Math.ceil(w/89)+1;k++){const x=k*89.3+27;g.beginPath();g.moveTo(x,-f(x));for(let y=0;y<=9;y++)g.lineTo(x+2+y*4.6+(y%2)*4,-f(x)+y*6.6);g.lineTo(x+48,-34);g.lineTo(x+30,-30);for(let y=8;y>=0;y--)g.lineTo(x-1+y*1.6-(y%2)*3,-f(x)+y*7);g.closePath();g.fill()}});
   strata('au2',0.36,120,34,'#0c4652',(g,w)=>{const f=x=>26+wav(x,6,0.017,1.4,2.6);each(w,14,(x0,n)=>{const x=x0+(n%5)*2;fir(g,x,-f(x)+4,26+(n%7)*3.4,'#05222d')});hill(g,w,f,'#05222d');g.fillStyle=lg(g,0,-20,0,14,'#2c9a93','#125a66','#0c4652');g.fillRect(-w-4,-20,w*2+8,36);const R=rs(12);for(let i=0;i<120;i++){const y=-19+R()*31;g.fillStyle=`rgba(${i%3?'140,255,214':'190,170,255'},${0.08+R()*0.3})`;g.fillRect((R()*2-1)*w,y,4+R()*18,0.5+R()*0.7)}});
   strata('au3',0.43,120,34,'#02121b',(g,w)=>{const f=x=>6+wav(x,6,0.02,1,5.2);hill(g,w,f,lg(g,0,-22,0,14,'#0a3038','#02121b'));
    each(w,300,(x0)=>{const x=x0+147,y=-f(x)+3;if(Math.abs(x)>w+40)return;if(x0===0){glowAt(g,x,y-13,27,'255,170,80',0.75);g.fillStyle=lg(g,0,y-24,0,y,'#ff9c4a','#ffdf94');g.beginPath();g.moveTo(x-19,y);g.quadraticCurveTo(x-7,y-12,x-2,y-25);g.lineTo(x+2,y-25);g.quadraticCurveTo(x+7,y-12,x+19,y);g.closePath();g.fill();g.fillStyle='#8c3a22';g.beginPath();g.moveTo(x-5.4,y);g.lineTo(x,y-17);g.lineTo(x+5.4,y);g.closePath();g.fill();g.fillStyle='#fff1c0';g.beginPath();g.moveTo(x-3.4,y);g.lineTo(x,y-12);g.lineTo(x+1.6,y);g.closePath();g.fill();g.strokeStyle='rgba(120,50,20,.55)';g.lineWidth=0.8;g.beginPath();g.moveTo(x-1.6,y-25);g.lineTo(x-10,y);g.moveTo(x+1.6,y-25);g.lineTo(x+10,y);g.stroke();oval(g,x,y+1.6,24,2.4,'rgba(255,190,100,.4)')}
     fir(g,x0+178,-f(x0+178)+5,62,'#031a24');fir(g,x0+116,-f(x0+116)+4,38,'#031a24');fir(g,x0-128,-f(x0-128)+5,58,'#031a24');fir(g,x0-156,-f(x0-156)+5,74,'#031a24');fir(g,x0-182,-f(x0-182)+5,50,'#031a24');fir(g,x0-20,-f(x0-20)+5,56,'#031a24');fir(g,x0+36,-f(x0+36)+5,44,'#031a24')})})}}};
// 별: 25층 위부터 서서히
function stars(BASE,alt){
 const sa=Math.min(1,Math.max(0,BASE?(alt-35)/45:(alt-14)/26))*(THM==='blossom'?0.6:SCN[THM]&&SCN[THM].star!==undefined?SCN[THM].star:1),s0=SCN[THM]&&SCN[THM].star0||0;if(sa>0||s0||THM==='aurora'||THM==='lantern'){const a0=s0?Math.max(sa,s0):THM==='aurora'?Math.max(sa,0.5):THM==='lantern'?Math.max(sa,0.6):sa;cx.fillStyle='#fff';
  const LM=THM==='lantern'&&alt<44;for(const s of STARS){const yy=((s.y*H+camY*S*0.05)%H+H)%H;if(LM&&Math.hypot(s.x*W-W*0.8,yy-H*0.17-sink(alt,4))<30*S0)continue;cx.globalAlpha=a0*(0.45+0.55*Math.abs(Math.sin(T*1.3+s.p)));cx.fillRect(s.x*W,yy,s.s,s.s)}cx.globalAlpha=1}}
// 해·행성 자리에 그림(왼쪽 위 x,y 크기 z). 그 앞을 지나는 섬이 있으면 섬 모양만큼 오려 냄: 섬이 반투명이라 그냥 뒤에 깔면 속이 비쳐 보임
const ISL=[],CUT=document.createElement('canvas');
function behind(x,y,z,draw){const on=ISL.filter(q=>q[1]<x+z&&q[1]+q[3]>x&&q[2]<y+z&&q[2]+q[4]>y);if(!on.length){cx.save();cx.translate(x,y);draw(cx);cx.restore();return}
 const n=Math.ceil(z*dpr),g=CUT.getContext('2d');if(CUT.width!==n)CUT.width=CUT.height=n;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,z+1,z+1);draw(g);
 g.globalCompositeOperation='destination-out';for(const q of on){g.globalAlpha=q[5];g.drawImage(q[0],q[1]-x,q[2]-y,q[3],q[4])}g.globalAlpha=1;g.globalCompositeOperation='source-over';cx.drawImage(CUT,x,y,n/dpr,n/dpr)}
function orb(SC,alt){
 // 행성·달: 60층 위
 const pa=Math.min(1,Math.max(0,(alt-50)/25));if(pa>0){const pr=Math.min(W,H)*0.09,z=pr*4.4;behind(W*0.78-z/2,H*0.22-z/2-(1-pa)*(H*0.22+z*0.55),z,g=>g.drawImage(planet(),0,0,z,z))}/* 흐릿하게 떠오르지 않고 올라갈수록 위에서 내려온다 */
 else if(alt<20&&!SC&&THM!=='lantern'&&phase!=='over'){const mr=Math.min(W,H)*0.06;cx.globalAlpha=(1-alt/20)*0.9;behind(W*0.8-mr-1,H*0.17+(camY/BH)*4-mr-1,mr*2+2,g=>{g.fillStyle='#fff4d6';g.beginPath();g.arc(mr+1,mr+1,mr,0,7);g.fill()});cx.globalAlpha=1}}
function drawBg(){const SC=SCN[THM],alt=Math.max(0,camY/BH),kk=Math.min(1,alt/110),hh=Math.round(skyH),BASE=!TH_HUE[THM]&&!(THM in SKY&&THM!=='base');
 // 기본 하늘: 지금 블록 색과 같은 계열(명도 낮춤)로 같이 흐름 → 한 장면 한 색. 높아질수록 밤하늘로
 const [top,bot]=BASE?baseSky(hh,kk):skyAt(alt);
 BOT=bot;const key=top+bot+H;{const B=GC.c||(GC.c=document.createElement('canvas'));if(GC.k!==key||B.height!==cv.height){B.width=256;B.height=cv.height;const q=B.getContext('2d',{alpha:false}),g=q.createLinearGradient(0,0,0,B.height);g.addColorStop(0,top);g.addColorStop(1,bot);q.fillStyle=g;q.fillRect(0,0,256,B.height);GC.k=key}for(let X=0;X<W;X+=256/dpr)cx.drawImage(B,X,0,256/dpr,B.height/dpr)}
 ISL.length=0;if(!SC)stars(BASE,alt); // 기본 하늘은 별 → 섬 → 해·행성(섬 모양만큼 오려서) → 구름
 // 가장 먼 층(시차 0.2): 옅은 안개 구름 띠 + 떠 있는 작은 섬 실루엣(좌우 빈 하늘)
 if(THM!=='lantern'&&!SC)for(const c of FAR2){const yy=H-(c.a*BH-camY*0.2)*S*0.5,xx=W/2+c.x*S*0.75+Math.sin(T*0.03+c.a)*12*S,ww=c.w*S*0.55;if(yy<-80||yy>H+80||xx+ww<0||xx-ww>W)continue;
  if(c.isl){const iw=ww*0.42*c.s,ia=(0.3+0.4*c.s)*(1-0.55*kk)*(phase==='over'?Math.max(0,1-overT*1.5):1);if(ia<=0.01)continue;cx.globalAlpha=ia;const n=(c.a/9)|0,im=islPic(n%4+(n>>2&1)*2);putF(im,'is'+n,xx-iw,yy-iw*0.62,iw*2,iw*1.3);ISL.push([im,S===S0?pxr(xx-iw):xx-iw,S===S0?pxr(yy-iw*0.62):yy-iw*0.62,iw*2,iw*1.3,phase==='over'?Math.max(0,1-overT*1.5):1])}
  else{cx.globalAlpha=THM==='aurora'?0.03:0.06;cx.fillStyle='#fff';cx.beginPath();cx.ellipse(xx,yy,ww,ww*0.06,0,0,7);cx.ellipse(xx+ww*0.2,yy-ww*0.04,ww*0.45,ww*0.07,0,0,7);cx.fill()}}cx.globalAlpha=1;
 if(!SC)orb(SC,alt);
 // 먼 구름 띠(좌우 빈 하늘 채움, 시차 0.35)
 const CC=SC?SC.cl:['#ffffff','#ffffff',0.42];
 if(THM!=='lantern'&&CC){const ka=CC[2]*(SC?1-Math.min(0.55,alt/90):1);for(let i=0;i<FAR.length;i++){const c=FAR[i],yy=H-(c.a*BH-camY*0.35)*S*0.6;if(yy<-120||yy>H+120)continue;const xx=W/2+(c.x+Math.sin(T*0.05*c.sp+c.a)*30)*S*0.8,ww=c.w*S*0.95;if(xx+ww<0||xx-ww>W)continue;cx.globalAlpha=ka*0.36;putF(cloudPic(i%4,CC[0],CC[1]),'f'+i+CC[0],xx-ww/2,yy-ww*0.17,ww,ww*0.3)}cx.globalAlpha=1}
 if(SC){stars(BASE,alt);SC.sky(alt);orb(SC,alt)}
 // 구름: 10~50층 높이에 걸쳐(시차 0.7)
 if(THM!=='lantern'&&CC){const ka=CC[2]*(SC?1-Math.min(0.55,alt/90):1);for(let i=0;i<CLOUDS.length;i++){const c=CLOUDS[i],yy=H-(c.a*BH-camY*0.7)*S*0.9;if(yy<-60||yy>H+60)continue;const xx=W/2+(((c.x+T*c.sp)%900+900)%900-450)*S,ww=c.w*S*1.18;cx.globalAlpha=ka;putF(cloudPic(i%5,CC[0],CC[1]),'c'+i+CC[0],xx-ww/2,yy-ww*0.27,ww,ww*0.42)}cx.globalAlpha=1}
 // 도시 실루엣(시차 0.45)
 if(THM==='lantern')lanternBg(alt);if(SC)SC.land();
 const gy=H-(0-camY*0.45)*S;if(THM!=='lantern'&&!SC&&gy>-10&&gy<H+260){for(const b of CITY){const bx=W/2+b.x*S*0.8,bw=b.w*S*0.8,bh=b.h*S*0.8;if(bx+bw<0||bx>W)continue;cx.fillStyle=BASE?`hsl(${hh+20},26%,${b.c<0.5?30:24}%)`:'#160b33';cx.fillRect(bx,gy-bh,bw,bh+400);
   cx.fillStyle=BASE?'#fff3cf':b.c<0.5?'#ffd23f':'#22d3ee';cx.globalAlpha=BASE?0.35:0.55;for(let wy=gy-bh+8;wy<gy-6;wy+=12)for(let wx=bx+5;wx<bx+bw-6;wx+=10)if(((wx*7+wy*13)|0)%5<2)cx.fillRect(wx,wy,3.5,5);cx.globalAlpha=1}}
 if(SC&&SC.front)SC.front()}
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
function front(X,Y,w,h){cx.save();cx.beginPath();cx.rect(X,Y,w,h);cx.transform(w,0,0,h,X,Y);cx.fillStyle=ug().front;cx.fill();cx.restore();
 cx.fillStyle='rgba(255,255,255,.35)';cx.fillRect(X,Y,w,1);cx.fillStyle='rgba(0,0,0,.2)';cx.fillRect(X+w-1,Y,1,h)}
// 아래 블록 윗면에 위 블록 그림자(빛은 왼쪽 위 → 오른쪽으로 살짝)
function shadow(Xl,Yl,wl,Xu,wu,a){const dx=DX*S,dh=DH*S,o=7*S;cx.save();cx.beginPath();cx.moveTo(Xl,Yl);cx.lineTo(Xl+wl,Yl);cx.lineTo(Xl+wl+dx,Yl-dh);cx.lineTo(Xl+dx,Yl-dh);cx.closePath();cx.clip();
 cx.fillStyle=`rgba(0,0,0,${a})`;cx.beginPath();cx.moveTo(Xu+o,Yl+1);cx.lineTo(Xu+wu+o,Yl+1);cx.lineTo(Xu+wu+o+dx,Yl-dh);cx.lineTo(Xu+o+dx,Yl-dh);cx.closePath();cx.fill();cx.restore()}
// ── 기와 탑: 한 층 = 기와지붕 + 서까래 + 단청 띠 + 창호 벽 + 댓돌. 조각을 한 번만 그려 두고 폭만큼 잘라 붙임.
// 퍼펙트로 놓은 층은 창에 불이 다 켜지고 막새(기와 끝)가 금빛이 됨. 크기·판정은 다른 디자인과 같음
const GH={roof:13.4,raft:3,dan:4.4,wall:11,base:2.2},GR=[['#7f8fae','#46536f','#232b3f'],['#6fb0a8','#2f6f70','#143c44'],['#9a86b0','#564569','#2a2038'],['#8c97a2','#4c565f','#252b31']];
const GD=[['#1f8a6c','#e8553f','#ffd166'],['#2b63b4','#e8553f','#ffe08a'],['#c23b33','#2fa57f','#ffd166'],['#1f8a6c','#3f7fd0','#ff9db0']];
function gwRoof(v,gold){return pic('gr'+v+(gold?'g':''),BW,GH.roof,(g,w,h)=>{const c=GR[v];let l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,c[1]);l.addColorStop(1,c[2]);g.fillStyle=l;g.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=7){ // 암키와(오목한 줄)의 겹침
   g.strokeStyle='rgba(0,0,0,.38)';g.lineWidth=0.7;for(let y=2.6;y<h-3;y+=2.7){g.beginPath();g.moveTo(x+4.6,y-0.7);g.quadraticCurveTo(x+5.8,y+0.9,x+7,y-0.7);g.stroke()}
   l=g.createLinearGradient(x,0,x+4.6,0);l.addColorStop(0,c[2]);l.addColorStop(0.34,c[0]);l.addColorStop(0.6,c[1]);l.addColorStop(1,'rgba(0,0,0,.75)');g.fillStyle=l;g.fillRect(x,0,4.6,h-2.4);
   g.strokeStyle='rgba(0,0,0,.24)';g.lineWidth=0.5;for(let y=3.4;y<h-3;y+=3.4){g.beginPath();g.moveTo(x+0.2,y);g.quadraticCurveTo(x+2.3,y+0.9,x+4.4,y);g.stroke()}
   // 암막새(처진 끝)와 수막새(둥근 끝)
   g.fillStyle=gold?'#a86f16':c[2];g.beginPath();g.moveTo(x+4,h-3.4);g.lineTo(x+7.6,h-3.4);g.quadraticCurveTo(x+5.8,h+1.4,x+4,h-3.4);g.fill();
   g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.arc(x+2.3,h-2.7,2.75,0,7);g.fill();g.fillStyle=gold?'#f2b632':c[0];g.beginPath();g.arc(x+2.3,h-2.8,2.35,0,7);g.fill();
   g.strokeStyle=gold?'#8a5308':c[2];g.lineWidth=0.55;g.beginPath();g.arc(x+2.3,h-2.8,1.35,0,7);g.stroke();g.fillStyle=gold?'#fff3bf':'rgba(255,255,255,.75)';g.beginPath();g.arc(x+2.3,h-2.8,0.6,0,7);g.fill();g.beginPath();g.arc(x+1.4,h-3.9,0.4,0,7);g.fill()}
  l=g.createLinearGradient(0,0,0,3);l.addColorStop(0,'rgba(0,0,0,.42)');l.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=l;g.fillRect(0,0,w,3)})}
// 처마 끝(추녀): 지붕 그림을 가는 세로 줄로 잘라 조금씩 들어 올려 휘게 한다(기왓골과 막새가 끊기지 않고 이어짐). 안쪽 TI 는 지붕과 겹치고 바깥 TO 만큼 나온다
const TI=7,TO=9.6,TN=TI+TO,TU=6;
function gwTip(v,gold,L){return pic('gt'+v+(gold?'g':'')+(L?'l':''),TN,TU+15,g=>{const R=gwRoof(v,gold),k=R.width/BW,c=GR[v],D=GD[v],at=x=>L?TN-x:x,lift=t=>5.3*Math.pow(t,2.2),hh=t=>GH.roof*(1-0.26*Math.pow(t,1.7));
  // 처마를 받치는 추녀(나무 끝에 꽃 단청)
  g.lineCap='round';g.strokeStyle='#4a2414';g.lineWidth=3;g.beginPath();for(let x=1.5;x<=TN-4.6;x+=1){const t=x/TN;g.lineTo(at(x),TU-lift(t)+hh(t)-0.1)}g.stroke();g.strokeStyle=D[0];g.lineWidth=2;g.stroke();{const x=TN-4.4,t=x/TN,y=TU-lift(t)+hh(t)-0.1;oval(g,at(x),y,1.7,1.7,'#4a2414');oval(g,at(x),y,1.25,1.25,D[1]);oval(g,at(x),y,0.55,0.55,D[2])}
  g.save();g.beginPath();g.moveTo(at(-1),TU-1);for(let x=0;x<=TN;x+=0.5)g.lineTo(at(x),TU-lift(x/TN)-0.3);g.quadraticCurveTo(at(TN-0.2),TU-1,at(TN-3.4),TU-lift(1-3.4/TN)+hh(1-3.4/TN)+1);g.lineTo(at(-1),TU+15);g.closePath();g.clip();g.fillStyle=c[1];g.beginPath();for(let x=-1;x<=TN;x+=0.5)g.lineTo(at(x),TU-lift(Math.max(0,x)/TN));for(let x=TN;x>=-1;x-=0.5){const t=Math.max(0,x)/TN;g.lineTo(at(x),TU-lift(t)+hh(t)-2.4)}g.closePath();g.fill();
  for(let x=0;x<TN;x+=0.25){const t=x/TN,u=L?((TI-x-0.25)%7+7)%7:x%7;g.drawImage(R,(70+u)*k,0,Math.max(1,0.25*k),R.height,at(x)-(L?0.3:0),TU-lift(t),0.32,hh(t))}
  const l=g.createLinearGradient(at(0),0,at(TN),0);l.addColorStop(0,'rgba(0,0,0,0)');l.addColorStop(0.55,'rgba(0,0,0,0)');l.addColorStop(1,'rgba(0,0,0,.34)');g.fillStyle=l;g.fillRect(0,0,TN,TU+15);g.restore();
  // 추녀마루: 모서리에서 끝으로 이어지는 하얀 마루
  const P=(w,f)=>{g.strokeStyle=f;g.lineWidth=w;g.lineCap='round';g.beginPath();for(let x=TI-0.6;x<=TN-0.6;x+=0.5)g.lineTo(at(x),TU-lift(x/TN)+0.2);g.stroke()};P(2.7,c[2]);P(1.5,gold?'#f6cf6a':'#ebe5d5')})}
function gwBand(v){return pic('gb'+v,BW,GH.raft+GH.dan,(g,w,h)=>{const c=GD[v],r=GH.raft;g.fillStyle='#0e2a26';g.fillRect(0,0,w,r);for(let x=2;x<w;x+=5){g.fillStyle='#1c7a60';g.fillRect(x-1.5,0,3,r);g.fillStyle='#f6efd8';g.beginPath();g.arc(x,r-1.2,1.25,0,7);g.fill();g.fillStyle='#d8452e';g.beginPath();g.arc(x,r-1.2,0.65,0,7);g.fill()}
  g.fillStyle=c[0];g.fillRect(0,r,w,h-r);g.fillStyle='rgba(255,255,255,.75)';g.fillRect(0,r,w,0.45);g.fillRect(0,h-0.55,w,0.4);const m=r+(h-r)/2;
  g.save();g.beginPath();g.rect(0,r+0.5,w,h-r-1.05);g.clip();for(let x=7;x<w+14;x+=14){for(const [R,f,lw] of[[3.1,'#fff',0.45],[4,c[1],1.2],[4.85,'#fff',0.45],[5.7,c[2],1.2]]){g.strokeStyle=f;g.lineWidth=lw;g.beginPath();g.arc(x,m,R,-0.9,0.9);g.moveTo(x-R*0.62,m+R*0.783);g.arc(x,m,R,2.242,4.042);g.stroke()}
   for(let k=0;k<8;k++){const a=k*0.7854,X=x+Math.cos(a)*1.2,Y=m+Math.sin(a)*1.2;g.fillStyle='#fff';g.beginPath();g.ellipse(X,Y,0.98,0.6,a,0,7);g.fill();g.fillStyle=c[1];g.beginPath();g.ellipse(X,Y,0.7,0.36,a,0,7);g.fill()}g.fillStyle=c[2];g.beginPath();g.arc(x,m,0.62,0,7);g.fill()}g.restore();
  const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'rgba(0,0,0,.5)');l.addColorStop(0.5,'rgba(0,0,0,.06)');l.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=l;g.fillRect(0,0,w,h)})}
// 벽 한 칸: 붉은 기둥 + 띠살 창. st 0 불 꺼짐, 1 켜짐, 2 환함, 3 켜짐 + 고양이 그림자
function gwBay(st){return pic('gy'+st,30,GH.wall,(g,w,h)=>{let l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#b9ab92');l.addColorStop(0.35,'#efe5cf');l.addColorStop(1,'#dccfb4');g.fillStyle=l;g.fillRect(0,0,w,h);
  if(st){l=g.createRadialGradient(w/2,h*0.55,2,w/2,h*0.55,13);l.addColorStop(0,st===2?'rgba(255,190,80,.95)':'rgba(255,180,80,.7)');l.addColorStop(1,'rgba(255,180,80,0)');g.fillStyle=l;g.fillRect(0,0,w,h)}
  const x0=6.4,x1=w-6.4,y0=1.5,y1=h-1.2;g.fillStyle='#4a2414';g.fillRect(x0-1,y0-0.9,x1-x0+2,y1-y0+1.6);
  l=g.createLinearGradient(0,y0,0,y1);if(st===0){l.addColorStop(0,'#8d93a6');l.addColorStop(1,'#b7bac4')}else if(st===2){l.addColorStop(0,'#ffd873');l.addColorStop(1,'#fff6cf')}else{l.addColorStop(0,'#f6ac48');l.addColorStop(1,'#ffdf92')}g.fillStyle=l;g.fillRect(x0,y0,x1-x0,y1-y0);
  if(st===3){g.fillStyle='rgba(70,30,14,.82)';g.beginPath();g.ellipse(18.6,y1-1.5,2.5,2.3,0,0,7);g.fill();g.beginPath();g.arc(16.2,y1-3.9,1.55,0,7);g.fill();g.beginPath();g.moveTo(14.8,y1-4.5);g.lineTo(15,y1-6.6);g.lineTo(16,y1-5.2);g.lineTo(16.9,y1-5.2);g.lineTo(17.6,y1-6.5);g.lineTo(17.6,y1-4.4);g.fill();g.strokeStyle='rgba(70,30,14,.82)';g.lineWidth=0.7;g.beginPath();g.moveTo(20.8,y1-1.2);g.quadraticCurveTo(23,y1-2,22.2,y1-4.4);g.stroke()}
  g.strokeStyle='#6b3a20';g.lineWidth=0.55;g.beginPath();for(let x=x0+2.15;x<x1-0.6;x+=2.15){g.moveTo(x,y0);g.lineTo(x,y1)}for(const y of[y0+1.3,(y0+y1)/2,y1-1.3]){g.moveTo(x0,y);g.lineTo(x1,y)}g.stroke();g.fillStyle='#4a2414';g.fillRect(w/2-0.6,y0,1.2,y1-y0);
  for(const x of[-2.1,w-2.1]){l=g.createLinearGradient(x,0,x+4.2,0);l.addColorStop(0,'#5a1a12');l.addColorStop(0.35,'#c5503a');l.addColorStop(1,'#6d2116');g.fillStyle=l;g.fillRect(x,0,4.2,h)}
  l=g.createLinearGradient(0,0,0,2.6);l.addColorStop(0,'rgba(20,8,4,.55)');l.addColorStop(1,'rgba(20,8,4,0)');g.fillStyle=l;g.fillRect(0,0,w,2.6)})}
function giwa(b,X,Y,w,h,mov){const f=b.f,v=((f/4)|0)%4,gold=!!b.p,dx=DX*S,dh=DH*S,u=h/BH,c=GR[v],D=GD[v],q=(im,sw,x,y,ww,hh)=>cx.drawImage(im,0,0,Math.max(1,Math.min(im.width,im.width*sw/BW)),im.height,x,y,ww,hh);
 // 옆면: 지붕·띠·벽·댓돌 네 줄
 const yR=GH.roof*u,yB=yR+(GH.raft+GH.dan)*u,yW=yB+GH.wall*u,P=(a,z,col)=>{cx.fillStyle=col;cx.beginPath();cx.moveTo(X+w,Y+a);cx.lineTo(X+w+dx,Y+a-dh);cx.lineTo(X+w+dx,Y+z-dh);cx.lineTo(X+w,Y+z);cx.closePath();cx.fill()};
 P(0,yR,c[2]);P(yR,yB,D[0]);P(yB,yW,'#a08e70');P(yW,h,'#6d6a66');
 // 옆면 기둥과 창 하나
 {const s0=(k,y)=>[X+w+dx*k,Y+y-dh*k],Q=(k0,k1,a,z,col)=>{const A=s0(k0,a),B=s0(k1,a),C=s0(k1,z),E=s0(k0,z);cx.fillStyle=col;cx.beginPath();cx.moveTo(A[0],A[1]);cx.lineTo(B[0],B[1]);cx.lineTo(C[0],C[1]);cx.lineTo(E[0],E[1]);cx.closePath();cx.fill()};
  Q(0,0.14,yB,yW,'#7a2a1c');Q(0.86,1,yB,yW,'#5a1a12');Q(0.3,0.72,yB+1.6*u,yW-1.2*u,mov?'#6f7484':gold?'#ffd27a':(f*3)%5<3?'#e39a3e':'#6f7484');
  cx.strokeStyle='rgba(0,0,0,.3)';cx.lineWidth=Math.max(0.6,0.7*S);cx.beginPath();for(const k of[0.25,0.5,0.75]){const a=s0(k,1*u),z=s0(k,yR-1.5*u);cx.moveTo(a[0],a[1]);cx.lineTo(z[0],z[1])}cx.stroke()}
 {const g=ug();cx.save();cx.transform(dx,-dh,0,h,X+w,Y);cx.fillStyle=g.side;cx.fillRect(0,0,1,1);cx.restore()}
 // 윗면: 기왓골이 뒤로 흐르는 지붕
 cx.fillStyle=c[1];cx.beginPath();cx.moveTo(X,Y);cx.lineTo(X+w,Y);cx.lineTo(X+w+dx,Y-dh);cx.lineTo(X+dx,Y-dh);cx.closePath();cx.fill();
 const st=7*S*(w/(b.w*S)||1);cx.lineWidth=Math.max(1,2.4*S);cx.strokeStyle=c[0];cx.globalAlpha=0.75;cx.beginPath();for(let x=2.3*S;x<w;x+=st){cx.moveTo(X+x,Y);cx.lineTo(X+x+dx,Y-dh)}cx.stroke();cx.globalAlpha=1;
 // 뒤쪽 용마루: 하얀 회벽 마루와 그 아래 그늘
 cx.strokeStyle='rgba(8,10,24,.45)';cx.lineWidth=3.4*S;cx.beginPath();cx.moveTo(X+dx-1.6*S,Y-dh+2.2*S);cx.lineTo(X+w+dx-1.6*S,Y-dh+2.2*S);cx.stroke();cx.strokeStyle=c[2];cx.lineWidth=3.6*S;cx.beginPath();cx.moveTo(X+dx,Y-dh);cx.lineTo(X+w+dx,Y-dh);cx.stroke();cx.strokeStyle=gold?'#f6cf6a':'#e8e2d2';cx.lineWidth=1.9*S;cx.beginPath();cx.moveTo(X+dx,Y-dh-0.5*S);cx.lineTo(X+w+dx,Y-dh-0.5*S);cx.stroke();
 if(w>28*S)for(const e of[0,w]){cx.strokeStyle=c[2];cx.lineWidth=2.8*S;cx.beginPath();cx.moveTo(X+e+dx,Y-dh);cx.lineTo(X+e,Y+0.2*S);cx.stroke();cx.strokeStyle=gold?'#f6cf6a':'#ebe5d5';cx.lineWidth=1.5*S;cx.stroke()}
 // 정면
 const sw=Math.min(BW,b.w);
 {const n=Math.max(1,Math.round(b.w/28)),bw=w/n;for(let i=0;i<n;i++){const k=(f*7+i*13+((f*i)%5)*3)%11,z=mov?0:gold?(k===4?3:2):k<6?1:k===7?3:0;cx.drawImage(gwBay(z),X+i*bw,Y+yB,bw+0.4,GH.wall*u+0.5)}}
 q(gwBand(v),sw,X,Y+yR,w,(GH.raft+GH.dan)*u);const R=gwRoof(v,gold),pn=Math.max(1,Math.min(BW/7,Math.round(sw/7))),tip=pn>3,pw=w/pn,rk=R.width/BW;if(tip){cx.fillStyle='#10231f';cx.fillRect(X,Y+GH.roof*u*0.5,w,GH.roof*u*0.5);cx.drawImage(R,7*rk,0,(pn-2)*7*rk,R.height,X+pw,Y,w-pw*2,GH.roof*u)}else cx.drawImage(R,0,0,pn*7*rk,R.height,X,Y,w,GH.roof*u);
 cx.fillStyle='#b9b4aa';cx.fillRect(X,Y+yW,w,h-yW);cx.fillStyle='rgba(255,255,255,.35)';cx.fillRect(X,Y+yW,w,Math.max(1,0.6*u));cx.fillStyle='rgba(0,0,0,.35)';cx.fillRect(X,Y+h-Math.max(1,0.7*u),w,Math.max(1,0.7*u));
 if(tip){const z=pw/7,tw_=TN*z,th=(TU+15)*u;cx.drawImage(gwTip(v,gold,0),X+w-TI*z,Y-TU*u,tw_,th);cx.drawImage(gwTip(v,gold,1),X-TO*z,Y-TU*u,tw_,th)}
 // 움직이는 층에는 처마 끝에 풍경(작은 종)이 흔들림
 if(mov&&w>30*S)for(const sd of[-1,1]){const bx=sd<0?X-7.4*S:X+w+7.4*S,by=Y+3.4*u,a=Math.sin(T*6+sd)*0.35;cx.save();cx.translate(bx,by);cx.rotate(a);cx.strokeStyle='#ffe6a0';cx.lineWidth=Math.max(0.8,0.7*S);cx.beginPath();cx.moveTo(0,0);cx.lineTo(0,3.4*S);cx.stroke();cx.fillStyle='#f2b632';cx.beginPath();cx.moveTo(-1.5*S,7*S);cx.quadraticCurveTo(-1.6*S,3.2*S,0,3*S);cx.quadraticCurveTo(1.6*S,3.2*S,1.5*S,7*S);cx.closePath();cx.fill();cx.fillStyle='#7a4a08';cx.fillRect(-1.7*S,6.7*S,3.4*S,0.8*S);cx.restore()}}
// ── 케이크·벽돌 성·얼음 궁전·꿀벌집·무지개 크리스털(2026-12-28 다시 그림). 층 정면 = 그림 한 장(OV 만큼 아래층 위로 늘어짐), 퍼펙트로 놓은 층은 특별한 그림
const OV=8,rs=n=>{let a=n*7919+13;return()=>{a=Math.imul(a^a>>>15,1|a);a=a+Math.imul(a^a>>>7,61|a)^a;return((a^a>>>14)>>>0)/4294967296}};
const lg=(g,x0,y0,x1,y1,...c)=>{const l=g.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>l.addColorStop(i/(c.length-1),v));return l};
const oval=(g,x,y,a,b,f,ro)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,ro||0,0,7);g.fill()};
const spark4=(g,x,y,r,f)=>{g.fillStyle=f||'#fff';g.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4,q=k%2?r*0.16:r;g.lineTo(x+Math.sin(a)*q,y-Math.cos(a)*q)}g.closePath();g.fill()};
const CAKE=[{ic:['#ffd3e4','#ff9cc0','#f0709f'],sp:['#ffeec2','#f3cf8e','#d9a45c'],cr:'#fffaf2',fr:'berry'},{ic:['#8a4a2c','#5b2b16','#3a180a'],sp:['#8c5330','#6d3b1f','#4a2410'],cr:'#ffe7c9',fr:'choc'},{ic:['#fffdf6','#f7ecd8','#dfcba8'],sp:['#d8e8a6','#a9c76a','#7d9c43'],cr:'#fdf3df',fr:'bean'},{ic:['#c9b6ff','#9a7df0','#7252cf'],sp:['#fff0cf','#f0d49a','#d2a563'],cr:'#fbf4ff',fr:'blue'}];
const berry=(g,x,y,r)=>{g.fillStyle='#8e1026';g.beginPath();g.moveTo(x,y+r*1.12);g.bezierCurveTo(x-r*1.25,y+r*0.2,x-r*0.95,y-r*0.85,x,y-r*0.72);g.bezierCurveTo(x+r*0.95,y-r*0.85,x+r*1.25,y+r*0.2,x,y+r*1.12);g.fill();g.fillStyle='#ff3f58';g.beginPath();g.moveTo(x,y+r*0.92);g.bezierCurveTo(x-r*1.02,y+r*0.15,x-r*0.78,y-r*0.7,x,y-r*0.58);g.bezierCurveTo(x+r*0.78,y-r*0.7,x+r*1.02,y+r*0.15,x,y+r*0.92);g.fill();for(const [a,b] of [[-0.35,-0.1],[0.32,-0.12],[0,0.22],[-0.2,0.5],[0.22,0.48]])oval(g,x+a*r,y+b*r,r*0.075,r*0.11,'#ffe49a');oval(g,x-r*0.32,y-r*0.36,r*0.2,r*0.1,'rgba(255,255,255,.75)',-0.5);g.fillStyle='#3fb25a';g.beginPath();for(let k=0;k<5;k++){const a=-Math.PI+k*Math.PI/4;g.moveTo(x,y-r*0.56);g.quadraticCurveTo(x+Math.cos(a-0.35)*r*0.5,y-r*0.7+Math.sin(a)*r*0.34,x+Math.cos(a)*r*0.75,y-r*0.6+Math.sin(a)*r*0.4);g.quadraticCurveTo(x+Math.cos(a+0.35)*r*0.4,y-r*0.6+Math.sin(a)*r*0.2,x,y-r*0.56)}g.fill()};
const bee=(g,x,y,r,f)=>{g.save();g.translate(x,y);g.scale(f,1);oval(g,-r*0.15,-r*0.85,r*0.5,r*0.75,'rgba(255,255,255,.85)',-0.5);oval(g,r*0.35,-r*0.85,r*0.42,r*0.66,'rgba(225,244,255,.85)',0.35);oval(g,0,0,r*1.12,r*0.82,'#4a2a08');oval(g,0,0,r,r*0.7,'#ffd23f');g.save();g.beginPath();g.ellipse(0,0,r,r*0.7,0,0,7);g.clip();g.fillStyle='#4a2a08';g.fillRect(-r*0.5,-r,r*0.3,r*2);g.fillRect(0,-r,r*0.28,r*2);g.restore();oval(g,r*0.66,-r*0.12,r*0.11,r*0.15,'#2a1404');g.restore()};
const SKN={
 cake:{n:4,P:17.5,top:v=>CAKE[v].ic[0],side:v=>CAKE[v].sp[2],
  paint(g,v,p){const C=CAKE[v],R=rs(v+3);// 시트 두 겹
   g.fillStyle=lg(g,0,0,0,BH,C.sp[0],C.sp[1],C.sp[2]);g.fillRect(0,0,BW,BH);for(let i=0;i<150;i++)oval(g,R()*BW,4+R()*28,0.4+R()*0.9,0.3+R()*0.6,R()<0.5?'rgba(80,36,10,.22)':'rgba(255,255,255,.3)');
   // 가운데 크림과 과일
   g.fillStyle='rgba(70,28,8,.2)';g.fillRect(0,22.6,BW,1.4);g.fillStyle=C.cr;g.beginPath();g.moveTo(0,16.2);for(let x=0;x<=BW;x+=7)g.quadraticCurveTo(x+3.5,15.2,x+7,16.2);g.lineTo(BW,23);for(let x=BW;x>=0;x-=7)g.quadraticCurveTo(x-3.5,24,x-7,23);g.closePath();g.fill();
   for(let x=8.75;x<BW;x+=17.5){const y=19.6;if(C.fr==='berry'||p&&C.fr!=='blue'){oval(g,x,y,4.6,3.5,'#c21d3c');oval(g,x,y,3.9,2.9,'#ff5c72');oval(g,x,y,2.1,1.5,'#ffd5d6');g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=0.4;g.beginPath();for(let k=0;k<6;k++){g.moveTo(x,y);g.lineTo(x+Math.cos(k*1.05)*3.6,y+Math.sin(k*1.05)*2.6)}g.stroke()}else if(C.fr==='choc'){g.fillStyle='#3a180a';g.fillRect(x-4,y-1.8,8,3.6);g.fillStyle='#7a4324';g.fillRect(x-3.4,y-1.3,6.8,1.1)}else if(C.fr==='bean'){oval(g,x-3,y,2.7,2,'#6d2530');oval(g,x+2.6,y+0.4,2.7,2,'#8a3340');oval(g,x-3.6,y-0.7,0.9,0.5,'rgba(255,255,255,.5)')}else{oval(g,x-3.4,y,3,2.8,'#3e3aa8');oval(g,x+3,y+0.3,3,2.8,'#5650cc');oval(g,x-4.2,y-1,0.9,0.6,'rgba(255,255,255,.65)');oval(g,x+2.2,y-0.8,0.9,0.6,'rgba(255,255,255,.65)')}}
   // 위에서 흘러내리는 아이싱
   const D=[];for(let x=0;x<BW+8;x+=9.5)D.push([x+4.7,7.5+R()*6.5]);const drip=(dy)=>{g.beginPath();g.moveTo(-2,-1);g.lineTo(BW+2,-1);g.lineTo(BW+2,5+dy);for(let i=D.length-1;i>=0;i--){const [x,y]=D[i];g.lineTo(x+4.1,5+dy);g.bezierCurveTo(x+3.4,y*0.8+dy,x+3,y+dy,x,y+dy);g.bezierCurveTo(x-3,y+dy,x-3.4,y*0.8+dy,x-4.1,5+dy)}g.lineTo(-2,5+dy);g.closePath()};
   g.fillStyle='rgba(60,20,20,.28)';drip(1.3);g.fill();g.fillStyle=lg(g,0,0,0,14,C.ic[0],C.ic[1],C.ic[2]);drip(0);g.fill();g.fillStyle='rgba(255,255,255,.62)';g.fillRect(0,0.8,BW,1.1);for(const [x,y] of D)oval(g,x-1.4,y-2.2,0.7,1.5,'rgba(255,255,255,.6)');
   for(let i=0;i<30;i++){g.save();g.translate(R()*BW,1.8+R()*3.4);g.rotate(R()*3.1);g.fillStyle=['#ff5fa2','#ffd23f','#5fd3ff','#ffffff','#7ee07a'][i%5];g.fillRect(-1.2,-0.4,2.4,0.8);g.restore()}
   // 아래 짠 크림
   for(let x=3.4;x<BW+4;x+=6.8){oval(g,x,31.6,3.9,2.9,'rgba(90,40,40,.25)');oval(g,x,31,3.7,2.8,C.cr);oval(g,x-0.9,30,1.5,0.9,'#ffffff');g.strokeStyle='rgba(160,110,90,.35)';g.lineWidth=0.5;g.beginPath();g.arc(x,31.2,2.2,0.3,2.6);g.stroke()}},
  extra(b,X,Y,w,h,mov){// 위에 얹은 딸기와 크림(퍼펙트·움직이는 층)
   if(!(b.p||mov))return;const im=pic('ckt'+(b.f%4===3?1:0),22,17,g=>{for(const [x,y,r] of [[6,12.6,4.4],[11,11,5],[16,12.6,4.4]]){oval(g,x,y+0.7,r,r*0.75,'rgba(120,70,60,.3)');oval(g,x,y,r,r*0.78,'#fffaf2');oval(g,x-r*0.3,y-r*0.3,r*0.4,r*0.22,'#ffffff')}berry(g,11,6.8,4.7)});for(let x=X+5*S;x<X+w-20*S;x+=31*S)cx.drawImage(im,x,Y-15*S,22*S,17*S)}},
 brick:{n:4,P:35,top:()=>'#d98a68',side:()=>'#6d2c1b',
  paint(g,v,p){const R=rs(v+11),C=[['#c8674b','#b4523a','#d07a5c'],['#b9573e','#a5452e','#c86b50'],['#c96f52','#ad4e37','#dc8a6a'],['#a94b34','#bb5c43','#96402b']][v];g.fillStyle='#4a2016';g.fillRect(0,0,BW,BH);
   for(let r=0;r<4;r++){const y=r*8.5;let x=-(r%2)*8-R()*4;while(x<BW){const w=13+R()*5;const c=C[(R()*3)|0];g.fillStyle=lg(g,0,y,0,y+8,c,'#8a3a26');g.fillRect(x+0.6,y+0.6,w-1.2,7.3);g.fillStyle='rgba(255,226,190,.42)';g.fillRect(x+0.6,y+0.6,w-1.2,0.9);g.fillRect(x+0.6,y+0.6,0.8,7.3);g.fillStyle='rgba(40,10,4,.34)';g.fillRect(x+0.6,y+7,w-1.2,0.9);if(R()<0.3)oval(g,x+3+R()*8,y+3+R()*2,1.2,0.6,'rgba(60,16,8,.35)');x+=w}}
   // 돌 띠
   g.fillStyle=lg(g,0,0,0,4,'#efe2cd','#b09a80');g.fillRect(0,0,BW,3.6);g.fillStyle='rgba(60,30,16,.5)';g.fillRect(0,3.6,BW,0.9);for(let x=11;x<BW;x+=19)g.fillRect(x,0,0.7,3.6);
   // 아치 창
   for(let k=0,x=p?11.4:17.5;x<BW;x+=35,k++){const lit=p||(k*3+v)%4<2,y0=9;g.fillStyle='#d9c6a8';g.beginPath();g.moveTo(x-7.4,31);g.lineTo(x-7.4,y0+7);g.arc(x,y0+7,7.4,Math.PI,0);g.lineTo(x+7.4,31);g.closePath();g.fill();g.strokeStyle='rgba(70,36,20,.55)';g.lineWidth=0.6;g.beginPath();for(let q=1;q<6;q++){const a=Math.PI+q*Math.PI/6;g.moveTo(x+Math.cos(a)*5.4,y0+7+Math.sin(a)*5.4);g.lineTo(x+Math.cos(a)*7.4,y0+7+Math.sin(a)*7.4)}g.stroke();
    g.beginPath();g.moveTo(x-5.4,31);g.lineTo(x-5.4,y0+7);g.arc(x,y0+7,5.4,Math.PI,0);g.lineTo(x+5.4,31);g.closePath();g.fillStyle=lit?lg(g,0,y0,0,31,'#ffb347','#ffe28a','#fff6cf'):lg(g,0,y0,0,31,'#1a2140','#3a4a78');g.fill();g.save();g.clip();if(lit&&(k+v)%3===1){g.fillStyle='rgba(90,40,14,.8)';oval(g,x,25,2.4,2.4,'rgba(90,40,14,.8)');g.fillRect(x-3.4,27,6.8,5)}g.restore();g.strokeStyle='#4a2a18';g.lineWidth=0.9;g.stroke();g.beginPath();g.moveTo(x,y0+1.8);g.lineTo(x,31);g.moveTo(x-5.4,20);g.lineTo(x+5.4,20);g.stroke();g.fillStyle='#e9dac0';g.fillRect(x-8.4,30.4,16.8,2);
    // 퍼펙트: 창 옆에 왕관 깃발
    if(p){const X=x+17;g.fillStyle='#7e1022';g.fillRect(X-5.4,5,10.8,1.4);g.fillStyle=lg(g,X-5,0,X+5,0,'#b01530','#ff4660','#b01530');g.beginPath();g.moveTo(X-4.8,6);g.lineTo(X+4.8,6);g.lineTo(X+4.8,25);g.lineTo(X,21.4);g.lineTo(X-4.8,25);g.closePath();g.fill();g.strokeStyle='#ffd23f';g.lineWidth=0.7;g.stroke();g.fillStyle='#ffd23f';g.beginPath();g.moveTo(X-3,15.6);g.lineTo(X-3.2,11);g.lineTo(X-1.4,13);g.lineTo(X,10);g.lineTo(X+1.4,13);g.lineTo(X+3.2,11);g.lineTo(X+3,15.6);g.closePath();g.fill()}}
   // 담쟁이
   if(v%2===1){for(let i=0;i<46;i++){const x=(v===1?150:4)+R()*52,y=2+Math.pow(R(),1.6)*(24-Math.abs(x-(v===1?176:30))*0.5);if(y<1)continue;oval(g,x,y,2,1.35,['#2f7d3a','#4aa84e','#77c95f'][i%3],R()*3)}}
   g.fillStyle=lg(g,0,0,0,BH,'rgba(255,220,180,.08)','rgba(0,0,0,0)','rgba(30,6,0,.3)');g.fillRect(0,0,BW,BH)},
  extra(b,X,Y,w,h,mov){if(!mov)return;const dx=DX*S,dh=DH*S,cw=11*S,ch=8.5*S;for(const back of [1,0])for(let x=X;x<X+w-cw*0.6;x+=cw*1.75){const c=Math.min(cw,X+w-x),x0=x+(back?dx:0),y0=Y-(back?dh:0);cx.fillStyle='#6d2c1b';cx.beginPath();cx.moveTo(x0+c,y0-ch);cx.lineTo(x0+c+dx*0.22,y0-ch-dh*0.22);cx.lineTo(x0+c+dx*0.22,y0-dh*0.22);cx.lineTo(x0+c,y0);cx.fill();cx.fillStyle=back?'#a04832':'#bd5c43';cx.fillRect(x0,y0-ch,c,ch+0.5);cx.fillStyle='#efe2cd';cx.beginPath();cx.moveTo(x0,y0-ch);cx.lineTo(x0+c,y0-ch);cx.lineTo(x0+c+dx*0.22,y0-ch-dh*0.22);cx.lineTo(x0+dx*0.22,y0-ch-dh*0.22);cx.fill();cx.fillStyle='rgba(74,32,22,.7)';cx.fillRect(x0,y0-ch*0.5,c,Math.max(0.7,0.8*S));cx.fillRect(x0+c*0.5,y0-ch,Math.max(0.7,0.8*S),ch*0.5)}}},
 ice:{n:4,P:30,sh:'rgba(16,44,84,.34)',top:()=>'#ffffff',side:v=>['#4a9fd0','#4596cc','#549fd8','#3f92c4'][v],
  paint(g,v,p){const R=rs(v+23);g.fillStyle=lg(g,0,0,BW*0.3,BH,'#dff8ff','#a6e2f8','#6cc0ea','#4aa5dc');g.fillRect(0,0,BW,BH);// 안에서 꺾이는 빛 면
   for(let i=0;i<15;i++){const x=R()*BW,w=8+R()*24;g.fillStyle=i%3?`rgba(255,255,255,${0.1+R()*0.24})`:`rgba(30,110,190,${0.08+R()*0.14})`;g.beginPath();g.moveTo(x,0);g.lineTo(x+w,0);g.lineTo(x+w-13-R()*8,BH);g.lineTo(x-15,BH);g.closePath();g.fill()}
   // 얼음을 깎아 만든 아치 창
   for(let k=0,x=15;x<BW;x+=30,k++){const y0=8.4,A=q=>{g.beginPath();g.moveTo(x-q,31.6);g.lineTo(x-q,y0+8);g.quadraticCurveTo(x-q,y0+2.4,x,y0-1.6*(q/6));g.quadraticCurveTo(x+q,y0+2.4,x+q,y0+8);g.lineTo(x+q,31.6);g.closePath()};A(7.6);g.fillStyle='rgba(255,255,255,.88)';g.fill();A(5.9);g.fillStyle=p?lg(g,0,y0,0,32,'#ff9bea','#a48bff','#7df3ff'):lg(g,0,y0,0,32,'#0f3f7d','#2472b8','#6cc6ee');g.fill();g.save();g.clip();g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.moveTo(x-5,32);g.lineTo(x+3,y0);g.lineTo(x+6,y0);g.lineTo(x-1,32);g.fill();if((k+v)%3===0){g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=0.75;g.beginPath();for(let a=0;a<6;a++){const c=Math.cos(a*1.047),n=Math.sin(a*1.047);g.moveTo(x,21);g.lineTo(x+c*4.2,21+n*4.2);g.moveTo(x+c*2.6-n*1.1,21+n*2.6+c*1.1);g.lineTo(x+c*3.2,21+n*3.2);g.lineTo(x+c*2.6+n*1.1,21+n*2.6-c*1.1)}g.stroke()}g.restore();A(5.9);g.strokeStyle='rgba(20,90,160,.55)';g.lineWidth=0.7;g.stroke()}
   // 금과 공기 방울
   g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=0.5;for(let i=0;i<5;i++){let x=R()*BW,y=8+R()*20;g.beginPath();g.moveTo(x,y);for(let k=0;k<4;k++){x+=3+R()*5;y+=(R()-0.5)*7;g.lineTo(x,y)}g.stroke()}for(let i=0;i<22;i++)oval(g,R()*BW,8+R()*24,0.4+R()*0.7,0.4+R()*0.7,'rgba(255,255,255,.75)');
   // 위에 쌓인 눈
   const sn=dy=>{g.beginPath();g.moveTo(-1,-1);g.lineTo(BW+1,-1);g.lineTo(BW+1,3+dy);for(let x=BW;x>-10;x-=11)g.quadraticCurveTo(x-5.5,7.6+dy+((x*7)%3),x-11,3+dy);g.closePath()};g.fillStyle='rgba(40,110,180,.35)';sn(1.4);g.fill();g.fillStyle=lg(g,0,0,0,8,'#ffffff','#e3f4ff');sn(0);g.fill();
   // 고드름
   for(let x=2;x<BW;x+=5+R()*4){const L=2.6+R()*(OV-2.4);g.fillStyle=lg(g,x-2,0,x+2,0,'#e9fbff','#8fd6f4');g.beginPath();g.moveTo(x-1.9,BH-1);g.lineTo(x+1.9,BH-1);g.lineTo(x+0.2,BH+L);g.closePath();g.fill()}
   g.fillStyle='rgba(255,255,255,.75)';g.fillRect(0,BH-1.6,BW,1.1);if(p)for(let i=0;i<7;i++)spark4(g,14+i*31+R()*8,8+R()*20,2.6+R()*1.6)}},
 honey:{n:3,P:0,top:()=>'#ffe58a',side:()=>'#a96a08',
  paint(g,v,p){const R=rs(v+31);g.fillStyle=lg(g,0,0,0,BH,'#ffd75c','#f2a81e','#c97a08');g.fillRect(0,0,BW,BH);const r=6.41,hx6=(x,y,q)=>{g.beginPath();for(let k=0;k<6;k++)g.lineTo(x+Math.cos(k*1.0472+0.5236)*q,y+Math.sin(k*1.0472+0.5236)*q);g.closePath()};
   for(let row=0;row<4;row++)for(let x=(row%2)*r*0.9-2+v*2.2;x<BW+r;x+=r*1.82){const y=4.6+row*r*1.55,k=R();hx6(x,y,r*0.98);g.fillStyle='#ffe693';g.fill();hx6(x+0.25,y+0.35,r*0.84);g.fillStyle='#a45c06';g.fill();hx6(x,y+0.5,r*0.74);if(k<0.56){g.fillStyle=lg(g,x,y-r,x,y+r,'#8a4703','#d98407','#ffc02e');g.fill();oval(g,x-1.6,y-0.9,1.5,0.8,'rgba(255,255,255,.7)',-0.5)}else if(k<0.8){g.fillStyle=lg(g,x,y-r,x,y+r,'#ffedb0','#f3c65a');g.fill();oval(g,x-1.2,y-1,1.9,1,'rgba(255,255,255,.6)',-0.4)}else{g.fillStyle=lg(g,x,y-r,x,y+r,'#5a2c02','#9a5606');g.fill()}}
   // 위에서 넘쳐흐르는 꿀
   const D=[];for(let x=0;x<BW+10;x+=12.5)D.push([x+6,5+R()*(p?13:9)]);const hd=dy=>{g.beginPath();g.moveTo(-2,-1);g.lineTo(BW+2,-1);g.lineTo(BW+2,2.6+dy);for(let i=D.length-1;i>=0;i--){const [x,y]=D[i];g.lineTo(x+5.4,2.6+dy);g.bezierCurveTo(x+3,3.4+dy,x+2.4,y+dy,x,y+dy);g.bezierCurveTo(x-2.4,y+dy,x-3,3.4+dy,x-5.4,2.6+dy)}g.lineTo(-2,2.6+dy);g.closePath()};g.fillStyle='rgba(90,44,0,.4)';hd(1.2);g.fill();g.fillStyle=lg(g,0,0,0,16,'#fff0a0','#ffc42e','#ef9708');hd(0);g.fill();g.fillStyle='rgba(255,255,255,.75)';g.fillRect(0,0.7,BW,0.9);for(const [x,y] of D)oval(g,x-0.8,y-2.3,0.6,1.4,'rgba(255,255,255,.85)');
   // 아래로 맺힌 방울
   for(let x=9;x<BW;x+=23+R()*8){const L=2+R()*(OV-3);g.fillStyle='#e89a0c';g.beginPath();g.moveTo(x-3,BH-1.2);g.quadraticCurveTo(x-1,BH,x-1.5,BH+L-1.5);g.arc(x,BH+L-1.6,1.55,Math.PI,0,true);g.quadraticCurveTo(x+1,BH,x+3,BH-1.2);g.closePath();g.fill();oval(g,x-0.5,BH+L-2,0.4,0.6,'rgba(255,255,255,.8)')}
   g.fillStyle=lg(g,0,BH-7,0,BH,'rgba(96,46,0,0)','rgba(96,46,0,.62)');g.fillRect(0,BH-7,BW,7);g.fillStyle='rgba(255,236,150,.9)';g.fillRect(0,BH-1.1,BW,1.1)},
  extra(b,X,Y,w,h,mov){const im=pic('bee',18,16,g=>bee(g,9,9,5.4,1));// 퍼펙트로 놓은 층엔 꿀벌이 앉아 있다
   if(b.p&&!mov)for(let i=0,n=Math.max(1,Math.round(b.w/52));i<n;i++){const z=0.8,x=X+w*(i+0.5)/n+(((b.f*37+i*53)%17)-8)*S,y=Y+(13+((b.f*23+i*31)%9))*S;cx.save();cx.translate(x,y);if((b.f+i)%2)cx.scale(-1,1);cx.drawImage(im,-9*S*z,-9*S*z,18*S*z,16*S*z);cx.restore()}
   if(!mov)return;for(let i=0;i<3;i++){const a=T*(2+i*0.5)+i*2.1,x=X+w/2+Math.cos(a)*(w*0.5+10*S),y=Y+h*0.2+Math.sin(a*2.3)*13*S-6*S,f=Math.sin(a)>0?-1:1;cx.save();cx.translate(x,y);cx.scale(f,1);cx.drawImage(im,-9*S,-8*S,18*S,16*S);cx.restore()}}}};
// 그림 한 장을 폭만큼 잘라 붙인다. 무늬 한 칸(P) 단위로 잘라 살짝 늘리므로 창·과일이 반쪽으로 잘리지 않는다
function strip(im,sw,X,Y,w,hh,P){const k=im.width/BW;let q=Math.min(BW,sw);if(P&&q>P*0.6)q=Math.min(BW,Math.max(1,Math.round(q/P))*P);cx.drawImage(im,0,0,q*k,im.height,X,Y,w,hh)}
// 무지개 크리스털(전설): 층마다 색이 14도씩 도는 깎은 보석. 회색 깎은 면 그림을 색 위에 얹어 어느 색이든 보석으로
function cryFace(v,p){return pic('cf'+v+(p?'p':''),BW,BH,g=>{const R=rs(v+41),y0=6.4,y1=27.6,P=[],Q=[];for(let x=0;x<=BW+1;){P.push(x);x+=13+R()*10}P[P.length-1]=BW;for(let x=0;x<=BW+1;){Q.push(x);x+=12+R()*11}Q[Q.length-1]=BW;
  const tri=(a,b,c,k)=>{g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.closePath();g.fillStyle=k>0?`rgba(255,255,255,${k})`:`rgba(20,0,60,${-k})`;g.fill();g.strokeStyle='rgba(255,255,255,.34)';g.lineWidth=0.45;g.stroke()};
  let i=0,j=0;while(i<P.length-1||j<Q.length-1){const n=R(),k=n<0.34?0.12+n:n<0.72?0.05:-(n-0.6)*0.85;if(j>=Q.length-1||(i<P.length-1&&P[i+1]<Q[j+1])){tri([P[i],y0],[P[i+1],y0],[Q[j],y1],k);i++}else{tri([Q[j],y1],[Q[j+1],y1],[P[i],y0],k);j++}}
  // 위아래 비스듬히 깎인 테
  for(let q=0;q<P.length-1;q++){g.fillStyle=`rgba(255,255,255,${0.42+((q*7)%4)*0.13})`;g.beginPath();g.moveTo(P[q],0);g.lineTo(P[q+1],0);g.lineTo(P[q+1],y0);g.lineTo(P[q],y0);g.closePath();g.fill()}for(let q=0;q<Q.length-1;q++){g.fillStyle=`rgba(20,0,60,${0.16+((q*5)%4)*0.08})`;g.beginPath();g.moveTo(Q[q],y1);g.lineTo(Q[q+1],y1);g.lineTo(Q[q+1],BH);g.lineTo(Q[q],BH);g.closePath();g.fill()}
  g.fillStyle='rgba(255,255,255,.95)';g.fillRect(0,0,BW,0.9);g.fillRect(0,y0-0.3,BW,0.55);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(0,y1-0.2,BW,0.5);
  // 속에서 번지는 빛
  g.globalCompositeOperation='lighter';for(let q=0;q<4;q++){const x=(q+0.3+R()*0.5)*BW/4,l=g.createRadialGradient(x,19,0,x,19,24);l.addColorStop(0,'rgba(255,255,255,.4)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(x-24,0,48,BH)}g.globalCompositeOperation='source-over';
  if(p){g.fillStyle='rgba(255,244,190,.95)';g.fillRect(0,0,BW,1.6);g.fillRect(0,BH-1.4,BW,1.4);for(let q=0;q<5;q++){const x=21+q*42,y=17,a=12,b=8.4,D=(f,...v)=>{g.fillStyle=f;g.beginPath();for(const t of v)g.lineTo(x+t[0],y+t[1]);g.closePath();g.fill()};D('rgba(255,255,255,.35)',[-a-1.6,0],[0,-b-1.4],[a+1.6,0],[0,b+1.4]);D('rgba(255,255,255,.95)',[-a,0],[0,-b],[-a*0.42,-b*0.1]);D('rgba(255,250,214,.95)',[0,-b],[a,0],[a*0.42,-b*0.1]);D('rgba(255,255,255,.72)',[0,-b],[a*0.42,-b*0.1],[0,b*0.36],[-a*0.42,-b*0.1]);D('rgba(255,214,120,.8)',[-a,0],[-a*0.42,-b*0.1],[0,b*0.36],[0,b]);D('rgba(232,120,160,.55)',[a,0],[a*0.42,-b*0.1],[0,b*0.36],[0,b]);g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=0.6;g.beginPath();g.moveTo(x-a,y);g.lineTo(x,y-b);g.lineTo(x+a,y);g.lineTo(x,y+b);g.closePath();g.stroke();spark4(g,x-a*0.36,y-b*0.36,3.4,'#ffffff')}}
  g.fillStyle='rgba(255,255,255,.55)';g.fillRect(0,0,1.3,BH)})}
const CRG={};function cryHue(f){const h=((f*14+186)%360+360)%360;return CRG[h]||(CRG[h]=(()=>{const g=cx.createLinearGradient(0,0,1,0.5);g.addColorStop(0,`hsl(${h},92%,66%)`);g.addColorStop(0.5,`hsl(${h+22},90%,62%)`);g.addColorStop(1,`hsl(${h+48},92%,58%)`);return{h,g}})())}
function crystal(b,X,Y,w,h,mov){const C=cryHue(b.f),H1=C.h,dx=DX*S,dh=DH*S;
 // 옆면 두 조각, 윗면 네 조각으로 깎기
 const poly=(f,...p)=>{cx.fillStyle=f;cx.beginPath();for(const q of p)cx.lineTo(q[0],q[1]);cx.closePath();cx.fill()};
 poly(`hsl(${H1+56},78%,40%)`,[X+w,Y],[X+w+dx,Y-dh],[X+w+dx,Y+h-dh],[X+w,Y+h]);poly(`hsl(${H1+66},86%,56%)`,[X+w,Y],[X+w+dx,Y-dh],[X+w+dx*0.5,Y+h*0.42-dh*0.5]);poly(`hsl(${H1+60},74%,32%)`,[X+w,Y+h],[X+w+dx,Y+h-dh],[X+w+dx*0.5,Y+h*0.42-dh*0.5]);
 poly(`hsl(${H1},96%,84%)`,[X,Y],[X+w,Y],[X+w+dx,Y-dh],[X+dx,Y-dh]);const m=Y-dh*0.5;poly(`hsl(${H1+20},96%,92%)`,[X+dx*0.5+w*0.1,m],[X+w*0.4,Y],[X+w*0.62,Y],[X+dx+w*0.52,Y-dh],[X+dx+w*0.3,Y-dh]);poly(`hsl(${H1+40},88%,76%)`,[X+w,Y],[X+w+dx,Y-dh],[X+dx+w*0.8,Y-dh],[X+w*0.78+dx*0.4,m]);
 cx.save();cx.transform(w,0,0,h,X,Y);cx.fillStyle=C.g;cx.fillRect(0,0,1,1);cx.restore();strip(cryFace(b.f%5,b.p),Math.min(BW,b.w),X,Y,w,h,b.p?42:0);
 const ew=Math.min(w*0.4,9*S);cx.drawImage(pic('cre',9,4,g=>{g.fillStyle=lg(g,0,0,9,0,'rgba(20,0,60,0)','rgba(20,0,60,.34)');g.fillRect(0,0,9,4)}),X+w-ew,Y,ew,h);
 cx.strokeStyle='rgba(255,255,255,.9)';cx.lineWidth=Math.max(1,1.1*S);cx.beginPath();cx.moveTo(X,Y);cx.lineTo(X+w,Y);cx.lineTo(X+w+dx,Y-dh);cx.stroke();
 // 탑을 훑고 올라가는 빛줄기(3초에 한 번)
 const q=((T/3-b.f*0.035)%1+1)%1,x=X-h+q*(w+h*2.4)*2.2,L=h*0.62;if(x>X&&x+L<X+w){cx.fillStyle='rgba(255,255,255,.42)';cx.beginPath();cx.moveTo(x,Y+h);cx.lineTo(x+h*0.4,Y);cx.lineTo(Math.min(X+w,x+h*0.4+L*0.6),Y);cx.lineTo(x+L*0.6,Y+h);cx.closePath();cx.fill()}
 const st=pic('st4',20,20,g=>{const l=g.createRadialGradient(10,10,0,10,10,9);l.addColorStop(0,'rgba(255,255,255,.75)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(0,0,20,20);spark4(g,10,10,9.6)});for(let k=0;k<(mov?4:2);k++){const tw=Math.sin(T*(3+k*0.4)+b.f*1.7+k*2.3);if(tw<0.15)continue;const r=(4+9*tw)*S,px=X+((b.f*41+k*61)%97)/97*w,py=Y+((b.f*23+k*37)%89)/89*h;cx.drawImage(st,px-r,py-r,r*2,r*2)}}
// 크리스털 탑 뒤로 번지는 무지개 빛
function cryAura(){if(DES!=='crystal'||!stack)return;cx.globalCompositeOperation='lighter';const a=Math.max(0,Math.floor(camY/BH)-1);for(let i=a-a%5;i<stack.length;i+=5){const b=stack[Math.min(i,stack.length-1)],Y=sy((i+0.5)*BH);if(Y<-120*S||Y>H+120*S)continue;const h=Math.round(cryHue(i).h/24)*24%360,im=pic('cg'+h,64,64,g=>{const l=g.createRadialGradient(32,32,2,32,32,32);l.addColorStop(0,`hsla(${h+20},100%,62%,.55)`);l.addColorStop(0.5,`hsla(${h+20},100%,55%,.2)`);l.addColorStop(1,`hsla(${h+20},100%,50%,0)`);g.fillStyle=l;g.fillRect(0,0,64,64)}),w=Math.round((b.w*S+150*S)/24)*24,z=230*S;putF(im,'cg'+h,sx(b.x)-w/2+DX*S/2,Y-z/2,w,z)}cx.globalCompositeOperation='source-over'}
function skn(K,b,X,Y,w,h,mov){const v=b.f%K.n,c=K.side(v);faces(X,Y,w,h,K.top(v),c);const im=pic(DES+v+(b.p?'p':''),BW,BH+OV,g=>K.paint(g,v,b.p)),k=im.width/BW;strip(im,Math.min(BW,b.w),X,Y,w,h*(BH+OV)/BH,K.P);cx.save();cx.transform(DX*S,-DH*S,0,h,X+w,Y);cx.drawImage(im,BW*0.5*k,0,DX*1.5*k,BH*k,0,0,1,1);cx.fillStyle=K.sh||'rgba(30,8,20,.38)';cx.fillRect(0,0,1,1);cx.restore();
 cx.fillStyle='rgba(0,0,0,.22)';cx.fillRect(X+w-Math.max(1,1.2*S),Y,Math.max(1,1.2*S),h);if(K.extra)K.extra(b,X,Y,w,h,mov)}
function block(b,X,Y,w,h,mov){if(DES==='giwa'){giwa(b,X,Y,w,h,mov);return}if(DES==='crystal'){crystal(b,X,Y,w,h,mov);return}const K=SKN[DES];if(K){if(K.draw)K.draw(b,X,Y,w,h,mov);else skn(K,b,X,Y,w,h,mov);return}body(b,X,Y,w,h);front(X,Y,w,h)}
// 꾸미기 하나에 파일 하나(static/js/skin/tower-*.js, 고른 사람만 받음: build.py 의 Bonus.part): 파일이 window.NRS 에 적어 둔 함수에 그리기 도구(TWA)를 건네고, 돌려받은 블록은 SKN, 하늘은 TH_HUE·SKY·PLN·SCN 에 끼운다. 겉모습만이고 폭·속도·점수는 건드릴 수 없다. 쓰는 법은 docs/SHOP_CALENDAR.md
const TWA={BW,BH,DX,DH,OV,rr,faces,front,strip,skn,pic,wide,putP,pxr,putF,rs,lg,oval,spark4,hx,mix,toA:(c,a)=>toA(c,a),strata,hill,wav,each,cherry,fir,glowAt,disc,sink,cloudPic,PETALS,UG:()=>ug(),get cx(){return cx},get W(){return W},get H(){return H},get S(){return S},get S0(){return S0},get T(){return T},get camY(){return camY},get phase(){return phase},get dpr(){return dpr}};
function part(k,id){if(id==='base'||(k==='d'?SKN[id]||id==='giwa'||id==='crystal':SKY[id]))return;const n='tower-'+k+'-'+id,F=window.NRS&&window.NRS[n];if(!F)return;const q=F(TWA);if(k==='d')SKN[id]=q;else{TH_HUE[id]=q.hue;SKY[id]=q.air;PLN[id]=q.pln;SCN[id]=q.scn}}
function body(b,X,Y,w,h){const f=b.f,q=pal(f);faces(X,Y,w,h,q.t,q.s);
 // 기본: 네온 유리 빌딩(내 네온 색)
 const p=pal(f);cx.fillStyle=p.f;cx.fillRect(X,Y,w,h)}
const toA=(c,a)=>c[0]==='#'?`rgba(${hx(c).join(',')},${a})`:c.replace(/^(hsl|rgb)\(/,'$1a(').replace(/\)$/,','+a+')');
const FOG={k:'',c:null};function drawFog(){const B=FOG.c||(FOG.c=document.createElement('canvas')),h=Math.ceil(cv.height*0.25),k=BOT+h;if(FOG.k!==k){B.width=256;B.height=h;const q=B.getContext('2d'),g=q.createLinearGradient(0,0,0,h);g.addColorStop(0,toA(BOT,0));g.addColorStop(1,toA(BOT,0.25));q.fillStyle=g;q.fillRect(0,0,256,h);FOG.k=k}for(let X=0;X<W;X+=256/dpr)cx.drawImage(B,X,(cv.height-h)/dpr,256/dpr,h/dpr)}
function drawWorld(){
 // 땅·받침
 const gy=sy(0),GD_=SCN[THM]?SCN[THM].gd:THM==='lantern'?['#221852','#0b0726']:null;if(gy<H+10&&GD_){const g=cx.createLinearGradient(0,gy,0,gy+110*S);g.addColorStop(0,GD_[0]);g.addColorStop(1,GD_[1]);cx.fillStyle=g;cx.fillRect(0,gy,W,H-gy+2);if(GD_[0]!=='#0000'){cx.fillStyle='rgba(255,255,255,.28)';cx.fillRect(0,gy,W,Math.max(1,1.2*S))}}else if(gy<H+10){cx.fillStyle=`hsl(${Math.round(skyH)+20},24%,15%)`;cx.fillRect(0,gy,W,H-gy+2);cx.fillStyle='#ffffff22';cx.fillRect(0,gy,W,2)}
 // 층선: 지금 높이 근처 10층 단위 1개만 옅게, 글자는 그 층에 놓은 직후 잠깐
 const HS=Math.min(S0,2.2),f0=fl();cx.font=`800 ${Math.round(13*HS)}px sans-serif`;cx.textAlign='right';
 if(phase!=='over'){if(markT>0&&markF){const y2=sy(markF*BH+BH);cx.globalAlpha=Math.min(1,markT*2);cx.fillStyle='rgba(255,255,255,.3)';for(let x=0;x<W;x+=14)cx.fillRect(x,y2,7,1);cx.fillStyle='#fff';cx.shadowColor='rgba(0,0,0,.35)';cx.shadowBlur=3;cx.lineJoin='round';cx.lineWidth=3;cx.strokeStyle='rgba(0,0,0,.5)';cx.strokeText(markF+'층',W-12,y2-6);cx.fillText(markF+'층',W-12,y2-6);cx.shadowBlur=0;cx.globalAlpha=1}
  if(bestF>0&&Math.abs(bestF-f0)<=3){const by=sy(bestF*BH+BH);if(by>-10&&by<H+10){cx.fillStyle='rgba(255,210,63,.45)';for(let x=0;x<W;x+=10)cx.fillRect(x,by,6,1.5);cx.textAlign='left';cx.fillStyle='rgba(255,226,140,.9)';cx.fillText('오늘 최고 '+bestF+'층',8,by-7)}}}
 cryAura();let pX=0,pY=0,pW=0;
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
  if(p.k==='own'){const K=SKN[DES];if(!K||!K.bit)continue;cx.globalAlpha=Math.min(1,a*2.2);cx.save();cx.translate(X,Y);cx.rotate(p.r+p.vr*p.t);K.bit(cx,p.s*Math.min(S,1.8),p);cx.restore();continue}
  if(p.k==='gem'){const z=p.s*Math.min(S,1.8);cx.globalAlpha=Math.min(1,a*2.2);cx.save();cx.translate(X,Y);cx.rotate(p.r+p.vr*p.t);cx.lineWidth=Math.max(1,z*0.2);cx.strokeStyle='rgba(28,6,64,.7)';cx.fillStyle=`hsl(${p.h},92%,66%)`;cx.beginPath();cx.moveTo(0,-z*1.5);cx.lineTo(z*0.8,-z*0.3);cx.lineTo(z*0.3,z*1.4);cx.lineTo(-z*0.6,z*0.8);cx.lineTo(-z*0.8,-z*0.5);cx.closePath();cx.stroke();cx.fill();cx.fillStyle=`hsl(${p.h},100%,88%)`;cx.beginPath();cx.moveTo(0,-z*1.5);cx.lineTo(-z*0.8,-z*0.5);cx.lineTo(-z*0.05,-z*0.15);cx.closePath();cx.fill();cx.fillStyle=`hsl(${p.h+30},86%,46%)`;cx.beginPath();cx.moveTo(z*0.8,-z*0.3);cx.lineTo(z*0.3,z*1.4);cx.lineTo(-z*0.05,-z*0.15);cx.closePath();cx.fill();cx.restore();continue}
  if(p.k!=='base'&&p.k!=='glint'&&window.NRTrail){cx.globalAlpha=Math.min(1,a*2.4);NRTrail.bit(cx,p.k,X,Y,(6.5+p.s*2.6)*S*Math.min(1,p.t*9+0.3),p.i,p.k==='spark'?0:(p.vx>0?1:-1)*p.t*4+(p.k==='heart'?0:p.i))}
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
// 글자마다 짙은 테두리: 풍등·꽃가지·구름 앞에서도 읽히게(2026-12-28 시험관)
function drawIdle(){const f=n=>Math.max(n-1,Math.round(n*S)),t=(s,y,c,w,p)=>{cx.font=`${w} ${p}px sans-serif`;cx.lineWidth=Math.max(3.5,p*0.26);cx.strokeText(s,W/2,H*0.26+y*S);cx.fillStyle=c;cx.fillText(s,W/2,H*0.26+y*S)};
 cx.textAlign='center';cx.lineJoin='round';cx.strokeStyle='rgba(24,13,52,.62)';t('하늘 탑 쌓기',0,'#fff',900,Math.round(34*S));t('딱 맞게 눌러서 하늘 끝까지!',28,'#fff',600,f(15));
 if(bestF)t('오늘 내 최고 '+bestF+'층 · '+best+'점',50,'#ffd23f',600,f(14));t(COARSE?'블록이 겹칠 때 화면을 탭':'블록이 겹칠 때 스페이스바·클릭',bestF?74:52,'#bfefff',700,f(14))}
// ── 루프
let last=performance.now();
function step(dt){T+=dt;
 if(phase==='play'||phase==='idle'){const m=cur.wind?1+0.5*Math.sin(T*2.4+cur.ph):1;cur.x+=cur.dir*cur.v*m*dt*(phase==='idle'?0.6:1);if(cur.x>A){cur.x=A;cur.dir=-1}if(cur.x<-A){cur.x=-A;cur.dir=1}}
 if(phase==='count'){cnt-=dt;if(cnt<=0)phase='play'}
 shake=Math.max(0,shake-dt*40*S);flash=Math.max(0,flash-dt*1.6);squash=Math.max(0,squash-dt);glow=Math.max(0,glow-dt);markT=Math.max(0,markT-dt);windT=Math.max(0,windT-dt);skyH+=(hueAt(fl())-skyH)*Math.min(1,dt*1.5);
 if(phase==='over'){overT+=dt;if(overT>1.2&&$('tw-go').style.display==='none'){$('tw-go').textContent='↻ 다시 쌓기';$('tw-go').style.display='';$('tw-ov').style.display='flex'}} // 버튼은 그리는 쪽에서 띄움(탭을 숨겼다 와도 나옴)
 if(phase!=='pause'){for(const p of falls){p.vy-=900*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt}falls=falls.filter(p=>p.y>camY-BH*12);
  for(const p of parts){p.t+=dt;p.vy-=260*dt*p.g;p.x+=p.vx*dt;p.y+=p.vy*dt}parts=parts.filter(p=>p.t<p.l);rings.forEach(r=>r.t+=dt);rings=rings.filter(r=>r.t<0.8)}
 const n=stack.length;
 // 게임 끝: 무너지는 조각을 0.3초 보여 준 뒤 카메라를 뒤로 빼 탑 전체를 한 화면에
 if(phase==='over'&&overT>0.3){const GB=Math.max(H*0.07,92),av=Math.max(H*0.3,H-GB-(overBox().b+128+(IOS?70:0)));const tz=Math.max(0.12,Math.min(1,av/((n+2.5)*BH*S0)));Z+=(tz-Z)*Math.min(1,dt*3);S=S0*Z;camT=-GB/S;camY+=(camT-camY)*Math.min(1,dt*3.2);return}
 camT=(n+1)*BH-(H*0.6)/S;camT=Math.max(-BH*2.5,camT);camY+=(camT-camY)*Math.min(1,dt*5)}
function frame(now){const dt=Math.max(0,Math.min(0.05,(now-last)/1000));last=now;
 if(DEBUG&&DBG.bot&&phase==='play'){const top=stack[stack.length-1],e=DBG.err;if(Math.abs(cur.x-(top.x+cur.tgt))<=Math.max(2,cur.v*dt*0.6)){drop();if(cur)cur.tgt=(Math.random()*2-1)*e}else if(cur.tgt===undefined)cur.tgt=(Math.random()*2-1)*e}
 const k=DEBUG&&DBG.fast?DBG.fast:1;for(let i=0;i<k;i++)step(dt);
 if(!W)size();cx.setTransform(dpr,0,0,dpr,0,0);
 if(phase==='pause'){drawPause()}else{const sh=shake>0.2?shake:0;/* 흔들림은 화소 단위로(소수점만큼 밀리면 미리 그린 배경이 모두 느린 길로 빠짐) */if(sh)cx.setTransform(dpr,0,0,dpr,Math.round((Math.random()*2-1)*sh*dpr),Math.round((Math.random()*2-1)*sh*dpr));drawBg();drawWorld();if(sh)cx.setTransform(dpr,0,0,dpr,0,0);drawFog();if(flash>0){cx.fillStyle=`rgba(255,255,255,${flash})`;cx.fillRect(0,0,W,H)}if(phase==='idle')drawIdle();else if(phase!=='over')drawHud();if(phase==='count'){cx.fillStyle='#0008';cx.fillRect(0,0,W,H);cx.fillStyle='#fff';cx.textAlign='center';cx.font=`900 ${Math.round(64*S)}px sans-serif`;cx.fillText(Math.ceil(cnt),W/2,H*0.5)}if(phase==='over')drawOver()}
 requestAnimationFrame(frame)}
const DBG={bot:false,err:0,fast:0};
if(DEBUG)window.__tw={dbg:DBG,start,drop,state:()=>({phase,floors:stack?fl():0,score,combo,w:cur&&cur.w}),setLook(d,t){DES=d||'base';THM=t||'base'},build(n,e){for(let i=0;i<n&&phase==='play';i++){cur.x=stack[stack.length-1].x+(Math.random()*2-1)*(e||0);drop()}camY=camT=(stack.length+1)*BH-(H*0.6)/S},look:()=>({DES,THM,TRL}),bench(n){const t=performance.now();for(let i=0;i<n;i++){cx.setTransform(dpr,0,0,dpr,0,0);drawBg();drawWorld();cx.getImageData(0,0,1,1)}return (performance.now()-t)/n}};
look();bestLoad();size();reset();requestAnimationFrame(frame);
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy=()=>{try{return phase==='play'||phase==='pause'||phase==='count'}catch(e){return false}};
})();
