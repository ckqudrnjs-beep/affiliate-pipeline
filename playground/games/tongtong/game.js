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
const LAND=[0,4,5,6]; // 블록 높이별 뒤쪽 빈 땅 최소 칸수(내려오며 나아가는 거리 + 다시 뛸 틈)
function genChunk(){
 if(!RNG)RNG=seeded('tongtong'+KST);
 if(chunkN===0){groundFill(-20,24,[]);genX=24;frontier=[{i:0,y:0,vy:0,g:true}];chunkN=1;return}
 const d=Math.min(8,Math.floor(Math.floor(genX/SEC)*2/3));
 const pool=PIECES.filter(p=>p.d<=d),tw=pool.reduce((a,p)=>a+p.w,0);
 for(let tries=0;tries<30;tries++){
  const objs=[],holes=[];let c=genX+(d<=1?4:2);const n=d<2?2:d<4?3:4;
  for(let k=0;k<n;k++){let r=RNG()*tw,p=pool[0];for(const q of pool){if((r-=q.w)<0){p=q;break}}
   c=p.f(c,objs,RNG,holes);let gap=(d===0?7:d<=1?5:d<=3?4:3)+Math.floor(RNG()*3);
   // 블록 뒤 빈 땅: 걸어 내려온 뒤에도 다시 뛸 틈이 있게(12/29 BK '833m': 높은 블록 뒤 3칸이면 내려오는 순간 이미 늦음)
   const top=objs.reduce((h,q)=>q.k===0&&q.x+q.w===c?Math.max(h,q.y+q.h):h,0);gap=Math.max(gap,LAND[Math.min(3,Math.floor(top))]);c+=gap;if(c%2)c++}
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
function audio(){if(AC){if(AC.state!=='running')AC.resume();return}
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
function size(){const r=cab.getBoundingClientRect();if(r.width<24||r.height<24)return;/* 자리가 아직 안 잡힌 순간(높이 2px)에 그리면 반지름이 음수가 된다 */W=Math.max(1,r.width);H=Math.max(1,r.height);DPR=Math.min(window.devicePixelRatio||1,2);
 if(W*H*DPR*DPR>2.6e6)DPR=Math.sqrt(2.6e6/(W*H));cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);cx.setTransform(DPR,0,0,DPR,0,0);PORT=H>W*1.1;T=PORT?Math.min(H/9,W/9):Math.min(H/8,W/14);if(state!=='run')draw()}
const HUES=[188,300,48,140,265,20,330,100];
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
const HUE3={};function hues(sec){const h3=HUE3[TH];if(h3)return h3[sec%h3.length];let hue=HUES[sec%HUES.length],hue2=(hue+60)%360;if(TH==='sunset'){hue=[345,10,330][sec%3];hue2=38}else if(TH==='jungle'){hue=[135,155,120][sec%3];hue2=[80,170,55][sec%3]}else if(TH==='snow'){hue=[220,232,208][sec%3];hue2=195}else if(TH==='hanok'){hue=[230,194,276][sec%3];hue2=[38,164,26][sec%3]}
 // 노랑·주황·연두 구간(20~115도)은 하늘·건물이 올리브·흙탕물로 보임 → 바탕은 차가운 남색·보라, 노랑은 강조(해·땅선·창·박자)에만(비평 r3 지적 3)
 else if(hue>=15&&hue<=115){hue2=hue;hue=hue<40?262:hue<80?244:222}return[hue,hue2]}
// 한옥 달밤의 시간: 구간이 바뀔 때마다 달밤 → 새벽 → 노을(하늘 4색, 산에 끼는 안개색)
const HKTIME={230:{sky:['#080c26','#17225a','#4b5ea8','#6d7cc4'],fog:'92,110,206'},194:{sky:['#0c1a3e','#1f4a78','#7fb9c4','#f3c9b4'],fog:'150,214,214'},276:{sky:['#170c3a','#4a2272','#c9577f','#ff9d63'],fog:'255,132,92'}},hkT=h=>HKTIME[h]||HKTIME[230];
// ── 새해 세트(2026-12-27): 배경 '한옥 달밤' + 스킨 '구름 양'. 집·산·구름·털은 한 번만 그려 두고(캔버스 캐시) 매 프레임에는 붙이기만 한다. 겉모습만, 판정·속도 동일
// 그림 창고: 배경과 스킨 조각을 지금 화면 크기로 한 번만 그려 둔다. 화면 크기가 바뀌면(시작, 전체 화면, 돌리기, 창 끌기) 모두 다시 그려야 하는데, 한꺼번에 하면 느린 휴대폰은 1초까지 멈춘다.
// 그래서 판 화면이 떠 있는 동안에는 옛 그림을 새 크기에 맞춰 잠깐 쓰고(_t, 모양이 찌그러지지 않게 넓으면 되풀이하고 좁으면 가운데만 자른다), 크기가 0.15초 그대로면 한 장면에 한 장씩 제대로 다시 그린다. 한 번 그리고 마는 첫 화면은 그 자리에서 바로 그린다. 출발 전 '준비' 때는 늘려 쓴 그림(HP)이 없어질 때까지 기다렸다 달린다
let HK={k:''},HO={},HT=0,HN=0,HD=0,HP=0,HL='';
function hkc(id,w,h,f,src){const key=T+'|'+DPR+'|'+W+'|'+H,on=()=>cab.classList.contains('on');
 if(HK.k!==key){if(on()){for(const i in HK)if(i!=='k'&&(!HK[i]._t||!HO[i]))HO[i]=HK[i]}else HO={};HK={k:key};HT=performance.now()}
 const q=HK[id];if(q&&!q._t)return q;const o=HO[id],wait=!HD&&((src&&src._t)||((q||o)&&(HN<=0||performance.now()-HT<150)))&&on();if(wait){HP++;if(q)return q}
 const c=document.createElement('canvas'),k=DPR;c.width=Math.max(1,Math.ceil(w*k));c.height=Math.max(1,Math.ceil(h*k));c._w=w;c._h=h;const g=c.getContext('2d');
 if(wait&&o){const r=c.width*o.height/(c.height*o.width),n=Math.max(1,Math.round(r)),s=o.width*Math.min(1,r);for(let i=0;i<n;i++)g.drawImage(o,(o.width-s)/2,0,s,o.height,c.width*i/n,0,c.width/n,c.height);c._t=1;return HK[id]=c}
 g.scale(k,k);g.lineCap='round';g.lineJoin='round';HD++;/* 그림 안에서 쓰는 다른 그림은 늘린 것을 쓰면 흐린 채로 굳으니 꼭 제대로 그린 것으로 */try{f(g,w,h)}finally{HD--}if(wait)c._t=1;else{HN--;delete HO[id]}return HK[id]=c}
const q2=(a,c,b,t)=>{const s=1-t;return s*s*a+2*s*t*c+t*t*b},mix=(a,b,t)=>a+(b-a)*t;
// 기와지붕: 용마루에서 처마로 기와골이 내려오고 처마 끝이 살짝 들린다. (x,y) = 벽 왼쪽 위, w = 벽 너비, h = 지붕 높이, ov = 처마가 나온 만큼
function hkRoof(g,x,y,w,h,ov,mw=1){const u=T,up=u*0.2,L=x-ov,Q=x+w+ov,rl=x+w*0.12,rr=x+w*0.88,ry=y-h,ey=t=>q2(y-up,y+up*0.7,y-up,t),ex=t=>mix(L,Q,t),tx=t=>mix(rl,rr,t),ty=t=>q2(ry-h*0.08,ry+h*0.05,ry-h*0.08,t);
 g.beginPath();g.moveTo(tx(0),ty(0));for(let i=1;i<=12;i++)g.lineTo(tx(i/12),ty(i/12));g.quadraticCurveTo(mix(rr,Q,0.36),mix(ry,y-up,0.72),Q,y-up);for(let i=11;i>=0;i--)g.lineTo(ex(i/12),ey(i/12));g.quadraticCurveTo(mix(rl,L,0.36),mix(ry,y-up,0.72),tx(0),ty(0));g.closePath();
 const rg=g.createLinearGradient(0,ry,0,y);rg.addColorStop(0,'#4a5790');rg.addColorStop(0.5,'#2b3566');rg.addColorStop(1,'#161c42');g.fillStyle=rg;g.fill();g.save();g.clip();
 const n=Math.max(8,Math.round((w+ov*2)/(u*0.17)));for(let i=0;i<=n;i++){const p=i/n,a=tx(p),b=ty(p),c=ex(p),d=ey(p),mx=mix(a,c,0.36),my=mix(b,d,0.72);g.strokeStyle='rgba(8,10,34,0.75)';g.lineWidth=u*0.06;g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(mx,my,c,d);g.stroke();g.strokeStyle='rgba(170,188,255,0.34)';g.lineWidth=u*0.024;g.beginPath();g.moveTo(a+u*0.034,b);g.quadraticCurveTo(mx+u*0.034,my,c+u*0.034,d);g.stroke()}
 const mg=g.createLinearGradient(x+w*0.3,0,Q,0);mg.addColorStop(0,'rgba(255,236,190,0)');mg.addColorStop(1,'rgba(255,236,190,0.2)');g.fillStyle=mg;g.fillRect(L,ry-h*0.2,Q-L,h*1.6);g.restore();
 // 처마 끝: 수막새 한 줄 + 은은한 등불 빛 선
 g.strokeStyle='#0d1130';g.lineWidth=u*0.11;g.beginPath();for(let i=0;i<=16;i++)i?g.lineTo(ex(i/16),ey(i/16)):g.moveTo(ex(0),ey(0));g.stroke();
 for(let i=0;i<=n;i++){const p=i/n;g.fillStyle='#8d9bd6';g.beginPath();g.arc(ex(p),ey(p),u*0.042,0,7);g.fill()}
 g.strokeStyle='rgba(255,196,110,0.55)';g.lineWidth=u*0.03;g.beginPath();for(let i=0;i<=16;i++)i?g.lineTo(ex(i/16),ey(i/16)+u*0.075):g.moveTo(ex(0),ey(0)+u*0.075);g.stroke();
 // 용마루와 양 끝 망와
 g.strokeStyle='#1a2150';g.lineWidth=u*0.15;g.beginPath();for(let i=0;i<=10;i++)i?g.lineTo(tx(i/10),ty(i/10)):g.moveTo(tx(0),ty(0));g.stroke();g.strokeStyle='rgba(214,224,255,0.85)';g.lineWidth=u*0.03;g.beginPath();for(let i=0;i<=10;i++)i?g.lineTo(tx(i/10),ty(i/10)-u*0.065):g.moveTo(tx(0),ty(0)-u*0.065);g.stroke();
 for(const [a,s] of [[0,-1],[1,1]]){const X=tx(a),Y=ty(a),m=u*mw;g.fillStyle='#27306a';g.beginPath();g.moveTo(X-s*m*0.09,Y+u*0.07);g.lineTo(X+s*m*0.08,Y+u*0.06);g.quadraticCurveTo(X+s*m*0.09,Y-m*0.08,X-s*m*0.03,Y-m*0.2);g.quadraticCurveTo(X-s*m*0.09,Y-m*0.1,X-s*m*0.09,Y+u*0.07);g.fill();g.strokeStyle='rgba(214,224,255,0.45)';g.lineWidth=u*0.018;g.stroke()}}
// 창호: 안에서 새는 불빛 + 띠살 창살
function hkDoor(g,x,y,w,h,k){const u=T,lg=g.createLinearGradient(0,y,0,y+h);lg.addColorStop(0,'#ffd98c');lg.addColorStop(0.55,'#ffedba');lg.addColorStop(1,'#ffb75a');g.fillStyle=lg;g.fillRect(x,y,w,h);
 if(k===1){g.fillStyle='rgba(120,60,20,0.5)';g.beginPath();g.arc(x+w*0.36,y+h*0.5,h*0.1,0,7);g.fill();g.beginPath();g.ellipse(x+w*0.36,y+h*0.76,h*0.17,h*0.19,0,Math.PI,0);g.fill();g.beginPath();g.arc(x+w*0.68,y+h*0.6,h*0.075,0,7);g.fill();g.beginPath();g.ellipse(x+w*0.68,y+h*0.79,h*0.13,h*0.14,0,Math.PI,0);g.fill()}
 g.strokeStyle='#4a2914';g.lineWidth=Math.max(0.8,u*0.016);g.beginPath();const n=Math.max(4,Math.round(w/(u*0.11)));for(let i=1;i<n;i++){g.moveTo(x+w*i/n,y);g.lineTo(x+w*i/n,y+h*0.78)}for(const q of [0.12,0.18,0.42,0.48,0.78])g.rect(x,y+h*q,w,0.01);g.stroke();g.fillStyle='#5a3218';g.fillRect(x,y+h*0.8,w,h*0.2);g.strokeStyle='#2a1409';g.lineWidth=u*0.05;g.strokeRect(x,y,w,h);g.beginPath();g.moveTo(x+w/2,y);g.lineTo(x+w/2,y+h);g.stroke()}
function hkStone(g,x,y,w,h,sd){const u=T;const sg=g.createLinearGradient(0,y,0,y+h);sg.addColorStop(0,'#59639c');sg.addColorStop(1,'#232a5a');g.fillStyle=sg;g.fillRect(x,y,w,h);g.strokeStyle='rgba(8,10,34,0.7)';g.lineWidth=u*0.022;g.beginPath();const rh=u*0.2,n=Math.max(1,Math.round(h/rh));for(let r=0;r<n;r++){const Y=y+h*r/n;g.moveTo(x,Y);g.lineTo(x+w,Y);let X=x+(r%2?u*0.18:0);for(let i=0;X<x+w;i++){X+=u*(0.26+hash(sd+r*31+i*7)*0.26);if(X<x+w){g.moveTo(X,Y);g.lineTo(X,Y+h/n)}}}g.stroke();g.fillStyle='rgba(214,224,255,0.15)';g.fillRect(x,y,w,u*0.022)}
// 청사초롱: 붉은 위·푸른 아래, 안쪽 불빛
function hkLamp(g,x,y,s){g.drawImage(glowSpr('rgba(255,176,90,0.75)'),x-s*2.1,y-s*1.5,s*4.2,s*4.2);g.strokeStyle='#2a1409';g.lineWidth=s*0.09;g.beginPath();g.moveTo(x,y-s*0.55);g.lineTo(x,y);g.stroke();const body=(a,b,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(x-s*0.4,y+a);g.quadraticCurveTo(x-s*0.6,y+(a+b)/2,x-s*0.42,y+b);g.lineTo(x+s*0.42,y+b);g.quadraticCurveTo(x+s*0.6,y+(a+b)/2,x+s*0.4,y+a);g.closePath();g.fill()};
 body(0.1*s,0.62*s,'#ff5a4d');body(0.62*s,1.14*s,'#3f7bff');const lg=g.createRadialGradient(x,y+s*0.62,0,x,y+s*0.62,s*0.62);lg.addColorStop(0,'rgba(255,244,196,0.95)');lg.addColorStop(1,'rgba(255,214,140,0)');g.fillStyle=lg;g.fillRect(x-s*0.6,y,s*1.2,s*1.25);g.fillStyle='#e6b04a';g.fillRect(x-s*0.36,y,s*0.72,s*0.12);g.fillRect(x-s*0.38,y+s*1.12,s*0.76,s*0.1);g.strokeStyle='#ff8a6a';g.lineWidth=s*0.08;g.beginPath();g.moveTo(x,y+s*1.2);g.lineTo(x,y+s*1.66);g.stroke()}
// 소나무: 휜 줄기 + 층층이 누운 솔잎 덩이
function hkPine(g,x,y,s,f){const tr=(w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+f*s*0.3,y-s*0.3,x-f*s*0.34,y-s*0.62,x+f*s*0.1,y-s*1.12);g.moveTo(x-f*s*0.02,y-s*0.5);g.quadraticCurveTo(x-f*s*0.3,y-s*0.66,x-f*s*0.5,y-s*0.68);g.moveTo(x-f*s*0.04,y-s*0.74);g.quadraticCurveTo(x+f*s*0.24,y-s*0.84,x+f*s*0.46,y-s*0.82);g.stroke()};tr(s*0.13,'#120b1c');tr(s*0.075,'#4a2f3a');
 for(const [a,b,w] of [[-0.52,-0.74,0.36],[0.5,-0.9,0.36],[-0.14,-1,0.34],[0.14,-1.26,0.4]]){const X=x+f*a*s,Y=y+b*s,lb=(dx,dy,k,c)=>{g.fillStyle=c;for(let i=-2;i<=2;i++){g.beginPath();g.ellipse(X+dx+i*w*s*0.36,Y+dy+Math.abs(i)*s*0.035,w*s*0.32*k,s*0.12*k,0,0,7);g.fill()}};lb(0,s*0.05,1.12,'#071427');lb(0,0,1,'#12395a');lb(s*0.03,-s*0.035,0.72,'#2a6b86');lb(s*0.06,-s*0.06,0.36,'rgba(190,230,240,0.45)')}}
const HKT=[ // [너비, 높이, 그리기] 단위는 T. 바닥 = 그림 맨 아래
 [7,3.3,(g,w,h)=>{const u=T,x=u*0.95,W1=u*5.1,y=h-u*1.42;hkStone(g,x-u*0.3,h-u*0.3,W1+u*0.6,u*0.31,3);g.fillStyle='#24141f';g.fillRect(x,y,W1,u*1.14);for(let i=0;i<4;i++)hkDoor(g,x+u*(0.14+i*1.25),y+u*0.24,u*1.06,u*0.86,i===1?1:0);g.fillStyle='#6a3a1c';for(let i=0;i<=4;i++)g.fillRect(x+u*(-0.03+i*1.25),y,u*0.13,u*1.14);const sh=g.createLinearGradient(0,y,0,y+u*0.4);sh.addColorStop(0,'rgba(6,6,24,0.85)');sh.addColorStop(1,'rgba(6,6,24,0)');g.fillStyle=sh;g.fillRect(x,y,W1,u*0.4);hkRoof(g,x,y+u*0.06,W1,u*1.05,u*0.72,0.4);hkLamp(g,x-u*0.42,y+u*0.12,u*0.2);hkLamp(g,x+W1+u*0.42,y+u*0.12,u*0.2)}],
 [5.6,4.7,(g,w,h)=>{const u=T,x=u*0.7,W1=u*4.2,y0=h-u*1.35;hkStone(g,x,y0,W1,u*1.36,9);const ax=x+W1/2;g.fillStyle='#0a0a22';g.beginPath();g.arc(ax,h-u*0.55,u*0.56,Math.PI,0);g.lineTo(ax+u*0.56,h);g.lineTo(ax-u*0.56,h);g.fill();const gg=g.createRadialGradient(ax,h-u*0.1,0,ax,h-u*0.1,u*0.9);gg.addColorStop(0,'rgba(255,190,100,0.85)');gg.addColorStop(1,'rgba(255,150,70,0)');g.save();g.beginPath();g.arc(ax,h-u*0.55,u*0.5,Math.PI,0);g.lineTo(ax+u*0.5,h);g.lineTo(ax-u*0.5,h);g.clip();g.fillStyle=gg;g.fillRect(ax-u,h-u*1.2,u*2,u*1.2);g.restore();
  const y1=y0-u*0.86;g.fillStyle='#24141f';g.fillRect(x+u*0.32,y1,W1-u*0.64,u*0.88);for(let i=0;i<3;i++)hkDoor(g,x+u*(0.46+i*1.12),y1+u*0.2,u*0.98,u*0.6,0);g.fillStyle='#7a2f22';for(let i=0;i<=3;i++)g.fillRect(x+u*(0.31+i*1.12),y1,u*0.13,u*0.88);hkRoof(g,x+u*0.32,y1+u*0.05,W1-u*0.64,u*0.62,u*0.72);
  const y2=y1-u*1.02;g.fillStyle='#24141f';g.fillRect(x+u*0.95,y2,W1-u*1.9,u*0.5);for(let i=0;i<2;i++)hkDoor(g,x+u*(1.04+i*1.08),y2+u*0.1,u*1,u*0.36,0);hkRoof(g,x+u*0.95,y2+u*0.04,W1-u*1.9,u*0.78,u*0.82)}],
 [6.4,3.4,(g,w,h)=>{const u=T;hkPine(g,u*1.9,h-u*0.4,u*2.1,1);hkPine(g,u*4.9,h-u*0.4,u*1.55,-1);hkStone(g,u*0.2,h-u*0.62,u*6,u*0.63,21);g.fillStyle='#161c42';g.fillRect(u*0.05,h-u*0.78,u*6.3,u*0.17);for(let i=0;i<40;i++){g.fillStyle='#8d9bd6';g.beginPath();g.arc(u*(0.15+i*0.157),h-u*0.62,u*0.04,0,7);g.fill();g.fillStyle='rgba(8,10,34,0.6)';g.fillRect(u*(0.2+i*0.157),h-u*0.78,u*0.03,u*0.13)}g.fillStyle='rgba(214,224,255,0.3)';g.fillRect(u*0.05,h-u*0.79,u*6.3,u*0.025)}],
 [4.2,3.1,(g,w,h)=>{const u=T,x=u*0.95,W1=u*2.3,y=h-u*1.62;g.strokeStyle='#4a2418';g.lineWidth=u*0.12;g.beginPath();for(let i=0;i<4;i++){g.moveTo(x+W1*i/3,h);g.lineTo(x+W1*i/3,y)}g.stroke();g.fillStyle='#6a3a1c';g.fillRect(x-u*0.2,h-u*0.56,W1+u*0.4,u*0.13);g.strokeStyle='#8a4a24';g.lineWidth=u*0.045;g.beginPath();g.moveTo(x-u*0.1,h-u*0.86);g.lineTo(x+W1+u*0.1,h-u*0.86);for(let i=0;i<=9;i++){g.moveTo(x+W1*i/9,h-u*0.86);g.lineTo(x+W1*i/9,h-u*0.5)}g.stroke();hkRoof(g,x,y+u*0.05,W1,u*0.98,u*0.72,0.4);hkLamp(g,x+W1/2,y+u*0.2,u*0.28)}],
 [6,2.9,(g,w,h)=>{const u=T,P0=[u*0.3,h-u*2.15],P1=[u*5.7,h-u*2.3];g.strokeStyle='#3a2230';g.lineWidth=u*0.1;g.beginPath();g.moveTo(P0[0],h);g.lineTo(P0[0],P0[1]);g.moveTo(P1[0],h);g.lineTo(P1[0],P1[1]);g.stroke();const yy=t=>q2(P0[1],h-u*1.3,P1[1],t),xx=t=>mix(P0[0],P1[0],t);g.strokeStyle='#5a3a48';g.lineWidth=u*0.03;g.beginPath();for(let i=0;i<=20;i++)i?g.lineTo(xx(i/20),yy(i/20)):g.moveTo(xx(0),yy(0));g.stroke();for(let i=1;i<6;i++)hkLamp(g,xx(i/6),yy(i/6)+u*0.12,u*0.23);
  hkStone(g,u*1.7,h-u*0.2,u*2.4,u*0.21,5);for(const [a,s] of [[2.1,0.3],[2.75,0.4],[3.45,0.34]]){const X=a*u,Y=h-u*0.2;const jg=g.createLinearGradient(X-s*u*0.6,0,X+s*u*0.6,0);jg.addColorStop(0,'#1d1330');jg.addColorStop(0.62,'#5a3b5c');jg.addColorStop(1,'#a98aa0');g.fillStyle=jg;g.beginPath();g.moveTo(X-s*u*0.42,Y-s*u*1.5);g.quadraticCurveTo(X-s*u*0.95,Y-s*u*0.8,X-s*u*0.4,Y);g.lineTo(X+s*u*0.4,Y);g.quadraticCurveTo(X+s*u*0.95,Y-s*u*0.8,X+s*u*0.42,Y-s*u*1.5);g.fill();g.fillStyle='#2b1c38';g.beginPath();g.ellipse(X,Y-s*u*1.5,s*u*0.5,s*u*0.2,0,Math.PI,0);g.fill()}}]];
// 앞 마을은 땅 쪽으로 갈수록 살짝 어둡게: 가시·블록이 먼저 보이게
const hkHouse=k=>hkc('h'+k,HKT[k][0]*T,HKT[k][1]*T,(g,w,h)=>{HKT[k][2](g,w,h);g.globalCompositeOperation='source-atop';const v=g.createLinearGradient(0,0,0,h);v.addColorStop(0,'rgba(12,14,52,0.04)');v.addColorStop(0.55,'rgba(12,14,52,0.14)');v.addColorStop(1,'rgba(12,14,52,0.42)');g.fillStyle=v;g.fillRect(0,0,w,h)});
const hkFar=k=>hkc('f'+k,HKT[k][0]*T*0.55,HKT[k][1]*T*0.55,(g,w,h)=>{const c=hkHouse(k);g.drawImage(c,0,0,w,h);g.globalCompositeOperation='source-atop';g.fillStyle='rgba(58,66,142,0.6)';g.fillRect(0,0,w,h)});
// 산: 가로로 이어 붙는 능선 한 겹. 위는 짙고 아래로 안개
function hkMt(id,h,sd,c0,c1){const w=Math.max(900,Math.ceil(W*0.9));return hkc(id,w,h,g=>{const Y=x=>{let v=0;for(let k=1;k<=7;k++)v+=Math.sin(x/w*6.2832*(k*2-1)+hash(sd+k)*6.28)*(0.5/Math.pow(k,1.05));return h*(0.42-0.3*v/1.1)};g.beginPath();g.moveTo(-2,h);for(let x=-2;x<=w+2;x+=4)g.lineTo(x,Y(x));g.lineTo(w+2,h);g.closePath();const lg=g.createLinearGradient(0,h*0.08,0,h);lg.addColorStop(0,c0);lg.addColorStop(1,c1);g.fillStyle=lg;g.fill();g.strokeStyle='rgba(196,208,255,0.3)';g.lineWidth=1.4;g.beginPath();for(let x=-2;x<=w+2;x+=4)x>-2?g.lineTo(x,Y(x)):g.moveTo(x,Y(x));g.stroke()})}
// 구름 무늬: 옛 그림의 말린 구름. 둥근 머리 셋과 양쪽 꼬리를 한 덩이로 합쳐 바깥선은 하나, 소용돌이는 바깥선에서 이어져 안으로 말린다
const hkCloud=()=>hkc('c0',T*4.8,T*1.6,(g,w,h)=>{const u=T,C=[[1.42,0.84,0.36],[2.16,0.6,0.46],[2.98,0.82,0.38]],L=[[0.3,1.14,4.45,0.15],[0.95,1.0,3.75,0.22],[2.9,0.9,4.1,0.12],[0.62,0.88,1.5,0.11]];
 const all=k=>{g.beginPath();for(const [a,b,r] of C){g.moveTo((a+r+k)*u,b*u);g.arc(a*u,b*u,(r+k)*u,0,7)}for(const [a,b,c,r] of L){const q=r+k;g.moveTo(a*u,(b-q)*u);g.lineTo(c*u,(b-q)*u);g.arc(c*u,b*u,q*u,-Math.PI/2,Math.PI/2);g.lineTo(a*u,(b+q)*u);g.arc(a*u,b*u,q*u,Math.PI/2,Math.PI*1.5)}g.fill()};
 g.fillStyle='rgba(255,236,204,0.62)';all(0.026);g.globalCompositeOperation='destination-out';g.fillStyle='#000';all(0);g.globalCompositeOperation='source-over';const f=g.createLinearGradient(0,0.15*u,0,1.3*u);f.addColorStop(0,'rgba(190,200,255,0.55)');f.addColorStop(1,'rgba(110,124,212,0.28)');g.fillStyle=f;all(0);
 g.strokeStyle='rgba(255,236,204,0.6)';g.lineWidth=u*0.03;for(const [i,d,a0] of [[0,1,2.5],[1,-1,-0.5],[2,-1,0.5]]){const [a,b,r]=C[i];g.beginPath();for(let k=0;k<=34;k++){const p=k/34,an=a0+d*p*7.6,q=r*(1.02-p*0.84);g.lineTo((a+Math.cos(an)*q)*u,(b+Math.sin(an)*q)*u)}g.stroke()}});
function hkMoon(r){return hkc('moon',r*2.2,r*2.2,(g,w)=>{const c=w/2,mg=g.createRadialGradient(c-r*0.3,c-r*0.35,r*0.1,c,c,r);mg.addColorStop(0,'#fffdf0');mg.addColorStop(0.7,'#ffefc0');mg.addColorStop(1,'#f3cf8a');g.fillStyle=mg;g.beginPath();g.arc(c,c,r,0,7);g.fill();g.save();g.clip();
 // 달 속 방아 찧는 토끼(옅은 무늬)
 g.fillStyle='rgba(196,150,86,0.34)';const E=(x,y,a,b,ro)=>{g.beginPath();g.ellipse(c+x*r,c+y*r,a*r,b*r,ro||0,0,7);g.fill()};E(-0.2,0.2,0.25,0.31,0.2);E(-0.07,-0.17,0.15,0.13);E(-0.16,-0.42,0.055,0.2,-0.25);E(-0.02,-0.43,0.055,0.2,0.1);E(0.34,0.38,0.2,0.09);g.fillRect(c+r*0.18,c+r*0.38,r*0.32,r*0.2);g.save();g.translate(c+r*0.3,c-r*0.05);g.rotate(0.16);g.fillRect(-r*0.03,-r*0.34,r*0.06,r*0.66);g.fillRect(-r*0.09,-r*0.4,r*0.18,r*0.17);g.fillRect(-r*0.09,r*0.18,r*0.18,r*0.17);g.restore();E(-0.55,-0.5,0.13,0.09);E(0.56,-0.42,0.1,0.07);E(-0.62,0.52,0.1,0.07);g.restore()})}
function hanokBg(x,gy,bq,pulse,now,sunX,sunY,sunR,tm){const cy=camY*T,rd=v=>Math.round(v*DPR)/DPR,put=(c,X,Y)=>cx.drawImage(c,rd(X),rd(Y),c.width/DPR,c.height/DPR);
 for(let k=0;k<3;k++){const c=hkCloud(),sc=1.15-k*0.22,Y=gy*(0.1+k*0.16)+cy*0.05,L=W+c._w*2,X=((k/3*L+now*6-x*T*0.045)%L+L)%L-c._w;putS(fit('hc'+k,c,c._w*sc,c._h*sc,0.9-k*0.18),X,Y)}
 const R1=Math.round(Math.min(W,H)*0.15);beat(R1*2.1,sunX,sunY,0.16*bq+0.12*pulse);{const m=hkMoon(R1),z=m._w*sunR/R1;cx.drawImage(m,sunX-z/2,sunY-z/2,z,z)}
 const tile=(c,par,Y)=>{const w=c.width/DPR;let X=-((x*par*T)%w);if(X>0)X-=w;for(X=rd(X);X<W;X+=w)put(c,X,Y)};
 tile(hkMt('m0',gy*0.6,11,'#4a569f','#39439a00'),0.03,gy-gy*0.6+cy*0.03);
 tile(hkMt('m1',gy*0.46,37,'#2b3580','#232c7000'),0.08,gy-gy*0.45+cy*0.08);tile(hkMt('m2',gy*0.32,71,'#1c2466','#161d5a80'),0.14,gy-gy*0.31+cy*0.14);
 const g0=gy+cy;if(cy>1){cx.fillStyle='#161d5a80';cx.fillRect(0,gy+cy*0.14+gy*0.01-1,W,cy*0.86+2)}// 화면이 위로 따라갈 때 산 밑이 잘려 하늘이 비치지 않게
 airPass(tm,gy,cy,0.42,0.34,0.5);
 // 먼 마을 → 가까운 마을. 자리마다 종류를 골라 놓고 4곳 중 1곳쯤은 비워 산이 보이게
 for(const [par,st,far,sd,gap] of [[0.3,4.1,1,5,0.16],[0.58,7.4,0,91,0.2]]){const off=x*par,i0=Math.floor((off-8)/st);for(let i=i0;i*st-off<W/T+1;i++){if(hash(i*13+sd)<gap)continue;const k=pieceAt(i,5,sd),c=far?hkFar(k):hkHouse(k),X=(i*st-off+hash(i*17+sd)*0.6)*T;if(X+c._w<0||X>W)continue;const Y=far?gy-c._h+2+cy*par:g0-c._h+2;put(c,X,Y);
   if(!far)foot('h'+k,'rgba(255,170,80,0.8)',X+c._w/2,g0,c._w*0.62,0.42,0.62,0.16+bq*0.1+pulse*0.04)}
  if(far){bandS(band('hkf',T*1.6,(g,q)=>lgr(g,0,0,0,q,'rgba(70,80,170,0)','rgba(70,80,170,0.4)')),gy-T*1.6+cy*par);if(cy>1)for(const [h,al] of tm)if(al>0){const f=hkT(h).fog.split(',').map(Number);cx.globalAlpha=al;bandS(band('hkb'+h,T*3.5,(g,q)=>{const l=g.createLinearGradient(0,0,0,q);l.addColorStop(0,`rgba(${mixc([58,68,150],f,0.42).slice(4,-1)},0)`);l.addColorStop(0.15,mixc([58,68,150],f,0.42));l.addColorStop(0.5,mixc([34,42,104],f,0.2));l.addColorStop(1,'#141a4a');return l}),gy+cy*par-T*0.5,T*0.5+cy*(1-par)+2);cx.globalAlpha=1}}}
 // 흩날리는 매화 꽃잎
 for(let i=0;i<16;i++){const sp=0.5+hash(i*3)*0.7,yy=((i*61+now*26*sp)%(gy+16))-8,xx=((i*171.3-x*T*0.22+Math.sin(now*sp+i)*18)%(W+20)+W+20)%(W+20)-10,r=1.6+hash(i*7)*1.8;cx.save();cx.translate(xx,yy);cx.rotate(now*sp+i);cx.globalAlpha=0.7;cx.fillStyle=i%3?'#ffd9e6':'#fff4ea';cx.beginPath();cx.ellipse(0,0,r*1.5,r*0.8,0,0,7);cx.fill();cx.restore()}cx.globalAlpha=1}
// ── 옛 배경 셋 다시 그리기(2026-12-28): 정글·눈 오는 밤·노을은 네모 건물에 색만 바꾼 것이라 한옥 달밤 옆에서 초라했다. 한옥과 같은 방식으로, 풍경 조각을 한 번만 그려 두고 시차로 붙인다. 겉모습만, 판정·속도 동일
// 구간이 바뀔 때마다 하늘 4색과 안개색이 바뀐다(열쇠 = hues 의 첫 색)
const AIR={jungle:{135:{sky:['#03110f','#0a3a33','#1f8a6a','#9be8a2'],fog:'74,190,150'},155:{sky:['#040f22','#0c3350','#1f7f93','#8feadb'],fog:'82,200,214'},120:{sky:['#0c1a12','#2c5a2c','#93b04a','#ffe79a'],fog:'214,214,120'}},
 snow:{220:{sky:['#050a24','#12235c','#3a5cae','#8fb4ea'],fog:'120,158,226'},232:{sky:['#0b0828','#271f68','#5a55b4','#b7a9ee'],fog:'150,140,226'},208:{sky:['#081634','#1d4c84','#5b9ccb','#ffd9c4'],fog:'166,206,236'}},
 sunset:{345:{sky:['#24104a','#7d2a78','#f0655c','#ffd07a'],fog:'255,150,96'},10:{sky:['#2a0f3c','#97264f','#ff5b3c','#ffbe58'],fog:'255,122,66'},330:{sky:['#120f3e','#43257f','#c04c96','#ffab7c'],fog:'236,120,150'}}};
const airT=h=>{const a=AIR[TH]||HKTIME;return a[h]||a[Object.keys(a)[0]]};
const rdp=v=>Math.round(v*DPR)/DPR,putS=(c,X,Y,k=1)=>cx.drawImage(c,rdp(X),rdp(Y),c.width/DPR*k,c.height/DPR*k);
const tileS=(c,off,Y,ov=0.5)=>{let X=-(((off%c._w)+c._w)%c._w);for(;X<W;X+=c._w-ov)putS(c,X,Y)};
// GPU 없는 PC: 작은 빛 그림을 크게 늘려 붙이거나 화면 너비의 그라데이션을 매 프레임 칠하면 한 겹에 3ms씩 든다 → 제 크기로 한 번 그려 두고(fit·band) 1:1 로 붙인다. 큰 빛무리는 하늘 그림(skyCv)에 구워 두고(SCN 의 halo), 박자에 뛰는 몫만 작게 얹는다(beat)
const fit=(id,c,w,h,al=1)=>hkc('ft'+id,w,h,g=>{g.imageSmoothingQuality='high';g.globalAlpha=al;g.drawImage(c,0,0,w,h)},c);
const beat=(r,X,Y,a)=>{if(a<0.02)return;const d=Math.round(r)*2;cx.globalAlpha=Math.min(1,a);putS(fit('bt',glowSpr(SCN[TH].halo[0]),d,d),X-d/2,Y-d/2);cx.globalAlpha=1};
const band=(id,h,f)=>hkc('bd'+id,256/DPR,h,(g,w,h)=>{g.fillStyle=f(g,h);g.fillRect(-2,-2,w+4,h+4)});
// h 를 주면 거기까지만(띠보다 길면 맨 아랫줄을 이어서) 그린다
const bandS=(c,Y,h)=>{const w=c.width/DPR,n=h===undefined?c.height:Math.min(c.height,Math.ceil(h*DPR)),y=rdp(Y),r=h===undefined?0:h-n/DPR;if(n<1)return;for(let X=0;X<W;X+=w){cx.drawImage(c,0,0,c.width,n,X,y,w,n/DPR);if(r>0)cx.drawImage(c,0,c.height-1,c.width,1,X,y+n/DPR,w,r)}};
// 앞 조각 발밑의 빛: 땅에 가려지는 아래쪽은 안 그린다
const foot=(id,col,X,g0,z,up,q,a)=>{const c=fit('ng'+id,glowSpr(col),z,z*q),n=Math.min(c.height,Math.ceil(z*up*DPR)+1);cx.globalCompositeOperation='lighter';cx.globalAlpha=a;cx.drawImage(c,0,0,c.width,n,rdp(X-z/2),rdp(g0)-(n-1)/DPR,c.width/DPR,n/DPR);cx.globalCompositeOperation='source-over';cx.globalAlpha=1};
const atop=(g,f)=>{g.save();g.globalCompositeOperation='source-atop';f();g.restore()},lite=(g,f)=>{g.save();g.globalCompositeOperation='lighter';f();g.restore()};
// 부드러운 빛: 끝까지 같은 색으로 옅어져서 밝은 하늘 앞에서도 거뭇한 고리가 안 생긴다. 조각을 그리는 동안에는 모아 뒀다가(GQ) 그늘을 입힌 뒤에 얹는다
const softS=c=>gc('sft|'+c,()=>{const q=document.createElement('canvas');q.width=q.height=64;const g=q.getContext('2d'),m=c.match(/[\d.]+/g),A=+m[3],f=a=>`rgba(${m[0]},${m[1]},${m[2]},${a})`,r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,f(A));r.addColorStop(0.3,f(A*0.45));r.addColorStop(0.65,f(A*0.12));r.addColorStop(1,f(0));g.fillStyle=r;g.fillRect(0,0,64,64);return q});
let GQ=null;const glo=(g,x,y,r,c,a=1)=>{if(GQ){GQ.push([x,y,r,c,a]);return}g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.drawImage(softS(c),x-r,y-r,r*2,r*2);g.restore()};
const poly=(g,pts,f)=>{g.fillStyle=f;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill()};
const wideW=()=>Math.max(900,Math.ceil(W*0.95));
// 앞 조각: 땅 쪽으로 갈수록 어둡게(가시·블록이 먼저 보이게) / 뒤 조각: 안개색을 입혀 작게
const NEARC={snow:'16,24,72',jungle:'2,18,22',sunset:'34,8,44'};
const near=(id,q)=>hkc('n'+id,q[0]*T,q[1]*T,(g,w,h)=>{const t=NEARC[TH];GQ=[];q[2](g,w,h);const L=GQ;GQ=null;atop(g,()=>{g.fillStyle=lgr(g,0,0,0,h,`rgba(${t},0.02)`,`rgba(${t},0.1)`,`rgba(${t},0.4)`);g.fillRect(0,0,w,h)});for(const e of L)glo(g,...e)});
const far=(id,q,k,tint,a)=>hkc('f'+id,q[0]*T*k,q[1]*T*k,(g,w,h)=>{const c=near(id,q);g.drawImage(c,0,0,w,h);atop(g,()=>{g.fillStyle=lgr(g,0,0,0,h,`rgba(${tint},${a*0.82})`,`rgba(${tint},${a})`,`rgba(${tint},${Math.min(1,a*1.25)})`);g.fillRect(0,0,w,h)})});
// 자리 i 에 세울 조각 번호(n 가지). 묶음(n 칸)마다 차례를 섞되, 묶음이 바뀌는 곳에서 같은 집·나무가 바로 옆이나 한 칸 건너에 또 서지 않게 첫 번호를 민다
const SEQ={};
function pieceAt(i,n,sd){if(n<2)return 0;const st=n%2?2:n-1,L=SEQ[n+'|'+sd]||(SEQ[n+'|'+sd]=[]),b=Math.max(0,Math.floor(i/n)+4);for(let j=L.length;j<=b;j++){let s=Math.floor(hash(j-4+sd)*n);if(j)for(let q=0;q<n;q++,s++){const l1=(L[j-1]+st*(n-1))%n,l2=(L[j-1]+st*(n-2))%n;if(s%n!==l1&&(n<5||(s%n!==l2&&(s+st)%n!==l1)))break}L[j]=s%n}return(L[b]+st*(((i%n)+n)%n))%n}
// 자리마다 조각을 골라 줄 세우기(같은 자리는 늘 같은 조각, gap 만큼은 비워 하늘이 보이게)
function rowS(x,par,st,sd,gap,n,get,yOf,after){const off=x*par,i0=Math.floor((off-9)/st);for(let i=i0;i*st-off<W/T+1;i++){if(hash(i*13+sd)<gap)continue;const k=pieceAt(i,n,sd),c=get(k),X=(i*st-off+hash(i*17+sd)*0.6)*T;if(X+c._w<0||X>W)continue;const Y=yOf(c);putS(c,X,Y);if(after)after(c,X,k)}}
// 지평선 안개(구간색) + 화면이 위로 따라갈 때 산 밑이 비지 않게 채우기
function airPass(tm,gy,cy,y0,a1,a2,base,dy=0){if(cy>1&&base){cx.fillStyle=base;cx.fillRect(0,gy-1,W,cy+2)}for(const [h,al] of tm){if(al<=0)continue;const f=airT(h).fog,c=band(`air${h}|${y0}`,gy*(1-y0),(g,q)=>{const l=g.createLinearGradient(0,0,0,q);l.addColorStop(0,`rgba(${f},0)`);l.addColorStop(0.7,`rgba(${f},${a1})`);l.addColorStop(1,`rgba(${f},${a2})`);return l}),Y=rdp(gy*y0+dy)+c.height/DPR;cx.globalAlpha=al;bandS(c,gy*y0+dy);if(cy>1){cx.fillStyle=`rgba(${f},${a2})`;cx.fillRect(0,Y,W,gy+cy-Y)}cx.globalAlpha=1}}

