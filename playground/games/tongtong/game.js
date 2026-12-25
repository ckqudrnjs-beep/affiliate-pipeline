(function(){
// 통통 네온런: 5락실 창작 리듬 점프 러너. 그림·음악·코스 모두 코드로 생성(외부 파일 없음).
const $=id=>document.getElementById(id);
const cab=$('tt-cab'),cv=$('tt-c'),cx=cv.getContext('2d');
const COARSE=matchMedia('(pointer: coarse)').matches,IOS=/iP(hone|od|ad)/.test(navigator.userAgent);
const DEBUG=location.hash.indexOf('ttdebug')>=0;
// 달리는 중: 사이트 알림은 큐에만(__toastHold), 그래도 떠 있는 알림은 박자 점 위로(__toastBottom 110px). 결과 화면에선 기본 위치(버튼 아래)
// ── 물리(타일 단위, 박자 기준 정규화 시간). 1타일 = 16분음표, 4타일 = 1박.
const VX=8,G=62,J=17,PJ=24,STEP=1/120,R=0.38,DX=VX*STEP,SEC=128;
const bpmAt=x=>100+6*Math.min(Math.max(0,Math.floor(x/SEC)),12);
const kAt=x=>bpmAt(x)/120;
// ── 코스: 칸(타일)별 버킷에 물체 등록
const B=[];let genX=0,frontier=null,RNG=null,chunkN=0;
// 이어 달리기(🪙3, 한 판에 1번) 부활 지점: 조각마다 끝에서 '살아서 착지 가능'이 검증된 상태
const CPS=[{i:0,y:0,vy:0,g:true}];let SAFE=[];
function put(o){const a=Math.floor(o.x),b=Math.ceil(o.x+(o.w||1));for(let t=a;t<b;t++)(B[t]||(B[t]=[])).push(o)}
const solid=(x,y,w,h)=>({k:0,x,y,w,h});
function sim(s,jump,m){
 if(s.g&&jump){s.vy=J;s.g=false}
 const py=s.y;s.vy-=G*STEP;if(s.vy<-40)s.vy=-40;s.i++;s.y+=s.vy*STEP;s.g=false;
 const x=s.i*DX,L=x-R,Rr=x+R,t0=Math.floor(L-1),t1=Math.floor(Rr+1);
 let hitPad=false;
 for(let t=t0;t<=t1;t++){const bk=B[t];if(!bk)continue;
  for(const o of bk){if(o.k!==0)continue;const top=o.y+o.h;
   if(s.vy<=0&&py>=top-0.02&&s.y<top&&Rr>o.x+m+0.02&&L<o.x+o.w-m-0.02){s.y=top;s.vy=0;s.g=true}}}
 for(let t=t0;t<=t1;t++){const bk=B[t];if(!bk)continue;
  for(const o of bk){
   if(o.k===0){const top=o.y+o.h;if(Rr>o.x-m&&L<o.x+o.w+m&&s.y<top-0.001&&s.y+2*R>o.y)return false}
   else if(o.k===1){if(x+0.28>o.x+0.3-m&&x-0.28<o.x+0.7+m&&s.y+0.1<o.y+0.6+m&&s.y+0.66>o.y&&spikeHit(x,s.y+R,o,m))return false}
   else if(o.k===2){if(Rr>o.x+0.1&&L<o.x+0.9&&s.y<o.y+1&&s.y>=o.y-0.05&&s.vy<PJ*0.8)hitPad=true}}}
 if(hitPad){s.vy=PJ;s.g=false;s.pad=1}
 return s.y>-4;
}
// 가시 판정: 그려진 세모(밑변 0.12~0.88, 꼭짓점 높이 0.82)와 공(반지름 SPR, 그림 R보다 살짝 작게)의 실제 겹침. 예전 네모 판정과 둘 다 닿아야 죽는다(세모만 쓰면 밑동 옆이 예전보다 엄격해짐) → 예전보다 어려워지는 자리는 없음.
const SPR=0.3;
function segD2(px0,py0,ax,ay,bx,by){const dx=bx-ax,dy=by-ay;let t=((px0-ax)*dx+(py0-ay)*dy)/(dx*dx+dy*dy);t=t<0?0:t>1?1:t;const ex=ax+t*dx-px0,ey=ay+t*dy-py0;return ex*ex+ey*ey}
function spikeHit(px0,py0,o,m){const r=SPR+m,ax=o.x+0.12,bx=o.x+0.5,cx2=o.x+0.88,y0=o.y,ty=o.y+0.82;
 if(px0+r<ax||px0-r>cx2||py0-r>ty||py0+r<y0)return false;
 if(py0>=y0&&py0<=ty){const hw=0.38*(1-(py0-y0)/0.82);if(Math.abs(px0-bx)<=hw)return true}
 const r2=r*r;return segD2(px0,py0,ax,y0,bx,ty)<r2||segD2(px0,py0,bx,ty,cx2,y0)<r2||segD2(px0,py0,ax,y0,cx2,y0)<r2}
const clone=s=>({i:s.i,y:s.y,vy:s.vy,g:s.g});
// 깊이 우선 탐색: 땅에 선 상태에서 '지금 점프'/'기다리기' 두 갈래. endX까지 살아서 착지하는 상태 목록을 돌려준다.
function solve(starts,endX,m,all){
 const seen=new Set(),out=[],st=starts.map(clone);
 while(st.length){const s=st.pop();const key=s.i*64+Math.round(s.y*4);if(seen.has(key))continue;seen.add(key);
  if(s.i*DX>=endX){out.push(s);if(!all)return out;continue}
  for(const jp of [false,true]){const n=clone(s);let ok=sim(n,jp,m);let c=0;while(ok&&!n.g&&c++<400)ok=sim(n,false,m);if(ok&&n.g)st.push(n)}}
 return out;
}
// 조각(장애물 묶음) 만들기. c=시작 칸, 반환=끝 칸. holes=구덩이(땅 없음) 구간.
const PIECES=[
 {d:0,w:4,f:(c,o)=>{o.push({k:1,x:c,y:0});return c+1}},                                  // 가시 1
 {d:0,w:3,f:(c,o,r)=>{const w=2+Math.floor(r()*2);o.push(solid(c,0,w,1));return c+w}},     // 낮은 블록
 {d:1,w:3,f:(c,o)=>{o.push({k:1,x:c,y:0},{k:1,x:c+1,y:0});return c+2}},                 // 가시 2
 {d:1,w:2,f:(c,o,r,h)=>{h.push([c,c+2]);return c+2}},                                      // 구덩이 2
 {d:2,w:2,f:(c,o)=>{o.push(solid(c,0,3,1),solid(c+3,0,3,2));return c+6}},                 // 계단
 {d:2,w:2,f:(c,o)=>{o.push({k:2,x:c,y:0},solid(c+3,0,2,3));return c+5}},                  // 발판 + 큰 벽
 {d:2,w:2,f:(c,o)=>{o.push(solid(c,0,3,1),{k:1,x:c+3,y:0},{k:1,x:c+4,y:0},solid(c+5,0,3,1));return c+8}}, // 블록 사이 가시
 {d:3,w:2,f:(c,o)=>{o.push({k:1,x:c+0.2,y:0},{k:1,x:c+1,y:0},{k:1,x:c+1.8,y:0});return c+3}}, // 가시 3(0.8칸 간격으로 붙임: 한 번 점프로 넘는 틈을 넓힘, 12/25 BK '665m 난이도')
 {d:3,w:2,f:(c,o,r,h)=>{h.push([c,c+3]);return c+3}},                                      // 구덩이 3
 {d:3,w:2,f:(c,o)=>{o.push(solid(c,0,6,1),{k:1,x:c+3,y:1});return c+6}},                  // 블록 위 가시
 {d:4,w:2,f:(c,o,r,h)=>{h.push([c,c+7]);o.push(solid(c+3,0.5,2,0.5));return c+7}},        // 공중 발판
 {d:4,w:1,f:(c,o)=>{o.push(solid(c,0,3,1),solid(c+4,0,3,2),{k:1,x:c+3,y:0});return c+7}},
 {d:5,w:1,f:(c,o,r,h)=>{o.push({k:2,x:c,y:0});h.push([c+2,c+6]);o.push(solid(c+6,0,2,2));return c+8}},
];
function groundFill(a,b,holes){let x=a;holes.sort((p,q)=>p[0]-q[0]);for(const [h0,h1] of holes){if(h0>x)put(solid(x,-6,h0-x,6));x=Math.max(x,h1)}if(b>x)put(solid(x,-6,b-x,6))}
function genChunk(){
 if(!RNG)RNG=seeded('tongtong'+KST);
 if(chunkN===0){groundFill(-20,24,[]);genX=24;frontier=[{i:0,y:0,vy:0,g:true}];chunkN=1;return}
 const d=Math.min(8,Math.floor(Math.floor(genX/SEC)*2/3));
 const pool=PIECES.filter(p=>p.d<=d),tw=pool.reduce((a,p)=>a+p.w,0);
 for(let tries=0;tries<30;tries++){
  const objs=[],holes=[];let c=genX+(d<=1?4:2);const n=d<2?2:d<4?3:4;
  for(let k=0;k<n;k++){let r=RNG()*tw,p=pool[0];for(const q of pool){if((r-=q.w)<0){p=q;break}}
   c=p.f(c,objs,RNG,holes);const gap=(d===0?7:d<=1?5:d<=3?4:3)+Math.floor(RNG()*3);c+=gap;if(c%2)c++}
  const end=c;
  // 시험 등록 → 검사 → 실패면 되돌림
  const before=B.length,snap=[];for(let t=genX-2;t<end+2;t++)snap[t]=B[t]?B[t].slice():undefined;
  objs.forEach(put);groundFill(genX,end,holes);
  const arr=solve(frontier,end-1,0.1,true);
  if(arr.length){frontier=arr.filter((s,i)=>i%Math.ceil(arr.length/24)===0);CPS.push(clone(frontier[0]));genX=end;chunkN++;return}
  for(let t=genX-2;t<end+2;t++)B[t]=snap[t];B.length=Math.max(before,0);
 }
 const end=genX+8;put({k:1,x:genX+4,y:0});groundFill(genX,end,[]);const arr=solve(frontier,end-1,0,true);if(arr.length){frontier=arr.slice(0,24);CPS.push(clone(frontier[0]))}genX=end;chunkN++;
}
function ensure(x){let n=0;while(genX<x&&n++<6)genChunk()}
// ── 오디오(웹오디오로 직접 합성)
let AC=null,master=null,noise=null,muted=false,lastN=-1;try{muted=localStorage.getItem('tt_mute')==='1'}catch(e){}
const SR=seeded('tongtong-song'+KST),SCALE=[0,2,3,5,7,8,10];
const ROOT=45+Math.floor(SR()*7),PROGS=[[0,5,2,6],[0,3,5,4],[0,6,5,4],[0,2,6,3],[0,5,3,4]],PROG=PROGS[Math.floor(SR()*PROGS.length)];
const ARP=[];for(let i=0;i<16;i++)ARP.push(SR()<0.78?Math.floor(SR()*5):-1);
const BASS=[];for(let i=0;i<8;i++)BASS.push([0,0,0,12,7,0,12,-5][Math.floor(SR()*8)]);BASS[0]=0;
const sc=n=>SCALE[((n%7)+7)%7]+12*Math.floor(n/7);
const mf=m=>440*Math.pow(2,(m-69)/12);
function audio(){if(AC){if(AC.state==='suspended')AC.resume();return}
 try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
 const comp=AC.createDynamicsCompressor();master=AC.createGain();master.gain.value=muted?0:0.5;master.connect(comp);comp.connect(AC.destination);
 noise=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const o=AC.createOscillator(),g=AC.createGain();g.gain.value=0;o.connect(g);g.connect(master);o.start();o.stop(AC.currentTime+0.05)}
function env(g,t,a,dur){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(a,t+0.005);g.gain.exponentialRampToValueAtTime(0.0001,t+dur)}
function tone(type,f,t,a,dur,f2,filt){if(CHIP){type=type==='sine'&&f<200?'triangle':'square';a*=0.5;filt=0}const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur*0.6);
 let n=o;if(filt){const q=AC.createBiquadFilter();q.type='lowpass';q.frequency.value=filt;q.Q.value=3;o.connect(q);n=q}n.connect(g);g.connect(master);env(g,t,a,dur);o.start(t);o.stop(t+dur+0.02)}
function hiss(t,a,dur,type,f){const s=AC.createBufferSource(),q=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noise;q.type=type;q.frequency.value=f;s.connect(q);q.connect(g);g.connect(master);env(g,t,a,dur);s.start(t,Math.random()*0.5);s.stop(t+dur+0.02)}
function note(n,t,spb){const sec=Math.floor(n/SEC),st=n%16,bar=Math.floor(n/16),deg=PROG[bar%4],root=ROOT+sc(deg);
 if(n%4===0)tone('sine',150,t,0.9,0.22,42);
 if(n%4===2)hiss(t,0.18,0.04,'highpass',7000);else if(sec>=2&&n%2===1)hiss(t,0.06,0.03,'highpass',9000);
 if(sec>=1&&(st===4||st===12))hiss(t,0.35,0.14,'bandpass',1600);
 if(n%2===0)tone('sawtooth',mf(root-12+BASS[(n/2)%8]),t,0.22,spb*0.45,0,520+sec*60);
 if(sec>=1&&ARP[st]>=0){const tn=[0,2,4,7,9][ARP[st]];tone('square',mf(ROOT+12+sc(deg+tn)),t,sec>=3?0.07:0.05,spb*0.22)}
 if(sec>=3&&st===0)[0,2,4].forEach(o=>tone('triangle',mf(ROOT+12+sc(deg+o)),t,0.035,spb*3.6));
 if(n>0&&n%SEC===0)hiss(t,0.3,0.9,'highpass',3000)}
function music(x){if(!AC||muted)return;const spb=0.5/kAt(x),bp=x/4;let n=Math.max(lastN+1,Math.floor(x));if(x<0)return;
 for(;(n/4-bp)*spb<0.12;n++){note(n,AC.currentTime+Math.max(0,(n/4-bp)*spb),spb);lastN=n}}
const sfx={jump(){if(AC&&!muted)tone('sine',420,AC.currentTime,0.12,0.09,760)},pad(){if(AC&&!muted)tone('triangle',300,AC.currentTime,0.22,0.25,1200)},
 sec(){if(!AC||muted)return;const t=AC.currentTime;tone('square',520,t,0.12,0.12,1040);tone('square',780,t+0.1,0.12,0.18,1560)},
 die(){if(!AC||muted)return;const t=AC.currentTime;hiss(t,0.5,0.45,'lowpass',1200);tone('sawtooth',220,t,0.25,0.4,40)}};
// ── 화면
let W=0,H=0,DPR=1,T=40,PORT=false,shake=0,dsh=0,wfl=0,stopT=0,jst=0,overT=0,hit=0,secT=0,lastSec=0,msT=0,msTxt='';
function size(){const r=cab.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);DPR=Math.min(window.devicePixelRatio||1,2);
 if(W*H*DPR*DPR>2.6e6)DPR=Math.sqrt(2.6e6/(W*H));cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);cx.setTransform(DPR,0,0,DPR,0,0);PORT=H>W*1.1;T=PORT?Math.min(H/9,W/9):Math.min(H/8,W/14);if(state!=='run')draw()}