// ───────── 눈 오는 밤: 오로라, 눈 덮인 산, 전나무 숲, 불 켜진 통나무집 마을
// 전나무: 층층이 처진 가지 위에 눈이 얹힌다. 단위는 키 s
function fir(g,x,y,s,sd,o={}){const n=o.n||6,c0=o.c0||'#2c5a78',c1=o.c1||'#0d2140',s0=o.s0||'#ffffff',s1=o.s1||'#9fbdf0',sn=o.sn===undefined?1:o.sn;g.fillStyle='#24161f';g.fillRect(x-s*0.03,y-s*0.15,s*0.06,s*0.15);
 for(let k=0;k<n;k++){const p=k/(n-1),w=s*(0.29-0.225*p),yb=y-s*(0.1+0.7*p),h=s*(0.27-0.09*p),m=Math.max(3,Math.round(7-4*p));
  const tooth=(lift,dep,wk)=>{const a=[];for(let i=0;i<=m*2;i++){const t=i/(m*2),e=t*2-1;a.push([x+e*w*wk+(hash(sd+k*17+i)-0.5)*w*0.1,yb-e*e*h*0.3-lift+(i%2?dep*(0.7+0.6*hash(sd+k*7+i*3)):0)])}return a};
  const skirt=(pts,round)=>{g.beginPath();g.moveTo(x,yb-h);g.quadraticCurveTo(x-w*0.3,yb-h*0.52,pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++){if(round&&i%2)continue;const q=pts[i-1],r=pts[i];round?g.quadraticCurveTo(q[0],q[1]+h*0.06,r[0],r[1]):g.lineTo(r[0],r[1])}g.quadraticCurveTo(x+w*0.3,yb-h*0.52,x,yb-h);g.closePath()};
  skirt(tooth(0,h*0.2,1));g.fillStyle=lgr(g,0,yb-h,0,yb+h*0.2,c0,c1);g.fill();
  if(sn>0){skirt(tooth(h*(0.2+0.1*(1-sn)),h*0.17,0.94*(0.6+0.4*sn)),1);g.fillStyle=lgr(g,x-w,yb-h*0.3,x+w,yb-h*0.4,s1,s0,s0);g.fill();g.strokeStyle='rgba(110,146,216,0.5)';g.lineWidth=s*0.008;g.beginPath();g.moveTo(x-w*0.1,yb-h*0.62);g.quadraticCurveTo(x-w*0.3,yb-h*0.42,x-w*0.55,yb-h*0.36);g.stroke()}}}
// 눈 쌓인 지붕 한 면: 지붕 널 → 눈 → 눈 그늘 → 처마 고드름
function roofSnow(g,A,B,C,th){const u=T;g.lineJoin=g.lineCap='round';const ln=(dy,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(A[0],A[1]+dy);g.lineTo(B[0],B[1]+dy);g.lineTo(C[0],C[1]+dy);g.stroke()};ln(u*0.02,u*0.17,'#2a1622');ln(u*0.0,u*0.07,'#6b4230');ln(-th*0.42,th,'#8fb0ea');ln(-th*0.52,th*0.8,'#dbe8ff');ln(-th*0.68,th*0.42,'#ffffff');
 for(const [P,Q] of [[A,B],[B,C]]){const n=Math.max(4,Math.round(Math.hypot(Q[0]-P[0],Q[1]-P[1])/(u*0.2)));for(let i=0;i<n;i++){const t=(i+0.5)/n,X=mix(P[0],Q[0],t),Y=mix(P[1],Q[1],t),r=u*(0.05+0.05*hash(i*7+(P[0]|0)));g.fillStyle='#a9c4f2';g.beginPath();g.arc(X,Y-th*0.03,r,0,7);g.fill()}}}
function litWin(g,x,y,w,h,o={}){const u=T;glo(g,x+w/2,y+h/2,Math.max(w,h)*1.5,'rgba(255,186,92,0.55)');g.fillStyle='#2c1719';g.fillRect(x-u*0.05,y-u*0.05,w+u*0.1,h+u*0.1);g.fillStyle=lgr(g,0,y,0,y+h,'#ffe9ab','#ffd06a','#ff9f45');g.fillRect(x,y,w,h);if(o.fig){g.fillStyle='rgba(120,54,20,0.55)';g.beginPath();g.arc(x+w*0.32,y+h*0.58,h*0.13,0,7);g.fill();g.beginPath();g.ellipse(x+w*0.32,y+h*1.02,h*0.2,h*0.32,0,Math.PI,0);g.fill()}
 if(o.cur){g.fillStyle='rgba(206,60,58,0.82)';for(const s of [0,1]){g.beginPath();g.moveTo(x+s*w,y);g.quadraticCurveTo(x+w*(s?0.52:0.48),y+h*0.25,x+s*w+(s?-1:1)*w*0.1,y+h);g.lineTo(x+s*w,y+h);g.fill()}}
 g.fillStyle='#4a2a1c';g.fillRect(x+w/2-u*0.022,y,u*0.044,h);g.fillRect(x,y+h*0.46,w,u*0.044);g.fillStyle='#f2f8ff';g.beginPath();g.ellipse(x+w/2,y+h+u*0.04,w*0.62,u*0.065,0,0,7);g.fill()}
function logs(g,x,y,w,h,c){const u=T,n=Math.max(2,Math.round(h/(u*0.21))),b=h/n;for(let i=0;i<n;i++){const Y=y+i*b;g.fillStyle=lgr(g,0,Y,0,Y+b,c[0],c[1],c[2]);g.fillRect(x,Y,w,b+0.5);for(const X of [x-u*0.05,x+w+u*0.05]){g.fillStyle=c[2];g.beginPath();g.arc(X,Y+b/2,b*0.52,0,7);g.fill();g.fillStyle=c[0];g.beginPath();g.arc(X,Y+b/2,b*0.36,0,7);g.fill();g.strokeStyle=c[1];g.lineWidth=u*0.012;g.beginPath();g.arc(X,Y+b/2,b*0.18,0,7);g.stroke()}}}
const smoke=(g,x,y,s)=>{g.save();for(let i=0;i<9;i++){const p=i/8,r=s*(0.34+p*0.7);g.globalAlpha=0.75*(1-p*0.75);g.drawImage(softS('rgba(214,226,252,0.8)'),x+Math.sin(i*0.9)*s*0.22+p*s*0.9-r,y-p*s*2.0-r,r*2,r*2)}g.restore()};
function snowman(g,x,y,s){const ball=(dy,r)=>{g.fillStyle='#5f78bd';g.beginPath();g.arc(x,y-dy*s,r*s*1.04,0,7);g.fill();g.fillStyle=rgr(g,x+r*s*0.35,y-dy*s-r*s*0.35,r*s*0.1,x,y-dy*s,r*s,'#ffffff','#e2edff','#9fb8ea');g.beginPath();g.arc(x,y-dy*s,r*s,0,7);g.fill()};g.strokeStyle='#4a2a20';g.lineWidth=s*0.05;g.beginPath();g.moveTo(x-s*0.28,y-s*0.82);g.lineTo(x-s*0.66,y-s*1.08);g.moveTo(x-s*0.56,y-s*1.02);g.lineTo(x-s*0.58,y-s*1.18);g.moveTo(x+s*0.28,y-s*0.82);g.lineTo(x+s*0.64,y-s*1.16);g.moveTo(x+s*0.55,y-s*1.08);g.lineTo(x+s*0.7,y-s*1.05);g.stroke();
 ball(0.38,0.42);ball(0.95,0.31);ball(1.38,0.23);g.fillStyle='#24202c';for(const d of [0.8,0.95,1.08]){g.beginPath();g.arc(x+s*0.05,y-s*d,s*0.03,0,7);g.fill()}for(const d of [-0.05,0.11]){g.beginPath();g.arc(x+s*d,y-s*1.42,s*0.028,0,7);g.fill()}g.fillStyle='#ff9a3c';g.beginPath();g.moveTo(x+s*0.03,y-s*1.38);g.lineTo(x+s*0.3,y-s*1.33);g.lineTo(x+s*0.03,y-s*1.31);g.fill();
 g.strokeStyle='#e2384d';g.lineWidth=s*0.11;g.beginPath();g.moveTo(x-s*0.2,y-s*1.19);g.quadraticCurveTo(x,y-s*1.1,x+s*0.21,y-s*1.19);g.stroke();g.beginPath();g.moveTo(x-s*0.14,y-s*1.16);g.lineTo(x-s*0.2,y-s*0.86);g.stroke();g.fillStyle='#5b3a78';g.fillRect(x-s*0.27,y-s*1.6,s*0.54,s*0.06);g.fillRect(x-s*0.18,y-s*1.9,s*0.36,s*0.31);g.fillStyle='rgba(190,160,240,0.5)';g.fillRect(x+s*0.08,y-s*1.88,s*0.06,s*0.29);g.fillStyle='#e2384d';g.fillRect(x-s*0.18,y-s*1.68,s*0.36,s*0.07);g.fillStyle='#ffffff';g.beginPath();g.ellipse(x,y-s*1.9,s*0.19,s*0.05,0,0,7);g.fill()}
function lampSnow(g,x,y,h){const u=T;g.strokeStyle='#141a3c';g.lineWidth=u*0.09;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-h);g.stroke();g.fillStyle='#141a3c';g.fillRect(x-u*0.12,y-u*0.16,u*0.24,u*0.16);glo(g,x,y-h-u*0.16,u*1.15,'rgba(255,196,104,0.9)');poly(g,[[x-u*0.13,y-h],[x+u*0.13,y-h],[x+u*0.19,y-h-u*0.34],[x-u*0.19,y-h-u*0.34]],'#ffe6a4');g.strokeStyle='#141a3c';g.lineWidth=u*0.035;g.beginPath();g.moveTo(x-u*0.13,y-h);g.lineTo(x-u*0.19,y-h-u*0.34);g.moveTo(x+u*0.13,y-h);g.lineTo(x+u*0.19,y-h-u*0.34);g.moveTo(x,y-h);g.lineTo(x,y-h-u*0.34);g.stroke();poly(g,[[x-u*0.25,y-h-u*0.33],[x+u*0.25,y-h-u*0.33],[x,y-h-u*0.56]],'#1c2450');g.fillStyle='#f4f9ff';g.beginPath();g.moveTo(x-u*0.26,y-h-u*0.36);g.quadraticCurveTo(x-u*0.1,y-h-u*0.44,x,y-h-u*0.64);g.quadraticCurveTo(x+u*0.1,y-h-u*0.44,x+u*0.26,y-h-u*0.36);g.quadraticCurveTo(x,y-h-u*0.42,x-u*0.26,y-h-u*0.36);g.fill()}
function fenceSnow(g,x,y,w){const u=T,n=Math.round(w/(u*0.52));g.fillStyle='#4a2c22';for(const dy of [0.28,0.52])g.fillRect(x,y-u*dy,w,u*0.09);g.fillStyle='#eaf3ff';for(const dy of [0.28,0.52])g.fillRect(x,y-u*(dy+0.035),w,u*0.045);for(let i=0;i<=n;i++){const X=x+w*i/n;g.fillStyle='#5f3a2a';g.fillRect(X-u*0.055,y-u*0.72,u*0.11,u*0.72);g.fillStyle='rgba(20,8,20,0.4)';g.fillRect(X-u*0.055,y-u*0.72,u*0.04,u*0.72);g.fillStyle='#ffffff';g.beginPath();g.ellipse(X,y-u*0.73,u*0.1,u*0.075,0,0,7);g.fill()}}
const LOG=['#a9704a','#77482f','#3b2119'];
const SNT=[
 [6.4,4.1,(g,w,h)=>{// 통나무집: 앞은 박공, 옆에 낮은 달개집, 굴뚝 연기
  const u=T,x=u*2.3,W1=u*2.9,wh=u*1.36,yw=h-wh,rh=u*1.42,ap=x+W1/2;fir(g,u*5.75,h,u*2.2,31,{n:5});fir(g,u*0.55,h,u*1.7,77,{n:5});
  smoke(g,u*4.6,yw-u*1.66,u*0.42);g.fillStyle='#5b4a5c';g.fillRect(u*4.32,yw-u*1.42,u*0.44,u*1.1);g.strokeStyle='rgba(20,14,36,0.5)';g.lineWidth=u*0.02;g.beginPath();for(let i=1;i<5;i++){g.moveTo(u*4.32,yw-u*(1.42-i*0.2));g.lineTo(u*4.76,yw-u*(1.42-i*0.2))}g.stroke();g.fillStyle='#f2f8ff';g.beginPath();g.ellipse(u*4.54,yw-u*1.42,u*0.29,u*0.11,0,0,7);g.fill();
  logs(g,u*0.95,h-u*0.98,u*1.5,u*0.98,LOG);litWin(g,u*1.32,h-u*0.76,u*0.6,u*0.42,{cur:1});poly(g,[[u*0.62,h-u*0.92],[u*1.4,h-u*1.42],[u*2.6,h-u*1.42],[u*2.6,h-u*0.9]],lgr(g,0,h-u*1.45,0,h-u*0.9,'#ffffff','#cfe0fd','#93b2ec'));roofSnow(g,[u*0.62,h-u*0.92],[u*1.4,h-u*1.42],[u*2.5,h-u*1.42],u*0.26);g.strokeStyle='#2a1622';g.lineWidth=u*0.08;g.beginPath();g.moveTo(u*0.66,h-u*0.9);g.lineTo(u*2.4,h-u*0.9);g.stroke();for(let i=0;i<8;i++){g.fillStyle='#a9c4f2';g.beginPath();g.arc(u*(0.74+i*0.22),h-u*0.93,u*(0.06+0.04*hash(i*5)),0,7);g.fill()}
  logs(g,x,yw,W1,wh,LOG);poly(g,[[x-u*0.04,yw+1],[ap,yw-rh],[x+W1+u*0.04,yw+1]],'#6e4230');g.save();g.beginPath();g.moveTo(x,yw);g.lineTo(ap,yw-rh);g.lineTo(x+W1,yw);g.clip();for(let i=0;i<13;i++){g.fillStyle=i%2?'rgba(20,8,16,0.22)':'rgba(255,200,150,0.08)';g.fillRect(x+W1*i/13,yw-rh,W1/13,rh)}g.restore();
  litWin(g,ap-u*0.27,yw-u*0.78,u*0.54,u*0.5);litWin(g,x+u*0.28,yw+u*0.36,u*0.86,u*0.54,{fig:1,cur:1});
  g.fillStyle='#2c1719';g.fillRect(x+u*1.6,yw+u*0.3,u*0.8,u*1.06);g.fillStyle=lgr(g,x+u*1.64,0,x+u*2.36,0,'#8d3b34','#b8503e');g.fillRect(x+u*1.65,yw+u*0.35,u*0.7,u*1.01);g.strokeStyle='rgba(40,10,14,0.5)';g.lineWidth=u*0.02;g.beginPath();for(let i=1;i<4;i++){g.moveTo(x+u*(1.65+i*0.175),yw+u*0.35);g.lineTo(x+u*(1.65+i*0.175),h)}g.stroke();g.strokeStyle='#3f9a63';g.lineWidth=u*0.09;g.beginPath();g.arc(x+u*2,yw+u*0.66,u*0.16,0,7);g.stroke();g.fillStyle='#ff5a5f';for(let i=0;i<6;i++){g.beginPath();g.arc(x+u*2+Math.cos(i*1.05)*u*0.16,yw+u*0.66+Math.sin(i*1.05)*u*0.16,u*0.03,0,7);g.fill()}g.fillStyle='#ffd76a';g.beginPath();g.arc(x+u*2.26,yw+u*0.92,u*0.035,0,7);g.fill();
  glo(g,x+u*2.62,yw+u*0.42,u*0.7,'rgba(255,196,104,0.9)');g.fillStyle='#ffe6a4';g.beginPath();g.arc(x+u*2.62,yw+u*0.44,u*0.075,0,7);g.fill();
  roofSnow(g,[x-u*0.42,yw+u*0.36],[ap,yw-rh-u*0.02],[x+W1+u*0.42,yw+u*0.36],u*0.34);
  for(const [a,b,c] of [[1.2,0.05,0.9],[2.5,0.03,0.6],[5.2,0.04,0.8]]){g.fillStyle='#c4d6f8';g.beginPath();g.ellipse(u*a,h+u*0.02,u*c,u*0.2,0,Math.PI,0);g.fill()}}],
 [4.9,4.5,(g,w,h)=>{const u=T;fir(g,u*1.55,h,u*3.0,5);fir(g,u*3.3,h,u*4.3,19,{n:7});fir(g,u*4.3,h,u*1.6,43,{n:5})}],
 [5.8,3.4,(g,w,h)=>{const u=T;fenceSnow(g,u*0.1,h,u*5.5);lampSnow(g,u*1.15,h,u*1.9);snowman(g,u*3.05,h,u*0.92);// 눈 쌓인 의자
  g.fillStyle='#3b2119';for(const X of [4.05,5.1]){g.fillRect(u*X,h-u*0.38,u*0.09,u*0.38)}g.fillStyle='#8a5a3c';g.fillRect(u*3.92,h-u*0.46,u*1.4,u*0.1);g.fillRect(u*3.95,h-u*0.86,u*1.34,u*0.12);g.fillRect(u*3.95,h-u*0.68,u*1.34,u*0.1);g.fillStyle='#ffffff';for(const [a,b] of [[0.47,0.07],[0.87,0.06]]){g.beginPath();g.ellipse(u*4.62,h-u*a,u*0.72,u*b,0,0,7);g.fill()}}],
 [3.7,4.6,(g,w,h)=>{// 알전구 두른 큰 전나무
  const u=T,x=u*1.85,s=u*3.5;fir(g,x,h,s,61,{n:6,sn:0.72,c0:'#2f6a63',c1:'#0c2a35'});const C=['#ff5f6d','#ffd45e','#5fe3ff','#7dff9a','#ff9ce0'];for(let k=0;k<5;k++){const p=k/5,ww=s*(0.27-0.21*p),yb=h-s*(0.15+0.7*p);g.strokeStyle='rgba(20,26,60,0.7)';g.lineWidth=u*0.02;g.beginPath();g.moveTo(x-ww,yb-s*0.04);g.quadraticCurveTo(x,yb+s*0.1,x+ww,yb-s*0.075);g.stroke();const m=Math.round(8-k*1.2);for(let i=0;i<m;i++){const t=(i+0.5)/m,X=q2(x-ww,x,x+ww,t),Y=q2(yb-s*0.04,yb+s*0.1,yb-s*0.075,t),c=C[(i+k*2)%5],q=parseInt(c.slice(1),16);glo(g,X,Y,u*0.3,`rgba(${q>>16},${q>>8&255},${q&255},0.9)`);g.fillStyle=c;g.beginPath();g.arc(X,Y,u*0.055,0,7);g.fill();g.fillStyle='#ffffff';g.beginPath();g.arc(X-u*0.015,Y-u*0.02,u*0.02,0,7);g.fill()}}
  glo(g,x,h-s-u*0.12,u*0.95,'rgba(255,226,120,0.95)');g.fillStyle='#fff0a8';g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5,r=u*(i%2?0.12:0.29);g.lineTo(x+Math.sin(a)*r,h-s-u*0.12-Math.cos(a)*r)}g.closePath();g.fill();
  for(const [a,b,c,d,e] of [[-0.72,0.44,0.4,'#e2495a','#ffe08a'],[-0.2,0.32,0.34,'#4b86e8','#ffffff'],[0.34,0.5,0.46,'#3fae74','#ff6a74']]){const X=x+a*u;g.fillStyle=d;g.fillRect(X,h-u*c,u*b,u*c);g.fillStyle='rgba(10,10,40,0.25)';g.fillRect(X,h-u*c,u*b*0.3,u*c);g.fillStyle=e;g.fillRect(X+u*b*0.42,h-u*c,u*b*0.16,u*c);g.fillStyle='#f4f9ff';g.beginPath();g.ellipse(X+u*b/2,h-u*c,u*b*0.56,u*0.06,0,0,7);g.fill()}}],
 [7.2,3.7,(g,w,h)=>{// 산마을: 색이 다른 집 세 채
  const u=T,hs=(x,ww,wh,rh,c,o)=>{const yw=h-u*wh,X=u*x,Q=u*ww;g.fillStyle=lgr(g,X,0,X+Q,0,c[1],c[0]);g.fillRect(X,yw,Q,u*wh);poly(g,[[X,yw+1],[X+Q/2,yw-u*rh],[X+Q,yw+1]],c[0]);g.fillStyle=c[2];g.fillRect(X,yw,u*0.09,u*wh);g.fillRect(X+Q-u*0.09,yw,u*0.09,u*wh);g.fillRect(X,yw-u*0.03,Q,u*0.09);if(o.tb){g.save();g.beginPath();g.moveTo(X,yw);g.lineTo(X+Q/2,yw-u*rh);g.lineTo(X+Q,yw);g.clip();g.strokeStyle=c[2];g.lineWidth=u*0.08;g.beginPath();g.moveTo(X+Q/2,yw-u*rh);g.lineTo(X+Q/2,yw);g.moveTo(X+Q*0.2,yw);g.lineTo(X+Q/2,yw-u*rh*0.55);g.lineTo(X+Q*0.8,yw);g.stroke();g.restore()}for(const [a,b,d,e,f] of o.w)litWin(g,X+u*a,yw+u*b,u*d,u*e,f||{});if(o.d!==undefined){g.fillStyle='#2c1719';g.fillRect(X+u*o.d,h-u*0.82,u*0.5,u*0.82);g.fillStyle=o.dc;g.beginPath();g.moveTo(X+u*(o.d+0.05),h);g.lineTo(X+u*(o.d+0.05),h-u*0.6);g.quadraticCurveTo(X+u*(o.d+0.25),h-u*0.92,X+u*(o.d+0.45),h-u*0.6);g.lineTo(X+u*(o.d+0.45),h);g.fill();g.fillStyle='#ffd76a';g.beginPath();g.arc(X+u*(o.d+0.38),h-u*0.36,u*0.03,0,7);g.fill()}roofSnow(g,[X-u*0.26,yw+u*0.22],[X+Q/2,yw-u*rh],[X+Q+u*0.26,yw+u*0.22],u*0.28)};
  smoke(g,u*5.95,h-u*3.02,u*0.34);g.fillStyle='#5b4a5c';g.fillRect(u*5.72,h-u*2.9,u*0.36,u*0.9);g.fillStyle='#f2f8ff';g.beginPath();g.ellipse(u*5.9,h-u*2.9,u*0.24,u*0.09,0,0,7);g.fill();
  hs(2.55,1.75,2.1,0.95,['#c9794e','#8e4d3b','#4c2622'],{tb:1,w:[[0.26,0.36,0.46,0.46],[1.02,0.36,0.46,0.46,{fig:1}],[1.02,1.26,0.46,0.46,{cur:1}]],d:0.24,dc:'#3f7f8c'});
  hs(0.55,2.1,1.24,1.0,['#e3c48a','#a87f58','#6b4230'],{tb:1,w:[[0.3,0.34,0.5,0.46,{cur:1}],[0.88,-0.52,0.36,0.34]],d:1.24,dc:'#a2433c'});
  hs(4.45,2.2,1.42,1.06,['#7f9cc8','#4e648f','#2c3560'],{w:[[0.24,0.4,0.52,0.48,{fig:1}],[1.44,0.4,0.52,0.48,{cur:1}],[0.92,-0.56,0.36,0.36]],d:0.86,dc:'#c98a3e'})}]];
function snowMts(id,h,sd,c,n){const w=wideW();return hkc(id,w,h,g=>{const pk=[];for(let i=0;i<n;i++)pk.push([w*(i+0.5+(hash(sd+i*3)-0.5)*0.6)/n,h*(0.5+0.46*hash(sd+i*7)),w/n*(0.95+0.5*hash(sd+i*11)),i]);pk.sort((a,b)=>b[1]-a[1]);
 for(const [px0,ph,pw,i] of pk)for(const dx of [-w,0,w]){const X=px0+dx;if(X+pw<0||X-pw>w)continue;const y0=h-ph,side=s=>{const a=[];for(let k=1;k<=7;k++){const t=k/7;a.push([X+s*pw*Math.pow(t,1.12)+(hash(sd+i*31+k*5+s*3)-0.5)*pw*0.09,y0+ph*t+(k<7?(hash(sd+i*17+k*9+s)-0.5)*ph*0.05:4)])}return a},L=side(-1),R0=side(1);
  poly(g,[[X,y0],...R0,...L.slice().reverse()],lgr(g,0,y0,0,h,c[0],c[1]));// 달빛 받는 오른쪽 면
  const z=[];for(let k=6;k>=1;k--)z.push([X+pw*(k%2?0.06:0.2)*(0.5+k/7)*(0.8+0.5*hash(sd+k+i))-pw*0.05,y0+ph*(k/7)*0.96]);poly(g,[[X,y0],...R0,...z],lgr(g,0,y0,0,h,c[2],c[3]));
  // 왼쪽 그늘에도 눈 골 몇 줄
  g.fillStyle=c[4];for(let k=0;k<3;k++){const t=0.12+k*0.15,X1=X-pw*t*0.62,Y1=y0+ph*(t+0.03);g.beginPath();g.moveTo(X1+pw*0.05,Y1-ph*0.07);g.lineTo(X1-pw*0.1,Y1+ph*0.1);g.lineTo(X1-pw*0.02,Y1+ph*0.05);g.lineTo(X1+pw*0.01,Y1+ph*0.17);g.closePath();g.fill()}}})}
const firBand=()=>hkc('fb',wideW(),T*2.1,(g,w,h)=>{for(let r=0;r<2;r++){const st=T*(r?0.62:0.5),n=Math.round(w/st);for(let i=0;i<n;i++){const s=T*(r?1.05:1.35)*(0.75+0.55*hash(i*7+r*91)),X=(i+0.5+(hash(i*5+r)-0.5)*0.6)*w/n;for(const dx of X<s?[0,w]:X>w-s?[0,-w]:[0])fir(g,X+dx,h,s,i*13+r*7,{n:5,sn:0.8,c0:r?'#27507e':'#3a63a0',c1:r?'#142c58':'#284a86',s0:r?'#c3d8fb':'#a9c4f2',s1:r?'#7f9fdc':'#7c9ad6'})}}});
const snowBank=()=>hkc('sb',wideW(),T*0.62,(g,w,h)=>{const Y=x=>h*(0.42+0.2*Math.sin(x/w*6.2832*3+1)+0.12*Math.sin(x/w*6.2832*7));g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=4)g.lineTo(x,Y(x));g.lineTo(w,h);g.closePath();g.fillStyle=lgr(g,0,h*0.1,0,h,'#a9c2f2','#4f69b4','#22316f');g.fill();g.strokeStyle='rgba(240,247,255,0.8)';g.lineWidth=T*0.035;g.beginPath();for(let x=0;x<=w;x+=4)x?g.lineTo(x,Y(x)):g.moveTo(x,Y(x));g.stroke()});
// 오로라 커튼: 세로 빛살을 촘촘히 세운다(가로로 이어 붙음)
const aurora=(id,hh,c,sd)=>hkc(id,wideW(),hh,(g,w,h)=>{const A=document.createElement('canvas'),n=A.width=Math.round(w/3),m=A.height=Math.max(8,Math.round(h/2)),q=A.getContext('2d'),N=Math.round(w/16),nz=x=>{const f=x*N,i=Math.floor(f),t=f-i,u=t*t*(3-2*t);return mix(hash((i%N)*7+sd*13),hash(((i+1)%N)*7+sd*13),u)};for(let i=0;i<n;i++){const p=i/n*6.2832,v=nz(i/n),y0=m*(0.74+0.13*Math.sin(p*2+sd)+0.06*Math.sin(p*5+sd*2)),l=m*(0.38+0.16*Math.sin(p*3+sd*3)+0.22*v),a=0.34+0.34*Math.pow(Math.abs(Math.sin(p*4+sd+Math.sin(p*9)*0.6)),2)+0.24*v,r=q.createLinearGradient(0,y0-l,0,y0+m*0.05);r.addColorStop(0,`rgba(${c[2]},0)`);r.addColorStop(0.45,`rgba(${c[1]},${a*0.42})`);r.addColorStop(0.88,`rgba(${c[0]},${a})`);r.addColorStop(1,`rgba(${c[0]},0)`);q.fillStyle=r;q.fillRect(i,y0-l,1,l+m*0.05)}g.imageSmoothingQuality='high';g.drawImage(A,0,0,w,h)});
const crescent=r=>hkc('cres',r*2.6,r*2.6,(g,w)=>{const c=w/2,D=(x,y,q,f)=>{g.fillStyle=f;g.beginPath();g.arc(c+x*r,c+y*r,q*r,0,7);g.fill()};D(0,0,1,rgr(g,c-r*0.7,c+r*0.1,r*0.05,c-r*0.2,c,r*1.1,'#ffffff','#f4f7ff','#c5d6fb'));atop(g,()=>{for(const [a,b,q] of [[-0.6,-0.42,0.13],[-0.76,0.12,0.09],[-0.5,0.56,0.13],[0.02,0.82,0.07]])D(a,b,q,'rgba(140,164,220,0.38)')});g.globalCompositeOperation='destination-out';D(0.42,-0.16,0.86,rgr(g,c+r*0.42,c-r*0.16,r*0.8,c+r*0.42,c-r*0.16,r*0.86,'#000','rgba(0,0,0,0)'));g.globalCompositeOperation='destination-over';D(0,0,0.985,'rgba(150,180,240,0.1)')});
const flakeS=()=>hkc('flk',26,26,g=>{g.translate(13,13);g.strokeStyle='#ffffff';for(let i=0;i<6;i++){g.rotate(Math.PI/3);g.lineWidth=1.5;g.beginPath();g.moveTo(0,0);g.lineTo(0,-10.5);g.moveTo(0,-6);g.lineTo(3,-9);g.moveTo(0,-6);g.lineTo(-3,-9);g.moveTo(0,-3.2);g.lineTo(2.2,-5.4);g.moveTo(0,-3.2);g.lineTo(-2.2,-5.4);g.stroke()}});
function snowBg(x,gy,bq,pulse,now,sunX,sunY,sunR,tm){const cy=camY*T,g0=gy+cy;
 let au=0;for(const [h,al] of tm)au+=al*(h===232?1:h===220?0.72:0.4);cx.save();cx.globalCompositeOperation='lighter';cx.globalAlpha=au*(0.72+0.14*Math.sin(now*0.5));tileS(aurora('au1',gy*0.62,['90,255,190','70,190,255','150,90,255'],1),x*T*0.012+now*5,gy*0.02+cy*0.03,0);cx.globalAlpha=au*(0.46+0.16*Math.sin(now*0.37+2));tileS(aurora('au2',gy*0.5,['120,220,255','150,130,255','255,110,220'],4),x*T*0.018-now*4,cy*0.03,0);cx.restore();
 {const R1=Math.round(Math.min(W,H)*0.1);beat(R1*2.4,sunX,sunY,0.16*bq+0.12*pulse);const m=crescent(R1),z=m._w*sunR/R1;cx.drawImage(m,sunX-z/2,sunY-z/2,z,z)}
 tileS(snowMts('sm0',gy*0.52,11,['#6f86cf','#4a62ad','#dfeaff','#8ea8e4','rgba(196,214,252,0.5)'],6),x*T*0.03,gy-gy*0.52+cy*0.03);
 tileS(snowMts('sm1',gy*0.36,57,['#4a61ac','#33488f','#c2d5fa','#6f8bd0','rgba(160,184,238,0.5)'],8),x*T*0.07,gy-gy*0.355+cy*0.07);
 airPass(tm,gy,cy*0.93,0.45,0.3,0.46,'#33488f');
 tileS(firBand(),x*T*0.16,gy-T*2.02+cy*0.16);
 rowS(x,0.3,4.3,5,0.2,5,k=>far('s'+k,SNT[k],0.56,'74,100,176',0.5),c=>gy-c._h+2+cy*0.3);
 bandS(band('snf',T*1.3,(g,q)=>lgr(g,0,0,0,q,'rgba(104,136,212,0)','rgba(104,136,212,0.55)')),gy-T*1.3+cy*0.3);if(cy>1)bandS(band('snb',T*4,(g,q)=>lgr(g,0,0,0,q,'#6888d4','#22316f')),gy-0.5+cy*0.3,cy*0.7+2);
 rowS(x,0.58,7.6,91,0.16,5,k=>near('s'+k,SNT[k]),c=>g0-c._h+T*0.04,(c,X,k)=>{if(k!==1)foot('s'+k,'rgba(255,186,96,0.8)',X+c._w/2,g0,c._w*0.6,0.42,0.6,0.12+bq*0.1+pulse*0.04)});
 tileS(snowBank(),x*T*0.58,g0-T*0.5);
 // 눈: 먼 점 → 가까운 눈송이
 cx.fillStyle='#ffffff';for(let i=0;i<84;i++){const q=hash(i*3),sp=16+q*34,yy=((i*53+now*sp)%(gy+20))-10,xx=((i*137.5-x*T*(0.05+q*0.12)+Math.sin(now*0.8+i)*10)%W+W)%W,r=0.8+q*1.7;cx.globalAlpha=0.35+q*0.5;cx.beginPath();cx.arc(xx,yy,r,0,7);cx.fill()}
 const f=flakeS();for(let i=0;i<11;i++){const q=hash(i*19+3),yy=((i*97+now*(46+q*30))%(gy+40))-20,xx=((i*173.3-x*T*0.34+Math.sin(now*0.9+i*2)*20)%(W+40)+W+40)%(W+40)-20,z=9+q*8;cx.save();cx.translate(xx,yy);cx.rotate(now*(0.4+q)*(i%2?1:-1)+i);cx.globalAlpha=0.55+q*0.3;cx.drawImage(f,-z/2,-z/2,z,z);cx.restore()}cx.globalAlpha=1}

// ───────── 네온정글: 폭포 떨어지는 돌기둥 산, 큰 나무와 덩굴, 빛나는 버섯·꽃, 이끼 낀 유적
// 깃잎이 달린 긴 잎 하나(야자·고사리): 휜 잎줄기에서 깃잎이 아래로 처진다
function frond(g,x,y,len,a,dr,c,o={}){const n=Math.max(8,Math.round(len/(T*0.085))),wd=o.w||0.36,ps=t=>[x+Math.cos(a)*len*t,y+Math.sin(a)*len*t+dr*len*t*t];g.strokeStyle=o.st||c;g.lineWidth=Math.max(0.8,len*0.022);g.beginPath();for(let i=0;i<=12;i++){const p=ps(i/12);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.stroke();g.fillStyle=c;
 for(let i=1;i<=n;i++){const t=i/n,p=ps(t),q=ps(Math.max(0,t-0.02)),ta=Math.atan2(p[1]-q[1],p[0]-q[0]),L=len*wd*Math.pow(Math.sin(Math.PI*(0.1+0.86*t)),0.7),b=len*0.028;for(const s of [-1,1]){const an=ta+s*(1.05-0.55*t),X=p[0]+Math.cos(an)*L,Y=p[1]+Math.sin(an)*L+L*0.34;g.beginPath();g.moveTo(p[0]-Math.cos(ta)*b,p[1]-Math.sin(ta)*b);g.quadraticCurveTo(mix(p[0],X,0.55)-Math.cos(ta)*b*0.2,mix(p[1],Y,0.4),X,Y);g.quadraticCurveTo(mix(p[0],X,0.5)+Math.cos(ta)*b,mix(p[1],Y,0.46),p[0]+Math.cos(ta)*b*0.6,p[1]+Math.sin(ta)*b*0.6);g.fill()}}}
// 야자나무: 마디 있는 휜 줄기 + 뒤 잎(짙음) → 앞 잎(밝음)
function palm(g,x,y,s,f,c){const tx=x+f*s*0.3,ty=y-s*0.78,B=t=>[q2(x,x+f*s*0.02,tx,t),q2(y,y-s*0.45,ty,t)],n=15;const L=[],Q=[];for(let i=0;i<=n;i++){const t=i/n,p=B(t),w=s*(0.046-0.018*t)*(1+(i%2)*0.1)+(i<2?s*0.018*(2-i):0);L.push([p[0]-w,p[1]]);Q.unshift([p[0]+w,p[1]])}
 for(const [a,l,d] of [[-2.6,0.5,0.5],[-0.5,0.5,0.5],[-1.9,0.44,0.34],[-1.15,0.44,0.34]])frond(g,tx,ty,s*l,a,d,c.b);
 poly(g,[...L,...Q],lgr(g,x-s*0.05,0,x+s*0.05,0,c.t0,c.t1));g.strokeStyle=c.t0;g.lineWidth=s*0.01;for(let i=1;i<n;i++){const p=B(i/n),w=s*(0.05-0.018*i/n);g.beginPath();g.moveTo(p[0]-w,p[1]);g.quadraticCurveTo(p[0],p[1]+s*0.014,p[0]+w,p[1]);g.stroke()}
 for(const [a,l,d] of [[-3.05,0.5,0.72],[-0.1,0.5,0.72],[-2.35,0.52,0.42],[-0.78,0.52,0.42],[-1.55,0.4,0.2]])frond(g,tx,ty,s*l,a,d,c.f,{st:c.r});
 g.fillStyle=c.n;for(const [a,b] of [[-0.035,0.03],[0.04,0.035],[0,0.06]]){g.beginPath();g.arc(tx+a*s,ty+b*s,s*0.034,0,7);g.fill()}}
// 갈라진 큰 잎: 심장 모양에 깊은 틈, 잎맥과 구멍. 잎이 위(-y)로 뻗음
function monst(g,x,y,s,a,c){g.save();g.translate(x,y);g.rotate(a);const wd=t=>s*0.56*Math.pow(Math.sin(Math.PI*(0.1+0.86*t)),0.72)*(1.12-0.42*t),tip=[],N=5;for(let i=0;i<N;i++){const t=0.06+i*0.17;tip.push([wd(t+0.05),-t*s-s*0.02,wd(t+0.12)*0.5,-(t+0.135)*s])}
 g.beginPath();g.moveTo(0,s*0.02);const go=(sg,P)=>{for(const p of P)p()};const R0=tip.map(q=>()=>{g.quadraticCurveTo(q[0]*1.08,q[1]+s*0.075,q[0],q[1]-s*0.075);g.quadraticCurveTo(q[0]*0.8,q[1]-s*0.105,q[2],q[3])});go(1,R0);g.quadraticCurveTo(wd(0.9)*0.7,-s*0.92,0,-s*1.05);
 for(let i=N-1;i>=0;i--){const q=tip[i];g.lineTo(-q[2],q[3]);g.quadraticCurveTo(-q[0]*0.8,q[1]-s*0.105,-q[0],q[1]-s*0.075);g.quadraticCurveTo(-q[0]*1.08,q[1]+s*0.075,i?-tip[i-1][2]:0,i?tip[i-1][3]:s*0.02)}g.closePath();g.fillStyle=lgr(g,-s*0.5,-s*0.2,s*0.5,-s*0.7,c[0],c[1],c[2]);g.fill();g.strokeStyle=c[3];g.lineWidth=s*0.014;g.stroke();
 g.lineWidth=s*0.02;g.beginPath();g.moveTo(0,0);g.lineTo(0,-s*0.98);g.stroke();g.lineWidth=s*0.011;g.beginPath();for(const q of tip)for(const sg of [-1,1]){g.moveTo(0,q[1]+s*0.09);g.quadraticCurveTo(sg*q[0]*0.5,q[1]+s*0.02,sg*q[0]*0.86,q[1]-s*0.02)}g.stroke();g.fillStyle=c[0];for(const q of tip.slice(0,4))for(const sg of [-1,1]){g.beginPath();g.ellipse(sg*q[0]*0.3,q[1]-s*0.05,s*0.05,s*0.02,sg*-0.5,0,7);g.fill()}g.restore()}
function shroom(g,x,y,s,c,t=0){const[r0,r1,r2]=c;glo(g,x,y-s*0.8,s*1.25,`rgba(${r0},0.7)`);g.fillStyle=lgr(g,x-s*0.15,0,x+s*0.15,0,'#5f8f94','#e8fff6');g.beginPath();g.moveTo(x-s*0.11,y);g.quadraticCurveTo(x-s*0.05+t*s*0.3,y-s*0.4,x-s*0.08+t*s,y-s*0.75);g.lineTo(x+s*0.08+t*s,y-s*0.75);g.quadraticCurveTo(x+s*0.05+t*s*0.3,y-s*0.4,x+s*0.13,y);g.fill();const X=x+t*s,Y=y-s*0.72;g.fillStyle=r2;g.beginPath();g.ellipse(X,Y,s*0.5,s*0.12,0,0,7);g.fill();g.fillStyle=rgr(g,X+s*0.14,Y-s*0.36,s*0.04,X,Y,s*0.6,'#ffffff',`rgb(${r0})`,r1);g.beginPath();g.moveTo(X-s*0.52,Y+s*0.01);g.bezierCurveTo(X-s*0.46,Y-s*0.62,X+s*0.46,Y-s*0.62,X+s*0.52,Y+s*0.01);g.quadraticCurveTo(X,Y-s*0.13,X-s*0.52,Y+s*0.01);g.fill();g.fillStyle='rgba(255,255,255,0.85)';for(const [a,b,r] of [[-0.24,-0.22,0.06],[0.02,-0.34,0.07],[0.26,-0.2,0.05],[-0.05,-0.16,0.04]]){g.beginPath();g.ellipse(X+a*s,Y+b*s,r*s,r*s*0.75,0,0,7);g.fill()}}
function bloom(g,x,y,s,c,a0=0){glo(g,x,y,s*1.7,`rgba(${c[3]},0.6)`);for(const [k,n,c0,c1] of [[1,8,c[0],c[1]],[0.7,7,c[1],c[2]]])for(let i=0;i<n;i++){const a=a0+i/n*6.2832+(k<1?0.4:0);g.save();g.translate(x,y);g.scale(1,0.82);g.rotate(a);g.fillStyle=lgr(g,0,0,0,-s*k,c1,c0);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-s*0.34*k,-s*0.35*k,-s*0.22*k,-s*0.86*k,0,-s*k);g.bezierCurveTo(s*0.22*k,-s*0.86*k,s*0.34*k,-s*0.35*k,0,0);g.fill();g.strokeStyle='rgba(40,0,40,0.25)';g.lineWidth=s*0.02;g.stroke();g.restore()}g.fillStyle='#fff3b0';for(let i=0;i<7;i++){g.beginPath();g.arc(x+Math.cos(i*0.9)*s*0.13,y+Math.sin(i*0.9)*s*0.1,s*0.045,0,7);g.fill()}}
// 나뭇잎 덩이: 여러 공을 한 덩이로 합치고 위쪽만 밝힌다
function crown(g,x,y,r,sd,c){const P=[];for(let i=0;i<11;i++){const a=i/11*6.2832;P.push([x+Math.cos(a)*r*0.78,y+Math.sin(a)*r*0.44,r*(0.34+0.14*hash(sd+i))])}P.push([x,y,r*0.62],[x-r*0.4,y-r*0.05,r*0.5],[x+r*0.42,y-r*0.05,r*0.5]);const all=(k,dx,dy,f)=>{g.fillStyle=f;for(const p of P){g.beginPath();g.arc(p[0]+dx*r,p[1]+dy*r,p[2]*k,0,7);g.fill()}};all(1.06,0,0.04,c[0]);all(0.96,0.03,-0.03,c[1]);g.fillStyle=c[2];for(const p of P){for(let j=0;j<4;j++){const a=-2.2+j*0.55+hash(sd+j)*0.3;g.beginPath();g.ellipse(p[0]+Math.cos(a)*p[2]*0.62,p[1]+Math.sin(a)*p[2]*0.62-r*0.05,p[2]*0.26,p[2]*0.13,a+1.57,0,7);g.fill()}}g.fillStyle=c[3];for(const p of P){const a=-0.9;g.beginPath();g.ellipse(p[0]+Math.cos(a)*p[2]*0.66,p[1]+Math.sin(a)*p[2]*0.66-r*0.04,p[2]*0.2,p[2]*0.08,0.6,0,7);g.fill()}}
function vine(g,x,y,l,sw,c,gl){g.strokeStyle=c;g.lineWidth=T*0.028;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+sw*0.6,y+l*0.5,x+sw,y+l);g.stroke();const n=Math.max(3,Math.round(l/(T*0.2)));g.fillStyle=c;for(let i=1;i<n;i++){const t=i/n,X=q2(x,x+sw*0.6,x+sw,t),Y=q2(y,y+l*0.5,y+l,t),s=i%2?1:-1;g.beginPath();g.ellipse(X+s*T*0.06,Y,T*0.075,T*0.035,s*0.6,0,7);g.fill()}if(gl){glo(g,x+sw,y+l,T*0.4,`rgba(${gl},0.95)`);g.fillStyle='#ffffff';g.beginPath();g.ellipse(x+sw,y+l+T*0.03,T*0.05,T*0.075,0,0,7);g.fill()}}
const PG={t0:'#0a2a26',t1:'#4a7f5c',b:'#0b4a3c',f:'#1f9a68',r:'#a6ffc4',n:'#ffb04a'},LF=['#06352c','#128a5c','#4fe08e','rgba(196,255,210,0.75)'],LF2=['#052c3a','#0f7486','#4fd6d0','rgba(200,255,250,0.7)'],LF3=['#04231f','#0c5a45','#249a68','rgba(150,240,180,0.5)'];
const JGT=[
 [7.2,4.9,(g,w,h)=>{const u=T;palm(g,u*3.7,h,u*3.95,1,PG);palm(g,u*2.8,h,u*2.9,-1,PG);for(const [x,s,a,c] of [[1.7,0.8,-0.7,LF3],[2.3,0.9,-0.1,LF],[4.6,0.86,0.5,LF3],[5.2,0.66,0.9,LF]])monst(g,u*x,h+u*0.06,u*s,a,c)}],
 [5.4,2.7,(g,w,h)=>{const u=T;for(const [x,s,a,c] of [[0.8,1.3,-0.9,LF3],[4.6,1.35,0.85,LF3],[1.4,1.75,-0.35,LF2],[3.9,1.7,0.4,LF2],[2.7,1.95,0.02,LF]])monst(g,u*x,h+u*0.1,u*s,a,c);shroom(g,u*1.95,h,u*1.0,['120,255,226','#0a7a86','#0a4450'],-0.1);shroom(g,u*2.75,h,u*0.66,['255,150,226','#a02a86','#4e1250'],0.06);shroom(g,u*3.45,h,u*0.86,['120,255,226','#0a7a86','#0a4450'],0.1);shroom(g,u*1.35,h,u*0.46,['255,214,120','#b0641a','#5a2c0a']);shroom(g,u*4.1,h,u*0.4,['255,150,226','#a02a86','#4e1250'])}],
 [6.8,4.2,(g,w,h)=>{// 이끼 낀 계단 유적: 빛나는 문과 둥근 무늬
  const u=T,row=(x,y,ww,hh,sd)=>{const n=Math.max(2,Math.round(ww/(u*0.56)));for(let i=0;i<n;i++){const v=hash(sd+i*3),X=x+ww*i/n;g.fillStyle=lgr(g,0,y,0,y+hh,mixc([84,128,120],[126,168,146],v),mixc([30,62,66],[52,88,82],v));g.fillRect(X,y,ww/n+0.4,hh);g.strokeStyle='rgba(4,24,24,0.75)';g.lineWidth=u*0.03;g.strokeRect(X,y,ww/n,hh);g.fillStyle='rgba(214,255,224,0.2)';g.fillRect(X+u*0.03,y+u*0.02,ww/n-u*0.06,u*0.035)}},moss=(x,y,ww,sd)=>{const n=Math.round(ww/(u*0.14));for(let i=0;i<n;i++){const v=hash(sd+i*7);g.fillStyle=v>0.5?'#2fae6a':'#1a7f55';g.beginPath();g.ellipse(x+ww*(i+0.5)/n,y+u*0.02,u*0.11,u*(0.05+0.12*v),0,0,7);g.fill()}g.fillStyle='rgba(190,255,190,0.5)';for(let i=0;i<n;i+=2){g.beginPath();g.ellipse(x+ww*(i+0.5)/n,y-u*0.01,u*0.06,u*0.022,0,0,7);g.fill()}};
  crown(g,u*1.14,h-u*2.3,u*0.84,7,['#04231f','#0c5a45','#1b8a5e','#5fdc98']);crown(g,u*5.66,h-u*2.5,u*0.84,23,['#04231f','#0c5a45','#1b8a5e','#5fdc98']);for(const [X,t] of [[1.12,1.85],[5.68,2.0]]){g.fillStyle=lgr(g,u*(X-0.16),0,u*(X+0.16),0,'#0a211e','#3a5a44');g.beginPath();g.moveTo(u*(X-0.34),h);g.quadraticCurveTo(u*(X-0.12),h-u*0.3,u*(X-0.11),h-u*t);g.lineTo(u*(X+0.13),h-u*t);g.quadraticCurveTo(u*(X+0.14),h-u*0.3,u*(X+0.36),h);g.fill()}
  const lv=[[0.5,5.8,0.62],[1.0,4.8,0.6],[1.55,3.7,0.62],[2.1,2.6,0.66]];let y=h;for(let k=0;k<4;k++){const[a,b,c]=lv[k];y-=u*c;const m=Math.round(c/0.31);for(let r=0;r<m;r++)row(u*a,y+u*c*r/m,u*b,u*c/m,k*31+r*11);moss(u*a,y,u*b,k*41)}
  // 문: 안에서 새는 청록 빛
  const dx=u*3.4,dw=u*0.62;poly(g,[[dx-dw*1.15,h],[dx-dw*0.85,h-u*1.52],[dx+dw*0.85,h-u*1.52],[dx+dw*1.15,h]],'#123a3a');poly(g,[[dx-dw*0.82,h],[dx-dw*0.6,h-u*1.3],[dx+dw*0.6,h-u*1.3],[dx+dw*0.82,h]],lgr(g,0,h-u*1.3,0,h,'#0c6f78','#5ff0dc','#e4fff2'));glo(g,dx,h-u*0.45,u*1.5,'rgba(110,255,226,0.75)');
  g.fillStyle='#0d3436';g.beginPath();g.arc(dx,h-u*2.12,u*0.36,0,7);g.fill();g.strokeStyle='#7dffe6';g.lineWidth=u*0.05;g.beginPath();g.arc(dx,h-u*2.12,u*0.27,0,7);g.stroke();for(let i=0;i<8;i++){const a=i*0.785;g.beginPath();g.moveTo(dx+Math.cos(a)*u*0.12,h-u*2.12+Math.sin(a)*u*0.12);g.lineTo(dx+Math.cos(a)*u*0.2,h-u*2.12+Math.sin(a)*u*0.2);g.stroke()}glo(g,dx,h-u*2.12,u*0.85,'rgba(110,255,226,0.8)');
  for(const [a,b,l,s] of [[2.2,2.5,0.9,-0.1],[4.6,2.5,1.1,0.12],[1.7,1.84,0.8,0.1],[5.05,1.84,0.7,-0.08],[2.75,2.5,0.5,0.06]])vine(g,u*a,h-u*b,u*l,u*s,'#1f8a58');for(const [x,s,a,c] of [[0.5,0.8,-0.6,LF],[6.3,0.8,0.6,LF]])monst(g,u*x,h+u*0.05,u*s,a,c)}],
 [6.6,5.4,(g,w,h)=>{// 큰 나무: 판처럼 벌어진 뿌리, 덩굴 열매, 가지에 앉은 큰부리새
  const u=T,x=u*3.2;const C=['#04231f','#0d5f48','#1f9a66','#86f0ac'];g.fillStyle=lgr(g,x-u*0.7,0,x+u*0.8,0,'#0d1f1e','#2c4a3a','#5f7f52');g.beginPath();g.moveTo(x-u*1.75,h);g.quadraticCurveTo(x-u*0.72,h-u*0.4,x-u*0.5,h-u*1.6);g.quadraticCurveTo(x-u*0.42,h-u*2.5,x-u*1.1,h-u*3.3);g.lineTo(x-u*0.72,h-u*3.4);g.quadraticCurveTo(x-u*0.2,h-u*2.9,x-u*0.1,h-u*2.6);g.quadraticCurveTo(x+u*0.1,h-u*3.1,x+u*0.7,h-u*3.5);g.lineTo(x+u*1.05,h-u*3.3);g.quadraticCurveTo(x+u*0.36,h-u*2.5,x+u*0.5,h-u*1.6);g.quadraticCurveTo(x+u*0.72,h-u*0.45,x+u*1.8,h);g.quadraticCurveTo(x+u*0.8,h-u*0.16,x+u*0.55,h);g.lineTo(x+u*0.2,h);g.quadraticCurveTo(x+u*0.1,h-u*0.5,x-u*0.06,h);g.lineTo(x-u*0.5,h);g.quadraticCurveTo(x-u*0.8,h-u*0.16,x-u*1.75,h);g.fill();
  g.strokeStyle='rgba(6,20,18,0.6)';g.lineWidth=u*0.035;for(const [a,b,c] of [[-0.3,-1.0,1.7],[-0.06,-0.35,2.0],[0.18,0.55,1.9],[0.34,1.15,1.6]]){g.beginPath();g.moveTo(x+a*u,h-c*u);g.quadraticCurveTo(x+a*u*1.05,h-u*0.7,x+b*u,h-u*0.08);g.stroke()}
  g.strokeStyle='#2c4a3a';g.lineWidth=u*0.16;g.beginPath();g.moveTo(x+u*0.42,h-u*1.95);g.quadraticCurveTo(x+u*1.2,h-u*2.2,x+u*2.1,h-u*1.95);g.stroke();
  crown(g,x-u*1.75,h-u*3.35,u*1.05,3,C);crown(g,x+u*1.75,h-u*3.45,u*1.1,17,C);crown(g,x-u*0.1,h-u*3.95,u*1.25,29,C);crown(g,x+u*2.35,h-u*2.05,u*0.5,53,C);
  for(const [a,b,l,s,c] of [[-2.4,2.95,1.1,0.1,'255,190,90'],[-1.5,2.8,0.7,-0.1,'255,120,200'],[1.4,2.9,0.9,0.12,'120,255,226'],[2.5,2.95,0.62,-0.06,'255,190,90'],[-0.62,3.1,0.95,0.05,'120,255,226']])vine(g,x+a*u,h-b*u,l*u,s*u,'#1c7f55',c);
  // 큰부리새
  const X=x+u*1.32,Y=h-u*2.36;g.fillStyle='#0b1220';g.beginPath();g.moveTo(X-u*0.08,Y+u*0.18);g.lineTo(X-u*0.3,Y+u*0.52);g.lineTo(X-u*0.12,Y+u*0.5);g.lineTo(X+u*0.06,Y+u*0.2);g.fill();g.beginPath();g.ellipse(X,Y,u*0.17,u*0.26,0.35,0,7);g.fill();g.beginPath();g.arc(X+u*0.13,Y-u*0.24,u*0.15,0,7);g.fill();g.fillStyle='#fff6d8';g.beginPath();g.ellipse(X+u*0.16,Y-u*0.12,u*0.1,u*0.13,0.3,0,7);g.fill();g.fillStyle=lgr(g,X+u*0.2,Y-u*0.3,X+u*0.6,Y-u*0.1,'#ffd23f','#ff7a2a','#e0341e');g.beginPath();g.moveTo(X+u*0.23,Y-u*0.35);g.quadraticCurveTo(X+u*0.58,Y-u*0.4,X+u*0.62,Y-u*0.1);g.quadraticCurveTo(X+u*0.42,Y-u*0.16,X+u*0.24,Y-u*0.17);g.fill();g.fillStyle='#ffffff';g.beginPath();g.arc(X+u*0.16,Y-u*0.27,u*0.05,0,7);g.fill();g.fillStyle='#0b1220';g.beginPath();g.arc(X+u*0.17,Y-u*0.27,u*0.026,0,7);g.fill();
  shroom(g,x-u*1.05,h,u*0.6,['120,255,226','#0a7a86','#0a4450'],-0.08);shroom(g,x+u*1.35,h,u*0.5,['255,150,226','#a02a86','#4e1250'],0.05)}],
 [5.2,3.3,(g,w,h)=>{// 빛나는 큰 꽃밭
  const u=T,st=(x,y,b)=>{g.strokeStyle='#0f6b4c';g.lineWidth=u*0.07;g.beginPath();g.moveTo(u*x+b*u,h);g.quadraticCurveTo(u*x+b*u*0.6,h-u*y*0.6,u*x,h-u*y);g.stroke();g.strokeStyle='rgba(150,255,190,0.5)';g.lineWidth=u*0.02;g.stroke()};for(const [x,a,l] of [[0.7,-2.3,1.3],[1.2,-1.9,1.6],[4.2,-1.1,1.6],[4.6,-0.8,1.3],[2.6,-1.6,1.5]])frond(g,u*x,h,u*l,a,0.36,'#0f7a55',{st:'#7df0ae',w:0.3});
  const P1=['#ff4fa8','#ff9ad0','#ffe1a0','255,110,190'],P2=['#7a5cff','#b79aff','#ffd6ff','160,130,255'],P3=['#ff8a2a','#ffc85a','#fff0b0','255,170,80'];st(1.35,1.75,0.3);st(3.75,1.9,-0.35);st(2.55,2.15,0.05);bloom(g,u*1.35,h-u*1.75,u*0.56,P1,0.2);bloom(g,u*3.75,h-u*1.9,u*0.54,P3,0.5);bloom(g,u*2.55,h-u*2.2,u*0.6,P2,0);st(0.65,0.9,0.1);bloom(g,u*0.65,h-u*0.92,u*0.36,P2,0.3);st(4.55,0.95,-0.1);bloom(g,u*4.55,h-u*0.95,u*0.36,P1,0.1);for(const [x,s,a,c] of [[1.9,0.95,-0.5,LF],[3.2,0.95,0.5,LF3],[2.55,0.8,0.02,LF2]])monst(g,u*x,h+u*0.06,u*s,a,c)}]];