const HUES=[188,300,48,140,265,20,330,100];
// 꼬리 효과(코인 상점): 반짝이·하트·별가루·무지개. 별빛 요격대와 같은 모양
function trailFx(c,X,Y,a,k,r,kind){const t=performance.now()/1000;c.save();c.globalAlpha=a*0.85;c.textAlign='center';c.textBaseline='middle';
 if(kind==='spark'){const z=r*(0.25+a*0.35)*(0.7+0.3*Math.sin(t*12+k*2));c.fillStyle=k%2?'#fff':'#ffe98a';c.beginPath();c.moveTo(X,Y-z*1.6);c.lineTo(X+z*0.4,Y);c.lineTo(X,Y+z*1.6);c.lineTo(X-z*0.4,Y);c.closePath();c.moveTo(X-z*1.6,Y);c.lineTo(X,Y-z*0.4);c.lineTo(X+z*1.6,Y);c.lineTo(X,Y+z*0.4);c.closePath();c.fill()}
 else if(kind==='heart'){c.fillStyle=k%2?'#ff5fa8':'#ff9ec4';c.font=`900 ${Math.round(r*(0.6+a*0.7))}px sans-serif`;c.fillText('♥',X,Y+Math.sin(t*4+k)*r*0.2)}
 else if(kind==='star'){c.fillStyle=k%3?'#ffd23f':'#fff6c8';c.font=`900 ${Math.round(r*(0.5+a*0.7))}px sans-serif`;c.fillText('★',X+Math.sin(k*1.7)*r*0.3,Y+Math.cos(k*2.3)*r*0.3)}
 else{c.fillStyle=`hsl(${(k*36+t*120)%360},95%,62%)`;c.beginPath();c.arc(X,Y,r*(0.3+a*0.5),0,7);c.fill()}
 c.restore()}
const hash=n=>{n=Math.imul(n^0x9e3779b9,0x85ebca6b);n^=n>>>13;n=Math.imul(n,0xc2b2ae35);return((n^n>>>16)>>>0)/4294967296};
let state='title',P={i:0,y:0,vy:0,g:true},held=false,buf=0,acc=0,camY=0,squash=0,trail=[],parts=[],deadT=0,readyT=0,pauseUsed=false,contUsed=false,lastDist=0,newBest=false,attempts=0,best=0,shownBest=0,lastSub=0,subBest=0,flash=0,beatPulse=0;
try{best=+localStorage.getItem('tt_best_'+KST)||0}catch(e){}subBest=best;shownBest=best;
function px(){return P.i*DX}
// 그라데이션·빛 조각 캐시(매 프레임 새로 만들지 않기: 휴대폰 60fps)
const GC=new Map();function gc(k,f){let g=GC.get(k);if(!g){if(GC.size>200)GC.clear();g=f();GC.set(k,g)}return g}
const hl=(a,b,t)=>{const d=((b-a)%360+540)%360-180;return(((a+d*t)%360)+360)%360};
function hsl2rgb(h,s,l){s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return[f(0)*255,f(8)*255,f(4)*255]}
const mixc=(a,b,t)=>`rgb(${Math.round(a[0]+(b[0]-a[0])*t)},${Math.round(a[1]+(b[1]-a[1])*t)},${Math.round(a[2]+(b[2]-a[2])*t)})`;
function glowSpr(col){return gc('spr|'+col,()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,col);r.addColorStop(0.4,col.replace(/[\d.]+\)$/,m=>(parseFloat(m)*0.35)+')'));r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return c})}
function hues(sec){let hue=HUES[sec%HUES.length],hue2=(hue+60)%360;if(TH==='sunset'){hue=[345,10,330][sec%3];hue2=38}else if(TH==='jungle'){hue=[135,155,120][sec%3];hue2=[80,170,55][sec%3]}else if(TH==='snow'){hue=[220,232,208][sec%3];hue2=195}
 // 노랑·주황·연두 구간(20~115도)은 하늘·건물이 올리브·흙탕물로 보임 → 바탕은 차가운 남색·보라, 노랑은 강조(해·땅선·창·박자)에만(비평 r3 지적 3)
 else if(hue>=15&&hue<=115){hue2=hue;hue=hue<40?262:hue<80?244:222}return[hue,hue2]}
const SKY=[];function skyCv(hue,hue2,gy,sunR0){const k=[TH,hue,hue2,W,H,PORT].join('|');let e=SKY.find(q=>q.k===k);if(e)return e.c;
 const c=document.createElement('canvas'),sc=DPR;c.width=Math.max(1,Math.round(W*sc));c.height=Math.max(1,Math.round(H*sc));const g=c.getContext('2d');g.scale(sc,sc);
 const gr=g.createLinearGradient(0,0,0,H);if(TH==='sunset'){gr.addColorStop(0,'#2a0b3d');gr.addColorStop(0.55,`hsl(${hue},75%,38%)`);gr.addColorStop(1,'#ff9a3c')}else{gr.addColorStop(0,`hsl(${hue+20},70%,${TH==='snow'?9:6}%)`);gr.addColorStop(0.75,`hsl(${hue},75%,${TH==='snow'?17:11}%)`);gr.addColorStop(1,`hsl(${hue},80%,${TH==='snow'?24:17}%)`)}g.fillStyle=gr;g.fillRect(0,0,W,H);
 const spr=glowSpr(TH==='sunset'?'rgba(255,190,120,0.55)':`hsla(${hue2},100%,70%,0.5)`),n=PORT?7:5;
 for(let i=0;i<n;i++){const sz=T*(2.2+hash(i*17)*3)*(PORT?1.4:1.1),xx=(0.08+0.84*hash(i*29+1))*W,yy=H*0.03+hash(i*11+3)*gy*(PORT?0.42:0.32);g.globalAlpha=(0.22+0.14*hash(i*3))*(TH==='sunset'?0.6:1);g.drawImage(spr,xx-sz/2,yy-sz/2,sz,sz)}
 const sunY=TH==='snow'?H*0.2:gy-sunR0*(TH==='sunset'?0.7:1.25),hs=sunR0*3.4;g.globalAlpha=0.6;g.drawImage(glowSpr(TH==='snow'?'rgba(220,240,255,0.5)':TH==='sunset'?'rgba(255,170,90,0.6)':`hsla(${hue2},100%,62%,0.55)`),W*0.7-hs/2,sunY-hs/2,hs,hs);
 // 성운 층: 테마 색 큰 radial 3개(α0.12~0.18)를 하늘 캐시에 한 번만 그림(매 프레임 비용 0). 비평 r3 지적 2
 {const nb=TH==='sunset'?['255,120,170','255,200,120','190,120,255']:TH==='snow'?['150,200,255','200,180,255','140,230,255']:[(hue+30)%360,hue2>=15&&hue2<=115?(hue+330)%360:hue2,(hue+60)%360].map(h=>h>=15&&h<=115?(hue+40)%360:h).map((h,k)=>hsl2rgb(h,90,[58,60,55][k])).map(v=>v.map(Math.round).join(','));
  g.globalCompositeOperation='lighter';for(let k=0;k<3;k++){const sz=Math.max(W,H)*(0.55+0.15*k),xx=W*(0.18+0.36*k+0.08*hash(hue+k)),yy=gy*(0.14+0.16*k);g.globalAlpha=[0.18,0.15,0.12][k]*(TH==='sunset'?0.7:1);g.drawImage(glowSpr(`rgba(${nb[k]},0.9)`),xx-sz/2,yy-sz*0.35,sz,sz*0.7)}g.globalCompositeOperation='source-over'}
 SKY.unshift({k,c});if(SKY.length>2)SKY.pop();return c}