// 돌기둥 산: 곧은 절벽 기둥 꼭대기에 나무, 사이로 폭포
function karst(id,h,sd,c,n,fall){const w=wideW();return hkc(id,w,h,g=>{const K=[];for(let i=0;i<n;i++)K.push([w*(i+0.5+(hash(sd+i*3)-0.5)*0.5)/n,h*(0.45+0.5*hash(sd+i*7)),w/n*(0.34+0.26*hash(sd+i*11)),i]);K.sort((a,b)=>b[1]-a[1]);
 for(const [kx,kh,kw,i] of K)for(const dx of [-w,0,w]){const X=kx+dx;if(X+kw*2<0||X-kw*2>w)continue;const y0=h-kh,wb=(t,s)=>kw*(0.62+0.38*Math.pow(t,1.6)+0.09*Math.sin(t*9+i+s*2)+0.05*Math.sin(t*21+i*2));
  g.beginPath();g.moveTo(X-kw*0.5,y0+kh*0.05);g.quadraticCurveTo(X,y0-kh*0.07,X+kw*0.5,y0+kh*0.05);for(let k=0;k<=12;k++)g.lineTo(X+wb(k/12,1),y0+kh*(0.06+0.96*k/12));for(let k=12;k>=0;k--)g.lineTo(X-wb(k/12,0),y0+kh*(0.06+0.96*k/12));g.closePath();g.fillStyle=lgr(g,X-kw,0,X+kw,0,c[0],c[1],c[2]);g.fill();g.save();g.clip();
  g.lineWidth=T*0.05;for(let j=0;j<6;j++){const q=-0.75+j*0.3+hash(sd+i*5+j)*0.12;g.strokeStyle=j%2?c[3]:c[4];g.beginPath();g.moveTo(X+q*kw*0.7,y0);g.bezierCurveTo(X+q*kw*0.8,y0+kh*0.35,X+q*kw*1.15,y0+kh*0.6,X+q*kw*1.1,h);g.stroke()}
  if(fall&&i%fall===1){const X1=X+kw*0.16,q=g.createLinearGradient(0,y0,0,h);q.addColorStop(0,'rgba(236,255,250,0.95)');q.addColorStop(0.8,'rgba(200,255,244,0.7)');q.addColorStop(1,'rgba(200,255,244,0.2)');g.fillStyle=q;g.beginPath();g.moveTo(X1-kw*0.16,y0);g.quadraticCurveTo(X1-kw*0.17,y0+kh*0.4,X1-kw*0.27,h);g.lineTo(X1+kw*0.27,h);g.quadraticCurveTo(X1+kw*0.17,y0+kh*0.4,X1+kw*0.16,y0);g.fill();g.strokeStyle='rgba(90,190,190,0.5)';g.lineWidth=1.2;for(const d of [-0.1,-0.03,0.05,0.12]){g.beginPath();g.moveTo(X1+d*kw,y0);g.lineTo(X1+d*kw*1.6,h);g.stroke()}}
  g.restore();const C=[c[5],c[6],c[7],c[8]];for(let j=0;j<7;j++){const q=(j-3)/3;crown(g,X+q*kw*0.52,y0+kh*0.025+q*q*kh*0.035-(j%2?0:kw*0.07*hash(sd+i*3+j)),kw*(0.17+0.09*hash(sd+i+j*3)),sd+i*9+j,C)}
  for(let j=0;j<5;j++){const t=0.2+j*0.16+hash(sd+i*5+j)*0.08,z=j%2?1:-1;crown(g,X+z*wb(t,z>0?1:0)*0.93,y0+kh*(0.06+0.94*t),kw*(0.12+0.09*hash(sd+i*7+j)),sd+i*3+j,C)}
  if(fall&&i%fall===1)glo(g,X+kw*0.2,h-kh*0.03,kw*0.9,'rgba(214,255,246,0.6)')}})}
const canopy=()=>hkc('jc',wideW(),T*2.3,(g,w,h)=>{for(let r=0;r<2;r++){const n=Math.round(w/(T*(r?1.15:0.95)));for(let i=0;i<n;i++){const X=(i+0.5+(hash(i*5+r*7)-0.5)*0.5)*w/n,s=T*(0.62+0.4*hash(i*3+r*13)),Y=h-(r?T*0.35:T*1.0)-T*0.42*hash(i*11+r),c=r?['#052a26','#0b4f40','#14765a','#3fc08a']:['#0a4a44','#136a5a','#1f8f72','#6fe0b0'];for(const dx of X<s*1.4?[0,w]:X>w-s*1.4?[0,-w]:[0]){if(hash(i*17+r*3)<0.24)palm(g,X+dx,h,s*2.0,i%2?1:-1,r?{t0:'#041f1c',t1:'#0f3f34',b:'#083a30',f:'#10694f',r:'#3fc08a',n:'#0b4f40'}:{t0:'#0a3f3a',t1:'#1b6a58',b:'#0e5a4c',f:'#1c8a70',r:'#6fe0b0',n:'#136a5a'});else crown(g,X+dx,Y,s,i*7+r*31,c)}}g.fillStyle=lgr(g,0,h-T*(r?0.6:1.2),0,h,r?'#0b4f40':'#136a5a',r?'#052a26':'#0a4a44');g.fillRect(0,h-T*(r?0.36:0.9),w,T)}});
// 화면 위에 드리운 잎과 덩굴(어두운 그림자 + 달빛 테): 위쪽 글자는 그대로 읽힌다
const eaves=()=>hkc('je',wideW(),Math.min(gyOf()*0.34,T*4),(g,w,h)=>{const n=Math.round(w/(T*1.9));for(let i=0;i<n;i++){const X=(i+hash(i*3)*0.7)*w/n;for(const dx of X<T*2.4?[0,w]:X>w-T*2.4?[0,-w]:[0]){const Q=X+dx;vine(g,Q+T*0.5,-T*0.2,h*(0.4+0.42*hash(i*7)),T*(hash(i*5)-0.5)*0.5,'#0a3a30',['255,190,90','120,255,226','255,120,200'][i%3]);if(i%2)vine(g,Q+T*1.0,-T*0.2,h*(0.22+0.3*hash(i*9)),T*0.2,'#0a3a30');for(const [a,l,d] of [[0.5,1.7,0.3],[2.6,1.7,0.3],[1.2,1.3,0.1],[1.95,1.35,0.1]])frond(g,Q,-T*0.35,T*l*(0.8+0.4*hash(i+l*10)),a,d,d>0.2?'#0a4236':'#0d5a47',{st:'#1f8a66',w:0.4})}}});
const gyOf=()=>H*(PORT?0.56:0.74);
const jungMoon=r=>hkc('jmoon',r*2.2,r*2.2,(g,w)=>{const c=w/2;g.fillStyle=rgr(g,c-r*0.3,c-r*0.35,r*0.1,c,c,r,'#ffffff','#f3ffdc','#b8f0a6');g.beginPath();g.arc(c,c,r,0,7);g.fill();g.save();g.clip();g.fillStyle='rgba(110,176,120,0.36)';for(const [a,b,q] of [[-0.3,-0.28,0.27],[0.32,0.06,0.2],[-0.1,0.44,0.24],[0.42,-0.46,0.13],[-0.62,0.2,0.12],[0.5,0.52,0.1]]){g.beginPath();g.ellipse(c+a*r,c+b*r,q*r,q*r*0.86,0.4,0,7);g.fill()}g.fillStyle='rgba(255,255,255,0.35)';for(const [a,b,q] of [[-0.27,-0.24,0.17],[0.35,0.09,0.12],[-0.07,0.48,0.14]]){g.beginPath();g.ellipse(c+a*r,c+b*r,q*r,q*r*0.86,0.4,0,7);g.fill()}g.restore()});
const shaft=()=>hkc('jsh',gyOf()*0.9,gyOf()+T*0.3,(g,w,h)=>{g.globalCompositeOperation='lighter';for(const [a,b,c,al] of [[0.93,0.05,0.1,0.13],[0.86,0.035,0.34,0.1],[0.97,0.06,0.6,0.12]])for(let k=0;k<5;k++){const z=b*(0.35+k*0.3),v=al*(0.5-k*0.075);g.fillStyle=lgr(g,0,0,0,h,'rgba(214,255,206,0)',`rgba(214,255,206,${v})`,`rgba(190,255,214,${v*0.7})`,'rgba(190,255,214,0)');g.beginPath();g.moveTo(w*(a-z),0);g.lineTo(w*(a+z),0);g.lineTo(w*(c+z*2.2),h);g.lineTo(w*(c-z*2.2),h);g.closePath();g.fill()}});
const bush=()=>hkc('jb',wideW(),T*1.15,(g,w,h)=>{const n=Math.round(w/(T*0.62));for(let r=0;r<2;r++)for(let i=0;i<n;i++){const X=(i+0.5+(hash(i*7+r)-0.5)*0.7)*w/n,s=T*(0.62+0.5*hash(i*3+r*5)),v=hash(i*11+r*3);for(const dx of X<T*1.4?[0,w]:X>w-T*1.4?[0,-w]:[0]){if(v<0.62)for(const a of [-2.5,-2.0,-1.57,-1.1,-0.62])frond(g,X+dx,h+T*0.1,s*(r?0.86:1.1),a+(hash(i+a*10)-0.5)*0.2,0.34,r?'#0a4a3c':'#073630',{st:r?'#23a274':'#0f5a48',w:0.34});else monst(g,X+dx,h+T*0.08,s*0.95,(hash(i*5)-0.5)*1.2,r?['#04231f','#0b4f40','#17805c','rgba(120,230,170,0.4)']:['#031a18','#073630','#0d5a47','rgba(90,190,140,0.25)'])}}});
function jungleBg(x,gy,bq,pulse,now,sunX,sunY,sunR,tm){const cy=camY*T,g0=gy+cy;
 {const R1=Math.round(Math.min(W,H)*0.13),m=jungMoon(R1);beat(R1*2.2,sunX,sunY,0.16*bq+0.12*pulse);const z=m._w*sunR/R1;cx.drawImage(m,sunX-z/2,sunY-z/2,z,z)}
 tileS(karst('jk0',gy*0.66,11,['#3f9a92','#5fbba8','#9be6c8','rgba(30,110,110,0.35)','rgba(200,255,230,0.25)','#2c8478','#46a890','#6fcfae','#c0ffdc'],7,3),x*T*0.03,gy-gy*0.66+cy*0.03);
 airPass(tm,gy,cy*0.93,0.35,0.34,0.62,'#1f6f62');
 tileS(karst('jk1',gy*0.42,43,['#125a54','#1f7a6c','#48b090','rgba(6,50,50,0.4)','rgba(160,255,214,0.2)','#0e4c44','#176a56','#2c9a74','#86eab4'],8,4),x*T*0.08,gy-gy*0.41+cy*0.08);
 cx.save();cx.globalCompositeOperation='lighter';cx.globalAlpha=0.8+0.2*Math.sin(now*0.6);const sh=shaft();putS(sh,sunX-sh._w*0.95,-T*0.3);cx.restore();
 tileS(canopy(),x*T*0.18,gy-T*2.2+cy*0.18);if(cy>1)bandS(band('jgb',T*4,(g,q)=>lgr(g,0,0,0,q,'#136a5a','#04231f')),gy+cy*0.18-1,cy*0.82+3);
 bandS(band('jgf',T*1.8,(g,q)=>lgr(g,0,0,0,q,'rgba(80,220,180,0)','rgba(80,220,180,0.34)')),gy-T*1.8+cy*0.3);
 rowS(x,0.32,4.7,5,0.24,5,k=>far('j'+k,JGT[k],0.58,'20,96,84',0.46),c=>gy-c._h+2+cy*0.32);if(cy>T*0.6)tileS(bush(),x*T*0.32+T*3,gy-T*0.95+cy*0.32);if(cy>1)bandS(band('jgc',T*3,(g,q)=>lgr(g,0,0,0,q,'#073630','#02110f')),gy+cy*0.32,cy*0.68+2);
 rowS(x,0.6,7.0,91,0.16,5,k=>near('j'+k,JGT[k]),c=>g0-c._h+T*0.06,(c,X,k)=>foot('j'+k,'rgba(110,255,220,0.7)',X+c._w/2,g0,c._w*0.7,0.4,0.56,0.12+bq*0.12+pulse*0.05));
 tileS(bush(),x*T*0.6,g0-T*(cy>T*0.6?1.05:0.72));
 tileS(eaves(),x*T*0.42,-1);
 // 반딧불이
 cx.globalCompositeOperation='lighter';const f1=glowSpr('rgba(232,255,140,1)'),f2=glowSpr('rgba(120,255,226,1)');for(let i=0;i<20;i++){const a=hash(i*7),b=hash(i*11+2),xx=((i*97.7-x*T*(0.2+a*0.3)+Math.sin(now*(0.5+a)+i*2)*30)%(W+40)+W+40)%(W+40)-20,yy=gy*(0.34+0.6*b)+Math.sin(now*(0.7+b)+i)*14+cy*0.4,z=(7+a*8)*(0.6+0.5*Math.sin(now*(1.6+b*2)+i*3));if(z<3)continue;cx.globalAlpha=0.9;cx.drawImage(i%3?f1:f2,xx-z,yy-z,z*2,z*2);cx.fillStyle='#fffff0';cx.fillRect(xx-1,yy-1,2,2)}cx.globalAlpha=1;cx.globalCompositeOperation='source-over'}

// ───────── 노을: 바다로 지는 해, 아래에서 물든 구름, 현수교와 섬, 야자수·등대·바닷가 가게
const PS={t0:'#2a1030',t1:'#a4553f',b:'#3a1546',f:'#6b2550',r:'#ffb45e',n:'#ff8a4a'};
function pennant(g,x0,y0,x1,y1,sg,n){const yy=t=>q2(y0,(y0+y1)/2+sg*2,y1,t),xx=t=>mix(x0,x1,t);g.strokeStyle='#2a1030';g.lineWidth=T*0.022;g.beginPath();for(let i=0;i<=16;i++)i?g.lineTo(xx(i/16),yy(i/16)):g.moveTo(xx(0),yy(0));g.stroke();for(let i=0;i<n;i++){const t=(i+0.5)/n,X=xx(t),Y=yy(t)+T*0.05;glo(g,X,Y,T*0.26,'rgba(255,206,110,0.95)');g.fillStyle='#fff0b8';g.beginPath();g.arc(X,Y,T*0.05,0,7);g.fill()}}
const SST=[
 [7.2,5.1,(g,w,h)=>{const u=T;palm(g,u*3.7,h,u*4.1,1,PS);palm(g,u*2.9,h,u*3.0,-1,PS);for(const [x,a,l] of [[2.0,-2.2,0.9],[2.3,-1.7,1.1],[4.4,-1.4,1.0],[4.8,-0.9,0.9]])frond(g,u*x,h,u*l,a,0.4,'#4a1c4a',{st:'#ff9a5a',w:0.3})}],
 [3.9,5.7,(g,w,h)=>{// 등대: 바위 위, 빨간 띠 둘
  const u=T,x=u*1.9,W0=u*0.62,W1=u*0.4,y0=h-u*0.62,y1=h-u*3.6,wx=t=>mix(W0,W1,t),yy=t=>mix(y0,y1,t);const seg=(a,b,c0,c1,c2)=>{poly(g,[[x-wx(a),yy(a)],[x-wx(b),yy(b)],[x+wx(b),yy(b)],[x+wx(a),yy(a)]],lgr(g,x-W0,0,x+W0,0,c0,c1,c2))};seg(0,1,'#6a4a78','#e8c8c0','#fff1d6');seg(0.2,0.42,'#6a1838','#d23a44','#ff7a52');seg(0.64,0.86,'#6a1838','#d23a44','#ff7a52');
  g.fillStyle='#3a1a3c';for(const [t,s] of [[0.1,0.2],[0.52,0.17],[0.92,0.13]]){g.beginPath();g.arc(x-u*0.02,yy(t)-u*0.05,u*s*0.6,Math.PI,0);g.rect(x-u*0.02-u*s*0.6,yy(t)-u*0.05,u*s*1.2,u*s*0.8);g.fill()}
  g.fillStyle='#2a1030';g.fillRect(x-u*0.58,y1-u*0.1,u*1.16,u*0.13);g.strokeStyle='#2a1030';g.lineWidth=u*0.03;g.beginPath();for(let i=0;i<=6;i++){g.moveTo(x-u*0.55+i*u*0.183,y1-u*0.1);g.lineTo(x-u*0.55+i*u*0.183,y1-u*0.34)}g.moveTo(x-u*0.56,y1-u*0.34);g.lineTo(x+u*0.56,y1-u*0.34);g.stroke();
  glo(g,x,y1-u*0.36,u*1.7,'rgba(255,222,140,0.9)');g.fillStyle='#fff3c4';g.fillRect(x-u*0.27,y1-u*0.62,u*0.54,u*0.52);g.strokeStyle='#2a1030';g.lineWidth=u*0.04;g.strokeRect(x-u*0.27,y1-u*0.62,u*0.54,u*0.52);g.beginPath();g.moveTo(x,y1-u*0.62);g.lineTo(x,y1-u*0.1);g.stroke();g.fillStyle='#b32c40';g.beginPath();g.moveTo(x-u*0.4,y1-u*0.6);g.quadraticCurveTo(x,y1-u*1.25,x+u*0.4,y1-u*0.6);g.fill();g.fillStyle='#ffcf7a';g.beginPath();g.arc(x,y1-u*0.98,u*0.06,0,7);g.fill();
  for(const [a,b,r,s] of [[0.6,0.1,0.62,3],[3.2,0.12,0.6,7],[1.9,0.16,0.95,11],[1.1,0,0.5,17],[2.7,0,0.5,23]]){const X=u*a,Y=h+u*(0.12-b),P=[];for(let i=0;i<9;i++){const an=Math.PI+i/8*Math.PI;P.push([X+Math.cos(an)*u*r*(0.86+0.24*hash(s+i)),Y+Math.sin(an)*u*r*(0.62+0.2*hash(s+i*3))])}poly(g,P,lgr(g,X-u*r,0,X+u*r,0,'#2c1238','#5a2a4c','#c0683e'));g.fillStyle='rgba(255,196,120,0.4)';g.beginPath();g.moveTo(P[4][0],P[4][1]);g.lineTo(P[6][0],P[6][1]);g.lineTo(P[5][0]-u*0.05,P[5][1]+u*0.16);g.fill()}}],
 [6.2,3.6,(g,w,h)=>{// 바닷가 가게: 짚 지붕, 전구 줄, 세워 둔 서프보드
  const u=T,x=u*1.5,W1=u*3.1,y=h-u*1.72;for(const [X,c0,c1,s,a] of [[0.62,'#38c4bd','#fff0d0',1.7,-0.12],[1.08,'#ff6a5a','#ffe08a',1.5,0.04]]){g.save();g.translate(u*X,h);g.rotate(a);g.fillStyle=lgr(g,-u*0.2,0,u*0.2,0,'#4a1c50',c0,c0);g.beginPath();g.moveTo(-u*0.1,0);g.bezierCurveTo(-u*0.32,-u*s*0.4,-u*0.22,-u*s*0.9,0,-u*s);g.bezierCurveTo(u*0.22,-u*s*0.9,u*0.32,-u*s*0.4,u*0.1,0);g.fill();g.fillStyle=c1;g.fillRect(-u*0.24,-u*s*0.5,u*0.48,u*0.12);g.fillStyle='rgba(255,240,210,0.7)';g.fillRect(-u*0.012,-u*s*0.96,u*0.024,u*s*0.93);g.restore()}
  g.fillStyle='#3a1838';g.fillRect(x,y,W1,u*1.72);g.fillStyle=lgr(g,0,y+u*0.2,0,y+u*1.0,'#ffd67a','#ff9a4a');g.fillRect(x+u*0.16,y+u*0.24,W1-u*0.32,u*0.72);glo(g,x+W1/2,y+u*0.7,u*1.7,'rgba(255,150,70,0.3)');g.fillStyle='rgba(90,30,40,0.75)';g.beginPath();g.arc(x+u*1.02,y+u*0.6,u*0.13,0,7);g.fill();g.beginPath();g.ellipse(x+u*1.02,y+u*0.98,u*0.22,u*0.26,0,Math.PI,0);g.fill();for(let i=0;i<5;i++){const X=x+u*(1.7+i*0.25),Y=y+u*0.92,b=u*0.27,cup=(q,c)=>{const a=u*(0.062+0.03*q);g.fillStyle=c;g.beginPath();g.moveTo(X-a,Y-b*q);g.lineTo(X+a,Y-b*q);g.lineTo(X+u*0.062,Y);g.lineTo(X-u*0.062,Y);g.closePath();g.fill()};g.strokeStyle=i%2?'#ff5f7a':'#2f9fa6';g.lineWidth=u*0.026;g.beginPath();g.moveTo(X+u*0.01,Y-b*0.5);g.lineTo(X+u*0.075,Y-b-u*0.12);g.stroke();cup(1,'rgba(255,250,236,0.78)');cup(0.8,['#ff8a2a','#ff5670','#58b84a','#ffb300','#c65ad0'][i]);g.fillStyle='rgba(255,255,255,0.6)';g.fillRect(X-u*0.05,Y-b*0.72,u*0.018,b*0.52);g.fillStyle=i%2?'#ffd23f':'#ff9a2a';g.beginPath();g.arc(X-u*0.075,Y-b,u*0.055,0,7);g.fill();g.fillStyle='rgba(255,250,225,0.85)';g.beginPath();g.arc(X-u*0.075,Y-b,u*0.034,0,7);g.fill()}
  g.fillStyle=lgr(g,0,y+u*0.96,0,h,'#b0603e','#5a2a3c');g.fillRect(x-u*0.1,y+u*0.96,W1+u*0.2,u*0.76);g.fillStyle='#ffb877';g.fillRect(x-u*0.16,y+u*0.92,W1+u*0.32,u*0.09);g.strokeStyle='rgba(40,14,40,0.5)';g.lineWidth=u*0.02;g.beginPath();for(let i=1;i<9;i++){g.moveTo(x+W1*i/9,y+u*1.02);g.lineTo(x+W1*i/9,h)}g.stroke();for(let i=0;i<4;i++){const X=x+u*(0.42+i*0.74);g.fillStyle='#3a1838';g.fillRect(X,h-u*0.44,u*0.05,u*0.44);g.fillRect(X+u*0.2,h-u*0.44,u*0.05,u*0.44);g.fillStyle='#ff8a5a';g.beginPath();g.ellipse(X+u*0.12,h-u*0.46,u*0.19,u*0.06,0,0,7);g.fill()}
  // 짚 지붕
  const rf=(k,c)=>{const yb=y+u*(0.3-k*0.34),wx=u*(0.62-k*0.24),tp=y-u*(0.5+k*0.42);g.fillStyle=c;g.beginPath();g.moveTo(x-wx,yb);g.lineTo(x+u*0.5+k*u*0.2,tp);g.lineTo(x+W1-u*0.5-k*u*0.2,tp);g.lineTo(x+W1+wx,yb);const n=22;for(let i=n;i>=0;i--)g.lineTo(x-wx+(W1+wx*2)*i/n,yb+(i%2?u*0.13:0)+hash(i*7+k)*u*0.05);g.closePath();g.fill();g.strokeStyle='rgba(60,20,40,0.35)';g.lineWidth=u*0.018;g.beginPath();for(let i=1;i<20;i++){g.moveTo(mix(x+u*0.6,x+W1-u*0.6,i/20),tp+u*0.05);g.lineTo(mix(x-wx,x+W1+wx,i/20),yb)}g.stroke()};rf(0,lgr(g,x,0,x+W1,0,'#6a3046','#c07a44','#ffc06a'));rf(1,lgr(g,x,0,x+W1,0,'#7a384a','#d08a4c','#ffd07a'));
  g.strokeStyle='#3a1838';g.lineWidth=u*0.08;g.beginPath();g.moveTo(u*5.75,h);g.lineTo(u*5.75,h-u*2.3);g.stroke();pennant(g,x+W1+u*0.4,y+u*0.2,u*5.75,h-u*2.25,u*0.24,4)}],
 [5.2,2.7,(g,w,h)=>{// 파라솔과 긴 의자
  const u=T,x=u*2.5;g.strokeStyle='#e8c0a0';g.lineWidth=u*0.075;g.beginPath();g.moveTo(x,h);g.lineTo(x+u*0.12,h-u*2.2);g.stroke();const X=x+u*0.12,Y=h-u*1.72,n=8,C=[['#c23a4a','#ff6a5a'],['#c9a6b8','#fff3dc']];for(let i=0;i<n;i++){const a=t=>[X+u*1.7*(t*2-1),Y+u*0.1*Math.sin(t*Math.PI)],p=a(i/n),q=a((i+1)/n);g.fillStyle=lgr(g,X-u*1.6,0,X+u*1.6,0,C[i%2][0],C[i%2][1]);g.beginPath();g.moveTo(X,Y-u*0.86);const cu=(P)=>[mix(X,P[0],0.78),Y-u*0.66];let k=cu(p);g.quadraticCurveTo(k[0],k[1],p[0],p[1]);g.quadraticCurveTo((p[0]+q[0])/2,Math.max(p[1],q[1])+u*0.14,q[0],q[1]);k=cu(q);g.quadraticCurveTo(k[0],k[1],X,Y-u*0.86);g.fill()}g.fillStyle='#ffd76a';g.beginPath();g.arc(X,Y-u*0.9,u*0.08,0,7);g.fill();
  const chair=(x0,f)=>{const P=(a,b)=>[x0+f*a*u,h-b*u];g.strokeStyle='#5a2a4c';g.lineWidth=u*0.06;g.beginPath();for(const [a,b,c,d] of [[0,0,0.28,0.42],[1.15,0,1.05,0.36],[0.1,0.42,1.3,0.34]]){const p=P(a,b),q=P(c,d);g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1])}g.stroke();const q=[P(0.12,0.44),P(1.32,0.36),P(1.32,0.46),P(0.24,0.56),P(-0.2,1.12),P(-0.32,1.06)];poly(g,q,lgr(g,x0-u*0.4,0,x0+u*1.4,0,'#2a8f92','#7de6d4'))};chair(u*0.75,1);chair(u*4.45,-1);
  g.fillStyle='#ffffff';g.beginPath();g.arc(u*3.05,h-u*0.24,u*0.24,0,7);g.fill();g.save();g.beginPath();g.arc(u*3.05,h-u*0.24,u*0.24,0,7);g.clip();for(let i=0;i<6;i++){g.fillStyle=['#ff6a5a','#ffffff','#ffd23f','#ffffff','#38c4bd','#ffffff'][i];g.beginPath();g.moveTo(u*3.05,h-u*0.3);g.arc(u*3.05,h-u*0.3,u*0.5,i*1.047,(i+1)*1.047);g.fill()}g.fillStyle=rgr(g,u*3.13,h-u*0.34,u*0.02,u*3.05,h-u*0.24,u*0.26,'rgba(255,255,255,0.4)','rgba(80,20,70,0)','rgba(80,20,70,0.5)');g.fillRect(u*2.7,h-u*0.6,u*0.7,u*0.7);g.restore()}],
 [6.4,2.6,(g,w,h)=>{// 바닷가 난간과 전구 줄, 갈매기
  const u=T;g.fillStyle='#4a1c44';for(const X of [0.3,3.2,6.0])g.fillRect(u*X,h-u*2.2,u*0.09,u*2.2);pennant(g,u*0.34,h-u*2.15,u*3.24,h-u*2.15,u*0.62,6);pennant(g,u*3.24,h-u*2.15,u*6.04,h-u*2.15,u*0.62,6);g.fillStyle=lgr(g,0,h-u*0.9,0,h-u*0.7,'#ffb877','#8a4450');g.fillRect(u*0.1,h-u*0.88,u*6.2,u*0.12);g.fillStyle='#6b2f50';g.fillRect(u*0.1,h-u*0.46,u*6.2,u*0.08);for(let i=0;i<=20;i++){g.fillStyle='#8a4450';g.fillRect(u*(0.16+i*0.3),h-u*0.8,u*0.06,u*0.8);g.fillStyle='rgba(255,196,130,0.5)';g.fillRect(u*(0.2+i*0.3),h-u*0.8,u*0.02,u*0.8)}
  const gull=(X,Y,f)=>{g.fillStyle='#fff3e6';g.beginPath();g.ellipse(X,Y,u*0.2,u*0.12,-0.2*f,0,7);g.fill();g.beginPath();g.arc(X+f*u*0.16,Y-u*0.13,u*0.09,0,7);g.fill();g.fillStyle='#8a6a92';g.beginPath();g.ellipse(X-f*u*0.06,Y-u*0.01,u*0.17,u*0.07,0.25*f,0,7);g.fill();g.fillStyle='#ff9a3c';g.beginPath();g.moveTo(X+f*u*0.24,Y-u*0.15);g.lineTo(X+f*u*0.36,Y-u*0.11);g.lineTo(X+f*u*0.24,Y-u*0.09);g.fill();g.fillStyle='#2a1030';g.beginPath();g.arc(X+f*u*0.18,Y-u*0.15,u*0.018,0,7);g.fill();g.strokeStyle='#ff9a3c';g.lineWidth=u*0.02;g.beginPath();g.moveTo(X,Y+u*0.1);g.lineTo(X,Y+u*0.2);g.stroke()};gull(u*1.6,h-u*1.07,1);gull(u*2.1,h-u*1.07,-1);gull(u*4.9,h-u*1.07,1)}]];
// 먼 줄에만 쓰는 대관람차
const wheel=()=>hkc('ssw',T*3.6,T*4.0,(g,w,h)=>{const u=T,X=w/2,Y=h-u*2.15,R1=u*1.62;g.strokeStyle='#6a2f66';g.lineWidth=u*0.09;g.beginPath();g.moveTo(X-u*0.85,h);g.lineTo(X,Y);g.lineTo(X+u*0.85,h);g.stroke();g.lineWidth=u*0.03;g.strokeStyle='#a04a72';g.beginPath();for(let i=0;i<12;i++){const a=i*Math.PI/6;g.moveTo(X,Y);g.lineTo(X+Math.cos(a)*R1,Y+Math.sin(a)*R1)}g.stroke();for(const [r,l,c] of [[1,0.07,'#8a3c6c'],[0.86,0.03,'#a04a72']]){g.strokeStyle=c;g.lineWidth=u*l;g.beginPath();g.arc(X,Y,R1*r,0,7);g.stroke()}for(let i=0;i<24;i++){const a=i*Math.PI/12,x=X+Math.cos(a)*R1,y=Y+Math.sin(a)*R1;glo(g,x,y,u*0.2,'rgba(255,214,130,0.95)');g.fillStyle='#fff0b8';g.beginPath();g.arc(x,y,u*0.035,0,7);g.fill()}for(let i=0;i<12;i++){const a=i*Math.PI/6+0.26,x=X+Math.cos(a)*R1,y=Y+Math.sin(a)*R1+u*0.14;g.fillStyle=['#ff7a5a','#ffc85a','#4fc6bd','#c86ad0'][i%4];g.beginPath();g.moveTo(x-u*0.13,y-u*0.1);g.lineTo(x+u*0.13,y-u*0.1);g.lineTo(x+u*0.1,y+u*0.13);g.lineTo(x-u*0.1,y+u*0.13);g.fill();g.fillStyle='rgba(255,240,190,0.8)';g.fillRect(x-u*0.08,y-u*0.06,u*0.16,u*0.08)}glo(g,X,Y,u*0.6,'rgba(255,190,110,0.9)')});
// 구름: 해가 지평선에 있으니 아래와 해 쪽(오른쪽)이 밝고 위는 보랏빛 그늘
const SCL=[[[0.9,1.5,0.5],[1.5,1.12,0.62],[2.3,0.86,0.78],[3.2,1.05,0.7],[3.9,1.42,0.52],[1.9,1.55,0.56],[2.8,1.55,0.62],[0.45,1.72,0.3],[4.4,1.68,0.34]],[[0.7,1.0,0.36],[1.2,0.78,0.46],[1.85,0.62,0.52],[2.5,0.86,0.44],[1.5,1.06,0.4],[2.1,1.08,0.42],[3.0,1.06,0.28],[0.35,1.14,0.22]],[[0.8,1.7,0.44],[1.35,1.28,0.58],[1.8,0.78,0.6],[2.5,0.98,0.72],[3.3,1.3,0.66],[4.1,1.12,0.62],[4.8,1.5,0.5],[2.2,1.7,0.6],[3.2,1.78,0.6],[4.2,1.74,0.5],[5.3,1.78,0.32]]];
const sunCl=k=>hkc('scl'+k,T*[4.9,3.4,5.8][k],T*[2.3,1.45,2.4][k],(g,w,h)=>{const u=T,P=SCL[k];g.fillStyle='#c0628a';for(const [a,b,r] of P){g.beginPath();g.arc(a*u,b*u,r*u,0,7);g.fill()}
 atop(g,()=>{g.fillStyle=lgr(g,0,0,0,h*0.92,'#7a4696','#b25a90','#f08a7a','#ffc48a');g.fillRect(0,0,w,h);const S=(X,Y,R1,c,al)=>{const q=g.createRadialGradient(X,Y,0,X,Y,R1);for(const [t,v] of [[0,1],[0.3,0.86],[0.6,0.42],[0.82,0.1],[1,0]])q.addColorStop(t,`rgba(${c},${al*v})`);g.fillStyle=q;g.fillRect(X-R1,Y-R1,R1*2,R1*2)},O=P.slice().sort((p,q)=>p[1]-q[1]);for(const [a,b,r] of O){const X=a*u,Y=b*u,q=r*u;S(X-q*0.2,Y-q*0.5,q*1.05,'104,56,146',0.34);S(X+q*0.3,Y+q*0.3,q*0.95,'255,186,132',0.5);S(X+q*0.34,Y-q*0.26,q*0.6,'255,190,164',0.36)}});
 g.globalCompositeOperation='destination-in';g.fillStyle=lgr(g,0,0,0,h,'#000','#000','#000','rgba(0,0,0,0.85)','rgba(0,0,0,0)');g.fillRect(0,0,w,h)});
const streak=()=>hkc('sst',T*7,T*0.62,(g,w,h)=>{for(const [a,b,c,d,al] of [[0.5,0.5,0.48,0.2,0.8],[0.34,0.32,0.26,0.13,0.7],[0.68,0.72,0.26,0.12,0.7]]){g.fillStyle=rgr(g,a*w,b*h,1,a*w,b*h,c*w,`rgba(150,58,104,${al})`,`rgba(186,78,104,${al*0.6})`,'rgba(220,110,110,0)');g.save();g.translate(0,b*h);g.scale(1,d*h/(c*w));g.translate(0,-b*h);g.beginPath();g.arc(a*w,b*h,c*w,0,7);g.fill();g.restore()}g.fillStyle='rgba(255,214,150,0.65)';g.fillRect(w*0.24,h*0.6,w*0.5,h*0.035);g.fillRect(w*0.5,h*0.83,w*0.3,h*0.03)});
const bigSun=r=>hkc('bsun',r*2.1,r*2.1,(g,w)=>{const c=w/2;g.beginPath();g.arc(c,c,r,0,7);g.save();g.clip();g.fillStyle=lgr(g,0,c-r,0,c+r,'#fff7cc','#ffe27a','#ffa84e','#ff6a5a');g.fillRect(0,0,w,w);g.fillStyle=rgr(g,c,c-r*0.3,r*0.05,c,c-r*0.2,r*1.1,'rgba(255,255,240,0.75)','rgba(255,240,170,0.2)','rgba(255,190,110,0)');g.fillRect(0,0,w,w);g.restore()});
// 바다 위 먼 풍경 한 장: 섬 셋과 현수교, 작은 등대
const isles=()=>hkc('sis',Math.max(1200,Math.ceil(W*1.5)),T*1.5,(g,w,h)=>{const u=T,isl=(x,ww,hh,sd)=>{const Y=t=>h-hh*u*Math.pow(Math.sin(Math.PI*t),0.8)*(0.7+0.3*Math.sin(t*7+sd)+0.12*Math.sin(t*17+sd));g.beginPath();g.moveTo(x-ww*u/2,h);for(let i=0;i<=40;i++)g.lineTo(x+(i/40-0.5)*ww*u,Y(i/40));g.lineTo(x+ww*u/2,h);g.closePath();g.fillStyle=lgr(g,0,h-hh*u,0,h,'#8c3f7a','#c4607a');g.fill();g.strokeStyle='rgba(255,206,140,0.7)';g.lineWidth=u*0.028;g.beginPath();for(let i=20;i<=40;i++)i>20?g.lineTo(x+(i/40-0.5)*ww*u,Y(i/40)):g.moveTo(x+(i/40-0.5)*ww*u,Y(i/40));g.stroke()};isl(w*0.1,4.2,0.8,2);isl(w*0.17,2.6,0.5,5);isl(w*0.9,3.6,0.66,9);
 const a=w*0.36,b=w*0.74,d=h-u*0.34,t1=w*0.45,t2=w*0.65,tp=h-u*1.32;g.fillStyle='#7a3570';g.fillRect(a,d,b-a,u*0.06);for(const X of [t1,t2]){g.fillRect(X-u*0.055,tp,u*0.11,h-tp);g.fillRect(X-u*0.1,tp+u*0.24,u*0.2,u*0.04);g.fillRect(X-u*0.09,h-u*0.08,u*0.18,u*0.08)}g.strokeStyle='#8c3f7a';g.lineWidth=u*0.026;const cb=(x0,y0,x1,y1,s)=>{g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo((x0+x1)/2,s,x1,y1);g.stroke();const n=Math.round(Math.abs(x1-x0)/(u*0.24));g.save();g.lineWidth=u*0.01;g.beginPath();for(let i=1;i<n;i++){const t=i/n;g.moveTo(mix(x0,x1,t),q2(y0,s,y1,t));g.lineTo(mix(x0,x1,t),d)}g.stroke();g.restore();for(let i=0;i<=n;i+=2){const t=i/n,X=mix(x0,x1,t),Y=q2(y0,s,y1,t);glo(g,X,Y,u*0.09,'rgba(255,224,150,0.9)')}};cb(a,d,t1,tp,d-u*0.1);cb(t1,tp,t2,tp,d+u*0.5);cb(t2,tp,b,d,d-u*0.1);for(let i=0;i<26;i++)glo(g,mix(a,b,i/25),d-u*0.03,u*0.07,'rgba(255,206,120,0.9)')});
const boat=()=>hkc('sbt',T*0.9,T*1.0,(g,w,h)=>{const u=T,X=w/2;g.fillStyle='#4a1c44';g.beginPath();g.moveTo(X-u*0.36,h-u*0.2);g.lineTo(X+u*0.38,h-u*0.2);g.quadraticCurveTo(X+u*0.24,h-u*0.02,X-u*0.18,h-u*0.02);g.closePath();g.fill();g.strokeStyle='#4a1c44';g.lineWidth=u*0.025;g.beginPath();g.moveTo(X,h-u*0.2);g.lineTo(X,h-u*0.94);g.stroke();poly(g,[[X+u*0.03,h-u*0.9],[X+u*0.34,h-u*0.26],[X+u*0.03,h-u*0.26]],'#ffe0b0');poly(g,[[X-u*0.03,h-u*0.8],[X-u*0.27,h-u*0.26],[X-u*0.03,h-u*0.26]],'#e08a7c')});
const seaTex=()=>hkc('sea',wideW(),T*1.6,(g,w,h)=>{for(let i=0;i<150;i++){const p=Math.pow(hash(i*3),0.8),Y=p*h,l=T*(0.1+0.5*p)*(0.5+hash(i*7)),X=hash(i*11)*w;g.fillStyle=i%3?`rgba(255,186,130,${0.1+0.2*(1-p)})`:'rgba(70,20,80,0.22)';g.beginPath();g.ellipse(X,Y,l,T*(0.012+0.02*p),0,0,7);g.fill()}});
const sandBank=()=>hkc('snd',wideW(),T*0.5,(g,w,h)=>{const Y=x=>h*(0.44+0.18*Math.sin(x/w*6.2832*3+2)+0.12*Math.sin(x/w*6.2832*8));g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=4)g.lineTo(x,Y(x));g.lineTo(w,h);g.closePath();g.fillStyle=lgr(g,0,h*0.1,0,h,'#c0704a','#6a2f4a','#33143a');g.fill();g.strokeStyle='rgba(255,214,150,0.65)';g.lineWidth=T*0.03;g.beginPath();for(let x=0;x<=w;x+=4)x?g.lineTo(x,Y(x)):g.moveTo(x,Y(x));g.stroke();g.fillStyle='rgba(255,220,170,0.35)';for(let i=0;i<90;i++){const X=hash(i*7)*w;g.fillRect(X,Y(X)+T*(0.06+0.2*hash(i*3)),1.6,1.2)}});
const seaTop=gy=>gy-T*(PORT?1.35:1.25);
function sunsetBg(x,gy,bq,pulse,now,sunX,sunY,sunR,tm){const cy=camY*T,g0=gy+cy,hy=seaTop(gy)+cy*0.05,R0=Math.round(Math.min(W,H)*0.22);
 // 해: 바다선 아래는 잘라 낸다
 cx.save();cx.beginPath();cx.rect(0,0,W,rdp(hy+1));cx.clip();{beat(R0*1.7,sunX,sunY,0.12*bq+0.1*pulse);const m=bigSun(R0),z=m._w*sunR/R0;cx.drawImage(m,sunX-z/2,sunY-z/2,z,z)}
 const s=streak();for(let k=0;k<3;k++){const X=sunX-s._w*(0.62-k*0.12)+Math.sin(now*0.05+k*2)*T*0.6-((x*T*0.01)%(T*2)),Y=sunY+sunR*(-0.26+k*0.38);putS(fit('st'+k,s,s._w*(1-k*0.1),s._h*(0.8+k*0.16),0.85),X,Y)}cx.restore();
 // 구름 떼: 높은 것은 작고 옅게
 for(let k=0;k<5;k++){const c=sunCl([2,1,0,1,0][k]),sc=[1.0,0.8,0.9,0.62,0.7][k],Y=gy*[0.44,0.15,0.27,0.06,0.53][k]+cy*0.05,L=W+c._w*2,X=(((k*0.23+0.06)*L*1.3+now*(3+k*1.5)-x*T*(0.03+k*0.008))%L+L)%L-c._w;putS(fit('sc'+k,c,c._w*sc,c._h*sc,[0.95,0.75,0.88,0.6,0.9][k]),X,Y)}
 airPass(tm,seaTop(gy)/0.999,0,0.55,0.16,0.42,'',cy*0.05);
 tileS(isles(),x*T*0.035,hy-T*1.5+1);
 // 바다: 바다선은 밝고 앞으로 올수록 짙은 보라
 const sh=g0-hy;for(const [h,al] of tm){if(al<=0)continue;cx.globalAlpha=al;bandS(band('sea'+h,T*1.7,(g,q)=>{const f=airT(h).fog.split(',').map(Number),l=g.createLinearGradient(0,0,0,q);l.addColorStop(0,mixc(f,[255,214,150],0.35));l.addColorStop(0.18,mixc(f,[150,50,96],0.45));l.addColorStop(1,mixc(f,[54,20,74],0.86));return l}),hy,sh+2)}cx.globalAlpha=1;
 tileS(seaTex(),x*T*0.1,hy+1);
 // 해 아래 반짝이는 물길
 cx.save();cx.globalCompositeOperation='lighter';for(let k=0;k<26;k++){const p=(k+0.5)/26,q=p*p,yy=hy+2+q*sh,wd=sunR*(0.5+0.5*p)*(0.35+0.65*Math.abs(Math.sin(now*(1.1+hash(k)*1.4)+k*1.7))),dx=Math.sin(now*0.9+k*2.3)*sunR*0.14*(1+p);cx.globalAlpha=(0.6-0.34*p)*(0.85+pulse*0.15);cx.fillStyle=k%3?'#ffb068':'#fff0c0';cx.fillRect(sunX+dx-wd,yy,wd*2,1.2+p*2.2)}cx.restore();
 const b=boat();for(let k=0;k<2;k++){const L=W*1.7+200,X=(((k*0.55+0.2)*L-x*T*(0.05+k*0.03)+now*(3-k*5))%L+L)%L-100,z=0.5+k*0.34;cx.save();cx.translate(X,hy+T*(0.16+k*0.3)+Math.sin(now*1.3+k*2)*1.4);cx.rotate(Math.sin(now*1.1+k)*0.035);cx.scale(k?1:-1,1);cx.drawImage(b,-b._w*z/2,-b._h*z,b._w*z,b._h*z);cx.restore()}
 // 갈매기
 cx.strokeStyle='#3a1546';cx.lineCap='round';for(let i=0;i<7;i++){const L=W+120,X=((i*31+Math.floor(i/4)*L*0.5+now*(16+i%4*1.5)-x*T*0.05)%L+L)%L-60,Y=gy*(0.3+0.05*(i%4)+0.12*Math.floor(i/4))+Math.sin(now*0.8+i)*6+cy*0.05,z=T*(0.16+0.05*(i%3)),fl=Math.sin(now*(5+i%3)+i*1.7)*0.55;cx.lineWidth=Math.max(1.4,z*0.17);cx.beginPath();cx.moveTo(X-z,Y-z*fl*0.7);cx.quadraticCurveTo(X-z*0.45,Y-z*(0.35+fl*0.4),X,Y);cx.quadraticCurveTo(X+z*0.45,Y-z*(0.35+fl*0.4),X+z,Y-z*fl*0.7);cx.stroke()}
 if(cy>1){const b0=gy+cy*0.3-Math.min(T*0.5,cy*0.4);cx.save();cx.translate(0,b0);cx.fillStyle=gc(`bch|${T|0}`,()=>{const g=cx.createLinearGradient(0,0,0,T*3.4);g.addColorStop(0,'#d98a62');g.addColorStop(0.12,'#b0604f');g.addColorStop(0.5,'#7a3a50');g.addColorStop(1,'#4a2044');return g});cx.beginPath();cx.moveTo(0,g0-b0+2);for(let X=0;X<=W+12;X+=12)cx.lineTo(X,Math.sin((X+x*T*0.3)/T*0.7+now*0.7)*T*0.05+Math.sin((X+x*T*0.3)/T*1.9)*T*0.03);cx.lineTo(W+12,g0-b0+2);cx.fill();cx.strokeStyle='rgba(255,240,214,0.75)';cx.lineWidth=T*0.05;cx.beginPath();for(let X=0;X<=W+12;X+=12){const Y=Math.sin((X+x*T*0.3)/T*0.7+now*0.7)*T*0.05+Math.sin((X+x*T*0.3)/T*1.9)*T*0.03;X?cx.lineTo(X,Y):cx.moveTo(X,Y)}cx.stroke();cx.restore()}
 rowS(x,0.3,5.2,5,0.34,5,k=>k===1?wheel():far('t'+k,SST[k],0.56,'150,60,104',0.42),c=>gy-c._h+2+cy*0.3);
 rowS(x,0.58,7.2,91,0.16,5,k=>near('t'+k,SST[k]),c=>g0-c._h+T*0.05,(c,X,k)=>{if(k===2||k===4)foot('t'+k,'rgba(255,180,90,0.8)',X+c._w/2,g0,c._w*0.62,0.42,0.6,0.16+bq*0.1+pulse*0.04)});
 tileS(sandBank(),x*T*0.58,g0-T*0.4)}
// 그린 배경마다: 해·달 크기(r)와 자리(y), 하늘에 번진 빛 색(gl)과 빛무리(halo: 색, 해 반지름의 몇 배, 진하기), 바닥에 비친 빛(rf, cw 폭), 별 밝기(st). 여기 없으면 기본 네온 도시
const PAINT={hanok:hanokBg,snow:snowBg,jungle:jungleBg,sunset:sunsetBg};
const SCN={hanok:{r:0.15,y:()=>H*0.25,halo:['rgba(255,236,190,0.55)',3.95,0.75],gl:'255,232,180',rf:'255,232,186',st:0.7},snow:{r:0.1,y:()=>H*0.2,halo:['rgba(214,230,255,0.6)',4.45,0.7],gl:'206,224,255',rf:'215,235,255',st:0.7,cw:0.9},jungle:{r:0.13,y:()=>H*(PORT?0.2:0.24),halo:['rgba(214,255,190,0.55)',4.25,0.8],gl:'206,255,190',rf:'196,255,190',st:0.55},sunset:{r:0.22,y:(gy,r)=>seaTop(gy)-r*0.32,halo:['rgba(255,196,110,0.7)',3.15,0.9],gl:'255,186,110',rf:'255,170,100',st:0.4}};
// 구름 양: 털 몸은 그림 한 장, 다리·목도리·눈은 매 프레임
function sheepBody(){const r=R*T;return hkc('wool',r*3.2,r*3.2,(g,w)=>{const c=w/2,puf=[];for(let i=0;i<12;i++){const a=i/12*6.2832+0.2;puf.push([Math.cos(a)*0.66,Math.sin(a)*0.6-0.12,0.31+0.05*(i%2)])}puf.push([-0.2,-0.15,0.5],[0.15,-0.2,0.5],[-0.05,0.12,0.48]);const all=(k,dx,dy,f)=>{g.fillStyle=f;for(const p of puf){g.beginPath();g.arc(c+(p[0]+dx)*r,c+(p[1]+dy)*r,p[2]*k*r,0,7);g.fill()}};
 all(1.16,0,0,'#ffffff');all(1.08,0,0,'#2c2350');all(1,0,0,'#d9c9ee');all(0.86,-0.03,-0.055,'#f6eefb');all(0.6,-0.07,-0.1,'#ffffff');
 g.globalCompositeOperation='source-atop';const sh=g.createLinearGradient(c-r*0.4,c-r*0.7,c+r*0.35,c+r*0.85);sh.addColorStop(0.45,'rgba(120,96,190,0)');sh.addColorStop(1,'rgba(96,74,176,0.42)');g.fillStyle=sh;g.fillRect(0,0,w,w);g.globalCompositeOperation='source-over';
 g.strokeStyle='rgba(150,126,196,0.6)';g.lineWidth=r*0.045;for(const [a,b,s] of [[-0.62,-0.3,1],[-0.5,0.2,1],[-0.2,-0.55,1],[-0.22,0.38,1],[-0.86,0.02,1]]){g.beginPath();g.arc(c+a*r,c+b*r,0.13*r*s,0.4,3.9);g.stroke()}
 // 귀·얼굴·앞머리·뿔
 const el=(x,y,a,b,ro,f,st)=>{g.fillStyle=f;g.beginPath();g.ellipse(c+x*r,c+y*r,a*r,b*r,ro,0,7);g.fill();if(st){g.strokeStyle=st;g.lineWidth=r*0.05;g.stroke()}};
 el(0.0,0.06,0.25,0.12,-0.5,'#f0b993','#2c2350');el(0.02,0.07,0.15,0.06,-0.5,'#ff9fb4');
 const fg=g.createRadialGradient(c+0.42*r,c-0.12*r,r*0.05,c+0.48*r,c+0.05*r,r*0.56);fg.addColorStop(0,'#fff1e2');fg.addColorStop(0.7,'#ffdcbf');fg.addColorStop(1,'#eab38c');el(0.48,0.02,0.42,0.46,0.1,fg,'#2c2350');
 const hp=[[0.2,-0.44,0.2],[0.42,-0.5,0.21],[0.63,-0.42,0.17]];for(const [k,f] of [[1.22,'#2c2350'],[1,'#e7dbf6'],[0.78,'#ffffff']])for(const p of hp){g.fillStyle=f;g.beginPath();g.arc(c+p[0]*r-(k<1?r*0.02:0),c+p[1]*r-(k<1?r*0.03:0),p[2]*k*r,0,7);g.fill()}
 const horn=(X,Y,s)=>{const pt=[];for(let i=0;i<=26;i++){const p=i/26,an=-0.7-p*5.2,q=s*(1-p*0.78);pt.push([c+(X+Math.cos(an)*q)*r,c+(Y+Math.sin(an)*q)*r,s*0.62*(1-p*0.72)*r])}for(const [k,f] of [[1.45,'#2c2350'],[1,'#d9973a'],[0.45,'#ffe0a0']]){g.fillStyle=f;for(const p of pt){g.beginPath();g.arc(p[0]-(k<1?p[2]*0.2:0),p[1]-(k<1?p[2]*0.24:0),p[2]*k,0,7);g.fill()}}g.strokeStyle='rgba(120,70,20,0.65)';g.lineWidth=r*0.03;for(let i=3;i<24;i+=4){const p=pt[i],q=pt[i+1],an=Math.atan2(q[1]-p[1],q[0]-p[0])+1.57;g.beginPath();g.moveTo(p[0]-Math.cos(an)*p[2]*0.8,p[1]-Math.sin(an)*p[2]*0.8);g.lineTo(p[0]+Math.cos(an)*p[2]*0.8,p[1]+Math.sin(an)*p[2]*0.8);g.stroke()}};
 horn(0.02,-0.26,0.25);
 // 코·입·볼
 g.fillStyle='#e2768a';g.beginPath();g.ellipse(c+0.74*r,c+0.08*r,0.075*r,0.05*r,0.2,0,7);g.fill();g.strokeStyle='#8a4a52';g.lineWidth=r*0.04;g.beginPath();g.moveTo(c+0.74*r,c+0.13*r);g.quadraticCurveTo(c+0.7*r,c+0.25*r,c+0.58*r,c+0.22*r);g.stroke();el(0.34,0.2,0.1,0.065,0,'rgba(255,126,150,0.55)')})}
const woolPuff=()=>hkc('puff',64,64,g=>{for(const [k,f] of [[1,'#e4d6f6'],[0.86,'#ffffff']])for(const [a,b,c] of [[-13,3,13],[1,-8,16],[14,2,12],[1,8,13]]){g.fillStyle=f;g.beginPath();g.arc(32+a-(k<1?1.5:0),32+b-(k<1?2.5:0),c*k,0,7);g.fill()}});
function sheepUnder(r,x,now){// 몸 뒤: 색동 목도리 자락과 다리
 const C=['#ff4d5e','#ffd23f','#35c97a','#3f8cff','#ff8ac4','#ffffff'],wv=P.g?1:1.5;cx.save();cx.lineCap='butt';cx.lineJoin='round';for(const [dy,ph,l] of [[0.34,0,1.25],[0.46,1.4,1]]){const pt=t=>[(-0.1-t*l)*r,(dy-(P.g?0:0.22)*t+Math.sin(now*9+ph-t*4)*0.12*t*wv)*r];for(const [w,o] of [[0.27,1],[0.2,0]])for(let i=0;i<6;i++){const a=pt(i/6),b=pt((i+1.06)/6);cx.strokeStyle=o?'#2c2350':C[(i+(ph?2:0))%6];cx.lineWidth=w*r;cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.stroke()}}
 cx.lineCap='round';for(let i=0;i<4;i++){const bx=[-0.46,-0.2,0.2,0.44][i],s=P.g?Math.sin(x*5.2+[0,2.4,3.14,5.5][i])*0.24:(i<2?-0.3:0.3),ly=P.g?0.94-Math.max(0,Math.cos(x*5.2+[0,2.4,3.14,5.5][i]))*0.12:0.84;for(const [w,c] of [[0.25,'#ffffff'],[0.2,'#2c2350'],[0.12,'#8a6a86']]){cx.strokeStyle=c;cx.lineWidth=w*r;cx.beginPath();cx.moveTo(bx*r,0.5*r);cx.lineTo((bx+s)*r,ly*r);cx.stroke()}}cx.restore()}