function draw(){
 // 죽음 흔들림: 진폭 13px(세로 화면 11px)을 0.1초 유지 뒤 0.3초에 걸쳐 0으로. 방향만 무작위, 크기는 고정이라 실제 화면에서 12px 안팎으로 보임
 cx.save();if(dsh>0){const a=(PORT?11:13)*Math.min(1,dsh/0.3*1.5),an=Math.random()*6.283;cx.translate(Math.cos(an)*a,Math.sin(an)*a)}
 const x=px(),sec=Math.max(0,Math.floor(x/SEC)),now=performance.now()/1000;let [hue,hue2]=hues(sec);
 // 구간 전환: 0.5초 동안 앞 구간 색에서 새 색으로 교차
 const tk=1.6-secT,xf=state==='run'&&secT>0&&tk<0.5&&sec>0;if(xf){const [a,b]=hues(sec-1),q=tk/0.5;hue=Math.round(hl(a,hue,q));hue2=Math.round(hl(b,hue2,q))}
 const camX=x-(W*(PORT?0.2:0.28))/T,gy=H*(PORT?0.56:0.74),sy=y=>gy-(y-camY)*T,sx=xx=>(xx-camX)*T;
 const bp=x/4,live=state==='run'?1:0,pulse=Math.pow(1-(bp-Math.floor(bp)),3)*(state==='run'?1:0.3);
 // 박 순간 번쩍(120ms 감쇠), 마디 첫 박(4박마다)은 더 크게
 const bi=Math.floor(bp),acc4=((bi%4)+4)%4===0,bq=live*Math.max(0,1-(bp-bi)*0.5/kAt(x)/0.12)*(acc4?1.6:1);
 // 하늘: 그라데이션 + 먼 빛 덩어리 + 해 후광을 화면 밖 캔버스에 한 번 그려 두고 붙이기(소프트 렌더러에서도 가볍게). 구간 전환 땐 앞 하늘 위에 새 하늘을 서서히
 const sunR0=Math.round(Math.min(W,H)*(TH==='sunset'?0.22:TH==='snow'?0.1:0.16)),pk=1+pulse*0.05+0.03*bq,sunR=sunR0*pk,sunX=W*0.7,sunY=(TH==='snow'?H*0.2:gy-sunR*(TH==='sunset'?0.7:1.25))+camY*T*0.05;
 if(xf){const [a,b]=hues(sec-1);cx.drawImage(skyCv(a,b,gy,sunR0),0,0,W,H);cx.globalAlpha=tk/0.5;cx.drawImage(skyCv(...hues(sec),gy,sunR0),0,0,W,H);cx.globalAlpha=1}else cx.drawImage(skyCv(hue,hue2,gy,sunR0),0,0,W,H);
 if(bq>0){cx.fillStyle=`rgba(255,255,255,${0.08*bq})`;cx.fillRect(0,0,W,gy)}
 if(TH==='snow'){cx.fillStyle='#ffffffcc';for(let i=0;i<70;i++){const sp=0.4+hash(i*3)*0.8,yy=((i*53+now*40*sp)%(gy+20))-10,xx=((i*137.5-x*T*0.05+Math.sin(now*sp+i)*14)%W+W)%W,r=1+hash(i*7)*1.8;cx.beginPath();cx.arc(xx,yy,r,0,7);cx.fill()}}
 else{// 별 2층: 먼 층(시차 0.02, 작고 흐림)·가까운 층(시차 0.05, 크고 십자 반짝)
  const sa=TH==='sunset'?0.45:1,ns=TH==='sunset'?78:PORT?270:210;cx.fillStyle='#fff';
  // 별 3배(비평 r3 지적 2). 그중 10%는 2~3px로 반짝
  for(let i=0;i<ns;i++){const s=((i*97.3-x*T*0.02)%W+W)%W,yy=hash(i*71+5)*gy*(TH==='sunset'?0.4:0.78),hb=hash(i*5);if(hash(i*19+2)<0.1){const tw=0.4+0.6*Math.abs(Math.sin(now*(0.8+hb*2)+i)),z=2+hb;cx.globalAlpha=sa*0.85*tw;cx.fillRect(s-z/2,yy-z/2,z,z)}else{cx.globalAlpha=sa*(0.15+0.32*hb);cx.fillRect(s,yy,1.2,1.2)}}
  const nn=TH==='sunset'?24:PORT?66:54;for(let i=0;i<nn;i++){const s=((i*211.7-x*T*0.05)%(W+40)+W+40)%(W+40)-20,yy=hash(i*37+11)*gy*(TH==='sunset'?0.35:0.62),tw=0.35+0.65*Math.abs(Math.sin(now*(0.6+hash(i*3)*1.6)+i)),z=1.6+hash(i*9)*1.4;cx.globalAlpha=sa*0.75*tw;cx.fillRect(s-z/2,yy-z/2,z,z);if(hash(i*13)>0.55){const L=z*(2.5+tw*2.5);cx.globalAlpha=sa*0.35*tw;cx.fillRect(s-L,yy-0.5,L*2,1);cx.fillRect(s-0.5,yy-L,1,L*2)}}
  // 먼 비행 빛줄: 몇 초마다 하늘 위쪽을 천천히 가로지르는 빛(시간 기준, 매 프레임 1~2개)
  for(let k=0;k<2;k++){const per=7+k*4,ph=(now+k*3.3)/per,cyc=Math.floor(ph),q=ph-cyc;if(q>0.55)continue;const qq=q/0.55,y0=gy*(0.1+0.35*hash(cyc*7+k)),dir=hash(cyc*3+k)>0.5?1:-1,xx=dir>0?-80+qq*(W+160):W+80-qq*(W+160),yy=y0+qq*gy*0.06,L=Math.min(160,W*0.12);
   cx.globalAlpha=0.55*Math.sin(qq*Math.PI);cx.save();cx.translate(xx,yy);cx.rotate(dir>0?0.06:-0.06);cx.scale(dir,1);cx.fillStyle=gc(`strk|${hue2}|${L|0}`,()=>{const g=cx.createLinearGradient(-L,0,0,0);g.addColorStop(0,`hsla(${hue2},100%,80%,0)`);g.addColorStop(1,'rgba(255,255,255,0.9)');return g});cx.fillRect(-L,-1,L,2);cx.fillStyle='#fff';cx.fillRect(-2,-1.5,3,3);cx.restore()}
  cx.globalAlpha=1}
 if(TH==='snow'){cx.fillStyle='#eef7ff';cx.beginPath();cx.arc(sunX,sunY,sunR,0,7);cx.fill();cx.fillStyle=`hsl(${hue},40%,12%)`;cx.beginPath();cx.arc(sunX+sunR*0.38,sunY-sunR*0.15,sunR*0.92,0,7);cx.fill()}
 else{cx.save();cx.translate(sunX,sunY);cx.scale(pk,pk);cx.beginPath();cx.arc(0,0,sunR0,0,7);cx.clip();
  cx.fillStyle=gc(`sun|${TH}|${hue}|${hue2}|${sunR0}`,()=>{const sg=cx.createLinearGradient(0,-sunR0,0,sunR0);sg.addColorStop(0,TH==='sunset'?'#fff1a8':`hsl(${hue2},100%,72%)`);sg.addColorStop(0.55,TH==='sunset'?'#ff8a5c':`hsl(${Math.round(hl(hue2,hue,0.5))},100%,58%)`);sg.addColorStop(1,TH==='sunset'?'#ff4f6e':`hsl(${hue},100%,45%)`);return sg});cx.fillRect(-sunR0,-sunR0,sunR0*2,sunR0*2);
  cx.fillStyle=TH==='sunset'?'#ff9a3c':`hsl(${hue+20},70%,8%)`;for(let k=0;k<6;k++)cx.fillRect(-sunR0,k*sunR0*0.17,sunR0*2,2+k*1.6);cx.restore()}
 // 빌딩 세 겹(시차 0.15/0.35/0.6). 먼 층일수록 하늘색 안개를 섞고, 해 쪽 모서리에 밝은 테두리
 const fogRGB=TH==='sunset'?[255,140,90]:hsl2rgb(hue,TH==='snow'?55:75,TH==='snow'?26:20),bRGB=hsl2rgb(hue,55,TH==='sunset'?8:5);
 const warmW=TH==='snow'?'255,236,180':TH==='sunset'?'255,214,150':hue2>=15&&hue2<=115?'255,226,130':'255,217,138';
 const LAY=[[0.15,0.62,0.52,1.1,1],[0.35,0.36,0.42,1.4,9],[0.6,0.08,0.28,1.8,23]];
 for(let li=0;li<3;li++){const [par,fog,hmul,wb,sd]=LAY[li],col=mixc(bRGB,fogRGB,fog),edge=`hsla(${TH==='sunset'?40:hue2},100%,${TH==='sunset'?72:78}%,${[0.3,0.6,0.85][li]+bq*0.15})`;
  // 건물 몸: 위 +15%(하늘빛 섞어 밝게) → 아래 −20%(어둡게) 층별 세로 그라데이션(층마다 한 번 만들어 캐시). 비평 r3 지적 1
  const cR=bRGB.map((v,j)=>v+(fogRGB[j]-v)*fog),wR=TH==='sunset'?[255,190,140]:hsl2rgb(hue2,90,70),lt=mixc(mixc(cR,wR,0.1).match(/\d+/g).map(Number),[255,255,255],0.15),dk=mixc(cR,[0,0,0],0.38),bodyG=gc(`bld|${TH}|${hue}|${hue2}|${li}|${H|0}|${PORT}`,()=>{const g=cx.createLinearGradient(0,gy*0.18,0,gy);g.addColorStop(0,lt);g.addColorStop(0.45,col);g.addColorStop(1,dk);return g});
  const off=x*par,u=T*wb,cy=camY*T*par,litW=[],dimW=hsl2rgb(hue2,60,80).map(Math.round).join(',');let i=Math.floor((off-2)/wb);cx.fillStyle=bodyG;
  for(let n=0;n<W/u+3;n++,i++){if(hash(i*5+sd)<0.28)continue;let h=(0.1+hash(i*7+sd*3)*hmul)*gy;const X=(i*wb-off)*T;if(X+u>sunX-sunR*1.1&&X<sunX+sunR*1.1)h=Math.min(h,Math.max(T*0.6,gy-sunY-sunR*0.72-(TH==='jungle'?u*0.75:0)));const top=gy-h+cy;
   cx.fillRect(X-0.5,top,u+1,h+Math.max(0,camY)*T+2);if(TH==='jungle'){cx.beginPath();cx.arc(X+u/2,top,u*0.75,0,7);cx.fill()}else if(TH==='snow'){cx.fillStyle='#e8f4ff';cx.globalAlpha=1-fog*0.7;cx.fillRect(X-1,top-2,u+2,4);cx.globalAlpha=1}
   else{const ex=X+u/2<sunX?X+u-1.5:X;cx.fillStyle=edge;cx.fillRect(ex-(X+u/2<sunX?0.5:0),top,2,h);cx.globalAlpha=0.7;cx.fillRect(X,top,u,1.5);cx.globalAlpha=1}
   // 창 불빛: 일부 창은 2~4초 주기로 켜졌다 꺼짐, 박마다 살짝 밝아짐
   // 창: 22~30%만 따뜻한 불빛(α0.85 + 캐시 빛 번짐 'lighter'), 나머지는 꺼진 창 α0.15. 켜진 창은 칸마다 4초 주기로 아주 드물게 바뀜(화면 전체 3~5초에 1~2개). 비평 r3 지적 1
   if(li>0&&TH!=='jungle'){const lw=li===2?1:0.6,ww=T*0.11,wh=T*0.15;let ri=0;cx.fillStyle=`rgba(${dimW},0.15)`;
    for(let wy=top+8;wy<gy-6;wy+=T*0.45,ri++)for(let wx=X+5,ci=0;wx<X+u-8;wx+=T*0.3,ci++){const c=i*31+sd+ri*7+ci*131,hv=hash(c);if(hv<=0.3)continue;
     let on=hash(c*3+1)<0.27;const ep=Math.floor(now/4+hash(c*5));if(hash(c*11+ep*17)<0.005)on=!on;if(on)litW.push(wx,wy,lw);else cx.fillRect(wx,wy,ww,wh)}}
   cx.fillStyle=bodyG}
  if(litW.length){const ww=T*0.11,wh=T*0.15,gz=T*0.62,spr=glowSpr(`rgba(${warmW},0.5)`);cx.globalCompositeOperation='lighter';for(let k=0;k<litW.length;k+=3){cx.globalAlpha=litW[k+2]*(0.55+bq*0.25);cx.drawImage(spr,litW[k]+ww/2-gz/2,litW[k+1]+wh/2-gz/2,gz,gz)}cx.globalCompositeOperation='source-over';
   for(let k=0;k<litW.length;k+=3){cx.globalAlpha=litW[k+2]*Math.min(1,0.85+pulse*0.1+bq*0.1);cx.fillStyle=`rgb(${warmW})`;cx.fillRect(litW[k],litW[k+1],ww,wh)}cx.globalAlpha=1}
  }
 // 지평선 위 빛 띠(40px)
 const g0=sy(0);{const bh=Math.max(24,Math.min(40,H*0.05));cx.save();cx.translate(0,g0-bh);cx.globalAlpha=0.7+0.3*Math.min(1,bq+pulse*0.5);cx.fillStyle=gc(`hz|${hue2}|${bh}`,()=>{const g=cx.createLinearGradient(0,0,0,bh);g.addColorStop(0,`hsla(${hue2},100%,65%,0)`);g.addColorStop(1,`hsla(${hue2},100%,65%,0.35)`);return g});cx.fillRect(0,0,W,bh);cx.restore();cx.globalAlpha=1}
 // 바닥 격자
 cx.save();cx.translate(0,g0);cx.fillStyle=gc(`gnd|${hue}|${H|0}`,()=>{const g=cx.createLinearGradient(0,0,0,H*0.5);g.addColorStop(0,`hsl(${hue},65%,11%)`);g.addColorStop(1,`hsl(${hue},70%,3%)`);return g});cx.fillRect(0,0,W,H-g0+2);cx.restore();
 // 바닥에 비친 해: 해 아래로 가로 빛줄이 깊어질수록 짧고 흐리게(α0.15대)
 // 해 반사 빛 기둥: 해 바로 아래 바닥의 60% 높이, α0.25→0 세로 그라데이션 + 속도 맞춰 흐르는 가로 줄무늬 5개, 지평선 아래 빛 띠 30px(비평 r3 지적 2)
 {const lowH=H-g0,ch=lowH*0.6,cw=sunR0*(TH==='snow'?0.9:1.25),sc1=TH==='sunset'?'255,170,100':TH==='snow'?'215,235,255':hsl2rgb(hue2,100,68).map(Math.round).join(',');cx.save();cx.translate(sunX,g0);
  cx.globalAlpha=0.85+pulse*0.15+bq*0.1;cx.drawImage(gc(`scol|${sc1}|${ch|0}|${cw|0}`,()=>{const c=document.createElement('canvas'),w=Math.max(2,Math.round(cw*2)),h=Math.max(2,Math.round(ch));c.width=w;c.height=h;const q=c.getContext('2d'),g=q.createLinearGradient(0,0,0,h);g.addColorStop(0,`rgba(${sc1},0.25)`);g.addColorStop(0.5,`rgba(${sc1},0.1)`);g.addColorStop(1,`rgba(${sc1},0)`);q.fillStyle=g;q.fillRect(0,0,w,h);
   q.globalCompositeOperation='destination-in';const m=q.createLinearGradient(0,0,w,0);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(0.3,'#000');m.addColorStop(0.7,'#000');m.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=m;q.fillRect(0,0,w,h);return c}),-cw,0,cw*2,ch);
  cx.globalCompositeOperation='lighter';for(let k=0;k<5;k++){const q=((k/5+x*0.06)%1),qq=q*q,yy=qq*ch,w2=cw*(1.15-0.55*q);cx.globalAlpha=0.32*(1-q)*(0.8+pulse*0.4);cx.fillStyle=`rgb(${sc1})`;cx.fillRect(-w2,yy,w2*2,1.5+q*4)}
  cx.globalCompositeOperation='source-over';cx.restore();
  cx.save();cx.translate(0,g0);cx.globalAlpha=0.9;cx.fillStyle=gc(`hzb|${sc1}`,()=>{const g=cx.createLinearGradient(0,0,0,30);g.addColorStop(0,`rgba(${sc1},0.3)`);g.addColorStop(1,`rgba(${sc1},0)`);return g});cx.fillRect(0,0,W,30);cx.restore();cx.globalAlpha=1}
 if(TH!=='snow'){const sc0=TH==='sunset'?'255,150,90':hsl2rgb(hue2,100,65).map(Math.round).join(',');for(let k=0;k<8;k++){const yy=g0+3+k*k*T*0.045+k*2;if(yy>H)break;const ww=sunR*(1.7-k*0.16),a=(0.26-k*0.028)*(0.85+pulse*0.3);if(a<=0)break;cx.fillStyle=`rgba(${sc0},${a})`;cx.fillRect(sunX-ww,yy,ww*2,1.5+k*0.6)}}
 cx.strokeStyle=`hsla(${hue2},100%,62%,${Math.min(1,0.38+pulse*0.3+bq*0.3)})`;cx.lineWidth=1;cx.beginPath();
 for(let k=1;k<6;k++){const yy=g0+k*k*T*0.12;cx.moveTo(0,yy);cx.lineTo(W,yy)}
 for(let t=Math.floor(camX/2)*2-8;t<camX+W/T+8;t+=2){const a=sx(t);cx.moveTo(a,g0);cx.lineTo(W*0.28+(a-W*0.28)*2.2,H)}cx.stroke();
 cx.save();cx.shadowColor=`hsl(${hue2},100%,65%)`;cx.shadowBlur=10+pulse*18+bq*10;cx.fillStyle=`hsla(${hue2},100%,${70+pulse*20}%,${Math.min(1,0.55+pulse*0.45+bq*0.3)})`;cx.fillRect(0,g0-1-pulse*2.5,W,2+pulse*5+bq*2);cx.restore();
 // 바닥 거꾸로 비침: 블록·가시·통통이를 바닥 아래로 뒤집어 α0.15, 아래로 사라지게(캐시 그라데이션 하나)
 {const rh=T*1.3,t0r=Math.floor(camX)-2,t1r=Math.ceil(camX+W/T)+2,seen=new Set();cx.save();cx.beginPath();cx.rect(0,g0+1,W,rh);cx.clip();
  const rgS=gc(`rfS|${rh|0}`,()=>{const g=cx.createLinearGradient(0,0,0,rh);g.addColorStop(0,'rgba(255,61,127,0.2)');g.addColorStop(1,'rgba(255,61,127,0)');return g}),rgB=gc(`rfB|${hue2}|${rh|0}`,()=>{const g=cx.createLinearGradient(0,0,0,rh);g.addColorStop(0,`hsla(${hue2},100%,65%,0.16)`);g.addColorStop(1,`hsla(${hue2},100%,65%,0)`);return g});
  cx.translate(0,g0);for(let t=t0r;t<=t1r;t++){const bk=B[t];if(!bk)continue;for(const o of bk){if(seen.has(o)||o.y<0||o.y>0.01)continue;seen.add(o);const X=sx(o.x);
   if(o.k===1){cx.fillStyle=rgS;cx.beginPath();cx.moveTo(X+T*0.12,1);cx.lineTo(X+T*0.5,T*0.82);cx.lineTo(X+T*0.88,1);cx.fill()}
   else if(o.k===0){cx.fillStyle=rgB;cx.fillRect(X,1,o.w*T,Math.min(rh,o.h*T))}}}
  if(state!=='dead'&&state!=='over'&&P.y<3){const X=sx(x),d=(P.y+R)*T;cx.fillStyle=gc(`rfP|${SKC[1]}|${rh|0}`,()=>{const g=cx.createLinearGradient(0,0,0,rh);g.addColorStop(0,SKC[1]+'30');g.addColorStop(1,SKC[1]+'00');return g});cx.beginPath();cx.arc(X,d,R*T,0,7);cx.fill()}
  cx.restore()}
 // 박자 막대(음악 스펙트럼처럼): 바닥 아래 빈 곳을 박마다 출렁이게. 세로 화면은 크게
 {const nb=PORT?14:28,bw2=W/nb,low=H-g0,mh=low*(PORT?0.45:0.4);cx.save();
  cx.fillStyle=gc(`bar|${hue2}|${H|0}|${mh|0}|${PORT}`,()=>{const eg=cx.createLinearGradient(0,H,0,H-mh);eg.addColorStop(0,`hsla(${hue2},100%,60%,0.05)`);eg.addColorStop(1,`hsla(${hue2},100%,70%,${PORT?0.5:0.36})`);return eg});
  for(let k=0;k<nb;k++){const lv=(0.3+0.7*hash(k*13+bi*7))*(0.25+0.75*pulse)+0.06*Math.sin(now*3+k),h2=Math.max(2,mh*Math.min(1,lv)),xx=k*bw2+bw2*0.18;cx.fillRect(xx,H-h2,bw2*0.64,h2)}
  if(state==='run'||state==='ready'){const bb=((bi%4)+4)%4,dr=Math.max(5,T*0.13),dy=PORT?g0+low*0.14:H-dr*3;for(let k=0;k<4;k++){const on=k===bb;cx.fillStyle=on?`hsla(${hue2},100%,75%,${0.55+pulse*0.45})`:'rgba(255,255,255,0.18)';cx.beginPath();cx.arc(W/2+(k-1.5)*dr*3.2,dy,dr*(on?1+pulse*0.5:0.8),0,7);cx.fill()}}
  cx.restore()}
 // 물체
 const t0=Math.floor(camX)-2,t1=Math.ceil(camX+W/T)+2,drawn=new Set();
 // 구덩이: 땅 조각 사이 빈 곳을 검은 낭떠러지 + 빨간 경고선으로 그린다(바닥 격자에 묻혀 안 보이던 문제)
 {const gs=[];for(let t=t0-8;t<=t1+8;t++){const bk=B[t];if(bk)for(const o of bk)if(o.k===0&&o.y<0&&!gs.includes(o))gs.push(o)}gs.sort((a,b)=>a.x-b.x);
  for(let k=0;k+1<gs.length;k++){const a=gs[k].x+gs[k].w,b=gs[k+1].x;if(b-a<0.5)continue;const X=sx(a),w=(b-a)*T;
   const pg=cx.createLinearGradient(0,g0,0,H);pg.addColorStop(0,'#000');pg.addColorStop(1,'#12000a');cx.fillStyle=pg;cx.fillRect(X,g0,w,H-g0);
   cx.fillStyle=`rgba(255,61,127,${0.55+pulse*0.45})`;cx.fillRect(X-1,g0,3,H-g0);cx.fillRect(X+w-2,g0,3,H-g0);
   cx.fillStyle='rgba(255,61,127,0.35)';cx.fillRect(X-4,g0,9,H-g0);cx.fillRect(X+w-5,g0,9,H-g0);
   const dg=cx.createLinearGradient(0,g0,0,g0+T*2.5);dg.addColorStop(0,'rgba(255,61,127,0.28)');dg.addColorStop(1,'rgba(255,61,127,0)');cx.fillStyle=dg;cx.fillRect(X+2,g0,w-4,T*2.5)}}
 for(let t=t0;t<=t1;t++){const bk=B[t];if(!bk)continue;for(const o of bk){if(drawn.has(o))continue;drawn.add(o);
  if(o.k===0){const X=sx(o.x),Y=sy(o.y+o.h),w=o.w*T,h=Math.min(o.h*T,H);
   if(o.y<0){cx.fillStyle=`hsla(${hue2},100%,60%,${0.5+pulse*0.5})`;cx.fillRect(X,Y-1,w,3);continue}
   const glow=12+pulse*8+bq*10;cx.save();cx.translate(X,Y);
   cx.fillStyle=gc(`blk|${hue}|${Math.round(h)}`,()=>{const g=cx.createLinearGradient(0,0,0,h);g.addColorStop(0,`hsl(${hue},70%,27%)`);g.addColorStop(Math.min(0.5,T/h),`hsl(${hue},65%,14%)`);g.addColorStop(1,`hsl(${hue},70%,5%)`);return g});cx.fillRect(0,0,w,h);
   cx.strokeStyle=`hsla(${hue2},100%,70%,0.22)`;cx.lineWidth=1;cx.beginPath();for(let k=1;k<o.w;k++){cx.moveTo(k*T,T*0.3);cx.lineTo(k*T,h-4)}for(let k=1;k<o.h;k++){cx.moveTo(4,k*T);cx.lineTo(w-4,k*T)}cx.stroke();
   cx.fillStyle=`hsla(${hue2},100%,80%,0.16)`;cx.fillRect(2,2,w-4,T*0.32);
   cx.strokeStyle=`hsla(${hue2},100%,62%,${0.1+glow/120})`;cx.lineWidth=glow*0.55;cx.strokeRect(1,1,w-2,h-2);cx.strokeStyle=`hsla(${hue2},100%,62%,0.3)`;cx.lineWidth=glow*0.25;cx.strokeRect(1,1,w-2,h-2);cx.strokeStyle=`hsl(${hue2},100%,${68+Math.min(1,bq)*20}%)`;cx.lineWidth=2;cx.strokeRect(1,1,w-2,h-2);
   cx.fillStyle=`hsl(${hue2},100%,86%)`;cx.fillRect(1,0,w-2,Math.max(3,T*0.07));cx.restore()}
  else if(o.k===1){const X=sx(o.x),Y=sy(o.y);
   cx.fillStyle='rgba(0,0,0,0.5)';cx.beginPath();cx.ellipse(X+T*0.5,Y+T*0.02,T*0.42,T*0.07,0,0,7);cx.fill();cx.fillStyle='rgba(255,61,127,0.22)';cx.beginPath();cx.ellipse(X+T*0.5,Y+T*0.02,T*0.55,T*0.1,0,0,7);cx.fill();
   cx.save();cx.translate(X,Y);cx.beginPath();cx.moveTo(T*0.12,0);cx.lineTo(T*0.5,-T*0.82);cx.lineTo(T*0.88,0);cx.closePath();
   cx.fillStyle=gc(`spk|${T}`,()=>{const g=cx.createLinearGradient(0,0,0,-T*0.82);g.addColorStop(0,'#b0124f');g.addColorStop(0.7,'#ff3d7f');g.addColorStop(1,'#fff0f6');return g});cx.shadowColor='#ff3d7f';cx.shadowBlur=(PORT?20:12)+pulse*10+bq*10;cx.fill();cx.shadowBlur=0;cx.strokeStyle='#ffd1e0';cx.lineWidth=PORT?2.4:1.5;cx.stroke();
   cx.fillStyle='rgba(255,255,255,0.28)';cx.beginPath();cx.moveTo(T*0.5,-T*0.82);cx.lineTo(T*0.88,0);cx.lineTo(T*0.6,0);cx.closePath();cx.fill();cx.restore()}
  else if(o.k===2){const X=sx(o.x),Y=sy(o.y);const bg=cx.createLinearGradient(0,Y,0,Y-T);bg.addColorStop(0,'rgba(255,210,63,0.35)');bg.addColorStop(1,'rgba(255,210,63,0)');cx.fillStyle=bg;cx.fillRect(X+T*0.1,Y-T,T*0.8,T);cx.fillStyle='#ffd23f';cx.fillRect(X+T*0.1,Y-T*0.18,T*0.8,T*0.18);cx.strokeStyle='#ffd23f';cx.lineWidth=3;
   for(let k=0;k<2;k++){const yy=Y-T*(0.35+k*0.3)-pulse*T*0.08;cx.globalAlpha=0.9-k*0.35;cx.beginPath();cx.moveTo(X+T*0.25,yy+T*0.12);cx.lineTo(X+T*0.5,yy-T*0.05);cx.lineTo(X+T*0.75,yy+T*0.12);cx.stroke()}cx.globalAlpha=1}}}
 // 최고 기록 깃발
 if(best>8&&sx(best)>-T&&sx(best)<W+T){const X=sx(best),Y=sy(0);cx.strokeStyle='#fff';cx.lineWidth=2;cx.beginPath();cx.moveTo(X,Y);cx.lineTo(X,Y-T*2.6);cx.stroke();cx.fillStyle='#fff';cx.beginPath();cx.moveTo(X,Y-T*2.6);cx.lineTo(X+T*0.8,Y-T*2.35);cx.lineTo(X,Y-T*2.1);cx.fill();
  cx.font=`700 ${Math.round(T*0.28)}px sans-serif`;cx.textAlign='left';cx.fillText('BEST',X+4,Y-T*2.7)}
 // 꼬리 + 통통이
 if((state!=='dead'||stopT>0)&&state!=='over'){for(let k=0;k<trail.length;k++){const p=trail[k],a=(k+1)/trail.length;if(DES==='whale'){const X0=sx(p[0]),Y0=sy(p[1]+R);cx.fillStyle=`hsla(${(200+k*14+performance.now()/20)%360},95%,72%,${a*0.6})`;cx.beginPath();cx.arc(X0,Y0,R*T*(0.25+a*0.45),0,7);cx.fill();if(k%2===0){cx.fillStyle=`rgba(255,255,255,${a*0.9})`;cx.fillRect(X0-2+Math.sin(k+performance.now()/200)*R*T*0.5,Y0-R*T*0.6,3,3)}continue}if(TRL){trailFx(cx,sx(p[0]),sy(p[1]+R),a,k,R*T,TRL);continue}cx.fillStyle=`hsla(${hue2},100%,70%,${a*0.35})`;cx.beginPath();cx.arc(sx(p[0]),sy(p[1]+R),R*T*(0.3+a*0.5),0,7);cx.fill()}
  const X=sx(x),Y=sy(P.y+R),sq=squash>0?squash:0,js=jst>0?jst:0,st=P.g?0:Math.min(0.12,Math.abs(P.vy)/160);
  const bb2=state==='run'?1+pulse*0.05:1;cx.save();cx.translate(X,Y+R*T*(sq*0.18-js*0.15));cx.scale((1+sq*0.15-js*0.12-st*0.5)*bb2,(1-sq*0.18+js*0.15+st)*bb2);
  cx.fillStyle=SKC[1]+'40';cx.beginPath();cx.arc(0,0,R*T*1.35,0,7);cx.fill();
  if(DES==='whale'){const r=R*T,w=Math.sin(performance.now()/160)*0.12;cx.fillStyle='#4b3df0';cx.strokeStyle='#e9fdff';cx.lineWidth=2;cx.beginPath();cx.moveTo(-0.85*r,0.1*r);cx.quadraticCurveTo(-1.35*r,-0.2*r,-1.6*r,(-0.75+w)*r);cx.quadraticCurveTo(-1.35*r,-0.15*r,-1.75*r,(0.15-w)*r);cx.quadraticCurveTo(-1.3*r,0.25*r,-0.85*r,0.4*r);cx.closePath();cx.fill();cx.stroke();
   if(!P.g){const t=performance.now()/1000;for(let k=0;k<5;k++){const a=-Math.PI/2+(k-2)*0.38,d=(1.5+((t*2+k*0.37)%1)*0.9)*r;cx.save();cx.translate(Math.cos(a)*d*0.8+0.2*r,-0.5*r+Math.sin(a)*d);cx.rotate(t*3+k);cx.fillStyle=k%2?'#ffd23f':'#aef7ff';cx.beginPath();for(let q=0;q<10;q++){const rr=(q%2?0.09:0.22)*r,aa=q*Math.PI/5;cx.lineTo(Math.cos(aa)*rr,Math.sin(aa)*rr)}cx.fill();cx.restore()}}}
  const og=cx.createRadialGradient(-R*T*0.3,-R*T*0.35,R*T*0.1,0,0,R*T);og.addColorStop(0,SKC[0]);og.addColorStop(0.45,SKC[1]);og.addColorStop(1,SKC[2]);
  // 읽힘: 배경과 색이 비슷하면(색상 차 45° 안, 정글 초록 등) 흰 테두리 빛, 세로 화면은 늘 빛(확대 대신)
  const dh=h=>Math.abs(((SKH-h)%360+540)%360-180),lowC=dh(hue)<45||dh(hue2)<45||(TH==='jungle'&&SKH>60&&SKH<180);
  if(lowC||PORT){cx.save();cx.shadowColor='#fff';cx.shadowBlur=lowC?12:9;cx.strokeStyle='rgba(255,255,255,0.9)';cx.lineWidth=2.5;cx.beginPath();cx.arc(0,0,R*T+2.5,0,7);cx.stroke();cx.restore()}
  cx.fillStyle=og;cx.beginPath();cx.arc(0,0,R*T,0,7);cx.fill();
  cx.strokeStyle='#0b1026';cx.lineWidth=2;cx.beginPath();cx.arc(0,0,R*T+1,0,7);cx.stroke();cx.strokeStyle='#ffffffcc';cx.lineWidth=1.3;cx.beginPath();cx.arc(0,0,R*T-0.7,0,7);cx.stroke();
  const r=R*T,blink=(Math.floor(performance.now()/1800)%3===0&&performance.now()%1800<120)?0.15:1;
  if(DES==='whale'){cx.fillStyle='rgba(214,200,255,0.35)';cx.beginPath();cx.ellipse(0.1*r,0.45*r,0.72*r,0.3*r,0,0,Math.PI);cx.fill();const tw=0.6+0.4*Math.sin(performance.now()/250),pts=[[-0.55,-0.35],[-0.25,-0.62],[0.05,-0.5],[-0.12,-0.2],[-0.48,-0.05]];cx.strokeStyle='rgba(255,255,255,0.6)';cx.lineWidth=1.2;cx.beginPath();pts.forEach((q,i)=>i?cx.lineTo(q[0]*r,q[1]*r):cx.moveTo(q[0]*r,q[1]*r));cx.stroke();cx.fillStyle=`rgba(255,255,255,${tw})`;for(const q of pts){cx.beginPath();cx.arc(q[0]*r,q[1]*r,0.07*r,0,7);cx.fill()}}
  else if(DES==='cat'){for(const e0 of [-0.6,0.12]){cx.fillStyle=SKC[1];cx.beginPath();cx.moveTo(e0*r,-0.72*r);cx.lineTo((e0+0.2)*r,-1.38*r);cx.lineTo((e0+0.52)*r,-0.86*r);cx.closePath();cx.fill();cx.strokeStyle='#ffffffcc';cx.lineWidth=2;cx.stroke();
    cx.fillStyle='#ff9ec4';cx.beginPath();cx.moveTo((e0+0.1)*r,-0.82*r);cx.lineTo((e0+0.21)*r,-1.18*r);cx.lineTo((e0+0.4)*r,-0.88*r);cx.closePath();cx.fill()}
   cx.strokeStyle='#ffffffcc';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(0.72*r,0.05*r);cx.lineTo(1.3*r,-0.08*r);cx.moveTo(0.72*r,0.18*r);cx.lineTo(1.3*r,0.26*r);cx.stroke()}
  else if(DES==='frog'){for(const ex of [-0.05,0.55]){cx.fillStyle=SKC[1];cx.beginPath();cx.arc(ex*r,-0.82*r,0.32*r,0,7);cx.fill();cx.strokeStyle='#ffffffcc';cx.lineWidth=2;cx.stroke();
    cx.fillStyle='#fff';cx.beginPath();cx.arc(ex*r,-0.84*r,0.22*r,0,7);cx.fill();cx.fillStyle='#0b1026';cx.beginPath();cx.ellipse((ex+0.06)*r,-0.84*r,0.11*r,0.13*r*blink,0,0,7);cx.fill()}
   cx.strokeStyle='#0b1026';cx.lineWidth=2.5;cx.beginPath();cx.arc(0.35*r,-0.05*r,0.42*r,0.35,Math.PI-0.35);cx.stroke()}
  else if(DES==='astro'){cx.fillStyle='rgba(200,240,255,0.13)';cx.beginPath();cx.arc(0,-0.05*r,1.28*r,0,7);cx.fill();cx.strokeStyle='#e9fdff';cx.lineWidth=3;cx.stroke();
   cx.strokeStyle='#ffffffaa';cx.lineWidth=2.5;cx.beginPath();cx.arc(0,-0.05*r,1.05*r,3.6,4.5);cx.stroke();
   cx.strokeStyle='#e9fdff';cx.lineWidth=2;cx.beginPath();cx.moveTo(0,-1.33*r);cx.lineTo(0,-1.7*r);cx.stroke();cx.fillStyle='#ff3d7f';cx.beginPath();cx.arc(0,-1.75*r,0.15*r,0,7);cx.fill()}
  else{cx.strokeStyle=SKC[0];cx.lineWidth=2;cx.beginPath();cx.moveTo(-R*T*0.2,-R*T*0.9);cx.quadraticCurveTo(-R*T*0.1,-R*T*1.5,R*T*0.25,-R*T*1.45);cx.stroke();cx.fillStyle='#ff3d7f';cx.beginPath();cx.arc(R*T*0.25,-R*T*1.45,R*T*0.16,0,7);cx.fill()}
  if(DES!=='frog'){cx.fillStyle='#0b1026';
  for(const ex of [0.12,0.52]){cx.beginPath();cx.ellipse(R*T*ex,-R*T*0.12,R*T*0.13,R*T*0.22*blink,0,0,7);cx.fill()}
  cx.fillStyle='#fff';for(const ex of [0.16,0.56]){cx.beginPath();cx.arc(R*T*ex,-R*T*0.2,R*T*0.05,0,7);cx.fill()}}
  cx.fillStyle='#ff9ec4aa';cx.beginPath();cx.ellipse(R*T*0.7,R*T*0.2,R*T*0.12,R*T*0.07,0,0,7);cx.fill();
  if(state==='dead'){cx.fillStyle='rgba(255,255,255,0.75)';cx.beginPath();cx.arc(0,0,R*T*1.08,0,7);cx.fill()}
  cx.restore()}
 for(const p of parts){cx.fillStyle=p.c;cx.globalAlpha=Math.max(0,Math.min(1,p.l));const X=sx(p.x),Y=sy(p.y);if(p.sh==='txt'){cx.font=`900 ${Math.round(Math.max(16,T*0.7))}px sans-serif`;cx.textAlign='center';cx.lineWidth=4;cx.strokeStyle='rgba(0,0,0,0.7)';cx.strokeText('딱!',X,Y);cx.fillStyle='#fff';cx.fillText('딱!',X,Y)}else if(p.sh==='dot'){cx.beginPath();cx.arc(X,Y,p.s*T/150,0,7);cx.fill()}else if(p.sh==='shard'){cx.globalCompositeOperation='lighter';cx.save();cx.translate(X,Y);const z=p.s*T/40;if(p.gl){const gz=z*2.6;cx.drawImage(glowSpr(p.gl),-gz,-gz,gz*2,gz*2)}cx.rotate(p.r+=p.vr*0.016);cx.beginPath();cx.moveTo(-z,-z*0.5);cx.lineTo(z,-z*0.2);cx.lineTo(z*0.2,z*0.7);cx.closePath();cx.fill();cx.restore();cx.globalCompositeOperation='source-over'}
  else if(p.sh==='glow'){const q=Math.max(0,p.l/p.l0),z=R*T*(3+5*(1-q))*p.s;cx.globalCompositeOperation='lighter';cx.globalAlpha=q;cx.drawImage(glowSpr(p.c),X-z,Y-z,z*2,z*2);cx.globalCompositeOperation='source-over'}else if(p.sh==='ring2'){const q=Math.max(0,p.l/p.l0);cx.strokeStyle=p.c;cx.lineWidth=Math.max(0.5,6*q);cx.beginPath();cx.arc(X,Y,R*T*(1+3*(1-q)),0,7);cx.stroke()}else if(p.sh==='boom'){const k=(1-p.l)*T*3.2*p.s;cx.strokeStyle=p.c;cx.lineWidth=Math.max(1,T*0.12*p.l);cx.beginPath();cx.arc(X,Y,k,0,7);cx.stroke()}else if(!p.sh)cx.fillRect(X-p.s/2,Y-p.s/2,p.s,p.s);else fxDraw(p,X,Y)}cx.globalAlpha=1;
 if(flash>0){cx.fillStyle=`rgba(255,61,127,${flash*0.18})`;cx.fillRect(0,0,W,H)}if(wfl>0){const q=Math.min(1,wfl/0.09);cx.fillStyle=`rgba(255,255,255,${0.25*q})`;cx.fillRect(0,0,W,H);
  // 부딪힌 곳에서 퍼지는 스킨 색 섬광(반지름 250px, α0.6): 화면 전체를 하얗게 덮지 않아 무엇에 부딪혔는지 첫 프레임부터 보임(비평 r3 지적 4)
  const hc=hsl2rgbHex(SKC[1]).join(','),rr=250*(PORT?0.8:1)*(1.15-0.3*q);cx.globalCompositeOperation='lighter';cx.globalAlpha=0.6*q;cx.drawImage(glowSpr(`rgba(${hc},1)`),sx(x)-rr,sy(P.y+R)-rr,rr*2,rr*2);cx.globalAlpha=1;cx.globalCompositeOperation='source-over'}
 if(xf){const q=tk/0.5,bw=W*0.28,bx=-bw+q*(W+bw*2);cx.save();cx.translate(bx,0);cx.globalAlpha=0.5*(1-q*0.6);cx.fillStyle=gc(`swp|${hue2}|${bw|0}`,()=>{const g=cx.createLinearGradient(-bw/2,0,bw/2,0);g.addColorStop(0,`hsla(${hue2},100%,75%,0)`);g.addColorStop(0.5,`hsla(${hue2},100%,85%,0.6)`);g.addColorStop(1,`hsla(${hue2},100%,75%,0)`);return g});cx.fillRect(-bw/2,0,bw,H);cx.restore()}
 cx.restore();
 // HUD
 if(state!=='title'&&state!=='over'){const fs=Math.round(Math.max(14,Math.min(30,H*(PORT?0.045:0.06)))),hy=PORT?g0+(H-g0)*0.3:12;cx.textAlign='center';cx.font=`800 ${fs}px sans-serif`;cx.fillStyle='#fff';cx.shadowColor='#000';cx.shadowBlur=6;
  cx.fillText(Math.floor(Math.max(0,x))+'m',W/2,fs+hy);cx.font=`600 ${Math.round(fs*0.55)}px sans-serif`;cx.fillStyle='#cfefff';
  cx.fillText(shownBest?`시도 ${attempts} · 오늘 최고 ${shownBest}m · ${bpmAt(x)} BPM`:`시도 ${attempts} · ${bpmAt(x)} BPM`,W/2,fs*1.75+hy);
  const pr=(x%SEC)/SEC,bw=Math.min(W*0.5,360);cx.fillStyle='#ffffff22';cx.fillRect(W/2-bw/2,fs*2.2+hy,bw,4);cx.fillStyle=`hsl(${hue2},100%,65%)`;cx.fillRect(W/2-bw/2,fs*2.2+hy,bw*pr,4);cx.shadowBlur=0;
  if(H>W*1.1&&state==='ready'){cx.font=`700 ${Math.round(fs*0.6)}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText('📱 가로로 돌리면 더 넓게 보여요',W/2,H*0.3)}
  if(state==='ready'){cx.font=`900 ${fs*1.6}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText('준비!',W/2,H*0.45)}
  if(x>2&&x<SEC*0.12&&attempts<=2&&state==='run'){cx.font=`700 ${Math.round(fs*0.7)}px sans-serif`;cx.fillStyle='#fff';cx.fillText(COARSE?'화면을 누르면 점프!':'스페이스바·클릭으로 점프!',W/2,PORT?Math.max(g0+fs*1.1,hy-fs*0.15):H*0.42)}
  if(secT>0&&state==='run'){const k=1.6-secT,sc3=k<0.15?0.6+k/0.15*0.5:k<0.3?1.1-(k-0.15)/0.15*0.1:1;cx.save();cx.globalAlpha=Math.min(1,secT*2);cx.translate(W/2,H*0.36);cx.scale(sc3,sc3);cx.font=`900 ${Math.round(Math.min(fs*1.3,W/11))}px sans-serif`;cx.fillStyle=`hsl(${hue2},100%,72%)`;cx.shadowColor=`hsl(${hue2},100%,60%)`;cx.shadowBlur=20;cx.lineWidth=5;cx.strokeStyle='rgba(0,0,0,0.75)';cx.strokeText('구간 '+(sec+1)+' · 빨라진다!',0,0);cx.fillText('구간 '+(sec+1)+' · 빨라진다!',0,0);cx.restore();if(k<0.2){cx.fillStyle=`hsla(${hue2},100%,70%,${(0.2-k)*0.9})`;cx.fillRect(0,0,W,H)}}
  if(msT>0&&state==='run'&&secT<=0){cx.save();cx.globalAlpha=Math.min(1,msT*2);cx.font=`900 ${Math.round(fs*0.8*(1+0.25*Math.max(0,msT-0.8)*5))}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText(msTxt,W/2,fs*3.2+hy);cx.restore()}}
 else if(state==='title'){const fs=Math.round(Math.max(18,Math.min(44,H*0.1)));cx.textAlign='center';cx.font=`900 ${fs}px sans-serif`;cx.fillStyle='#fff';cx.shadowColor='#22d3ee';cx.shadowBlur=18;cx.fillText('통통 네온런',W/2,H*0.26);cx.shadowBlur=0;
  cx.font=`600 ${Math.round(fs*0.4)}px sans-serif`;cx.fillStyle='#cfefff';cx.fillText(best?`오늘 최고 ${best}m · 오늘의 코스 ${KST.slice(5)}`:`오늘의 코스 ${KST.slice(5)} · 박자에 맞춰 점프!`,W/2,H*0.26+fs*0.8);if(H>W*1.1){cx.font=`700 ${Math.max(14,Math.round(fs*0.42))}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText('📱 가로로 돌리면 더 넓게 보여요',W/2,H*0.26+fs*1.6,W-24)}}
 if(state==='paused'){cx.fillStyle='#07031a';cx.fillRect(0,0,W,H);const fs=Math.round(Math.max(18,Math.min(40,H*0.08)));cx.textAlign='center';cx.fillStyle='#fff';cx.font=`900 ${fs}px sans-serif`;cx.fillText('일시정지',W/2,H*0.3);
  cx.font=`600 ${Math.round(fs*0.5)}px sans-serif`;cx.fillStyle='#cfefff';cx.fillText(`${Math.floor(Math.max(0,x))}m · 이번 판 남은 일시정지 ${pauseUsed?0:1}번`,W/2,H*0.3+fs*0.9,W-32);cx.fillText('이어 달리면 3초 뒤 출발',W/2,H*0.3+fs*1.6,W-32)}
 if(state==='count'){const n=Math.ceil(readyT),fs=Math.round(Math.max(40,Math.min(120,H*0.25)));cx.fillStyle='rgba(7,3,26,0.45)';cx.fillRect(0,0,W,H);cx.textAlign='center';cx.font=`900 ${fs}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText(String(n),W/2,H*0.5)}
 if(state==='over'){cx.fillStyle='rgba(7,3,26,0.78)';cx.fillRect(0,0,W,H);const fs=Math.round(Math.max(36,Math.min(96,H*0.16)));cx.textAlign='center';
  cx.font=`700 ${Math.round(fs*0.3)}px sans-serif`;cx.fillStyle='#ff3d7f';cx.fillText(newBest?'★ 오늘 최고 기록! ★':'꽈당! 여기까지 달렸어요',W/2,H*0.17);
  cx.font=`900 ${fs}px sans-serif`;cx.fillStyle=newBest?'#ffd23f':'#fff';cx.shadowColor=newBest?'#ffd23f':'#22d3ee';cx.shadowBlur=18;cx.fillText(lastDist+'m',W/2,H*0.17+fs*1.05);cx.shadowBlur=0;
  cx.font=`600 ${Math.round(fs*0.24)}px sans-serif`;cx.fillStyle='#cfefff';cx.fillText(`오늘 최고 ${best}m · 시도 ${attempts}번`,W/2,H*0.17+fs*1.5);
  {const k=performance.now()-overT;if(k>400){const hs=Math.max(14,Math.round(fs*0.22)),y1=H*0.17+fs*1.5,y2=H*0.58-Math.max(26,H*0.04);cx.globalAlpha=Math.min(1,(k-400)/250)*(0.75+0.25*Math.sin(k/260));cx.font=`700 ${hs}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText(COARSE?'화면 탭으로 바로 다시':'스페이스·화면 탭으로 바로 다시',W/2,Math.max(y1+hs*1.6,(y1+y2)/2+hs*0.4),W-24);cx.globalAlpha=1}}}
}
// 디자인 스킨별 점프·착지 효과(겉모습만, 판정·속도 동일)
function fxDraw(p,X,Y){const r=p.s*T/26;
 if(p.sh==='paw'){cx.beginPath();cx.ellipse(X,Y+r*0.15,r*0.5,r*0.42,0,0,7);cx.fill();for(const [a,b] of [[-0.5,-0.35],[-0.18,-0.62],[0.18,-0.62],[0.5,-0.35]]){cx.beginPath();cx.arc(X+a*r,Y+b*r,r*0.17,0,7);cx.fill()}}
 else if(p.sh==='ring'){const k=1+(1-p.l)*2.6;cx.strokeStyle=p.c;cx.lineWidth=2;cx.beginPath();cx.ellipse(X,Y,r*k,r*k*0.32,0,0,7);cx.stroke()}
 else if(p.sh==='puff'){const k=1+(1-p.l)*1.5;cx.beginPath();cx.arc(X,Y,r*k*0.5,0,7);cx.fill()}
 else if(p.sh==='star'){cx.save();cx.translate(X,Y);cx.rotate(p.l*6);cx.beginPath();for(let q=0;q<10;q++){const rr=(q%2?0.2:0.5)*r,aa=q*Math.PI/5;cx.lineTo(Math.cos(aa)*rr,Math.sin(aa)*rr)}cx.fill();cx.restore()}
 else if(p.sh==='heart'){const h=r*0.5;cx.beginPath();cx.moveTo(X,Y+h);cx.bezierCurveTo(X-h*1.6,Y-h*0.2,X-h*0.6,Y-h*1.2,X,Y-h*0.4);cx.bezierCurveTo(X+h*0.6,Y-h*1.2,X+h*1.6,Y-h*0.2,X,Y+h);cx.fill()}}