function sheepOver(r,blink){// 목도리 앞·방울·눈
 cx.save();cx.lineCap='butt';const C=['#ff4d5e','#ffd23f','#35c97a','#3f8cff','#ff8ac4'];const pt=t=>[mix(0.02,0.74,t)*r,(0.42+Math.sin(t*Math.PI)*0.16)*r];for(const [w,o] of [[0.25,1],[0.18,0]])for(let i=0;i<5;i++){const a=pt(i/5),b=pt((i+1.08)/5);cx.strokeStyle=o?'#2c2350':C[i];cx.lineWidth=w*r;cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.stroke()}
 const sw=Math.sin(performance.now()/130)*0.05*r;cx.fillStyle='#2c2350';cx.beginPath();cx.arc(0.42*r+sw,0.74*r,0.15*r,0,7);cx.fill();cx.fillStyle='#ffd23f';cx.beginPath();cx.arc(0.42*r+sw,0.74*r,0.11*r,0,7);cx.fill();cx.fillStyle='#fff6c8';cx.beginPath();cx.arc(0.38*r+sw,0.7*r,0.035*r,0,7);cx.fill();
 cx.fillStyle='#2a1a2e';for(const e of [0.34,0.66]){cx.beginPath();cx.ellipse(e*r,-0.08*r,0.085*r,0.135*r*blink,0,0,7);cx.fill()}cx.fillStyle='#fff';if(blink>0.5)for(const e of [0.37,0.69]){cx.beginPath();cx.arc(e*r,-0.13*r,0.035*r,0,7);cx.fill()}cx.restore()}
// ── 캐릭터 다시 그리기(2026-12-28): 옛 스킨은 같은 공에 귀·점만 붙여서 새 스킨 옆에서 초라했다. 몸은 한 번 그려 둔 그림, 다리·꼬리·눈은 매 프레임. 단위는 반지름 r, 오른쪽을 봄. 맞는 범위는 그대로 R
const uni=(id,z,f)=>{const r=R*T;return hkc(id,r*z,r*z,(g,w)=>{g.translate(w/2,w/2);g.scale(r,r);f(g)})};
// 여러 조각을 한 덩이로: 흰 테 → 짙은 테를 먼저 다 깔고 색을 얹는다
const rim=(g,dark,list,k=1)=>{for(const [c,w] of [['#ffffff',0.2*k],[dark,0.11*k]]){g.strokeStyle=g.fillStyle=c;g.lineWidth=w;for(const f of list){g.beginPath();f(g);g.stroke();g.fill()}}};
const lgr=(g,x0,y0,x1,y1,...c)=>{const q=g.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>q.addColorStop(i/(c.length-1),v));return q},rgr=(g,x,y,r0,x1,y1,r1,...c)=>{const q=g.createRadialGradient(x,y,r0,x1,y1,r1);c.forEach((v,i)=>q.addColorStop(i/(c.length-1),v));return q};
const dot=(g,x,y,a,b,f,ro=0)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,ro,0,7);g.fill()};
// 매 프레임 그리는 쪽: 화면을 r 단위로 바꿔 놓고 그린다
const inR=(r,f)=>{cx.save();cx.scale(r,r);cx.lineCap='round';cx.lineJoin='round';f(cx);cx.restore()};
// 짧은 다리 넷: 땅에선 걸음, 공중에선 뒤로 뻗기
function legs4(g,x,cols,W2=[0.25,0.2,0.12],foot){for(let i=0;i<4;i++){const bx=[-0.46,-0.2,0.24,0.5][i],ph=x*5.2+[0,2.4,3.14,5.5][i],dx=P.g?Math.sin(ph)*0.24:(i<2?-0.32:0.3),ly=P.g?0.94-Math.max(0,Math.cos(ph))*0.12:0.82;for(let k=0;k<3;k++){g.strokeStyle=cols[k];g.lineWidth=W2[k];g.beginPath();g.moveTo(bx,0.5);g.lineTo(bx+dx,ly);g.stroke()}if(foot){g.strokeStyle=foot;g.lineWidth=W2[2]*1.15;g.beginPath();g.moveTo(bx+dx,ly);g.lineTo(bx+dx+0.05,ly);g.stroke()}}}
const eyes=(g,list,b,rx=0.1,ry=0.16,c='#24141a')=>{for(const [x,y] of list){dot(g,x,y,rx,ry*b,c);if(b>0.5){dot(g,x+rx*0.32,y-ry*0.38,rx*0.42,rx*0.42,'#ffffff');dot(g,x-rx*0.3,y+ry*0.36,rx*0.2,rx*0.2,'rgba(255,255,255,0.75)')}}};
const spk=()=>hkc('spk',48,48,g=>{g.drawImage(glowSpr('rgba(190,225,255,0.55)'),0,0,48,48);g.fillStyle='#ffffff';g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?3.4:19;g.lineTo(24+Math.sin(a)*q,24-Math.cos(a)*q)}g.closePath();g.fill()});
// 냥이 통통: 치즈 고양이. 귀·줄무늬·꼬리, 빨간 목줄과 방울
function catBody(){return uni('cat',3.4,g=>{const D='#3d1a12',ear=(X,ro)=>q=>{const c=Math.cos(ro),n=Math.sin(ro),A=(a,b)=>[X+a*c-b*n,-0.6+a*n+b*c];q.moveTo(...A(-0.33,0.14));q.quadraticCurveTo(...A(-0.27,-0.42),...A(-0.06,-0.66));q.quadraticCurveTo(...A(0.04,-0.74),...A(0.1,-0.64));q.quadraticCurveTo(...A(0.32,-0.36),...A(0.34,0.16));q.closePath()},E1=ear(-0.34,-0.2),E2=ear(0.48,0.22),B=q=>q.ellipse(0,0.03,0.99,0.91,0,0,7);
 rim(g,D,[E1,E2,B]);for(const E of [E1,E2]){g.fillStyle=lgr(g,0,-1.3,0,-0.5,'#ffb765','#f0862c');g.beginPath();E(g);g.fill()}
 for(const [X,ro] of [[-0.35,-0.2],[0.49,0.22]]){g.save();g.translate(X,-0.6);g.rotate(ro);g.fillStyle='#ff9fae';g.beginPath();g.moveTo(-0.18,0.06);g.quadraticCurveTo(-0.13,-0.32,0.01,-0.48);g.quadraticCurveTo(0.17,-0.28,0.19,0.08);g.closePath();g.fill();g.restore()}
 g.save();g.beginPath();B(g);g.clip();g.fillStyle=rgr(g,-0.28,-0.42,0.08,0,0.03,1.06,'#ffd693','#ffa748','#e2701f','#b94f12');g.fillRect(-1.1,-1.1,2.2,2.2);
 // 줄무늬: 이마 셋, 등 셋
 g.strokeStyle='#c2510f';g.lineCap='round';for(const [x0,y0,x1,y1,w] of [[-0.02,-0.92,0.04,-0.52,0.13],[0.24,-0.94,0.26,-0.56,0.13],[0.5,-0.86,0.46,-0.54,0.12],[-1.02,-0.3,-0.6,-0.2,0.15],[-1.05,0.04,-0.56,0.06,0.15],[-0.98,0.38,-0.58,0.3,0.14]]){g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo((x0+x1)/2+(Math.abs(x0-x1)>0.2?0:0.03),(y0+y1)/2,x1,y1);g.stroke()}
 dot(g,0.28,0.92,0.66,0.42,'#fff3df');dot(g,0.42,0.26,0.24,0.2,'#fff6e8');dot(g,0.72,0.26,0.22,0.2,'#fff6e8');dot(g,0.57,0.4,0.2,0.13,'#fff6e8');
 g.fillStyle=lgr(g,-0.5,-0.6,0.7,1,'rgba(120,40,10,0)','rgba(120,40,10,0)','rgba(110,34,8,0.34)');g.fillRect(-1.1,-1.1,2.2,2.2);dot(g,-0.36,-0.5,0.26,0.13,'rgba(255,255,255,0.4)',-0.5);
 // 목줄
 g.strokeStyle='#8e1626';g.lineWidth=0.2;g.beginPath();g.moveTo(-0.62,0.66);g.quadraticCurveTo(0.2,0.98,0.98,0.52);g.stroke();g.strokeStyle='#ff4d5e';g.lineWidth=0.13;g.stroke();g.restore();
 // 코·입·수염·볼
 dot(g,0.12,0.24,0.12,0.075,'rgba(255,110,110,0.5)');g.fillStyle='#ff6f86';g.beginPath();g.moveTo(0.49,0.12);g.quadraticCurveTo(0.58,0.07,0.67,0.12);g.quadraticCurveTo(0.64,0.2,0.58,0.22);g.quadraticCurveTo(0.51,0.2,0.49,0.12);g.fill();
 g.strokeStyle=D;g.lineWidth=0.045;g.lineCap='round';g.beginPath();g.moveTo(0.58,0.22);g.quadraticCurveTo(0.56,0.36,0.42,0.33);g.moveTo(0.58,0.22);g.quadraticCurveTo(0.62,0.36,0.76,0.32);g.stroke();
 for(const [w,c] of [[0.075,D],[0.035,'#fffdf5']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(const [a,b,c2,d] of [[0.9,0.2,1.36,0.06],[0.92,0.32,1.38,0.34],[0.2,0.3,-0.2,0.22],[0.22,0.4,-0.16,0.44]]){g.moveTo(a,b);g.lineTo(c2,d)}g.stroke()}})}
function catUnder(r,x,now){inR(r,g=>{const n=Math.sin(now*5)*0.12,up=P.g?0:0.25;const tail=(a,b)=>{g.beginPath();g.moveTo(-0.7,0.42);g.bezierCurveTo(-1.42,0.5,-1.62+n*0.4,-0.05-up,-1.2+n,-0.5-up);if(b){g.moveTo(-1.36+n*0.7,-0.3-up);g.lineTo(-1.2+n,-0.5-up)}};
 for(const [w,c] of [[0.42,'#ffffff'],[0.34,'#3d1a12'],[0.22,'#f58f33']]){g.strokeStyle=c;g.lineWidth=w;tail();g.stroke()}g.strokeStyle='#fff3df';g.lineWidth=0.22;g.beginPath();g.moveTo(-1.31+n*0.8,-0.36-up);g.quadraticCurveTo(-1.26+n*0.9,-0.44-up,-1.2+n,-0.5-up);g.stroke();
 legs4(g,x,['#ffffff','#3d1a12','#ffa748'],[0.3,0.24,0.15],'#fff3df')})}
function catOver(r,b){inR(r,g=>{const sw=Math.sin(performance.now()/130)*0.04;eyes(g,[[0.3,-0.06],[0.8,-0.06]],b,0.115,0.17);dot(g,0.36+sw,0.9,0.15,0.15,'#3d1a12');dot(g,0.36+sw,0.9,0.11,0.11,'#ffd23f');dot(g,0.33+sw,0.86,0.035,0.035,'#fff8d6');g.strokeStyle='#8a5a10';g.lineWidth=0.03;g.beginPath();g.moveTo(0.28+sw,0.93);g.lineTo(0.44+sw,0.93);g.stroke()})}
// 개구리 통통: 툭 튀어나온 눈, 넓은 입, 박자에 부푸는 울음주머니, 뛰면 쭉 뻗는 뒷다리
function frogBody(){return uni('frog',3.2,g=>{const D='#0d3320',B=q=>{q.moveTo(-1.02,0.32);q.bezierCurveTo(-1.02,-0.3,-0.5,-0.72,0.24,-0.72);q.bezierCurveTo(0.86,-0.72,1.1,-0.3,1.08,0.14);q.bezierCurveTo(1.06,0.7,0.7,0.96,0.04,0.96);q.bezierCurveTo(-0.66,0.96,-1.02,0.82,-1.02,0.32);q.closePath()},E=(x,y,a)=>q=>q.arc(x,y,a,0,7),E1=E(0.12,-0.66,0.36),E2=E(0.74,-0.62,0.33);
 rim(g,D,[E1,E2,B]);g.fillStyle=lgr(g,0,-1,0,-0.3,'#a6f07c','#45c765');for(const e of [E1,E2]){g.beginPath();e(g);g.fill()}
 g.save();g.beginPath();B(g);g.clip();g.fillStyle=rgr(g,-0.2,-0.44,0.08,0,0.1,1.15,'#c2f790','#5fdc74','#27ab57','#12713c');g.fillRect(-1.2,-1.1,2.4,2.2);
 dot(g,0.4,0.86,0.84,0.52,'#f6ffd6');dot(g,0.44,0.98,0.7,0.36,'#ffffff');for(const [a,b,c,d] of [[-0.66,-0.12,0.17,0.12],[-0.38,-0.42,0.13,0.09],[-0.8,0.24,0.11,0.09],[-0.42,0.04,0.08,0.06]])dot(g,a,b,c,d,'rgba(14,112,58,0.75)',-0.4);
 g.fillStyle=lgr(g,-0.4,-0.6,0.7,1.1,'rgba(6,60,34,0)','rgba(6,60,34,0)','rgba(6,60,34,0.3)');g.fillRect(-1.2,-1.1,2.4,2.2);dot(g,-0.34,-0.46,0.24,0.09,'rgba(255,255,255,0.45)',-0.5);g.restore();
 dot(g,0.0,0.14,0.13,0.08,'rgba(255,120,130,0.6)');dot(g,0.98,0.1,0.07,0.07,'rgba(255,120,130,0.6)');g.strokeStyle=D;g.lineCap='round';g.lineWidth=0.065;g.beginPath();g.moveTo(0.06,0.12);g.quadraticCurveTo(0.5,0.52,1.02,0.06);g.stroke();g.lineWidth=0.05;g.beginPath();g.moveTo(0.02,0.07);g.lineTo(0.1,0.15);g.stroke();dot(g,0.62,-0.16,0.03,0.025,D);dot(g,0.76,-0.15,0.03,0.025,D)})}
function frogUnder(r,x,now){inR(r,g=>{const C=['#ffffff','#0d3320','#3cc062'],foot=(X,Y,a)=>{g.save();g.translate(X,Y);g.rotate(a);for(const [k,c] of [[1.35,'#ffffff'],[1.15,'#0d3320'],[0.85,'#8fe873']]){g.fillStyle=g.strokeStyle=c;g.lineWidth=0.13*k;g.beginPath();for(const q of [-0.5,0,0.5]){g.moveTo(0,0);g.lineTo(Math.cos(q)*0.26,Math.sin(q)*0.26)}g.stroke()}g.restore()};
 if(P.g){const q=Math.sin(x*5.2),lift=k=>Math.max(0,Math.cos(x*5.2+k))*0.1;for(let k=0;k<3;k++){g.fillStyle=C[k];g.beginPath();g.ellipse(-0.6,0.52,0.46-k*0.045-(k>1?0.03:0),0.36-k*0.045-(k>1?0.03:0),-0.35,0,7);g.fill()}foot(-0.5+q*0.14,0.95-lift(0),0.12);foot(0.5-q*0.14,0.97-lift(3.14),0.12)}
 else{for(let k=0;k<3;k++){g.strokeStyle=C[k];g.lineWidth=[0.4,0.32,0.2][k];g.beginPath();g.moveTo(-0.5,0.46);g.lineTo(-1.02,0.62);g.lineTo(-1.42,1.06);g.stroke()}foot(-1.42,1.06,2.2);for(let k=0;k<3;k++){g.strokeStyle=C[k];g.lineWidth=[0.3,0.23,0.13][k];g.beginPath();g.moveTo(0.72,0.5);g.lineTo(1.26,0.34);g.stroke()}foot(1.26,0.34,-0.4)}})}
function frogOver(r,b,now,pulse){inR(r,g=>{for(const [x,y,a] of [[0.15,-0.68,0.25],[0.77,-0.64,0.225]]){if(b>0.5){dot(g,x,y,a+0.03,a+0.03,'#0d3320');dot(g,x,y,a,a,'#ffffff');dot(g,x+0.055,y+0.01,a*0.58,a*0.74,'#17130c');dot(g,x+0.1,y-0.075,a*0.24,a*0.24,'#ffffff');dot(g,x+0.01,y+0.09,a*0.12,a*0.12,'rgba(255,255,255,0.8)')}else{g.strokeStyle='#0d3320';g.lineWidth=0.06;g.beginPath();g.arc(x,y-0.06,a*0.9,0.4,2.74);g.stroke()}}
 const z=P.g?0.09+0.15*(pulse||0):0;if(z>0.1){dot(g,0.55,0.35+z,z*1.75+0.03,z+0.03,'#1f7d43');dot(g,0.55,0.35+z,z*1.75,z,'#fbffd9');dot(g,0.45,0.32+z*0.8,z*0.5,z*0.24,'rgba(255,255,255,0.95)')}})}
// 우주인 통통: 하얀 우주복, 금테 유리 안에 통통이 얼굴, 뜨면 불을 뿜는 등짐
function astroBody(){return uni('astro',3.2,g=>{const D='#1a2650',rr=(q,x,y,w,h,k)=>{q.moveTo(x+k,y);q.arcTo(x+w,y,x+w,y+h,k);q.arcTo(x+w,y+h,x,y+h,k);q.arcTo(x,y+h,x,y,k);q.arcTo(x,y,x+w,y,k);q.closePath()},K=q=>rr(q,-1.3,-0.5,0.62,1.02,0.18),Z=q=>{q.moveTo(-1.16,0.5);q.lineTo(-0.86,0.5);q.lineTo(-0.8,0.74);q.lineTo(-1.22,0.74);q.closePath()},B=q=>q.arc(0,0,0.95,0,7);
 rim(g,D,[Z,K,B]);g.fillStyle='#4b587f';g.beginPath();Z(g);g.fill();g.fillStyle=lgr(g,-1.3,0,-0.7,0,'#c9d6f5','#8b9fd6');g.beginPath();K(g);g.fill();g.fillStyle='#ff5a6a';g.fillRect(-1.3,-0.16,0.5,0.17);g.fillStyle='#ffd23f';g.fillRect(-1.3,0.05,0.5,0.06);
 g.strokeStyle=D;g.lineWidth=0.07;g.beginPath();B(g);g.stroke();g.save();g.beginPath();B(g);g.clip();g.fillStyle=rgr(g,-0.3,-0.45,0.05,0,0,1.02,'#ffffff','#eef3ff','#c3d0ee','#8598c8');g.fillRect(-1,-1,2,2);
 g.strokeStyle='rgba(90,108,160,0.5)';g.lineWidth=0.03;g.beginPath();g.arc(-0.1,-0.1,0.98,0.9,2.2);g.moveTo(-0.62,-0.72);g.quadraticCurveTo(-0.78,0,-0.6,0.74);g.stroke();
 g.fillStyle='#dbe5fb';g.beginPath();rr(g,-0.24,0.6,0.74,0.26,0.07);g.fill();g.strokeStyle='#6f82b8';g.lineWidth=0.03;g.stroke();dot(g,-0.1,0.73,0.055,0.055,'#ff5a6a');dot(g,0.08,0.73,0.055,0.055,'#ffd23f');dot(g,0.26,0.73,0.055,0.055,'#3ddc84');
 g.fillStyle='#3f8cff';g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?0.055:0.13;g.lineTo(-0.63+Math.cos(a)*q,0.34+Math.sin(a)*q)}g.fill();g.restore();
 // 유리 헬멧 안의 통통이
 dot(g,0.28,-0.12,0.78,0.64,D);dot(g,0.28,-0.12,0.74,0.6,'#ffc94d');dot(g,0.28,-0.14,0.72,0.57,'#ffe9a8');dot(g,0.3,-0.12,0.665,0.53,D);g.save();g.beginPath();g.ellipse(0.3,-0.12,0.635,0.5,0,0,7);g.clip();g.fillStyle=lgr(g,0,-0.6,0,0.4,'#0b1236','#24367e');g.fillRect(-0.5,-0.7,1.6,1.2);for(let i=0;i<9;i++)dot(g,-0.28+hash(i*7+3)*1.2,-0.6+hash(i*5+1)*0.5,0.016,0.016,'#cfe0ff');
 g.fillStyle=rgr(g,0.2,-0.2,0.05,0.4,0.04,0.56,'#e9fdff','#4fe0f2','#1597ad');g.beginPath();g.arc(0.4,0.06,0.5,0,7);g.fill();dot(g,0.76,0.12,0.075,0.045,'rgba(255,130,170,0.9)');g.strokeStyle='#0b2a3a';g.lineWidth=0.035;g.lineCap='round';g.beginPath();g.arc(0.5,0.08,0.1,0.35,2.4);g.stroke();
 g.fillStyle='rgba(255,255,255,0.34)';g.beginPath();g.moveTo(-0.3,-0.2);g.quadraticCurveTo(-0.16,-0.56,0.28,-0.6);g.quadraticCurveTo(-0.02,-0.44,-0.14,-0.08);g.closePath();g.fill();g.restore()})}
function astroUnder(r,x,now){inR(r,g=>{const L=P.g?0.16+0.05*Math.sin(now*40):0.85+0.16*Math.sin(now*46),fl=(k,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(-1.01-0.17*k,0.7);g.quadraticCurveTo(-1.12-0.2*k,0.7+L*0.5*k,-1.12,0.72+L*k);g.quadraticCurveTo(-0.92+0.1*k,0.7+L*0.5*k,-1.01+0.17*k,0.7);g.fill()};if(!P.g){g.globalAlpha=0.7;g.drawImage(glowSpr('rgba(255,150,70,0.9)'),-1.9,0.3,1.6,1.7);g.globalAlpha=1}fl(1,'#ff7a2f');fl(0.72,'#ffc83d');fl(0.42,'#fffbe0');
 legs4(g,x,['#ffffff','#1a2650','#e6edfc'],[0.34,0.27,0.17],'#3f6fe0');
 g.strokeStyle='#ffffff';g.lineWidth=0.13;g.beginPath();g.moveTo(-0.34,-0.8);g.lineTo(-0.5,-1.34);g.stroke();g.strokeStyle='#5b6fa8';g.lineWidth=0.06;g.stroke();const on=now*1.6%1<0.5;if(on)g.drawImage(glowSpr('rgba(255,70,120,0.9)'),-0.9,-1.76,0.8,0.8);dot(g,-0.5,-1.36,0.14,0.14,'#ffffff');dot(g,-0.5,-1.36,0.1,0.1,on?'#ff3d6f':'#a12a4a')})}
function astroOver(r,b){inR(r,g=>{eyes(g,[[0.28,-0.05],[0.64,-0.05]],b,0.075,0.12,'#0b1a2a');g.strokeStyle='rgba(255,255,255,0.75)';g.lineWidth=0.045;g.beginPath();g.arc(0.3,-0.12,0.56,-0.75,-0.2);g.stroke()})}
// 별고래(전설): 은하를 품은 고래. 몸을 도는 별고리, 숨구멍에서 뿜는 별가루, 달린 자리에 남는 은하수 리본
const WH=[[-0.66,-0.36],[-0.34,-0.66],[0.02,-0.5],[0.24,-0.76],[-0.12,-0.2],[-0.5,-0.02]];
function whaleBody(){return uni('whale',3.6,g=>{const D='#160d4a',B=q=>{q.moveTo(1.16,0.06);q.bezierCurveTo(1.18,-0.54,0.7,-0.97,0.06,-0.96);q.bezierCurveTo(-0.54,-0.95,-0.86,-0.5,-1.34,-0.34);q.lineTo(-1.36,0.02);q.bezierCurveTo(-1.02,0.16,-0.84,0.99,0.08,0.99);q.bezierCurveTo(0.8,0.99,1.15,0.66,1.16,0.06);q.closePath()};
 rim(g,D,[B]);g.save();g.beginPath();B(g);g.clip();g.fillStyle=lgr(g,-1.1,-0.9,0.9,0.9,'#1b1168','#3a2bc4','#6a3df0','#8a56ff');g.fillRect(-1.5,-1.1,2.8,2.2);
 g.globalCompositeOperation='lighter';for(const [a,b,c,f] of [[-0.42,-0.34,0.78,'rgba(255,90,205,0.75)'],[0.62,-0.6,0.66,'rgba(50,205,255,0.8)'],[-0.95,-0.1,0.5,'rgba(70,120,255,0.7)'],[0.05,-0.72,0.36,'rgba(255,214,140,0.5)']])g.drawImage(glowSpr(f),a-c,b-c,c*2,c*2);g.globalCompositeOperation='source-over';
 // 은하 소용돌이와 잔별
 g.save();g.translate(-0.3,-0.38);g.rotate(-0.45);g.scale(1,0.42);g.lineCap='round';for(const f of [0,Math.PI])for(let i=0;i<26;i++){const p=i/26,an=f+p*4.4,q=0.08+p*0.52;dot(g,Math.cos(an)*q,Math.sin(an)*q,0.05*(1-p*0.6),0.08*(1-p*0.6),`rgba(255,246,255,${0.55*(1-p*0.7)})`)}g.restore();
 for(let i=0;i<54;i++){const a=-1.2+hash(i*13+5)*2.3,b=-0.95+hash(i*7+9)*1.35,z=0.011+hash(i*3+1)*0.019;dot(g,a,b,z,z,i%5?'rgba(255,255,255,0.9)':'#ffe7a3')}
 g.strokeStyle='rgba(214,232,255,0.6)';g.lineWidth=0.022;g.beginPath();WH.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke();
 // 배: 밝은 줄무늬
 const V=()=>{g.beginPath();g.moveTo(1.24,0.24);g.quadraticCurveTo(0.72,0.6,0.16,0.54);g.quadraticCurveTo(-0.3,0.5,-0.74,0.66);g.lineTo(-0.5,1.2);g.lineTo(1.3,1.2);g.closePath()};V();g.fillStyle=lgr(g,0,0.3,0,1,'#fbf6ff','#d6c6ff','#a48bf2');g.fill();g.save();V();g.clip();g.strokeStyle='rgba(120,92,214,0.75)';g.lineWidth=0.035;for(let i=1;i<5;i++){g.beginPath();g.moveTo(1.2-i*0.05,0.3+i*0.13);g.quadraticCurveTo(0.6,0.66+i*0.11,-0.1-i*0.02,0.56+i*0.1);g.stroke()}g.restore();
 // 가장자리 빛
 g.strokeStyle='rgba(150,235,255,0.95)';g.lineWidth=0.09;g.beginPath();g.moveTo(1.1,-0.08);g.bezierCurveTo(1.08,-0.52,0.66,-0.9,0.06,-0.9);g.bezierCurveTo(-0.46,-0.89,-0.8,-0.5,-1.2,-0.32);g.stroke();g.strokeStyle='rgba(255,255,255,0.9)';g.lineWidth=0.03;g.stroke();dot(g,0.72,-0.5,0.17,0.08,'rgba(255,255,255,0.6)',0.6);g.restore();
 g.strokeStyle=D;g.lineCap='round';g.lineWidth=0.06;g.beginPath();g.moveTo(1.13,0.2);g.quadraticCurveTo(0.86,0.42,0.52,0.32);g.quadraticCurveTo(0.44,0.29,0.42,0.2);g.stroke();dot(g,0.36,0.16,0.1,0.065,'rgba(255,130,190,0.85)')})}
const whTail=()=>uni('whtail',2.6,g=>{const F=q=>{q.moveTo(0.3,0.2);q.bezierCurveTo(-0.06,0.2,-0.32,0.52,-0.86,0.5);q.bezierCurveTo(-0.62,0.2,-0.56,0.04,-0.4,-0.06);q.bezierCurveTo(-0.52,-0.3,-0.58,-0.62,-0.46,-0.98);q.bezierCurveTo(-0.1,-0.7,0.1,-0.42,0.34,-0.2);q.closePath()};rim(g,'#160d4a',[F]);g.fillStyle=lgr(g,0.3,0,-0.8,-0.2,'#3524ad','#6a3df0','#48d8ff');g.beginPath();F(g);g.fill();g.strokeStyle='rgba(200,240,255,0.7)';g.lineWidth=0.035;g.beginPath();g.moveTo(0.12,-0.02);g.quadraticCurveTo(-0.2,-0.3,-0.4,-0.78);g.moveTo(0.08,0.06);g.quadraticCurveTo(-0.3,0.18,-0.66,0.4);g.stroke()});
const whFin=()=>uni('whfin',1.8,g=>{const F=q=>{q.moveTo(0.12,-0.08);q.bezierCurveTo(0.18,0.26,-0.02,0.56,-0.5,0.66);q.bezierCurveTo(-0.44,0.36,-0.4,0.12,-0.18,-0.12);q.closePath()};rim(g,'#160d4a',[F],0.75);g.fillStyle=lgr(g,0.1,-0.1,-0.4,0.6,'#5b3cf0','#8f63ff','#52dcff');g.beginPath();F(g);g.fill();g.strokeStyle='rgba(220,240,255,0.65)';g.lineWidth=0.03;g.beginPath();g.moveTo(0,0.04);g.quadraticCurveTo(-0.1,0.34,-0.38,0.54);g.stroke()});
const putC=(c,X,Y,k=1)=>cx.drawImage(c,X-c._w*k/2,Y-c._h*k/2,c._w*k,c._h*k);
function whRing(r,now,front){cx.save();cx.rotate(-0.2);cx.strokeStyle='rgba(176,226,255,0.55)';cx.lineWidth=0.05*r;cx.beginPath();cx.ellipse(0,0.06*r,1.72*r,0.42*r,0,front?0:Math.PI,front?Math.PI:Math.PI*2);cx.stroke();cx.strokeStyle='rgba(255,170,240,0.4)';cx.lineWidth=0.1*r;cx.beginPath();cx.ellipse(0,0.06*r,1.58*r,0.36*r,0,front?0:Math.PI,front?Math.PI:Math.PI*2);cx.stroke();
 const S=spk();for(let i=0;i<14;i++){const a=now*1.5+i/14*6.2832,n=Math.sin(a);if(n>0!==front)continue;const z=(0.2+0.12*n)*(i%3?0.8:1.5)*(0.75+0.25*Math.sin(now*7+i*2))*(front?Math.min(1,0.26+Math.abs(Math.cos(a)-0.42)*2.1):1)*r;/* 눈 앞을 지날 때는 작게 */cx.globalAlpha=front?1:0.7;cx.drawImage(S,Math.cos(a)*1.68*r-z,(0.06+n*0.41)*r-z,z*2,z*2)}cx.restore()}
function whaleUnder(r,x,now){cx.save();whRing(r,now,false);
 // 숨구멍 별가루: 땅에선 퐁퐁, 뛰면 높이
 const S=spk(),hi=P.g?0.75:1.35;for(let k=0;k<6;k++){const p=(now*1.15+k/6)%1,d=(k%2?1:-1)*(0.1+0.08*(k%3)),z=(0.3-0.14*p)*r;cx.globalAlpha=Math.min(1,p*6)*(1-p*p);cx.drawImage(S,(0.1+d*p*3.2)*r-z,(-0.92-Math.sin(p*2.5)*hi)*r-z,z*2,z*2)}cx.globalAlpha=1;
 const t=whTail();cx.save();cx.translate(-1.28*r,-0.16*r);cx.rotate(Math.sin(now*(P.g?7:12))*(P.g?0.16:0.3));putC(t,0,0);cx.restore();cx.restore()}
function whaleOver(r,b,now,pulse,ref){const S=spk();if(!ref)WH.forEach((q,i)=>{const z=(0.1+0.07*Math.sin(now*4+i*1.7))*r;cx.drawImage(S,q[0]*r-z,q[1]*r-z,z*2,z*2)});
 inR(r,g=>{eyes(g,[[0.7,0.0]],b,0.13,0.18,'#150c3e');if(b>0.5){g.strokeStyle='rgba(120,220,255,0.95)';g.lineWidth=0.035;g.beginPath();g.arc(0.7,0.03,0.085,0.5,2.6);g.stroke()}});
 cx.save();cx.translate(0.06*r,0.42*r);cx.rotate(P.g?Math.sin(now*7)*0.16:-0.5+Math.sin(now*14)*0.35);putC(whFin(),0,0);cx.restore();if(!ref)whRing(r,now,true)}