function skinFx(k){const x=px(),y=P.y,add=o=>parts.push(Object.assign({x,y,vx:0,vy:0,l:1,s:6,c:SKC[1]},o)),rnd=Math.random;
 if(DES==='cat'){if(k==='land'){add({sh:'paw',x:x-0.25,s:14,c:'#ff9ec4',g:0,l:0.9});add({sh:'paw',x:x+0.25,s:14,c:'#ff9ec4',g:0,l:0.9})}else for(let i=0;i<3;i++)add({sh:'heart',x:x-0.2+i*0.2,y:y+R,vx:-1+i,vy:4+rnd()*2,s:12,c:'#ff5fa2',g:0.3});return}
 if(DES==='frog'){if(k==='land'){add({sh:'ring',s:14,c:'#7fd4ff',g:0});add({sh:'ring',s:8,c:'#bff0ff',g:0,l:0.8})}for(let i=0;i<6;i++)add({x:x+(rnd()-0.5)*0.6,y:y+0.1,vx:(rnd()-0.5)*5,vy:3+rnd()*4,s:5,c:i%2?'#7fd4ff':'#3ddc84'});return}
 if(DES==='astro'){if(k==='jump'){for(let i=0;i<6;i++)add({sh:'puff',x:x-0.2+(rnd()-0.5)*0.4,y:y+0.15,vx:-2-rnd()*3,vy:(rnd()-0.3)*1.5,s:12,c:'rgba(230,240,255,0.75)',g:0});for(let i=0;i<8;i++)add({x:x-0.1,y:y+0.2,vx:-3-rnd()*4,vy:rnd()*2,s:6,c:i%2?'#ff8a3d':'#ffd23f',g:0.2})}else for(let i=0;i<4;i++)add({sh:'puff',x:x+(i-1.5)*0.3,vx:(i-1.5)*1.2,vy:0.5,s:10,c:'rgba(200,210,230,0.55)',g:0});return}
 if(DES==='whale'){const n=k==='jump'?7:5;for(let i=0;i<n;i++)add({sh:'star',y:y+R*(k==='jump'?2:0.3),vx:(i-(n-1)/2)*(k==='jump'?1.6:2.6),vy:k==='jump'?7+rnd()*2:2+rnd()*2,s:12,c:i%2?'#ffd23f':'#aef7ff',g:0.6});return}
 if(k==='land')for(let i=0;i<5;i++)add({vx:(rnd()-0.5)*6,vy:1+rnd()*2,s:4,c:SKC[0],l:0.6})}