// 은하수 리본: 지나온 자리를 잇는 띠 세 겹
function whaleTrail(sx,sy,now){const n=trail.length;if(n<3)return;const X0=sx(trail[0][0]),X1=sx(trail[n-1][0]);cx.save();cx.globalCompositeOperation='lighter';for(let j=0;j<3;j++){const c=['80,220,255','150,110,255','255,120,220'][j],g=cx.createLinearGradient(X0,0,X1+1,0);g.addColorStop(0,`rgba(${c},0)`);g.addColorStop(1,`rgba(${c},0.6)`);cx.fillStyle=g;cx.beginPath();const Y=k=>sy(trail[k][1]+R)+(Math.sin(trail[k][0]*1.5+j*2.1-now*3)*0.3+(j-1)*0.3)*R*T,w=k=>R*T*(0.06+0.34*(k+1)/n);for(let k=0;k<n;k++)cx.lineTo(sx(trail[k][0]),Y(k)-w(k));for(let k=n-1;k>=0;k--)cx.lineTo(sx(trail[k][0]),Y(k)+w(k));cx.closePath();cx.fill()}cx.globalCompositeOperation='source-over';
 const S=spk();for(let k=0;k<n;k+=2){const q=trail[k],id=Math.round(q[0]*5),a=(k+1)/n,z=R*T*(0.12+0.26*hash(id))*(0.6+0.4*Math.sin(now*9+id));cx.globalAlpha=a;cx.drawImage(S,sx(q[0])-z,sy(q[1]+R)+(hash(id*3)-0.5)*R*T*1.5-z,z*2,z*2)}cx.restore()}
const CHR={sheep:{u:sheepUnder,b:sheepBody,o:sheepOver,gl:'rgba(240,226,255,0.8)'},cat:{u:catUnder,b:catBody,o:catOver,gl:'rgba(255,196,130,0.7)'},frog:{u:frogUnder,b:frogBody,o:frogOver,gl:'rgba(170,255,150,0.6)'},astro:{u:astroUnder,b:astroBody,o:astroOver,gl:'rgba(200,220,255,0.75)'},whale:{u:whaleUnder,b:whaleBody,o:whaleOver,gl:'rgba(140,120,255,1)',gz:2.7}};
const SKY=[];function skyCv(hue,hue2,gy,sunR0){const k=[TH,hue,hue2,W,H,PORT].join('|');let e=SKY.find(q=>q.k===k);if(e)return e.c;
 const c=document.createElement('canvas'),sc=DPR;c.width=Math.max(1,Math.round(W*sc));c.height=Math.max(1,Math.round(H*sc));const g=c.getContext('2d');g.scale(sc,sc);
 const gr=g.createLinearGradient(0,0,0,H);const Z=SCN[TH],PT=!!AIR[TH];if(Z){const q=airT(hue).sky;(PT?[0,0.45,0.8,1].map(p=>p*gy/H):[0,0.42,0.7,0.8]).forEach((p,i)=>gr.addColorStop(p,q[i]))}else{gr.addColorStop(0,`hsl(${hue+20},70%,6%)`);gr.addColorStop(0.75,`hsl(${hue},75%,11%)`);gr.addColorStop(1,`hsl(${hue},80%,17%)`)}g.fillStyle=gr;g.fillRect(0,0,W,H);
 const spr=glowSpr(`hsla(${hue2},100%,70%,0.5)`),n=PT?0:PORT?7:5;
 for(let i=0;i<n;i++){const sz=T*(2.2+hash(i*17)*3)*(PORT?1.4:1.1),xx=(0.08+0.84*hash(i*29+1))*W,yy=H*0.03+hash(i*11+3)*gy*(PORT?0.42:0.32);g.globalAlpha=0.22+0.14*hash(i*3);g.drawImage(spr,xx-sz/2,yy-sz/2,sz,sz)}
 const sunY=Z?Z.y(gy,sunR0):gy-sunR0*1.25,hs=sunR0*(PT?6:3.4);g.globalAlpha=0.6;g.drawImage(Z?softS(`rgba(${Z.gl},0.55)`):glowSpr(`hsla(${hue2},100%,62%,0.55)`),W*0.7-hs/2,sunY-hs/2,hs,hs);
 // 성운 층: 테마 색 큰 radial 3개(α0.12~0.18)를 하늘 캐시에 한 번만 그림(매 프레임 비용 0). 비평 r3 지적 2
 if(!PT){const nb=TH==='hanok'?['110,130,240','160,130,240','255,190,130']:[(hue+30)%360,hue2>=15&&hue2<=115?(hue+330)%360:hue2,(hue+60)%360].map(h=>h>=15&&h<=115?(hue+40)%360:h).map((h,k)=>hsl2rgb(h,90,[58,60,55][k])).map(v=>v.map(Math.round).join(','));
  g.globalCompositeOperation='lighter';for(let k=0;k<3;k++){const sz=Math.max(W,H)*(0.55+0.15*k),xx=W*(0.18+0.36*k+0.08*hash(hue+k)),yy=gy*(0.14+0.16*k);g.globalAlpha=[0.18,0.15,0.12][k];g.drawImage(glowSpr(`rgba(${nb[k]},0.9)`),xx-sz/2,yy-sz*0.35,sz,sz*0.7)}g.globalCompositeOperation='source-over'}
 if(Z){const [col,k2,al]=Z.halo,hr=sunR0*k2;g.globalAlpha=al;g.imageSmoothingQuality='high';g.drawImage(glowSpr(col),W*0.7-hr,sunY-hr,hr*2,hr*2);g.globalAlpha=1}
 SKY.unshift({k,c});if(SKY.length>2)SKY.pop();return c}