// ── 진행
let SKH=188,SKC=['#e9fdff','#22d3ee','#0e7490'],DES='base',TH='base',TRL='',CHIP=false;// 2단계: 배경 테마·꼬리 효과·8비트 사운드 팩(모두 겉모습·소리만)
// 출석 보너스 '내 네온 색'·디자인 스킨(겉모습만, 판정 동일)
function reset(){try{if(window.Bonus){SKC=Bonus.skin().c;DES=Bonus.design('tongtong');TH=Bonus.theme('tongtong');TRL=Bonus.trail();CHIP=Bonus.sound()==='chip';if(DES==='whale')SKC=['#9fd8ff','#4b5dff','#6a2bd8'];else if(DES==='cat')SKC=['#fff1df','#ff9a3c','#c2410c'];else if(DES==='frog')SKC=['#eaffd8','#3ddc84','#15803d'];else if(DES==='astro')SKC=['#ffffff','#dbe7ff','#6b7fae']}}catch(e){}
 if(DEBUG){const q=new URLSearchParams(location.hash.replace(/^#ttdebug&?/,''));if(q.get('des'))DES=q.get('des');if(q.get('th'))TH=q.get('th');if(DES==='whale')SKC=['#9fd8ff','#4b5dff','#6a2bd8'];else if(DES==='cat')SKC=['#fff1df','#ff9a3c','#c2410c'];else if(DES==='frog')SKC=['#eaffd8','#3ddc84','#15803d'];else if(DES==='astro')SKC=['#ffffff','#dbe7ff','#6b7fae']}{const [r,g,b]=hsl2rgbHex(SKC[1]).map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;SKH=d<0.05?-999:mx===r?60*(((g-b)/d+6)%6):mx===g?60*((b-r)/d+2):60*((r-g)/d+4)}stopT=0;dsh=0;wfl=0;
 P={i:0,y:0,vy:0,g:true};SAFE=[];acc=0;lastSec=0;secT=0;msT=0;shake=0;hit=0;trail=[];squash=0;camY=0;lastN=-1;buf=0}
function tick(){
 const wasG=P.g,jump=P.g&&(held||buf>0)||(DEBUG&&window.__ttBot&&bot());buf-=STEP;
 const ok=sim(P,jump,0);if(jump)sfx.jump();if(P.pad){P.pad=0;sfx.pad()}
 if(!wasG&&P.g){squash=1;skinFx('land');for(let k=0;k<7;k++){const d=k<3?-1:1;parts.push({sh:'puff',x:px()+d*(0.15+Math.random()*0.25),y:P.y+0.05,vx:d*(1.5+Math.random()*2.5),vy:0.4+Math.random()*1.2,g:0,l:0.5,s:7+Math.random()*5,c:'rgba(220,235,255,0.45)'})}const ph=(x0=>x0-Math.floor(x0))(px()/4);if(ph<0.12||ph>0.88){parts.push({sh:'boom',x:px(),y:P.y,vx:0,vy:0,g:0,l:1,s:0.45,c:'#ffd23f'},{sh:'txt',x:px(),y:P.y+1.6,vx:0,vy:1.5,g:0,l:0.7,s:1,c:'#ffd23f'})}}if(jump&&wasG){skinFx('jump');jst=1}
 if(!ok){die();return}
 const x=px();if(P.i%3===0){trail.push([x,P.y]);if(trail.length>10)trail.shift()}
 if(P.g&&P.i%6===0){SAFE.push(clone(P));if(SAFE.length>80)SAFE.shift()}
 ensure(x+90);
 const sc2=Math.floor(x/SEC);if(sc2>lastSec){lastSec=sc2;secT=1.6;sfx.sec()}else if(Math.floor(x/100)>Math.floor((x-DX)/100)&&x>50){msT=1;msTxt=Math.floor(x/100)*100+'m!'}
}
function bot(){if(!P.g)return false;const w=clone(P);let ok=sim(w,false,0),c=0;while(ok&&!w.g&&c++<400)ok=sim(w,false,0);return !(ok&&solve([w],px()+30,0,false).length)}
// 터짐: 스킨 색(c[1]~c[2] 섞음) 빛 파편 40개('lighter'+빛), 일부는 바닥에서 한 번 튐 + 스킨 색 빛 번짐 + 고리
function burst(){const x=px(),y=P.y+R,gp=(900/T)/20,a1=hsl2rgbHex(SKC[1]),a2=hsl2rgbHex(SKC[2]);
 parts.push({sh:'boom',x,y,vx:0,vy:0,g:0,l:1,s:1,c:'#ffffff'},{sh:'glow',x,y,vx:0,vy:0,g:0,l:0.4,l0:0.4,s:1,c:`rgba(${a1.join(',')},0.9)`},{sh:'ring2',x,y,vx:0,vy:0,g:0,l:0.7,l0:0.7,s:1,c:SKC[1]});
 const gl=`rgba(${a1.join(',')},0.55)`;for(let k=0;k<40;k++){const a=Math.random()*Math.PI*2,v=4+Math.random()*11,t=Math.random()*0.6;parts.push({sh:'shard',x,y,vx:Math.cos(a)*v,vy:Math.abs(Math.sin(a))*v*0.9+3,l:0.75+Math.random()*0.2,s:6+Math.random()*9,g:gp,bo:k%3===0?1:0,r:Math.random()*7,vr:(Math.random()-0.5)*20,c:k%7===6?'#ffffff':mixc(a1,a2,t),gl:gl})}}
const hsl2rgbHex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function die(){twoTapClear();state='dead';deadT=0.85;stopT=0.07;flash=1;sfx.die();const x=px(),dist=Math.floor(x);if(dist>=500&&!DEBUG&&window.Bonus)Bonus.ach('tt500');
 // 맞는 순간 70ms 멈춤(히트스톱: 하얗게 된 통통이 + 흰 섬광 α0.5) → 터짐(burst)
 dsh=0.3;wfl=0.16;hit=0;try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}
 lastDist=dist;newBest=dist>best&&best>0;if(dist>best){best=dist;try{localStorage.setItem('tt_best_'+KST,best)}catch(e){}}
 held=false;if(!DEBUG){try{window.nrPlay&&nrPlay('tongtong',dist)}catch(e){}if(window.Bonus)Bonus.played('tongtong')}submit()}
// 죽으면 멈추고 결과 화면: 거리·오늘 최고·다시 시작(가운데)·공유·순위. 버튼을 눌러야 새 판 시작.
function over(){state='over';overT=performance.now();try{if(IOS&&attempts===1&&!navigator.standalone&&!localStorage.getItem('tt_ios_tip')){localStorage.setItem('tt_ios_tip','1');$('tt-ios').style.display='block';setTimeout(()=>$('tt-ios').style.display='none',6000)}}catch(e){}$('tt-go').hidden=false;$('tt-go').textContent='↻ 다시 시작';$('tt-ov').style.display='flex';
 const co=$('tt-co');co.hidden=contUsed||DEBUG||!window.Bonus;if(!co.hidden)co.textContent='🪙3 이어 달리기 (보유 '+Bonus.coins()+')';draw()}
// 이어 달리기: 코인 3개로 죽은 곳 바로 앞 안전한 지점에서 다시(한 판에 1번). 거리는 이어서 셈.
function cont(){if(state!=='over'||contUsed)return;if(!Bonus.spend(3)){Bonus.toast('🪙 코인이 모자라요. 출석·미션으로 모아요!');return}contUsed=true;
 // 실제로 밟고 지나온 땅 중 죽은 곳에서 2칸 이상 앞 + 거기서 살아 나갈 길이 있는(검사기 통과) 지점. 없으면 조각 시작점
 let cp=null;for(let k=SAFE.length-1;k>=0&&!cp;k--){const c=SAFE[k];if(c.i*DX<lastDist-2&&solve([c],c.i*DX+16,0.05,false).length)cp=c}
 if(!cp){cp=CPS[0];for(const c of CPS)if(c.i*DX<lastDist-1)cp=c}P=clone(cp);lastSec=Math.floor(px()/SEC);acc=0;trail=[];squash=0;held=false;lastN=Math.floor(px());
 $('tt-go').hidden=true;$('tt-ov').style.display='none';state='count';readyT=3;padUI()}
function shareBest(){shareText('5락실 통통 네온런 '+KST.slice(5)+'\n🎵 오늘 코스 '+best+'m 달렸어요. 이겨 볼래?\n'+challengeUrl(best))}
function submit(){if(DEBUG||best<=subBest||!window.submitScore)return;subBest=best;lastSub=performance.now();submitScore(best)}
function restart(){twoTapClear();reset();attempts++;shownBest=best;pauseUsed=false;contUsed=false;padUI();state='run'}
// 일시정지: 한 번 달릴 때(시도마다) 직접 멈춤 1회. 탭 전환·전화 같은 자동 멈춤은 횟수에 안 셈. 멈춘 동안 코스를 가리고, 이어 달릴 때 3-2-1.
function pause(auto){if(state!=='run'&&state!=='ready'&&state!=='count')return;if(!auto){if(pauseUsed||state!=='run')return;pauseUsed=true}state='paused';held=false;$('tt-go').hidden=false;$('tt-go').textContent='▶ 이어 달리기';padUI();draw()}
function padUI(){const b=$('tt-pa');if(!b)return;b.disabled=pauseUsed;b.style.opacity=pauseUsed?0.35:1;b.title=pauseUsed?'이번 판 일시정지를 이미 썼어요':'일시정지(한 판에 1번)'}
let last=0,raf=0;
const iosEl=$('tt-ios')||{style:{}};
function frame(now){raf=requestAnimationFrame(frame);{const pl=state==='run'||state==='ready'||state==='count';window.__toastHold=pl||iosEl.style.display==='block';// 아이폰 안내가 떠 있는 동안은 알림을 쌓아 둠(한 번에 하나만, 비평 r3 지적 6)
 window.__toastBottom=pl?110:0}const rdt=Math.min(0.05,(now-last)/1000||0);last=now;
 if(state==='run'){acc+=rdt*kAt(px());let n=0;while(acc>=STEP&&n++<40){acc-=STEP;tick();if(state!=='run')break}music(px())}
 else if(state==='dead'){if(stopT>0){stopT-=rdt;if(stopT<=0)burst()}deadT-=rdt;if(deadT<=0)over()}
 else if(state==='ready'){readyT-=rdt;if(readyT<=0)state='run'}
 else if(state==='count'){readyT-=rdt;if(readyT<=0)state='run'}
 shake=Math.max(0,shake-rdt*2.2);secT=Math.max(0,secT-rdt);msT=Math.max(0,msT-rdt);if(stopT<=0)dsh=Math.max(0,dsh-rdt);wfl=Math.max(0,wfl-rdt);let pdt=stopT>0?0:rdt;if(hit>0){hit-=rdt;pdt=rdt*0.25}
 squash=Math.max(0,squash-rdt*10);jst=Math.max(0,jst-rdt*12.5);flash=Math.max(0,flash-rdt*3);
 for(const p of parts){p.vy-=20*(p.g===undefined?1:p.g)*pdt;p.x+=p.vx*pdt;p.y+=p.vy*pdt;if(p.bo&&p.y<0&&p.vy<0&&p.y>-1){p.y=0;p.vy*=-0.5;p.vx*=0.7;p.bo=0}p.l-=(p.l0?1:1.4)*pdt}parts=parts.filter(p=>p.l>0);
 const ty=Math.max(0,P.y-2.2);camY+=(ty-camY)*Math.min(1,rdt*5);
 draw()}
// ── 시작·종료·전체 화면
function full(){if(!COARSE)return;const el=document.documentElement;try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen({navigationUI:'hide'}).then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}catch(e){}}
function go(){audio();full();document.querySelectorAll('.btoast').forEach(d=>{if(d.style.top!=='64px')d.style.bottom='calc(110px + env(safe-area-inset-bottom))'});cab.classList.add('on');document.documentElement.style.overflow='hidden';$('tt-go').hidden=true;$('tt-ov').style.display='none';$('tt-ios').style.display='none';
 ensure(200);size();
 if(state==='title'){reset();attempts++;pauseUsed=false;contUsed=false;state='ready';readyT=0.7}else if(state==='paused'){state='count';readyT=3}else if(state==='over'){restart();state='ready';readyT=0.5}
 padUI()
 cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(frame)}
/* 판 도중 판을 버리는 단추는 두 번 탭(BK 12/14, AGENTS 0장 21): 첫 탭은 누른 단추 글자만 2초간 '한 번 더!'로 바꾸고(판은 계속), 2초 안에 다시 누르면 true.
   안내를 단추 안에 넣어 점수·시간 칸을 가리지 않음. 단추 크기는 그대로 고정(줄 밀림 없음), 글자 12px 이상. 판이 끝나거나 새 판이 시작되면 twoTapClear() 로 원래대로. */
const TT_ON = new Set();
function twoTapOff(el) { if (!el._tt) return; clearTimeout(el._tt.tm); el.innerHTML = el._tt.html; el.style.cssText = el._tt.css; if (el._tt.ti == null) el.removeAttribute('title'); else el.setAttribute('title', el._tt.ti); el._tt = null; TT_ON.delete(el); }
function twoTapClear() { TT_ON.forEach(twoTapOff); }
function twoTap(el, msg) {
  if (el._tt) { twoTapOff(el); return true; }
  twoTapClear();
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
  el._tt = { html: el.innerHTML, css: el.style.cssText, ti: el.getAttribute('title') };
  el.style.boxSizing = 'border-box'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px'; el.style.minWidth = el.style.maxWidth = r.width + 'px';  // flex 는 건드리지 않음(세로 줄 flex 에선 flex-basis 가 높이가 됨)
  el.style.overflow = 'hidden'; el.style.whiteSpace = 'normal'; el.style.wordBreak = 'keep-all'; el.style.color = '#ffb36b'; el.style.borderColor = '#ff4fa3';  /* 경고색(분홍 테·주황 글자): 고른 단추(on)의 노랑과 다르게 */
  el.setAttribute('title', msg);  // aria-label(예: '나가기')은 그대로 둠
  const small = r.width < 64;  // 작은 ✕ 단추: 두 줄로 '한 번 / 더!'
  el.innerHTML = small ? '한 번<br>더!' : '한 번 더!';
  el.style.fontSize = Math.max(12, Math.min(parseFloat(cs.fontSize) || 13, small ? 12 : 14)) + 'px'; el.style.lineHeight = small ? '1.05' : cs.lineHeight; if (small) el.style.padding = '0';
  if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) { el.style.fontSize = '12px'; el.style.paddingLeft = el.style.paddingRight = '2px'; }
  TT_ON.add(el); el._tt.tm = setTimeout(() => twoTapOff(el), 2000);
  return false;
}
function exit(){twoTapClear();cancelAnimationFrame(raf);window.__toastHold=false;window.__toastBottom=0;submit();state='title';$('tt-ov').style.display='none';reset();cab.classList.remove('on');document.documentElement.style.overflow='';$('tt-go').hidden=false;$('tt-go').textContent='▶ 다시 달리기';
 try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}
 $('tt-msg').textContent=best?`오늘 최고 ${best}m (시도 ${attempts}번) `:'';if(best){const b=document.createElement('button');b.className='share';b.type='button';b.textContent='결과 공유';
  b.onclick=()=>shareText('5락실 통통 네온런 '+KST.slice(5)+'\n🎵 오늘 코스 '+best+'m 달렸어요. 이겨 볼래?\n'+challengeUrl(best));$('tt-msg').appendChild(b)}
 setTimeout(()=>{size();const rb=document.getElementById('rankbox');if(rb&&best)rb.scrollIntoView({behavior:'smooth',block:'center'})},60)}