function draw(){
 // 죽음 흔들림: 진폭 13px(세로 화면 11px)을 0.1초 유지 뒤 0.3초에 걸쳐 0으로. 방향만 무작위, 크기는 고정이라 실제 화면에서 12px 안팎으로 보임
 cx.save();if(dsh>0){const a=(PORT?11:13)*Math.min(1,dsh/0.3*1.5),an=Math.random()*6.283,k=1+2*a/Math.min(W,H);cx.translate(W/2+Math.cos(an)*a,H/2+Math.sin(an)*a);cx.scale(k,k);cx.translate(-W/2,-H/2)/* 흔들린 만큼 살짝 키워서 화면 끝에 빈 띠가 안 생기게 */}
 const x=px(),sec=Math.max(0,Math.floor(x/SEC)),now=performance.now()/1000;let [hue,hue2]=hues(sec);
 // 구간 전환: 0.5초 동안 앞 구간 색에서 새 색으로 교차
 const tk=1.6-secT,xf=state==='run'&&secT>0&&tk<0.5&&sec>0;if(xf){const [a,b]=hues(sec-1),q=tk/0.5;hue=Math.round(hl(a,hue,q));hue2=Math.round(hl(b,hue2,q))}
 const camX=x-(W*(PORT?0.2:0.28))/T,gy=H*(PORT?0.56:0.74),sy=y=>gy-(y-camY)*T,sx=xx=>(xx-camX)*T;
 const bp=x/4,live=state==='run'?1:0,pulse=Math.pow(1-(bp-Math.floor(bp)),3)*(state==='run'?1:0.3);
 // 박 순간 번쩍(120ms 감쇠), 마디 첫 박(4박마다)은 더 크게
 const bi=Math.floor(bp),acc4=((bi%4)+4)%4===0,bq=live*Math.max(0,1-(bp-bi)*0.5/kAt(x)/0.12)*(acc4?1.6:1);
 // 하늘: 그라데이션 + 먼 빛 덩어리 + 해 후광을 화면 밖 캔버스에 한 번 그려 두고 붙이기(소프트 렌더러에서도 가볍게). 구간 전환 땐 앞 하늘 위에 새 하늘을 서서히
 const Z=SCN[TH],sunR0=Math.round(Math.min(W,H)*(Z?Z.r:0.16)),pk=1+pulse*0.05+0.03*bq,sunR=sunR0*pk,sunX=W*0.7,sunY=(Z?Z.y(gy,sunR0):gy-sunR*1.25)+camY*T*0.05;
 if(xf){const [a,b]=hues(sec-1);cx.drawImage(skyCv(a,b,gy,sunR0),0,0,W,H);cx.globalAlpha=tk/0.5;cx.drawImage(skyCv(...hues(sec),gy,sunR0),0,0,W,H);cx.globalAlpha=1}else cx.drawImage(skyCv(hue,hue2,gy,sunR0),0,0,W,H);
 if(bq>0){cx.fillStyle=`rgba(255,255,255,${0.08*bq})`;cx.fillRect(0,0,W,gy)}
 {// 별 2층: 먼 층(시차 0.02, 작고 흐림)·가까운 층(시차 0.05, 크고 십자 반짝)
  const sa=Z?Z.st:1,sn=Z&&Z.stars||(TH==='sunset'?[78,0.4,24,0.35]:[PORT?270:210,0.78,PORT?66:54,0.62]),ns=sn[0];cx.fillStyle='#fff';
  // 별 3배(비평 r3 지적 2). 그중 10%는 2~3px로 반짝
  for(let i=0;i<ns;i++){const s=((i*97.3-x*T*0.02)%W+W)%W,yy=hash(i*71+5)*gy*sn[1],hb=hash(i*5);if(hash(i*19+2)<0.1){const tw=0.4+0.6*Math.abs(Math.sin(now*(0.8+hb*2)+i)),z=2+hb;cx.globalAlpha=sa*0.85*tw;cx.fillRect(s-z/2,yy-z/2,z,z)}else{cx.globalAlpha=sa*(0.15+0.32*hb);cx.fillRect(s,yy,1.2,1.2)}}
  const nn=sn[2];for(let i=0;i<nn;i++){const s=((i*211.7-x*T*0.05)%(W+40)+W+40)%(W+40)-20,yy=hash(i*37+11)*gy*sn[3],tw=0.35+0.65*Math.abs(Math.sin(now*(0.6+hash(i*3)*1.6)+i)),z=1.6+hash(i*9)*1.4;cx.globalAlpha=sa*0.75*tw;cx.fillRect(s-z/2,yy-z/2,z,z);if(hash(i*13)>0.55){const L=z*(2.5+tw*2.5);cx.globalAlpha=sa*0.35*tw;cx.fillRect(s-L,yy-0.5,L*2,1);cx.fillRect(s-0.5,yy-L,1,L*2)}}
  // 먼 비행 빛줄: 몇 초마다 하늘 위쪽을 천천히 가로지르는 빛(시간 기준, 매 프레임 1~2개). 한낮이나 비 오는 하늘(별이 거의 없는 배경)에는 안 그린다
  if(!Z||Z.st>=0.2)for(let k=0;k<2;k++){const per=7+k*4,ph=(now+k*3.3)/per,cyc=Math.floor(ph),q=ph-cyc;if(q>0.55)continue;const qq=q/0.55,y0=gy*(0.1+0.35*hash(cyc*7+k)),dir=hash(cyc*3+k)>0.5?1:-1,xx=dir>0?-80+qq*(W+160):W+80-qq*(W+160),yy=y0+qq*gy*0.06,L=Math.min(160,W*0.12);
   cx.globalAlpha=0.55*Math.sin(qq*Math.PI);cx.save();cx.translate(xx,yy);cx.rotate(dir>0?0.06:-0.06);cx.scale(dir,1);cx.fillStyle=gc(`strk|${hue2}|${L|0}`,()=>{const g=cx.createLinearGradient(-L,0,0,0);g.addColorStop(0,`hsla(${hue2},100%,80%,0)`);g.addColorStop(1,'rgba(255,255,255,0.9)');return g});cx.fillRect(-L,-1,L,2);cx.fillStyle='#fff';cx.fillRect(-2,-1.5,3,3);cx.restore()}
  cx.globalAlpha=1}
 if(Z)PAINT[TH](x,gy,bq,pulse,now,sunX,sunY,sunR,xf?[[hues(sec-1)[0],1-tk/0.5],[hues(sec)[0],tk/0.5]]:[[hues(sec)[0],1]]);
 else{cx.save();cx.translate(sunX,sunY);cx.scale(pk,pk);cx.beginPath();cx.arc(0,0,sunR0,0,7);cx.clip();
  cx.fillStyle=gc(`sun|${hue}|${hue2}|${sunR0}`,()=>{const sg=cx.createLinearGradient(0,-sunR0,0,sunR0);sg.addColorStop(0,`hsl(${hue2},100%,72%)`);sg.addColorStop(0.55,`hsl(${Math.round(hl(hue2,hue,0.5))},100%,58%)`);sg.addColorStop(1,`hsl(${hue},100%,45%)`);return sg});cx.fillRect(-sunR0,-sunR0,sunR0*2,sunR0*2);
  cx.fillStyle=`hsl(${hue+20},70%,8%)`;for(let k=0;k<6;k++)cx.fillRect(-sunR0,k*sunR0*0.17,sunR0*2,2+k*1.6);cx.restore()}
 // 빌딩 세 겹(시차 0.15/0.35/0.6). 먼 층일수록 하늘색 안개를 섞고, 해 쪽 모서리에 밝은 테두리
 const fogRGB=hsl2rgb(hue,75,20),bRGB=hsl2rgb(hue,55,5);
 const warmW=hue2>=15&&hue2<=115?'255,226,130':'255,217,138';
 const LAY=[[0.15,0.62,0.52,1.1,1],[0.35,0.36,0.42,1.4,9],[0.6,0.08,0.28,1.8,23]];
 for(let li=Z?3:0;li<3;li++){const [par,fog,hmul,wb,sd]=LAY[li],col=mixc(bRGB,fogRGB,fog),edge=`hsla(${hue2},100%,78%,${[0.3,0.6,0.85][li]+bq*0.15})`;
  // 건물 몸: 위 +15%(하늘빛 섞어 밝게) → 아래 −20%(어둡게) 층별 세로 그라데이션(층마다 한 번 만들어 캐시). 비평 r3 지적 1
  const cR=bRGB.map((v,j)=>v+(fogRGB[j]-v)*fog),wR=hsl2rgb(hue2,90,70),lt=mixc(mixc(cR,wR,0.1).match(/\d+/g).map(Number),[255,255,255],0.15),dk=mixc(cR,[0,0,0],0.38),bodyG=gc(`bld|${hue}|${hue2}|${li}|${H|0}|${PORT}`,()=>{const g=cx.createLinearGradient(0,gy*0.18,0,gy);g.addColorStop(0,lt);g.addColorStop(0.45,col);g.addColorStop(1,dk);return g});
  const off=x*par,u=T*wb,cy=camY*T*par,litW=[],dimW=hsl2rgb(hue2,60,80).map(Math.round).join(',');let i=Math.floor((off-2)/wb);cx.fillStyle=bodyG;
  for(let n=0;n<W/u+3;n++,i++){if(hash(i*5+sd)<0.28)continue;let h=(0.1+hash(i*7+sd*3)*hmul)*gy;const X=(i*wb-off)*T;if(X+u>sunX-sunR*1.1&&X<sunX+sunR*1.1)h=Math.min(h,Math.max(T*0.6,gy-sunY-sunR*0.72));const top=gy-h+cy;
   cx.fillRect(X-0.5,top,u+1,h+Math.max(0,camY)*T+2);{const ex=X+u/2<sunX?X+u-1.5:X;cx.fillStyle=edge;cx.fillRect(ex-(X+u/2<sunX?0.5:0),top,2,h);cx.globalAlpha=0.7;cx.fillRect(X,top,u,1.5);cx.globalAlpha=1}
   // 창 불빛: 일부 창은 2~4초 주기로 켜졌다 꺼짐, 박마다 살짝 밝아짐
   // 창: 22~30%만 따뜻한 불빛(α0.85 + 캐시 빛 번짐 'lighter'), 나머지는 꺼진 창 α0.15. 켜진 창은 칸마다 4초 주기로 아주 드물게 바뀜(화면 전체 3~5초에 1~2개). 비평 r3 지적 1
   if(li>0){const lw=li===2?1:0.6,ww=T*0.11,wh=T*0.15;let ri=0;cx.fillStyle=`rgba(${dimW},0.15)`;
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
 {const lowH=H-g0,ch=lowH*0.6,cw=sunR0*(Z&&Z.cw||1.25),sc1=Z?Z.rf:hsl2rgb(hue2,100,68).map(Math.round).join(',');cx.save();cx.translate(sunX,g0);
  cx.globalAlpha=0.85+pulse*0.15+bq*0.1;cx.drawImage(gc(`scol|${sc1}|${ch|0}|${cw|0}`,()=>{const c=document.createElement('canvas'),w=Math.max(2,Math.round(cw*2)),h=Math.max(2,Math.round(ch));c.width=w;c.height=h;const q=c.getContext('2d'),g=q.createLinearGradient(0,0,0,h);g.addColorStop(0,`rgba(${sc1},0.25)`);g.addColorStop(0.5,`rgba(${sc1},0.1)`);g.addColorStop(1,`rgba(${sc1},0)`);q.fillStyle=g;q.fillRect(0,0,w,h);
   q.globalCompositeOperation='destination-in';const m=q.createLinearGradient(0,0,w,0);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(0.3,'#000');m.addColorStop(0.7,'#000');m.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=m;q.fillRect(0,0,w,h);return c}),-cw,0,cw*2,ch);
  cx.globalCompositeOperation='lighter';for(let k=0;k<5;k++){const q=((k/5+x*0.06)%1),qq=q*q,yy=qq*ch,w2=cw*(1.15-0.55*q);cx.globalAlpha=0.32*(1-q)*(0.8+pulse*0.4);cx.fillStyle=`rgb(${sc1})`;cx.fillRect(-w2,yy,w2*2,1.5+q*4)}
  cx.globalCompositeOperation='source-over';cx.restore();
  cx.save();cx.translate(0,g0);cx.globalAlpha=0.9;cx.fillStyle=gc(`hzb|${sc1}`,()=>{const g=cx.createLinearGradient(0,0,0,30);g.addColorStop(0,`rgba(${sc1},0.3)`);g.addColorStop(1,`rgba(${sc1},0)`);return g});cx.fillRect(0,0,W,30);cx.restore();cx.globalAlpha=1}
 if(TH!=='snow'&&!(Z&&Z.glint===0)){const sc0=Z?Z.rf:hsl2rgb(hue2,100,65).map(Math.round).join(',');for(let k=0;k<8;k++){const yy=g0+3+k*k*T*0.045+k*2;if(yy>H)break;const ww=sunR*(1.7-k*0.16),a=(0.26-k*0.028)*(0.85+pulse*0.3);if(a<=0)break;cx.fillStyle=`rgba(${sc0},${a})`;cx.fillRect(sunX-ww,yy,ww*2,1.5+k*0.6)}}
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
  if(state!=='dead'&&state!=='over'&&P.y<3&&CHR[DES]){const b=CHR[DES].b(),d=(P.y+R)*T;cx.save();cx.translate(sx(x),d);cx.scale(1,-1);cx.globalAlpha=0.26*Math.max(0,1-P.y/3);cx.drawImage(b,-b._w/2,-b._h/2,b._w,b._h);CHR[DES].o(R*T,1,now,0,1);cx.restore()}
  else if(state!=='dead'&&state!=='over'&&P.y<3){const X=sx(x),d=(P.y+R)*T;cx.fillStyle=gc(`rfP|${SKC[1]}|${rh|0}`,()=>{const g=cx.createLinearGradient(0,0,0,rh);g.addColorStop(0,SKC[1]+'30');g.addColorStop(1,SKC[1]+'00');return g});cx.beginPath();cx.arc(X,d,R*T,0,7);cx.fill()}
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
 const prt=back=>{for(const p of parts){if(!!p.bk!==!!back)continue;cx.fillStyle=p.c;cx.globalAlpha=Math.max(0,Math.min(1,p.l));const X=sx(p.x),Y=sy(p.y);if(p.sh==='txt'){cx.font=`900 ${Math.round(Math.max(16,T*0.7))}px sans-serif`;cx.textAlign='center';cx.lineWidth=4;cx.strokeStyle='rgba(0,0,0,0.7)';cx.strokeText('딱!',X,Y);cx.fillStyle='#fff';cx.fillText('딱!',X,Y)}else if(p.sh==='dot'){cx.beginPath();cx.arc(X,Y,p.s*T/150,0,7);cx.fill()}else if(p.sh==='shard'){cx.globalCompositeOperation='lighter';cx.save();cx.translate(X,Y);const z=p.s*T/40;if(p.gl){const gz=z*2.6;cx.drawImage(glowSpr(p.gl),-gz,-gz,gz*2,gz*2)}cx.rotate(p.r+=p.vr*0.016);cx.beginPath();cx.moveTo(-z,-z*0.5);cx.lineTo(z,-z*0.2);cx.lineTo(z*0.2,z*0.7);cx.closePath();cx.fill();cx.restore();cx.globalCompositeOperation='source-over'}
  else if(p.sh==='glow'){const q=Math.max(0,p.l/p.l0),z=R*T*(3+5*(1-q))*p.s;cx.globalCompositeOperation='lighter';cx.globalAlpha=q;cx.drawImage(glowSpr(p.c),X-z,Y-z,z*2,z*2);cx.globalCompositeOperation='source-over'}else if(p.sh==='ring2'){const q=Math.max(0,p.l/p.l0);cx.strokeStyle=p.c;cx.lineWidth=Math.max(0.5,6*q);cx.beginPath();cx.arc(X,Y,R*T*(1+3*(1-q)),0,7);cx.stroke()}else if(p.sh==='boom'){const k=(1-p.l)*T*3.2*p.s;cx.strokeStyle=p.c;cx.lineWidth=Math.max(1,T*0.12*p.l);cx.beginPath();cx.arc(X,Y,k,0,7);cx.stroke()}else if(!p.sh)cx.fillRect(X-p.s/2,Y-p.s/2,p.s,p.s);else fxDraw(p,X,Y)}cx.globalAlpha=1};
 // 꼬리 + 통통이
 prt(1);if((state!=='dead'||stopT>0)&&state!=='over'){if(DES==='whale')whaleTrail(sx,sy,now);if(TRL&&window.NRTrail)NRTrail(cx,TRL,trail.map(p=>[sx(p[0]),sy(p[1]+R)]),R*T,now/1000,trail.c-trail.length);else for(let k=0;k<trail.length;k++){const p=trail[k],a=(k+1)/trail.length;if(DES==='sheep'){if(k%2)continue;const X0=sx(p[0]),Y0=sy(p[1]+R*0.7),z=R*T*(0.5+a*0.95);cx.globalAlpha=a*0.6;cx.drawImage(woolPuff(),X0-z/2,Y0-z/2,z,z);cx.globalAlpha=1;continue}if(DES==='whale')continue;if(OWNTR[DES]){OWNTR[DES](sx(p[0]),sy(p[1]+R),R*T,a,trail.c-trail.length+k,now);continue}cx.fillStyle=`hsla(${hue2},100%,70%,${a*0.35})`;cx.beginPath();cx.arc(sx(p[0]),sy(p[1]+R),R*T*(0.3+a*0.5),0,7);cx.fill()}
  const X=sx(x),Y=sy(P.y+R),sq=squash>0?squash:0,js=jst>0?jst:0,st=P.g?0:Math.min(0.12,Math.abs(P.vy)/160);
  const bb2=state==='run'?1+pulse*0.05:1;cx.save();cx.translate(X,Y+R*T*(sq*0.18-js*0.15));cx.scale((1+sq*0.15-js*0.12-st*0.5)*bb2,(1-sq*0.18+js*0.15+st)*bb2);
  const CH=CHR[DES],bk=(Math.floor(performance.now()/1800)%3===0&&performance.now()%1800<120)?0.15:1;
  if(CH){// 캐릭터 스킨: 공 대신 그려 둔 몸(맞는 범위는 그대로 R)
   const r=R*T,b=CH.b(),z=r*(CH.gz||2),bob=P.g&&state==='run'?Math.abs(Math.sin(x*5.2))*0.06*r:0;cx.globalAlpha=0.5;cx.drawImage(glowSpr(CH.gl),-z,-z,z*2,z*2);cx.globalAlpha=1;CH.u(r,x,now);cx.translate(0,-bob);cx.drawImage(b,-b._w/2,-b._h/2,b._w,b._h);CH.o(r,bk,now,pulse);if(state==='dead'){cx.fillStyle='rgba(255,255,255,0.45)';cx.beginPath();cx.arc(0,0,r*1.08,0,7);cx.fill()}cx.restore()}
  else{cx.fillStyle=SKC[1]+'40';cx.beginPath();cx.arc(0,0,R*T*1.35,0,7);cx.fill();
  const og=cx.createRadialGradient(-R*T*0.3,-R*T*0.35,R*T*0.1,0,0,R*T);og.addColorStop(0,SKC[0]);og.addColorStop(0.45,SKC[1]);og.addColorStop(1,SKC[2]);
  // 읽힘: 배경과 색이 비슷하면(색상 차 45° 안, 정글 초록 등) 흰 테두리 빛, 세로 화면은 늘 빛(확대 대신)
  const dh=h=>Math.abs(((SKH-h)%360+540)%360-180),lowC=dh(hue)<45||dh(hue2)<45||(TH==='jungle'&&SKH>60&&SKH<180);
  if(lowC||PORT){cx.save();cx.shadowColor='#fff';cx.shadowBlur=lowC?12:9;cx.strokeStyle='rgba(255,255,255,0.9)';cx.lineWidth=2.5;cx.beginPath();cx.arc(0,0,R*T+2.5,0,7);cx.stroke();cx.restore()}
  cx.fillStyle=og;cx.beginPath();cx.arc(0,0,R*T,0,7);cx.fill();
  cx.strokeStyle='#0b1026';cx.lineWidth=2;cx.beginPath();cx.arc(0,0,R*T+1,0,7);cx.stroke();cx.strokeStyle='#ffffffcc';cx.lineWidth=1.3;cx.beginPath();cx.arc(0,0,R*T-0.7,0,7);cx.stroke();
  cx.strokeStyle=SKC[0];cx.lineWidth=2;cx.beginPath();cx.moveTo(-R*T*0.2,-R*T*0.9);cx.quadraticCurveTo(-R*T*0.1,-R*T*1.5,R*T*0.25,-R*T*1.45);cx.stroke();cx.fillStyle='#ff3d7f';cx.beginPath();cx.arc(R*T*0.25,-R*T*1.45,R*T*0.16,0,7);cx.fill();
  cx.fillStyle='#0b1026';for(const ex of [0.12,0.52]){cx.beginPath();cx.ellipse(R*T*ex,-R*T*0.12,R*T*0.13,R*T*0.22*bk,0,0,7);cx.fill()}
  cx.fillStyle='#fff';for(const ex of [0.16,0.56]){cx.beginPath();cx.arc(R*T*ex,-R*T*0.2,R*T*0.05,0,7);cx.fill()}
  cx.fillStyle='#ff9ec4aa';cx.beginPath();cx.ellipse(R*T*0.7,R*T*0.2,R*T*0.12,R*T*0.07,0,0,7);cx.fill();
  if(state==='dead'){cx.fillStyle='rgba(255,255,255,0.75)';cx.beginPath();cx.arc(0,0,R*T*1.08,0,7);cx.fill()}
  cx.restore()}}
 prt(0);
 if(flash>0){cx.fillStyle=`rgba(255,61,127,${flash*0.18})`;cx.fillRect(0,0,W,H)}if(wfl>0){const q=Math.min(1,wfl/0.09);cx.fillStyle=`rgba(255,255,255,${0.25*q})`;cx.fillRect(0,0,W,H);
  // 부딪힌 곳에서 퍼지는 스킨 색 섬광(반지름 250px, α0.6): 화면 전체를 하얗게 덮지 않아 무엇에 부딪혔는지 첫 프레임부터 보임(비평 r3 지적 4)
  const hc=GLOW[DES]||hsl2rgbHex(SKC[1]).join(','),rr=250*(PORT?0.8:1)*(1.15-0.3*q);cx.globalCompositeOperation='lighter';cx.globalAlpha=0.6*q;cx.drawImage(glowSpr(`rgba(${hc},1)`),sx(x)-rr,sy(P.y+R)-rr,rr*2,rr*2);cx.globalAlpha=1;cx.globalCompositeOperation='source-over'}
 if(xf){const q=tk/0.5,bw=W*0.28,bx=-bw+q*(W+bw*2);cx.save();cx.translate(bx,0);cx.globalAlpha=0.5*(1-q*0.6);cx.fillStyle=gc(`swp|${hue2}|${bw|0}`,()=>{const g=cx.createLinearGradient(-bw/2,0,bw/2,0);g.addColorStop(0,`hsla(${hue2},100%,75%,0)`);g.addColorStop(0.5,`hsla(${hue2},100%,85%,0.6)`);g.addColorStop(1,`hsla(${hue2},100%,75%,0)`);return g});cx.fillRect(-bw/2,0,bw,H);cx.restore()}
 cx.restore();
 // HUD
 if(state!=='title'&&state!=='over'){const fs=Math.round(Math.max(14,Math.min(30,H*(PORT?0.045:0.06)))),hy=PORT?g0+(H-g0)*0.3:12;cx.textAlign='center';cx.font=`800 ${fs}px sans-serif`;cx.fillStyle='#fff';cx.shadowColor='#000';cx.shadowBlur=6;
  cx.fillText(Math.floor(Math.max(0,x))+'m',W/2,fs+hy);cx.font=`600 ${Math.round(fs*0.55)}px sans-serif`;cx.fillStyle='#cfefff';
  cx.fillText(shownBest?`시도 ${attempts} · 오늘 최고 ${shownBest}m · ${bpmAt(x)} BPM`:`시도 ${attempts} · ${bpmAt(x)} BPM`,W/2,fs*1.75+hy);
  const pr=(x%SEC)/SEC,bw=Math.min(W*0.5,360);cx.fillStyle='#ffffff22';cx.fillRect(W/2-bw/2,fs*2.2+hy,bw,4);cx.fillStyle=`hsl(${hue2},100%,65%)`;cx.fillRect(W/2-bw/2,fs*2.2+hy,bw*pr,4);cx.shadowBlur=0;
  if(H>W*1.1&&state==='ready'){cx.font=`700 ${Math.round(fs*0.6)}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText('📱 가로로 돌리면 더 넓게 보여요',W/2,H*0.3)}
  if(state==='ready'){cx.font=`900 ${fs*1.6}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText('준비!',W/2,H*0.45)}
  if(x>2&&x<SEC*0.12&&attempts<=2&&state==='run'){cx.font=`700 ${Math.round(fs*0.7)}px sans-serif`;const q=COARSE?'화면을 누르면 점프!':'스페이스바·클릭으로 점프!',yy=PORT?Math.max(g0+fs*1.1,hy-fs*0.15):H*0.42,w2=cx.measureText(q).width/2+fs*0.62,h2=fs*0.62;cx.save();cx.shadowBlur=0;cx.fillStyle='rgba(10,8,34,0.72)';cx.beginPath();cx.arc(W/2-w2+h2,yy-fs*0.25,h2,Math.PI/2,Math.PI*1.5);cx.arc(W/2+w2-h2,yy-fs*0.25,h2,-Math.PI/2,Math.PI/2);cx.fill();cx.restore();cx.fillStyle='#fff';cx.fillText(q,W/2,yy)}// 배경의 간판·꽃 위에서도 읽히게 어두운 알약 위에
  if(secT>0&&state==='run'){const k=1.6-secT,sc3=k<0.15?0.6+k/0.15*0.5:k<0.3?1.1-(k-0.15)/0.15*0.1:1;cx.save();cx.globalAlpha=Math.min(1,secT*2);cx.translate(W/2,H*0.36);cx.scale(sc3,sc3);cx.font=`900 ${Math.round(Math.min(fs*1.3,W/11))}px sans-serif`;cx.fillStyle=`hsl(${hue2},100%,72%)`;cx.shadowColor=`hsl(${hue2},100%,60%)`;cx.shadowBlur=20;cx.lineWidth=5;cx.strokeStyle='rgba(0,0,0,0.75)';cx.strokeText('구간 '+(sec+1)+' · 빨라진다!',0,0);cx.fillText('구간 '+(sec+1)+' · 빨라진다!',0,0);cx.restore();if(k<0.2){cx.fillStyle=`hsla(${hue2},100%,70%,${(0.2-k)*0.9})`;cx.fillRect(0,0,W,H)}}
  if(msT>0&&state==='run'&&secT<=0){cx.save();cx.globalAlpha=Math.min(1,msT*2);cx.font=`900 ${Math.round(fs*0.8*(1+0.25*Math.max(0,msT-0.8)*5))}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText(msTxt,W/2,fs*3.2+hy);cx.restore()}}
 else if(state==='title'){const fs=Math.round(Math.max(18,Math.min(44,H*0.1)));cx.textAlign='center';cx.font=`900 ${fs}px sans-serif`;cx.fillStyle='#fff';cx.shadowColor='#22d3ee';cx.shadowBlur=18;cx.lineJoin='round';cx.strokeStyle='#0a0f2a';cx.lineWidth=Math.max(5,fs*0.17);cx.strokeText('통통 네온런',W/2,H*0.26);cx.fillText('통통 네온런',W/2,H*0.26);cx.shadowBlur=0;
  const t1=best?`오늘 최고 ${best}m · 오늘의 코스 ${KST.slice(5)}`:`오늘의 코스 ${KST.slice(5)} · 박자에 맞춰 점프!`,f1=Math.max(12,Math.round(fs*0.4)),y1=H*0.26+fs*0.42+f1;cx.font=`600 ${f1}px sans-serif`;cx.fillStyle='#e9f7ff';cx.lineWidth=Math.max(3,fs*0.1);cx.strokeText(t1,W/2,y1,W-24);cx.fillText(t1,W/2,y1,W-24);if(H>W*1.1){cx.font=`700 ${Math.max(14,Math.round(fs*0.42))}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText('📱 가로로 돌리면 더 넓게 보여요',W/2,H*0.26+fs*1.6,W-24)}}
 if(state==='paused'){cx.fillStyle='#07031a';cx.fillRect(0,0,W,H);const fs=Math.round(Math.max(18,Math.min(40,H*0.08)));cx.textAlign='center';cx.fillStyle='#fff';cx.font=`900 ${fs}px sans-serif`;cx.fillText('일시정지',W/2,H*0.3);
  cx.font=`600 ${Math.round(fs*0.5)}px sans-serif`;cx.fillStyle='#cfefff';cx.fillText(`${Math.floor(Math.max(0,x))}m · 이번 판 남은 일시정지 ${pauseUsed?0:1}번`,W/2,H*0.3+fs*0.9,W-32);cx.fillText('이어 달리면 3초 뒤 출발',W/2,H*0.3+fs*1.6,W-32)}
 if(state==='count'){const n=Math.ceil(readyT),fs=Math.round(Math.max(40,Math.min(120,H*0.25)));cx.fillStyle='rgba(7,3,26,0.45)';cx.fillRect(0,0,W,H);cx.textAlign='center';cx.font=`900 ${fs}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText(String(n),W/2,H*0.5)}
 if(state==='over'){cx.fillStyle='rgba(7,3,26,0.78)';cx.fillRect(0,0,W,H);const fs=Math.round(Math.max(36,Math.min(96,H*0.16)));cx.textAlign='center';
  cx.font=`700 ${Math.round(fs*0.3)}px sans-serif`;cx.fillStyle='#ff3d7f';cx.fillText(newBest?'★ 오늘 최고 기록! ★':'꽈당! 여기까지 달렸어요',W/2,H*0.17);
  cx.font=`900 ${fs}px sans-serif`;cx.fillStyle=newBest?'#ffd23f':'#fff';cx.shadowColor=newBest?'#ffd23f':'#22d3ee';cx.shadowBlur=18;cx.fillText(lastDist+'m',W/2,H*0.17+fs*1.05);cx.shadowBlur=0;
  cx.font=`600 ${Math.round(fs*0.24)}px sans-serif`;cx.fillStyle='#cfefff';cx.fillText(`오늘 최고 ${best}m · 시도 ${attempts}번`,W/2,H*0.17+fs*1.5);
  {const k=performance.now()-overT;if(k>400){const hs=Math.max(14,Math.round(fs*0.22)),y1=H*0.17+fs*1.5,y2=H*0.58-Math.max(26,H*0.04);cx.globalAlpha=Math.min(1,(k-400)/250)*(0.75+0.25*Math.sin(k/260));cx.font=`700 ${hs}px sans-serif`;cx.fillStyle='#ffd23f';cx.fillText(COARSE?'화면 탭으로 바로 다시':'스페이스·화면 탭으로 바로 다시',W/2,Math.max(y1+hs*1.6,(y1+y2)/2+hs*0.4),W-24);cx.globalAlpha=1}}}
}
// 꼬리 효과를 안 끼웠을 때 캐릭터가 남기는 자국: (X,Y) 화면 자리, r 반지름, a 0→1 새것일수록 진함, id 점 번호
const OWNTR={
 cat(X,Y,r,a,id){if(id%3)return;const z=r*0.42,s=id%2?1:-1;Y+=r*(0.42+s*0.2);cx.globalAlpha=a*0.8;cx.fillStyle='#ffd3a6';cx.beginPath();cx.ellipse(X,Y+z*0.2,z*0.56,z*0.46,0,0,7);cx.fill();for(const [u,v] of [[-0.6,-0.32],[-0.22,-0.66],[0.22,-0.66],[0.6,-0.32]]){cx.beginPath();cx.arc(X+u*z,Y+v*z,z*0.2,0,7);cx.fill()}cx.globalAlpha=1},
 frog(X,Y,r,a,id){const z=r*(0.13+0.09*(id%3)),k=1-a;Y+=r*(((id*37)%10)/10-0.35)+k*r*0.5;cx.globalAlpha=a*0.85;dot(cx,X,Y,z,z,'#7ff0c0');cx.strokeStyle='#e6fff2';cx.lineWidth=Math.max(1,r*0.045);cx.beginPath();cx.arc(X,Y,z,0,7);cx.stroke();dot(cx,X-z*0.32,Y-z*0.36,z*0.26,z*0.2,'#ffffff');cx.globalAlpha=1},
 astro(X,Y,r,a,id,now){const z=r*(0.45+a*1.15);cx.globalCompositeOperation='lighter';cx.globalAlpha=a*0.62;cx.drawImage(glowSpr(id%2?'rgba(90,190,255,0.8)':'rgba(255,170,90,0.75)'),X-z,Y+r*0.1-z,z*2,z*2);cx.globalCompositeOperation='source-over';if(id%3===0){const q=r*(0.1+0.13*Math.abs(Math.sin(now*5+id)));cx.globalAlpha=a;cx.fillStyle='#ffffff';const yy=Y+r*(((id*53)%10)/10-0.5)*1.1;cx.beginPath();for(let j=0;j<8;j++){const e=j%2?q*0.34:q*1.5,t=j*Math.PI/4;cx.lineTo(X+Math.cos(t)*e,yy+Math.sin(t)*e)}cx.fill()}cx.globalAlpha=1}};
// 디자인 스킨별 점프·착지 효과(겉모습만, 판정·속도 동일)
function fxDraw(p,X,Y){const r=p.s*T/26;
 if(p.sh==='paw'){cx.beginPath();cx.ellipse(X,Y+r*0.15,r*0.5,r*0.42,0,0,7);cx.fill();for(const [a,b] of [[-0.5,-0.35],[-0.18,-0.62],[0.18,-0.62],[0.5,-0.35]]){cx.beginPath();cx.arc(X+a*r,Y+b*r,r*0.17,0,7);cx.fill()}}
 else if(p.sh==='wool'){const k=(1.1+(1-p.l)*1.3)*r;cx.save();cx.translate(X,Y);cx.rotate((p.x*7)%6.28);cx.drawImage(woolPuff(),-k/2,-k/2,k,k);cx.restore()}
 else if(p.sh==='sq'){const z=p.s*T/50;cx.save();cx.translate(X,Y);cx.rotate(p.r+=p.vr*0.016);cx.fillStyle='#2c2350';cx.fillRect(-z*1.25,-z*1.25,z*2.5,z*2.5);cx.fillStyle=p.c;cx.fillRect(-z,-z,z*2,z*2);cx.restore()}
 else if(p.sh==='drop'){cx.save();cx.translate(X,Y);cx.rotate(Math.atan2(p.vx,p.vy));cx.beginPath();cx.moveTo(0,-r*0.75);cx.quadraticCurveTo(r*0.08,-r*0.3,r*0.24,-r*0.02);cx.arc(0,r*0.12,r*0.28,-0.5,3.64);cx.quadraticCurveTo(-r*0.08,-r*0.3,0,-r*0.75);cx.fill();cx.restore()}
 else if(p.sh==='leaf'){cx.save();cx.translate(X,Y);cx.rotate(p.r+=p.vr*0.008);cx.beginPath();cx.arc(0,0,r*0.5,0.13,6.15);cx.lineTo(0,0);cx.fill();cx.strokeStyle='#0d3320';cx.lineWidth=Math.max(1,r*0.05);cx.stroke();cx.strokeStyle='rgba(13,60,32,.55)';cx.beginPath();for(let q=1;q<7;q++){cx.moveTo(0,0);cx.lineTo(Math.cos(q*0.9)*r*0.4,Math.sin(q*0.9)*r*0.4)}cx.stroke();cx.fillStyle='#ffb3d6';for(let q=0;q<5;q++){cx.beginPath();cx.ellipse(-r*0.12+Math.cos(q*1.257)*r*0.1,Math.sin(q*1.257)*r*0.1,r*0.1,r*0.06,q*1.257,0,7);cx.fill()}dot(cx,-r*0.12,0,r*0.05,r*0.05,'#ffe27a');cx.restore()}
 else if(p.sh==='spk'){const z=r*0.6;cx.drawImage(spk(),X-z,Y-z,z*2,z*2)}
 else if(p.sh==='bell'){const z=p.s*T/50;cx.save();cx.translate(X,Y);cx.rotate(p.r+=p.vr*0.016);dot(cx,0,0,z*1.25,z*1.25,'#2c2350');dot(cx,0,0,z,z,'#ffd23f');dot(cx,-z*0.3,-z*0.35,z*0.28,z*0.28,'#fff8d6');cx.fillStyle='#7a4a08';cx.fillRect(-z*0.7,z*0.18,z*1.4,z*0.2);cx.restore()}
 else if(p.sh==='ring'){const k=1+(1-p.l)*2.6;cx.strokeStyle=p.c;cx.lineWidth=2;cx.beginPath();cx.ellipse(X,Y,r*k,r*k*0.32,0,0,7);cx.stroke()}
 else if(p.sh==='puff'){const k=1+(1-p.l)*1.5;cx.beginPath();cx.arc(X,Y,r*k*0.5,0,7);cx.fill()}
 else if(p.sh==='star'){cx.save();cx.translate(X,Y);cx.rotate(p.l*6);cx.beginPath();for(let q=0;q<10;q++){const rr=(q%2?0.2:0.5)*r,aa=q*Math.PI/5;cx.lineTo(Math.cos(aa)*rr,Math.sin(aa)*rr)}cx.fill();cx.restore()}
 else if(SHP[p.sh])SHP[p.sh](p,X,Y,r);
 else if(p.sh==='heart'){const h=r*0.5;cx.beginPath();cx.moveTo(X,Y+h);cx.bezierCurveTo(X-h*1.6,Y-h*0.2,X-h*0.6,Y-h*1.2,X,Y-h*0.4);cx.bezierCurveTo(X+h*0.6,Y-h*1.2,X+h*1.6,Y-h*0.2,X,Y+h);cx.fill()}}
function skinFx(k){const x=px(),y=P.y,add=o=>parts.push(Object.assign({x,y,vx:0,vy:0,l:1,s:6,c:SKC[1],bk:1},o)),rnd=Math.random;
 if(SFX[DES]){SFX[DES](k,add,x,y,rnd);return}
 if(DES==='cat'){if(k==='land'){add({sh:'paw',x:x-0.25,s:14,c:'#ff9ec4',g:0,l:0.9});add({sh:'paw',x:x+0.25,s:14,c:'#ff9ec4',g:0,l:0.9})}else for(let i=0;i<3;i++)add({sh:'heart',x:x-0.2+i*0.2,y:y+R,vx:-1+i,vy:4+rnd()*2,s:12,c:'#ff5fa2',g:0.3});return}
 if(DES==='frog'){if(k==='land'){add({sh:'ring',s:14,c:'#7fd4ff',g:0});add({sh:'ring',s:8,c:'#bff0ff',g:0,l:0.8})}for(let i=0;i<6;i++)add({x:x+(rnd()-0.5)*0.6,y:y+0.1,vx:(rnd()-0.5)*5,vy:3+rnd()*4,s:5,c:i%2?'#7fd4ff':'#3ddc84'});return}
 if(DES==='astro'){if(k==='jump'){for(let i=0;i<6;i++)add({sh:'puff',x:x-0.2+(rnd()-0.5)*0.4,y:y+0.15,vx:-2-rnd()*3,vy:(rnd()-0.3)*1.5,s:12,c:'rgba(230,240,255,0.75)',g:0});for(let i=0;i<8;i++)add({x:x-0.1,y:y+0.2,vx:-3-rnd()*4,vy:rnd()*2,s:6,c:i%2?'#ff8a3d':'#ffd23f',g:0.2})}else for(let i=0;i<4;i++)add({sh:'puff',x:x+(i-1.5)*0.3,vx:(i-1.5)*1.2,vy:0.5,s:10,c:'rgba(200,210,230,0.55)',g:0});return}
 if(DES==='sheep'){if(k==='jump'){for(let i=0;i<5;i++)add({sh:'wool',bk:1,x:x-0.15+(i-2)*0.16,y:y+0.12,vx:-1.6+(i-2)*0.9,vy:0.2+rnd()*0.9,s:15,g:0,l:0.85});for(let i=0;i<4;i++)add({sh:'star',y:y+R*1.8,vx:(i-1.5)*1.7,vy:5+rnd()*2,s:9,c:i%2?'#ffd23f':'#fff6c8',g:0.6})}else for(let i=0;i<4;i++){const d=i<2?-1:1;add({sh:'wool',bk:1,x:x+d*(0.45+(i%2)*0.14),y:y+0.07,vx:d*(1+(i%2)*0.8),vy:0.35+rnd()*0.4,s:7,g:0,l:0.45})}return}
 if(DES==='whale'){const n=k==='jump'?7:5;for(let i=0;i<n;i++)add({sh:'star',y:y+R*(k==='jump'?2:0.3),vx:(i-(n-1)/2)*(k==='jump'?1.6:2.6),vy:k==='jump'?7+rnd()*2:2+rnd()*2,s:12,c:i%2?'#ffd23f':'#aef7ff',g:0.6});return}
 if(k==='land')for(let i=0;i<5;i++)add({vx:(rnd()-0.5)*6,vy:1+rnd()*2,s:4,c:SKC[0],l:0.6})}
// ── 진행
let SKH=188,SKC=['#e9fdff','#22d3ee','#0e7490'],DES='base',TH='base',TRL='',CHIP=false;// 2단계: 배경 테마·꼬리 효과·8비트 사운드 팩(모두 겉모습·소리만)
// 출석 보너스 '내 네온 색'·디자인 스킨(겉모습만, 판정 동일)
const SKOF={whale:['#9fd8ff','#4b5dff','#6a2bd8'],cat:['#fff1df','#ff9a3c','#c2410c'],frog:['#eaffd8','#3ddc84','#15803d'],astro:['#ffffff','#dbe7ff','#6b7fae'],sheep:['#ffffff','#f2e6ff','#9d86cf']};
// 꾸미기 하나에 파일 하나(static/js/skin/tongtong-*.js, 고른 사람만 받음: build.py 의 Bonus.part). 파일이 window.NRS 에 적어 둔 함수에 이 게임의 그리기 도구(SA)를 건네고, 돌려받은 그림을 위 목록에 끼운다. 겉모습만이고 판정·속도는 건드릴 수 없다. 쓰는 법은 docs/SHOP_CALENDAR.md
const SHP={},SFX={},TLEN={};
const SA={cx,R,hash,q2,mix,mixc,poly,lgr,rgr,dot,rim,uni,inR,legs4,eyes,spk,gc,hkc,glowSpr,softS,glo,atop,lite,rdp,putS,putC,tileS,fit,beat,band,bandS,foot,wideW,near,far,rowS,airPass,airT,hkMt,fir,get T(){return T},get W(){return W},get H(){return H},get DPR(){return DPR},get PORT(){return PORT},get P(){return P},get camY(){return camY},get state(){return state}};
function part(k,id,on){if(id==='base'||on)return;const n='tongtong-'+k+'-'+id,F=window.NRS&&NRS[n];if(!F){if(DEBUG&&window.Bonus&&Bonus.part)Bonus.part(n);return}const q=F(SA);
 if(k==='d'){CHR[id]=q;SKOF[id]=q.c;GLOW[id]=q.hit;BURST[id]=q.burst;if(q.tr)OWNTR[id]=q.tr;if(q.fx)SFX[id]=q.fx;if(q.tl)TLEN[id]=q.tl;Object.assign(SHP,q.sh)}
 else{PAINT[id]=q.bg;SCN[id]=q.scn;AIR[id]=q.air;NEARC[id]=q.near;HUE3[id]=q.hues}}
function look(){try{if(window.Bonus){SKC=Bonus.skin().c;DES=Bonus.design('tongtong');TH=Bonus.theme('tongtong');TRL=Bonus.trail();CHIP=Bonus.sound()==='chip'}}catch(e){}
 if(DEBUG){const q=new URLSearchParams(location.hash.replace(/^#ttdebug&?/,''));if(q.get('des'))DES=q.get('des');if(q.get('th'))TH=q.get('th')}part('d',DES,CHR[DES]);part('h',TH,PAINT[TH]);SKC=SKOF[DES]||SKC;
 if(HL!==DES+'|'+TH){HL=DES+'|'+TH;HK={k:''};HO={}}// 갈아끼우면 그림 창고를 비운다: 두 배경(스킨)이 같은 조각 이름을 써도 앞의 그림이 남지 않게
 const [r,g,b]=hsl2rgbHex(SKC[1]).map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;SKH=d<0.05?-999:mx===r?60*(((g-b)/d+6)%6):mx===g?60*((b-r)/d+2):60*((r-g)/d+4)}
addEventListener('bonus-look',()=>{if(state==='title'||state==='over'||state==='ready'){look();if(state==='title')draw()}});
function reset(){look();stopT=0;dsh=0;wfl=0;
 P={i:0,y:0,vy:0,g:true};SAFE=[];acc=0;lastSec=0;secT=0;msT=0;shake=0;hit=0;trail=[];squash=0;camY=0;lastN=-1;buf=0}
function tick(){
 const wasG=P.g,jump=P.g&&(held||buf>0)||(DEBUG&&window.__ttBot&&bot());buf-=STEP;
 const ok=sim(P,jump,0);if(jump)sfx.jump();if(P.pad){P.pad=0;sfx.pad()}
 if(!wasG&&P.g){squash=1;skinFx('land');if(DES!=='sheep')for(let k=0;k<7;k++){const d=k<3?-1:1;parts.push({sh:'puff',bk:1,x:px()+d*(0.3+Math.random()*0.25),y:P.y+0.05,vx:d*(1.5+Math.random()*2.5),vy:0.4+Math.random()*0.9,g:0,l:0.45,s:6+Math.random()*4,c:'rgba(220,235,255,0.45)'})}const ph=(x0=>x0-Math.floor(x0))(px()/4);if(ph<0.12||ph>0.88){parts.push({sh:'boom',x:px(),y:P.y,vx:0,vy:0,g:0,l:1,s:0.45,c:'#ffd23f'},{sh:'txt',x:px(),y:P.y+1.6,vx:0,vy:1.5,g:0,l:0.7,s:1,c:'#ffd23f'})}}if(jump&&wasG){skinFx('jump');jst=1}
 if(!ok){die();return}
 const x=px();if(P.i%3===0){trail.push([x,P.y]);trail.c=(trail.c|0)+1;if(trail.length>(DES==='whale'?20:TRL?15:TLEN[DES]||10))trail.shift()}
 if(P.g&&P.i%6===0){SAFE.push(clone(P));if(SAFE.length>80)SAFE.shift()}
 ensure(x+90);
 const sc2=Math.floor(x/SEC);if(sc2>lastSec){lastSec=sc2;secT=1.6;sfx.sec()}else if(Math.floor(x/100)>Math.floor((x-DX)/100)&&x>50){msT=1;msTxt=Math.floor(x/100)*100+'m!'}
}
function bot(){if(!P.g)return false;const w=clone(P);let ok=sim(w,false,0),c=0;while(ok&&!w.g&&c++<400)ok=sim(w,false,0);return !(ok&&solve([w],px()+30,0,false).length)}
// 터짐: 스킨 색(c[1]~c[2] 섞음) 빛 파편 40개('lighter'+빛), 일부는 바닥에서 한 번 튐 + 스킨 색 빛 번짐 + 고리
function burst(){if(BURST[DES])return chrBurst();const x=px(),y=P.y+R,gp=(900/T)/20,a1=hsl2rgbHex(SKC[1]),a2=hsl2rgbHex(SKC[2]);
 parts.push({sh:'boom',x,y,vx:0,vy:0,g:0,l:1,s:1,c:'#ffffff'},{sh:'glow',x,y,vx:0,vy:0,g:0,l:0.4,l0:0.4,s:1,c:`rgba(${a1.join(',')},0.9)`},{sh:'ring2',x,y,vx:0,vy:0,g:0,l:0.7,l0:0.7,s:1,c:SKC[1]});
 const gl=`rgba(${a1.join(',')},0.55)`;for(let k=0;k<40;k++){const a=Math.random()*Math.PI*2,v=4+Math.random()*11,t=Math.random()*0.6;parts.push({sh:'shard',x,y,vx:Math.cos(a)*v,vy:Math.abs(Math.sin(a))*v*0.9+3,l:0.75+Math.random()*0.2,s:6+Math.random()*9,g:gp,bo:k%3===0?1:0,r:Math.random()*7,vr:(Math.random()-0.5)*20,c:k%7===6?'#ffffff':mixc(a1,a2,t),gl:gl})}}
// [조각, 개수, 크기, 색들, 중력, 튕김]
const BURST={sheep:[['wool',10,12,['#ffffff'],0.35,0],['sq',6,7,['#ff4d5e','#ffd23f','#35c97a','#3f8cff','#ff8ac4','#ffffff'],0.8,1],['bell',1,9,['#ffd23f'],1,1]],cat:[['paw',7,15,['#ff9ec4','#ffc27a','#fff3df'],0.35,0],['heart',5,14,['#ff5fa2','#ff9ec4'],0.4,0],['bell',1,9,['#ffd23f'],1,1]],frog:[['drop',16,11,['#7fd4ff','#bff0ff','#8fe873'],0.9,0],['leaf',4,17,['#3ddc84','#8fe873'],0.35,0]],astro:[['star',8,17,['#ffd23f','#bfe0ff'],0.35,0],['sq',5,6,['#c9d6f5','#ff5a6a','#3f8cff'],0.8,1],['drop',8,8,['#ffb347','#ff7a2f'],0.7,0]],whale:[['spk',18,22,['#ffffff'],0.25,0],['star',9,18,['#ffd23f','#aef7ff','#ff9be8'],0.35,0]]},GLOW={sheep:'150,120,255',cat:'255,170,90',frog:'90,230,140',astro:'150,190,255',whale:'130,110,255'};
function chrBurst(){const x=px(),y=P.y+R,rn=Math.random,c=GLOW[DES];parts.push({sh:'glow',x,y,vx:0,vy:0,g:0,l:0.4,l0:0.4,s:0.9,c:`rgba(${c},0.8)`},{sh:'ring2',x,y,vx:0,vy:0,g:0,l:0.7,l0:0.7,s:1,c:`rgb(${c})`});
 for(const [sh,n,z,cs,g,bo] of BURST[DES])for(let k=0;k<n;k++){const a=(k+rn()*0.6)/n*6.283,v=3.5+rn()*7;parts.push({sh,x,y,vx:n===1?2.6:Math.cos(a)*v,vy:n===1?9:Math.abs(Math.sin(a))*v*0.85+2.5,l:1+rn()*0.3,s:z*(0.75+rn()*0.5),g,bo,r:rn()*7,vr:(rn()-0.5)*16,c:cs[k%cs.length]})}}
const hsl2rgbHex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function die(){twoTapClear();state='dead';deadT=0.85;stopT=0.07;flash=1;sfx.die();const x=px(),dist=Math.floor(x);if(dist>=500&&!DEBUG&&window.Bonus)Bonus.ach('tt500');
 // 맞는 순간 70ms 멈춤(히트스톱: 하얗게 된 통통이 + 흰 섬광 α0.5) → 터짐(burst)
 dsh=0.3;wfl=0.16;hit=0;try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}
 try{best=Math.max(best,+localStorage.getItem('tt_best_'+KST)||0)}catch(e){}lastDist=dist;newBest=dist>best&&best>0;if(dist>best){best=dist;try{localStorage.setItem('tt_best_'+KST,best)}catch(e){}}
 held=false;if(!DEBUG){try{window.nrPlay&&nrPlay('tongtong',dist)}catch(e){}if(window.Bonus)Bonus.played('tongtong')}submit()}
// 죽으면 멈추고 결과 화면: 거리·오늘 최고·다시 시작(가운데)·공유·순위. 버튼을 눌러야 새 판 시작.
function over(){state='over';overT=performance.now();try{if(IOS&&attempts===1&&!navigator.standalone&&!localStorage.getItem('tt_ios_tip')){localStorage.setItem('tt_ios_tip','1');$('tt-ios').style.display='block';setTimeout(()=>$('tt-ios').style.display='none',6000)}}catch(e){}$('tt-go').hidden=false;$('tt-go').textContent='↻ 다시 시작';$('tt-ov').style.display='flex';
 const co=$('tt-co');co.hidden=contUsed||DEBUG||!window.Bonus;if(!co.hidden)co.textContent='🪙3 이어 달리기 (보유 '+Bonus.coins()+')';draw()}
// 이어 달리기: 코인 3개로 죽은 곳 바로 앞 안전한 지점에서 다시(한 판에 1번). 거리는 이어서 셈.
function cont(){if(state!=='over'||contUsed)return;if(!Bonus.spend(3)){Bonus.toast('🪙 코인이 모자라요. 출석·미션으로 모아요!');return}contUsed=true;buf=0;/* 쓰러지기 직전에 누른 점프가 이어 달리자마자 나가지 않게 */
 // 실제로 밟고 지나온 땅 중 죽은 곳에서 2칸 이상 앞 + 거기서 살아 나갈 길이 있는(검사기 통과) 지점. 없으면 조각 시작점
 let cp=null;for(let k=SAFE.length-1;k>=0&&!cp;k--){const c=SAFE[k];if(c.i*DX<lastDist-2&&solve([c],c.i*DX+16,0.05,false).length)cp=c}
 if(!cp){cp=CPS[0];for(const c of CPS)if(c.i*DX<lastDist-1)cp=c}P=clone(cp);lastSec=Math.floor(px()/SEC);acc=0;trail=[];squash=0;held=false;lastN=Math.floor(px());
 $('tt-go').hidden=true;$('tt-ov').style.display='none';state='count';readyT=3;padUI()}
function shareBest(){shareText('5락실 통통 네온런 '+KST.slice(5)+'\n🎵 오늘 코스 '+best+'m 달렸어요. 이겨 볼래?\n'+challengeUrl(best))}
function submit(){if(DEBUG||best<=subBest||!window.submitScore)return;subBest=best;lastSub=performance.now();submitScore(best)}
function restart(){twoTapClear();reset();attempts++;shownBest=best;pauseUsed=false;contUsed=false;padUI();state='run'}
// 일시정지: 한 번 달릴 때(시도마다) 직접 멈춤 1회. 탭 전환·전화 같은 자동 멈춤은 횟수에 안 셈. 멈춘 동안 코스를 가리고, 이어 달릴 때 3-2-1.
function pause(auto){if(state!=='run'&&state!=='ready'&&state!=='count')return;if(!auto){if(pauseUsed||state!=='run')return;pauseUsed=true}state='paused';held=false;buf=0;$('tt-go').hidden=false;$('tt-go').textContent='▶ 이어 달리기';padUI();draw()}
function padUI(){const b=$('tt-pa');if(!b)return;b.disabled=pauseUsed;b.style.opacity=pauseUsed?0.35:1;b.title=pauseUsed?'이번 판 일시정지를 이미 썼어요':'일시정지(한 판에 1번)'}
let last=0,raf=0;
const iosEl=$('tt-ios')||{style:{}};
function frame(now){raf=requestAnimationFrame(frame);const late=HP;HP=0;HN=1;if(HT&&now-HT>2000){HO={};HT=0}{const pl=state==='run'||state==='ready'||state==='count';window.__toastHold=pl||iosEl.style.display==='block';// 아이폰 안내가 떠 있는 동안은 알림을 쌓아 둠(한 번에 하나만, 비평 r3 지적 6)
 window.__toastBottom=pl?110:0}const rdt=Math.max(0,Math.min(0.05,(now-last)/1000||0));last=now;/* 시작 준비가 길면 첫 장면의 now 가 last 보다 앞서 음수가 된다: 줄어들 섬광이 거꾸로 켜져 화면이 뿌옇게 번쩍였다 */
 if(state==='run'){acc+=rdt*kAt(px());let n=0;while(acc>=STEP&&n++<40){acc-=STEP;tick();if(state!=='run')break}music(px())}
 else if(state==='dead'){if(stopT>0){stopT-=rdt;if(stopT<=0)burst()}deadT-=rdt;if(deadT<=0)over()}
 else if(state==='ready'){readyT-=rdt;if(readyT<=0&&(!late||readyT<-2))state='run'}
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
const press=()=>{if(AC)audio();if(state==='run'||state==='ready'){held=true;buf=0.12}else if(state==='over'&&performance.now()-overT>400){held=false;go()}};
const downs=new Set(); // 누르고 있는 손가락들: 하나라도 남아 있으면 계속 누름
cab.addEventListener('pointerdown',e=>{if(e.target.closest('button,#tt-ov,#tt-ios'))return;if(!cab.classList.contains('on'))return;e.preventDefault();downs.add(e.pointerId);press()});
const upP=e=>{downs.delete(e.pointerId);if(!downs.size)held=false};addEventListener('pointerup',upP);addEventListener('pointercancel',upP);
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
look();size();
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
if(DEBUG)window.__tt={bench(n){const t=performance.now();for(let k=0;k<n;k++){draw();cx.getImageData(0,0,1,1)}return (performance.now()-t)/n},go,exit,get state(){return state},get x(){return px()},get py(){return P.y},set bot(v){window.__ttBot=v},jumpTo(x){ensure(x+120);P={i:Math.round(x/DX),y:0,vy:0,g:true};lastN=Math.floor(x);lastSec=Math.floor(x/SEC)},B,ensure,solve,simStep:(st,j)=>sim(st,j,0),fast(n){for(let k=0;k<n&&state==='run';k++)tick();return [state,Math.round(px())]},casual:casualRun};
})();