$('tt-go').onclick=e=>{e.stopPropagation();go()};
window.__pgBusy=()=>state==='run'||state==='paused'||state==='count';// 판 중 머리띠 링크도 두 번 탭(build.py, BK 12/15)
$('tt-x').onclick=e=>{e.stopPropagation();if((state==='run'||state==='paused'||state==='count')&&!twoTap($('tt-x'),'한 번 더 누르면 나가기 (지금 판은 끝나요)'))return;exit()};
{const ix=$('tt-iosx');if(ix)ix.onclick=e=>{e.stopPropagation();$('tt-ios').style.display='none'}}
$('tt-sh').onclick=e=>{e.stopPropagation();shareBest()};
$('tt-co').onclick=e=>{e.stopPropagation();cont()};
$('tt-rk').onclick=e=>{e.stopPropagation();exit()};
function muteUI(){$('tt-mu').textContent=muted?'🔇':'🔊'}muteUI();
$('tt-mu').onclick=e=>{e.stopPropagation();muted=!muted;try{localStorage.setItem('tt_mute',muted?'1':'0')}catch(x){}if(master)master.gain.value=muted?0:0.5;muteUI()};
const press=()=>{if(state==='run'||state==='ready'){held=true;buf=0.12}else if(state==='over'&&performance.now()-overT>400){held=false;go()}};
cab.addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON')return;if(!cab.classList.contains('on'))return;e.preventDefault();press()});
addEventListener('pointerup',()=>held=false);addEventListener('pointercancel',()=>held=false);
addEventListener('keydown',e=>{if(!cab.classList.contains('on')){
  // 첫 화면: 게임 상자가 보이면 스페이스·엔터·↑ 가 페이지 스크롤 대신 게임 시작
  if(state==='title'&&(e.code==='Space'||e.code==='Enter'||e.code==='ArrowUp')&&!e.repeat){const t=e.target,tg=t&&t.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||(t&&t.isContentEditable))return;if(tg==='BUTTON'&&t.id!=='tt-go'&&e.code!=='ArrowUp')return;const r=cab.getBoundingClientRect();if(r.bottom>40&&r.top<innerHeight-40){e.preventDefault();go()}}return}
 if(e.code==='Space'&&state==='over'){e.preventDefault();if(!e.repeat)press();return}if(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW'){e.preventDefault();if(!e.repeat)press();held=true}else if(e.code==='Enter'&&state==='over'){e.preventDefault();go()}else if(e.code==='KeyP')pause(false);else if(e.code==='Escape'){if(state==='over')exit();else pause(false)}});
addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW')held=false});
cab.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause(true);submit()}});
addEventListener('blur',()=>{if(cab.classList.contains('on'))pause(true)});
$('tt-pa').onclick=e=>{e.stopPropagation();pause(false)};
addEventListener('pagehide',submit);
document.addEventListener('fullscreenchange',()=>setTimeout(size,50));
if(window.ResizeObserver)new ResizeObserver(()=>size()).observe(cab);else addEventListener('resize',size);
// 첫 화면: 코스 앞부분을 미리 만들어 둔다(시작할 때 끊김 방지)
const warm=()=>{ensure(260);size()};if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:1200});else setTimeout(warm,300);
size();
// 디버그 전용 '보통 사람 봇': 살 수 있는 점프 구간 가운데를 노리되 사람 손 오차(정규분포 sig 단계, 1단계=1/120박)를 더해 굴리고 죽은 거리(m)를 돌려준다. 난이도·지루함을 숫자로 재는 용도.
function casualRun(sd,sig,maxX){let r=seeded('cas'+sd),gs=()=>{let u=0;for(let k=0;k<6;k++)u+=r();return (u-3)*Math.SQRT2};const s={i:0,y:0,vy:0,g:true};let plan=-1;
 const land=w=>{let ok=true,c=0;while(ok&&!w.g&&c++<400)ok=sim(w,false,0);return ok&&w.g};
 const safe=w=>solve([w],w.i*DX+30,0,false).length>0;
 const must=w=>{const w2=clone(w);sim(w2,false,0);return !(land(w2)&&safe(w2))||!w2.g&&false};
 const canJ=w=>{const w2=clone(w);if(!sim(w2,true,0))return false;return land(w2)&&safe(w2)};
 let skip=0;
 while(s.i*DX<maxX){ensure(s.i*DX+90);let j=false;
  if(s.g&&plan<0&&skip--<=0){const w=clone(s),ws=[];let last=-1;
    for(let k=0;k<100;k++){if(k>0){if(!sim(w,false,0)||!w.g)break}ws.push(clone(w));if(must(w)){last=k;break}}
    if(last<0)skip=Math.max(0,ws.length-55);
    else{let f=last;while(f>0&&canJ(ws[f-1]))f--;plan=s.i+Math.round((f+last)/2+gs()*sig)}}
  if(s.g&&plan>=0&&s.i>=plan){j=true;plan=-1;skip=0}
  if(!sim(s,j,0))return Math.floor(s.i*DX)}
 return maxX}
if(DEBUG)window.__tt={bench(n){const t=performance.now();for(let k=0;k<n;k++){draw();cx.getImageData(0,0,1,1)}return (performance.now()-t)/n},go,exit,get state(){return state},get x(){return px()},set bot(v){window.__ttBot=v},jumpTo(x){ensure(x+120);P={i:Math.round(x/DX),y:0,vy:0,g:true};lastN=Math.floor(x);lastSec=Math.floor(x/SEC)},B,ensure,solve,simStep:(st,j)=>sim(st,j,0),fast(n){for(let k=0;k<n&&state==='run';k++)tick();return [state,Math.round(px())]},casual:casualRun};
})();
