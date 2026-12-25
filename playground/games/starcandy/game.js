(function(){
// 별사탕 합치기: 5락실 창작 물리 합치기 퍼즐. 그림·효과음 모두 코드로 생성(외부 파일 없음).
const $=id=>document.getElementById(id);
const cab=$('sc-cab'),cv=$('sc-c'),cx=cv.getContext('2d');
const DEBUG=location.hash.indexOf('scdebug')>=0;
// ── 세계 좌표(단위): 병 안쪽 x 0~JW, 병 입구 y=0, 바닥 y=JH. 화면은 X0~X1, Y0~Y1.
// 위 줄(Y0~-30): 점수·다음 미리보기 / 그 아래(-30~0): 들고 있는 별사탕(병 입구 바로 위)
// 휴대폰 가로(LAND): 점수·다음은 병 왼쪽, 단계 사다리는 병 오른쪽 빈자리로 → 병을 화면 높이 가득
const JW=100,JH=136,LINE0=14;let LAND=false,X0=-7,X1=107,Y0=-44,Y1=152.5,WW=X1-X0,WH=Y1-Y0;
const RAD=[4.4,6,7.8,9.6,11.6,14,16.6,19.4,22.6,26,30];
// 이름·색: 별·하늘 이름, 색 흐름 흰→하늘→금→민트→분홍→파랑→노을→라벤더→무지개→달→은하수
const NAME=['별가루','꼬마별','꿀별','박하별','솜사탕별','바다별','노을별','라벤더별','무지개별','달사탕','은하수 사탕'];
const COL=['#e6ecff','#7fe7ff','#ffd23f','#5cf2a8','#ff9ecf','#3f8cff','#ff7a45','#b48cff','#ff5fd2','#fff1b8','#6a4bff'];
const TXC=t=>t===10?'#c9b8ff':t===8?'#ffe45c':COL[t];
const PTS=[0,1,3,6,10,15,21,28,36,45,55],DROPW=[30,28,22,12,8];
// 은하수 단계(BK 11/14 무제한): 은하수 사탕이 사라질 때마다 gal+1 → 점수 배수 +0.1, 넘침선 2씩 내려옴(최대 +10), 큰 별사탕(솜사탕별)도 떨어짐
let gal=0,LINE=LINE0;const mult=()=>1+gal*.1,dropW=()=>gal?[30,28,22,12+gal,8+gal*2,Math.min(12,gal*2)]:DROPW;
const G=640,H=1/240,DAMP=0.998,ITER=4;
// ── 상태
let balls=[],fx=[],R=null,seq=0,cur=0,nxt=0,aim=JW/2,cool=0,score=0,best=0,run=false,over=false,overT=0,combo=0,comboT=0,maxT=0,last=0,acc=0,tm=0,keys={},drag=false,muted=false,uid=1,merges=0,dropped=0;
let shk=0,shkA=0,endT=0,endBtn=false,tick=0,PH=false,LOWQ=false,ft=[];// PH: 휴대폰 세로, LOWQ: 느린 기기 자동 품질(최근 30프레임 평균 33ms 넘으면 shadowBlur·접촉 그림자·윤기 덧그림·반짝임·합침 빛 끔)
try{best=+localStorage.getItem('sc_best_'+KST)||0;muted=localStorage.getItem('sc_mute')==='1'}catch(e){}
const B=()=>window.Bonus;
const design=()=>B()?B().design('starcandy'):'base',theme=()=>B()?B().theme('starcandy'):'base';
const neon=()=>{const k=B()&&B().skin();return k?k.c:['#f5edff','#b06bff','#6b21a8']};
// ── 소리(웹오디오 합성)
let AC=null;function tone(f,d,v,t){if(muted)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime;
 const chip=B()&&B().sound()==='chip';o.type=chip?'square':(t||'sine');o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(f*1.5,n+d);g.gain.setValueAtTime((v||.12)*(chip?.5:1),n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g);g.connect(AC.destination);o.start(n);o.stop(n+d)}catch(e){}}
// 합침 소리: 짧은 '톡' + 단계 음, 연쇄마다 반음씩 올라감
const popSnd=(t,cb)=>{const k=Math.pow(2,(Math.min(cb||1,13)-1)/12);tone(1500*k,.035,.08,'sine');tone(330*Math.pow(1.12,t)*k,.18,.13,'triangle');setTimeout(()=>tone(660*Math.pow(1.12,t)*k,.12,.07),50)};
// ── 화면 크기: 너비 460 안에서 화면 높이(innerHeight-12)에 맞춤
let S=4,dpr=1,CW=0,CH=0,spr={},gls={},sprKey='',bg=null,fg=null,bgKey='';
// 사이트 머리줄(sticky)이 덮는 높이: 실측
function hdr(){const h=document.querySelector('header');if(!h)return 0;const p=getComputedStyle(h).position;return p==='sticky'||p==='fixed'?h.offsetHeight:0}
function size(){dpr=Math.min(2,window.devicePixelRatio||1);const iw=window.innerWidth||360,ih=window.innerHeight||700;
 LAND=iw>ih&&ih<520;PH=!LAND&&iw<600;if(LAND){X0=-58;X1=158;Y0=-27;Y1=JH+6}else{X0=-7;X1=107;Y0=-44;Y1=152.5}WW=X1-X0;WH=Y1-Y0;
 cab.style.maxWidth=LAND?'none':'';const maxW=Math.min(cab.parentElement.clientWidth||360,LAND?720:460);
 const maxH=Math.max(LAND?200:280,ih-hdr()-8);let w=maxW,h=w*WH/WW;if(h>maxH){h=maxH;w=h*WW/WH}
 cab.style.width=Math.round(w)+'px';CW=Math.round(w);CH=Math.round(h);cv.style.height=CH+'px';const pw=Math.round(CW*dpr),ph=Math.round(CH*dpr);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}S=CW/WW}
function toGame(){const r=cab.getBoundingClientRect(),hd=hdr()+4;if(r.top<hd-1||r.bottom>innerHeight)window.scrollTo(0,Math.max(0,scrollY+r.top-hd))}
// 시작 화면에서 스프라이트·배경 캐시를 미리 만들고 한 번씩 그려 둠(첫 판 긴 프레임 방지)
function warm(){sprites();background();for(let t=0;t<11;t++){for(const o of spr[t])cx.drawImage(o,0,0,1,1);cx.drawImage(gls[t],0,0,1,1)}cx.drawImage(fg,0,0,1,1)}
// ── 별사탕 그림(미리 그려 둔 스프라이트: 몸통은 굴러가며 돌고, 빛·반사광은 늘 왼쪽 위 고정)
function shade(h,a){const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const f=a<0?0:255,t=Math.abs(a);r=Math.round(r+(f-r)*t);g=Math.round(g+(f-g)*t);b=Math.round(b+(f-b)*t);return 'rgb('+r+','+g+','+b+')'}
function rgba(h,a){const n=parseInt(h.slice(1),16);return 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')'}
function fillFor(c,t,r,k){
 if(t===8){let g;try{g=c.createConicGradient(k||0,0,0)}catch(e){g=null}if(g){['#ff5f6d','#ffd23f','#3ddc84','#22d3ee','#b06bff','#ff5fd2','#ff5f6d'].forEach((q,i)=>g.addColorStop(i/6,q));return g}return COL[8]}
 if(t===10){const g=c.createRadialGradient(-r*.3,-r*.3,r*.1,0,0,r);g.addColorStop(0,'#c9b8ff');g.addColorStop(.45,'#5a3bd6');g.addColorStop(1,'#1a0b4a');return g}
 const g=c.createRadialGradient(-r*.35,-r*.4,r*.08,0,0,r*1.05);g.addColorStop(0,shade(COL[t],.75));g.addColorStop(.5,COL[t]);g.addColorStop(1,shade(COL[t],-.45));return g}
function bumps(c,r,n,a){c.beginPath();for(let i=0;i<=n*8;i++){const th=i/(n*8)*Math.PI*2,rr=r*(1-a+a*Math.cos(n*th));const x=Math.cos(th)*rr,y=Math.sin(th)*rr;i?c.lineTo(x,y):c.moveTo(x,y)}c.closePath()}
function star5(c,r){c.beginPath();for(let i=0;i<10;i++){const th=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.42:r;c.lineTo(Math.cos(th)*rr,Math.sin(th)*rr)}c.closePath()}
function dots(c,t,r){if(t!==10)return;const R2=seeded('sc-galaxy');c.fillStyle='#fff';for(let i=0;i<22;i++){const a=R2()*7,d=Math.sqrt(R2())*r*.85;c.globalAlpha=.4+R2()*.6;c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d,r*(.02+R2()*.03),0,7);c.fill()}c.globalAlpha=1}
// 단계마다 고유 무늬(비슷한 색끼리도 모양으로 구별)
function pat(c,t,r){const q=seeded('scp'+t),P=Math.PI;c.save();c.fillStyle=c.strokeStyle='#fff';c.lineCap='round';
 if(t===0){for(let i=0;i<16;i++){c.globalAlpha=.35+q()*.5;const a=q()*7,d=Math.sqrt(q())*r*.85;c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d,r*(.04+q()*.04),0,7);c.fill()}}
 else if(t===1){c.globalAlpha=.6;for(let i=0;i<4;i++){const a=i*P/2+.4;c.save();c.translate(Math.cos(a)*r*.58,Math.sin(a)*r*.58);star5(c,r*.17);c.fill();c.restore()}}
 else if(t===2){c.globalAlpha=.34;c.lineWidth=r*.07;for(let i=0;i<12;i++){const a=i/12*P*2;c.beginPath();c.moveTo(Math.cos(a)*r*.3,Math.sin(a)*r*.3);c.lineTo(Math.cos(a)*r*.95,Math.sin(a)*r*.95);c.stroke()}}
 else if(t===3){c.globalAlpha=.4;c.lineWidth=r*.1;c.beginPath();for(let i=0;i<=60;i++){const th=i/60*P*4,rr=r*(.06+.8*i/60);c.lineTo(Math.cos(th)*rr,Math.sin(th)*rr)}c.stroke()}
 else if(t===4){c.lineWidth=r*.05;for(let i=0;i<7;i++){const a=q()*7,d=Math.sqrt(q())*r*.68,s=r*(.08+q()*.12),x=Math.cos(a)*d,y=Math.sin(a)*d;c.globalAlpha=.55;c.beginPath();c.arc(x,y,s,0,7);c.stroke();c.globalAlpha=.7;c.beginPath();c.arc(x-s*.35,y-s*.35,s*.22,0,7);c.fill()}}
 else if(t===5){c.globalAlpha=.2;c.lineWidth=r*.06;c.rotate(.6);for(let k=-3;k<=3;k++){c.beginPath();c.moveTo(k*r*.32,-r);c.lineTo(k*r*.32,r);c.moveTo(-r,k*r*.32);c.lineTo(r,k*r*.32);c.stroke()}}
 else if(t===6){c.rotate(-.5);for(let k=-4;k<=4;k++){c.globalAlpha=k%2?.24:.16;c.fillStyle=k%2?'#fff':'#3a0a00';c.fillRect(-r,k*r*.26-r*.07,r*2,r*.14)}}
 else if(t===7){c.globalAlpha=.55;c.beginPath();c.arc(r*.05,r*.05,r*.5,0,P*2);c.arc(r*.26,-r*.1,r*.44,0,P*2,true);c.fill();c.globalAlpha=.5;for(let i=0;i<5;i++){c.beginPath();c.arc((q()-.5)*r*1.3,(q()-.5)*r*1.3,r*.04,0,7);c.fill()}}
 else if(t===8){c.globalAlpha=.85;for(let i=0;i<6;i++){const a=i/6*P*2+.3,d=r*(.35+q()*.4),x=Math.cos(a)*d,y=Math.sin(a)*d,s=r*(.1+q()*.06);c.beginPath();c.moveTo(x,y-s);c.quadraticCurveTo(x,y,x+s,y);c.quadraticCurveTo(x,y,x,y+s);c.quadraticCurveTo(x,y,x-s,y);c.quadraticCurveTo(x,y,x,y-s);c.fill()}}
 else if(t===9){for(let j=0;j<2;j++){const cxx=(j?-.3:.3)*r,cyy=(j?.25:-.2)*r;for(let i=0;i<14;i++){const a=q()*7,d=q()*q()*r*.5;c.globalAlpha=.25+q()*.5;c.fillStyle=i%3?'#fffbe8':'#ffb84d';c.beginPath();c.arc(cxx+Math.cos(a)*d,cyy+Math.sin(a)*d,r*(.025+q()*.05),0,7);c.fill()}}}
 c.restore()}
function outline(c){c.save();c.shadowBlur=0;c.lineWidth=1.5*dpr;c.strokeStyle='rgba(18,8,40,.6)';c.stroke();c.restore()}
function drawPiece(c,t,r,d,k){
 const gc=t===10?'#9d7bff':t===8?'#ff9ad5':COL[t];
 c.save();const gg=c.createRadialGradient(0,0,r*.75,0,0,r*1.42);gg.addColorStop(0,rgba(gc,.18));gg.addColorStop(1,rgba(gc,0));c.fillStyle=gg;c.fillRect(-r*1.45,-r*1.45,r*2.9,r*2.9);
 c.shadowColor=gc;c.shadowBlur=r*.12;
 if(d==='marble'){ // 구슬 사탕: 매끈한 구슬 + 소용돌이 줄무늬
  c.beginPath();c.arc(0,0,r*.97,0,7);c.fillStyle=fillFor(c,t,r,k);c.fill();c.shadowBlur=0;outline(c);c.save();c.clip();c.strokeStyle='#ffffff55';c.lineWidth=r*.14;
  for(let i=0;i<3;i++){c.beginPath();c.arc(r*.2,r*.1,r*(.35+i*.28),Math.PI*(.9+i*.2),Math.PI*(1.7+i*.2));c.stroke()}dots(c,t,r);c.restore()}
 else if(d==='planet'){ // 젤리 행성: 줄무늬 행성, 5단계부터 고리
  c.beginPath();c.arc(0,0,r*.97,0,7);c.fillStyle=fillFor(c,t,r,k);c.fill();c.shadowBlur=0;outline(c);c.save();c.clip();c.fillStyle='#ffffff26';
  for(let i=-2;i<=2;i++)c.fillRect(-r,i*r*.36-r*.07,r*2,r*.14);dots(c,t,r);c.restore();
  if(t>=5){c.strokeStyle=shade(t===8?'#ffd23f':COL[t],.55);c.globalAlpha=.85;c.lineWidth=r*.09;c.beginPath();c.ellipse(0,0,r*1.12,r*.28,-.35,Math.PI*.05,Math.PI*.95);c.stroke();c.globalAlpha=1}}
 else if(d==='gem'){ // 보석 별: 각진 보석
  const n=6+(t%3);c.beginPath();for(let i=0;i<n;i++){const th=-Math.PI/2+i*Math.PI*2/n;c.lineTo(Math.cos(th)*r,Math.sin(th)*r)}c.closePath();c.fillStyle=fillFor(c,t,r,k);c.fill();c.shadowBlur=0;outline(c);
  for(let i=0;i<n;i++){const a1=-Math.PI/2+i*Math.PI*2/n,a2=a1+Math.PI*2/n;c.fillStyle=i%2?'#ffffff2a':'#00000022';c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a1)*r,Math.sin(a1)*r);c.lineTo(Math.cos(a2)*r,Math.sin(a2)*r);c.closePath();c.fill()}
  c.fillStyle='#ffffff40';c.beginPath();for(let i=0;i<n;i++){const th=-Math.PI/2+i*Math.PI*2/n;c.lineTo(Math.cos(th)*r*.5,Math.sin(th)*r*.5)}c.closePath();c.fill();dots(c,t,r*.9)}
 else{ // 기본 네온 별사탕 / 전설 은하수(무지개 몸 + 별 무늬)
  const leg=d==='galaxy',nb=5+Math.min(6,t);bumps(c,r,nb,.07);if(leg){c.fillStyle=fillFor(c,8,r,k);c.fill();c.shadowBlur=0;outline(c);bumps(c,r*.84,nb,.07)}
  c.fillStyle=fillFor(c,t,leg?r*.84:r,k);c.fill();c.shadowBlur=0;if(!leg)outline(c);
  c.save();c.clip();if(leg)dots(c,10,r*.8);else{pat(c,t,r);dots(c,t,r)}c.restore();
  c.fillStyle='#ffffff22';star5(c,r*.5);c.fill();c.strokeStyle='#ffffff55';c.lineWidth=Math.max(1,r*.04);c.stroke()}
 c.restore()}
// 고정 빛: 왼쪽 위 하이라이트 + 아래 가장자리 반사광 초승달
function drawGloss(c,t,r){const P=Math.PI;c.save();
 c.fillStyle=rgba(t===10?'#c9b8ff':t===8?'#ffffff':'#ffffff',.42);c.beginPath();c.arc(0,0,r*.9,P*.18,P*.82);c.arc(0,-r*.16,r*.86,P*.78,P*.22,true);c.closePath();c.fill();
 c.fillStyle='#ffffffc0';c.beginPath();c.ellipse(-r*.36,-r*.42,r*.22,r*.12,-.6,0,7);c.fill();
 c.fillStyle='#ffffffe0';c.beginPath();c.arc(-r*.12,-r*.58,r*.055,0,7);c.fill();c.restore()}
const LEGF=6;
function sprites(){const d=design(),key=d+'|'+S+'|'+dpr;if(key===sprKey)return;sprKey=key;spr={};gls={};
 for(let t=0;t<11;t++){const r=RAD[t]*S*dpr,p=Math.ceil(r*1.5),fr=d==='galaxy'?LEGF:1;spr[t]=[];
  for(let f=0;f<fr;f++){const o=document.createElement('canvas');o.width=o.height=p*2;const c=o.getContext('2d');c.translate(p,p);drawPiece(c,t,r,d,f*Math.PI*2/LEGF);spr[t].push(o)}
  const o=document.createElement('canvas');o.width=o.height=p*2;const c=o.getContext('2d');c.translate(p,p);drawGloss(c,t,r);gls[t]=o}}
// ── 병 배경 테마(겉모습만) + 유리병 뒤 비네트·바닥 안쪽 빛(캐시)
const THM={base:['#0b1030','#1c0f3f','#ffffff'],berry:['#2a0b22','#6b1f4a','#ffc2dc'],sea:['#021a2e','#0a4f73','#9fe8ff'],snow:['#0c1830','#2b4a78','#ffffff'],firefly:['#04140c','#0f3a24','#d8ff7a'],sunset:['#2a0f3a','#ff8a4c','#fff1c8']};
let parts=[];
function background(){const th=theme(),N=neon(),key=th+'|'+CW+'|'+CH+'|'+LAND+'|'+dpr+'|'+N[1];if(key===bgKey)return;bgKey=key;const T=THM[th]||THM.base;
 bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;const c=bg.getContext('2d');const g=c.createLinearGradient(0,0,0,bg.height);g.addColorStop(0,T[0]);g.addColorStop(1,T[1]);c.fillStyle=g;c.fillRect(0,0,bg.width,bg.height);
 const r=seeded('scbg'+th);c.fillStyle=T[2];for(let i=0;i<70;i++){c.globalAlpha=.15+r()*.5;c.beginPath();c.arc(r()*bg.width,r()*bg.height,(.4+r()*1.2)*dpr,0,7);c.fill()}c.globalAlpha=1;
 if(th==='sunset'){const h=c.createLinearGradient(0,bg.height*.55,0,bg.height);h.addColorStop(0,'rgba(255,170,90,0)');h.addColorStop(1,'rgba(255,120,80,.35)');c.fillStyle=h;c.fillRect(0,0,bg.width,bg.height)}
 if(th==='berry'){c.font=(14*dpr)+'px sans-serif';c.globalAlpha=.12;for(let i=0;i<12;i++)c.fillText('♥',r()*bg.width,r()*bg.height);c.globalAlpha=1}
 const K=S*dpr;
 // 병 뒤 흐린 큰 달(네온 테)
 {const mx=wx(JW*.78),my=wy(24),mr=21*K,h=c.createRadialGradient(mx,my,mr*.6,mx,my,mr*2.1);h.addColorStop(0,'rgba(255,226,160,.16)');h.addColorStop(1,'rgba(255,236,190,0)');c.fillStyle=h;c.fillRect(mx-mr*2.2,my-mr*2.2,mr*4.4,mr*4.4);
  const d=c.createRadialGradient(mx-mr*.3,my-mr*.3,mr*.1,mx,my,mr);d.addColorStop(0,'rgba(255,240,190,.24)');d.addColorStop(.8,'rgba(255,214,140,.12)');d.addColorStop(1,'rgba(255,214,140,.03)');c.fillStyle=d;c.beginPath();c.arc(mx,my,mr,0,7);c.fill();
  c.fillStyle='rgba(120,90,160,.08)';for(const [a,b,q] of [[-.3,-.2,.18],[.25,.15,.13],[-.05,.4,.1]]){c.beginPath();c.arc(mx+a*mr,my+b*mr,q*mr,0,7);c.fill()}
  }
 const v=c.createRadialGradient(wx(JW/2),wy(JH*.55),K*40,wx(JW/2),wy(JH*.55),K*120);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=v;c.fillRect(0,0,bg.width,bg.height);
 c.fillStyle='rgba(255,255,255,.035)';c.fillRect(wx(-1.5),wy(-4),(JW+3)*K,(JH+5.5)*K);
 const bl=c.createRadialGradient(wx(JW/2),wy(JH),K*4,wx(JW/2),wy(JH),K*48);bl.addColorStop(0,rgba(N[1].length===7?N[1]:'#b06bff',.28));bl.addColorStop(1,rgba(N[1].length===7?N[1]:'#b06bff',0));c.save();c.beginPath();c.rect(wx(0),wy(0),JW*K,JH*K);c.clip();c.fillStyle=bl;c.fillRect(wx(0),wy(JH-50),JW*K,50*K);c.restore();
 // 사탕가게 선반 받침(병 바닥 아래 한 줄)
 {const y0=wy(JH+1.6),hh=2.4*K,x0=wx(-9),x1=wx(JW+9),g2=c.createLinearGradient(0,y0,0,y0+hh);g2.addColorStop(0,'#5a3a7a');g2.addColorStop(1,'#24123c');c.fillStyle=g2;c.fillRect(x0,y0,x1-x0,hh);
  c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x0,y0+hh,x1-x0,1.2*K);c.save();c.shadowColor=N[1];c.shadowBlur=8*dpr;c.strokeStyle=N[1];c.lineWidth=1.4*dpr;c.beginPath();c.moveTo(x0,y0+.5*dpr);c.lineTo(x1,y0+.5*dpr);c.stroke();c.restore()}
 // 앞 유리 캐시: 세로·비스듬한 반사 띠 + 병 테두리 + 입구 테(매 프레임 shadowBlur 안 씀)
 fg=document.createElement('canvas');fg.width=cv.width;fg.height=cv.height;{const f=fg.getContext('2d');f.save();f.beginPath();f.rect(wx(0),wy(-4),JW*K,(JH+4)*K);f.clip();
  f.fillStyle='rgba(255,255,255,.07)';f.fillRect(wx(2.5),wy(2),2.6*K,(JH-10)*K);f.fillStyle='rgba(255,255,255,.045)';f.fillRect(wx(7),wy(4),1*K,(JH-16)*K);f.fillStyle='rgba(255,255,255,.04)';f.fillRect(wx(JW-5),wy(6),1.4*K,(JH-20)*K);
  for(const [x,w,a] of [[58,7,.05],[70,2.5,.06]]){f.fillStyle='rgba(255,255,255,'+a+')';f.beginPath();f.moveTo(wx(x),wy(0));f.lineTo(wx(x+w),wy(0));f.lineTo(wx(x+w-46),wy(JH));f.lineTo(wx(x-46),wy(JH));f.closePath();f.fill()}f.restore();
  f.lineJoin='round';f.lineCap='round';f.beginPath();f.moveTo(wx(-1.5),wy(-4));f.lineTo(wx(-1.5),wy(JH-6));f.quadraticCurveTo(wx(-1.5),wy(JH+1.5),wx(6),wy(JH+1.5));f.lineTo(wx(JW-6),wy(JH+1.5));f.quadraticCurveTo(wx(JW+1.5),wy(JH+1.5),wx(JW+1.5),wy(JH-6));f.lineTo(wx(JW+1.5),wy(-4));
  f.shadowColor=N[1];f.shadowBlur=12*dpr;f.strokeStyle=N[1];f.lineWidth=2.6*dpr;f.stroke();f.shadowBlur=0;f.strokeStyle=N[0];f.lineWidth=1*dpr;f.stroke();
  f.lineWidth=2.4*K;f.strokeStyle=N[1];f.beginPath();f.moveTo(wx(-4.2),wy(-4.6));f.lineTo(wx(1.2),wy(-4.6));f.moveTo(wx(JW-1.2),wy(-4.6));f.lineTo(wx(JW+4.2),wy(-4.6));f.stroke();
  f.lineWidth=.7*K;f.strokeStyle='rgba(255,255,255,.75)';f.beginPath();f.moveTo(wx(-3.8),wy(-5.2));f.lineTo(wx(.8),wy(-5.2));f.moveTo(wx(JW-.8),wy(-5.2));f.lineTo(wx(JW+3.8),wy(-5.2));f.stroke()}
 parts=[];const n=th==='snow'?40:th==='sea'?18:th==='berry'?10:th==='firefly'?22:0;for(let i=0;i<n;i++)parts.push({x:X0+r()*WW,y:Y0+r()*WH,v:4+r()*8,s:.4+r()*.9,p:r()*7})}
// ── 판 시작
function pick(){const W=dropW(),r=R(),tw=W.reduce((a,b)=>a+b,0);let x=r*tw;for(let i=0;i<W.length;i++){if((x-=W[i])<0)return i}return 0}
function reset(){gal=0;LINE=LINE0;R=seeded('starcandy'+KST);balls=[];fx=[];seq=0;cur=pick();nxt=pick();aim=JW/2;cool=0;score=0;over=false;overT=0;combo=0;comboT=0;maxT=0;acc=0;tm=0;merges=0;dropped=0;shk=0;endT=0;endBtn=false}
function nb(t,x,y){return {id:uid++,t,x,y,px:x,py:y,a:0,age:0,born:-9,sqA:0,sqT:-9,sqN:0}}
// 그림만 눌림(물리·충돌 반지름은 그대로)
function hit(b,nx,ny,A){const e=tm-b.sqT,cur=e<.2?b.sqA*(1-e/.2):0;if(A>cur){b.sqA=A;b.sqT=tm;b.sqN=Math.atan2(ny,nx)}}
function drop(){if(!run||over||cool>0)return;const r=RAD[cur],x=Math.max(r,Math.min(JW-r,aim));const b=nb(cur,x,-r-4);balls.push(b);hit(b,0,1,.1);dropped++;
 cur=nxt;nxt=pick();cool=.42;tone(240,.08,.06,'triangle')}
function addFx(x,y,t,txt){const n=(8+t*2)>>(LOWQ?1:0);for(let i=0;i<n;i++){const a=i/n*Math.PI*2,s=20+RAD[t]*3;fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:.5+.07,L:.57,c:TXC(t),k:0})}
 fx.push({x,y,t,l:.19,L:.19,k:3});if(!over||fx.filter(f=>f.k===5).length<4)fx.push({x,y,t,l:.37,L:.37,k:5});/* 게임 끝 폭죽 고리는 동시에 4개까지 */if(txt)fx.push({x,y,vx:0,vy:-14,l:.9,L:.9,c:TXC(t),k:1,t,txt})}
// ── 물리: 베를레 적분 + 위치 보정(작은 간격으로 여러 번)
function step(){
 for(const b of balls){let vx=(b.x-b.px)*DAMP,vy=(b.y-b.py)*DAMP;if(vy<-.5)vy=-.5;const m=Math.hypot(vx,vy);if(m>2){vx*=2/m;vy*=2/m}b.px=b.x;b.py=b.y;b.x+=vx;b.y+=vy+G*H*H;b.age+=H}
 const mg=[];
 for(let it=0;it<ITER;it++){
  for(let i=0;i<balls.length;i++){const a=balls[i];
   for(let j=i+1;j<balls.length;j++){const b=balls[j];const dx=b.x-a.x,dy=b.y-a.y,rr=RAD[a.t]+RAD[b.t];if(dx>rr||dx<-rr||dy>rr||dy<-rr)continue;
    const d2=dx*dx+dy*dy;if(d2>=rr*rr)continue;const d=Math.sqrt(d2)||.001,nx=dx/d,ny=dy/d,o=(rr-d);
    if(it===0){if(a.t===b.t)mg.push([a,b]);const vn=((b.x-b.px)-(a.x-a.px))*nx+((b.y-b.py)-(a.y-a.py))*ny;if(vn<-.12){const A=Math.min(.15,-vn*.1+.02);hit(a,nx,ny,A);hit(b,-nx,-ny,A)}}
    const ma=RAD[a.t]*RAD[a.t],mb=RAD[b.t]*RAD[b.t],k=Math.min(o,2)*.9/(ma+mb),ax=nx*k*mb,ay=ny*k*mb,bx=nx*k*ma,by=ny*k*ma;a.x-=ax;a.y-=ay;b.x+=bx;b.y+=by;a.px-=ax*.5;a.py-=ay*.5;b.px+=bx*.5;b.py+=by*.5}}
  for(const b of balls){const r=RAD[b.t];if(it===0){const vy=b.y-b.py;if(b.y>JH-r&&vy>.12)hit(b,0,1,Math.min(.15,vy*.1+.02))}if(b.x<r)b.x=r;if(b.x>JW-r)b.x=JW-r;if(b.y>JH-r)b.y=JH-r}}
 for(const b of balls)if(b.y>=JH-RAD[b.t]-.05)b.px=b.x-(b.x-b.px)*.985;
 // 합치기(물리는 바로 합침, 끌림·튀어 오름은 그림 연출)
 for(const [a,b] of mg){if(a.dead||b.dead)continue;a.dead=b.dead=1;const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  if(comboT>0)combo++;else combo=1;comboT=1.1;merges++;
  fx.push({k:2,t:a.t,x0:a.x,y0:a.y,x1:x,y1:y,a:a.a,l:.07,L:.07},{k:2,t:b.t,x0:b.x,y0:b.y,x1:x,y1:y,a:b.a,l:.07,L:.07});
  if(a.t===10){const p=Math.round((100+(combo>1?combo*5:0))*mult());score+=p;gal++;LINE=LINE0+Math.min(10,gal*2);addFx(x,y,10,'+'+p+' 은하수 ×'+gal+'!');comboFx();shake(10);popSnd(12,combo);continue}
  const t=a.t+1,p=Math.round((PTS[t]+(combo>1?combo*2:0))*mult());score+=p;
  const n=nb(t,x,y);n.px=x-((a.x-a.px)+(b.x-b.px))/2;n.py=y-((a.y-a.py)+(b.y-b.py))/2;n.a=(a.a+b.a)/2;n.age=1;n.born=tm;balls.push(n);
  for(const o of balls){if(o.dead||o===n)continue;const dx=o.x-x,dy=o.y-y,d=Math.hypot(dx,dy);if(d<RAD[t]+RAD[o.t]+2&&d>.01)hit(o,dx/d,dy/d,.07)}
  if(t>maxT)maxT=t;addFx(x,y,t,'+'+p);comboFx();if(t>=5)shake(t);popSnd(t,combo);
  if(t>=8&&B())B().ach('sc8')}
 if(mg.length)balls=balls.filter(b=>!b.dead);
 for(const b of balls){b.a+=(b.x-b.px)/RAD[b.t]}}
function comboFx(){if(combo<2)return;fx=fx.filter(f=>f.k!==4);fx.push({k:4,x:JW/2,y:LINE+16,vx:0,vy:-6,l:1,L:1,txt:'연쇄 ×'+combo})}
function shake(t){shk=.12;shkA=Math.min(2.6,(t-3)*.35)}
function update(dt){
 tm+=dt;if(cool>0)cool-=dt;if(comboT>0)comboT-=dt;if(shk>0)shk-=dt;
 const sp=JW*1.1;if(keys.ArrowLeft||keys.a)aim-=sp*dt;if(keys.ArrowRight||keys.d)aim+=sp*dt;aim=Math.max(0,Math.min(JW,aim));
 acc+=dt;let n=0;while(acc>=H*2&&n<16){step();step();acc-=H*2;n++}if(n>=16)acc=0;
 // 넘침 검사: 떨어뜨린 지 1.2초 지난 별사탕 윗면이 넘침선 위
 let danger=false;for(const b of balls)if(b.age>1.2&&b.y-RAD[b.t]<LINE){danger=true;break}
 overT=danger?overT+dt:Math.max(0,overT-dt*2);if(overT>2)end();
 fxStep(dt);
 for(const p of parts){const th=theme();if(th==='snow'){p.y+=p.v*dt;p.x+=Math.sin(tm+p.p)*3*dt}else{p.y-=p.v*dt}if(p.y>Y1)p.y=Y0;if(p.y<Y0)p.y=Y1}}
function fxStep(dt){for(const f of fx){if(f.vx!==undefined){f.x+=f.vx*dt;f.y+=f.vy*dt}f.l-=dt;if(f.k===0&&f.L-f.l>.07){f.vx*=.92;f.vy*=.92}}fx=fx.filter(f=>f.l>0)}
// 게임 끝 연출: 0~0.6초 넘친 별사탕 빨강 깜빡, 0.6~2초 위에서부터 톡톡 사라짐, 2초 결과 카드, 2.8초 버튼
function endStep(dt){endT+=dt;tm+=dt;if(shk>0)shk-=dt;
 for(const b of balls)if(!b.gone&&endT>=b.vt){b.gone=1;addFx(b.x,b.y,b.t,'');if(tick++%2===0)tone(900+b.t*40,.04,.05,'sine')}
 fxStep(dt);if(endT>=2.8&&!endBtn){endBtn=true;cab.classList.add('done');$('sc-go').style.display='block';$('sc-ov').style.display='flex'}}
// ── 그리기
const wx=x=>(x-X0)*S*dpr,wy=y=>(y-Y0)*S*dpr;
const fsz=u=>Math.round(Math.max(12*dpr,u*S*dpr));
function spring(e){if(e<.07)return 0;const u=(e-.07)/.25;if(u>=1)return 1;if(u<.4){const v=u/.4;return .6+.58*(1-(1-v)*(1-v))}return 1.18-.18*Math.sin((u-.4)/.6*Math.PI/2)}
function txt(s,x,y,font,fill,lw){const c=cx;c.font=font;c.lineJoin='round';c.lineWidth=lw;c.strokeStyle='#160a2e';c.strokeText(s,x,y);c.fillStyle=fill;c.fillText(s,x,y)}
function draw(){sprites();background();const c=cx,K=S*dpr;c.setTransform(1,0,0,1,0,0);c.drawImage(bg,0,0);
 if(shk>0)c.setTransform(1,0,0,1,(Math.random()*2-1)*shkA*K*(shk/.12),(Math.random()*2-1)*shkA*K*(shk/.12));
 const th=theme();if(parts.length){c.fillStyle=(THM[th]||THM.base)[2];for(const p of parts){c.globalAlpha=th==='sea'?.35:th==='firefly'?.45+.45*Math.sin(tm*3+p.p):.7;c.beginPath();if(th==='sea'){c.lineWidth=K*.25;c.strokeStyle=c.fillStyle;c.arc(wx(p.x),wy(p.y),p.s*K*1.2,0,7);c.stroke()}else{c.arc(wx(p.x),wy(p.y),p.s*K*.6,0,7);c.fill()}}c.globalAlpha=1}
 const N=neon();
 // 넘침선
 const warn=overT>0||(over&&endT<.6);c.save();if(over&&endT<.6){c.strokeStyle='#ff3d5a';c.lineWidth=4*dpr;c.shadowColor='#ff3d5a';c.shadowBlur=LOWQ?0:10*dpr}else{c.setLineDash([6*dpr,6*dpr]);c.strokeStyle=warn?(Math.floor(tm*8)%2?'#ff3d5a':'#ffd23f'):'#ffffff40';c.lineWidth=(warn?2.2:1.2)*dpr}c.beginPath();c.moveTo(wx(0),wy(LINE));c.lineTo(wx(JW),wy(LINE));c.stroke();c.restore();
 // 조준선 + 들고 있는 별사탕(병 입구 바로 위)
 if(run&&!over){const r=RAD[cur],x=Math.max(r,Math.min(JW-r,aim)),y=-r-4;c.strokeStyle='#ffffff30';c.lineWidth=1*dpr;c.setLineDash([3*dpr,5*dpr]);c.beginPath();c.moveTo(wx(x),wy(y+r));c.lineTo(wx(x),wy(JH));c.stroke();c.setLineDash([]);
  c.globalAlpha=cool>0?.45:1;blit(cur,x,y,Math.sin(tm*2)*.15,cool>0?.92:1);c.globalAlpha=1}
 // 접촉 그림자
 if(!LOWQ){c.fillStyle='rgba(0,0,0,.28)';for(const b of balls){if(b.gone)continue;const r=RAD[b.t];c.beginPath();c.ellipse(wx(b.x),wy(b.y+r*.9),r*.78*K,r*.2*K,0,0,7);c.fill()}}
 for(const b of balls)if(!b.gone)blitB(b);
 if(over&&endT<.6&&Math.floor(endT*10)%2===0){c.save();c.fillStyle='rgba(255,40,70,.45)';c.strokeStyle='#ff3d5a';c.lineWidth=2.5*dpr;for(const b of balls)if(b.ov){c.beginPath();c.arc(wx(b.x),wy(b.y),RAD[b.t]*K,0,7);c.fill();c.stroke()}c.restore()}
 if(design()==='galaxy'){c.fillStyle='#fff';for(const b of balls){if(b.gone)continue;const r=RAD[b.t],a=tm*2+b.id;for(let k=0;k<2;k++){const q=a+k*Math.PI;c.globalAlpha=.6+.4*Math.sin(tm*6+k);c.beginPath();c.arc(wx(b.x+Math.cos(q)*r*1.05),wy(b.y+Math.sin(q)*r*.5),Math.max(1,r*.06*K),0,7);c.fill()}}c.globalAlpha=1}
 // 사탕 반짝임(가끔, 별 모양 십자)
 c.fillStyle='#fff';if(!LOWQ)for(const b of balls){if(b.gone)continue;const ph=(tm*.35+b.id*.618)%1;if(ph>.06)continue;const q=Math.sin(ph/.06*Math.PI),r=RAD[b.t],X=wx(b.x-r*.45),Y=wy(b.y-r*.5),L=Math.max(3*dpr,r*.32*K)*q,w=L*.18;
  c.globalAlpha=.9*q;c.beginPath();c.moveTo(X,Y-L);c.lineTo(X+w,Y-w);c.lineTo(X+L,Y);c.lineTo(X+w,Y+w);c.lineTo(X,Y+L);c.lineTo(X-w,Y+w);c.lineTo(X-L,Y);c.lineTo(X-w,Y-w);c.closePath();c.fill()}c.globalAlpha=1;
 // 병(유리): 캐시
 c.drawImage(fg,0,0);
 // 효과
 for(const f of fx){const e=f.L-f.l;
  if(f.k===2){const u=1-f.l/f.L,s=1-.15*u;blit(f.t,f.x0+(f.x1-f.x0)*u*.55,f.y0+(f.y1-f.y0)*u*.55,f.a,s)}
  else if(f.k===3){if(e<.07||LOWQ)continue;const u=(e-.07)/.12,r=RAD[f.t]*1.7*K*(.75+.25*u),X=wx(f.x),Y=wy(f.y);c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,'rgba(255,255,255,'+(.95*(1-u))+')');g.addColorStop(.55,'rgba(255,255,255,'+(.5*(1-u))+')');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.arc(X,Y,r,0,7);c.fill();c.restore()}
  else if(f.k===5){if(e<.07)continue;const u=(e-.07)/.3;c.save();c.globalAlpha=Math.max(0,1-u);c.strokeStyle=TXC(f.t);c.lineWidth=Math.max(1,1.8*K*(1-u));c.beginPath();c.arc(wx(f.x),wy(f.y),RAD[f.t]*K*(1+1.2*u),0,7);c.stroke();c.restore()}
  else if(f.k===1){const sc=e<.15?1.6-.6*(e/.15):1;c.save();c.globalAlpha=Math.min(1,f.l*2.5);c.translate(wx(f.x),wy(f.y));c.scale(sc,sc);c.textAlign='center';txt(f.txt,0,0,'900 '+fsz(4.2+f.t*.5)+'px sans-serif',f.c,(3+f.t*.25)*dpr);c.restore()}
  else if(f.k===4){const sc=e<.18?1.8-.8*(e/.18):1;c.save();c.globalAlpha=Math.min(1,f.l*2.5);c.translate(wx(f.x),wy(f.y));c.scale(sc,sc);c.textAlign='center';txt(f.txt,0,0,'900 '+fsz(9)+'px sans-serif','#ffd23f',5*dpr);c.restore()}
  else{c.globalAlpha=Math.max(0,Math.min(1,f.l*2));c.fillStyle=f.c;c.beginPath();c.arc(wx(f.x),wy(f.y),1*K,0,7);c.fill()}}c.globalAlpha=1;
 c.setTransform(1,0,0,1,0,0);
 if(LAND)hudSide();else hudTop();
 if(over&&endT>=2)card()}
// 세로·PC: 위 줄 점수·최고(왼쪽)/다음(오른쪽, 소리 버튼 피함), 아래 11단계 사다리
function hudTop(){const c=cx,K=S*dpr;
 c.textAlign='left';c.fillStyle='#fff';c.font='800 '+fsz(7)+'px sans-serif';c.fillText(score.toLocaleString(),wx(-4),wy(-37));
 c.font=fsz(3.6)+'px sans-serif';c.fillStyle='#ffffffb0';const l2=wy(-37)+Math.max(5.5*K,14*dpr);c.fillText('오늘 최고 '+Math.max(best,score).toLocaleString(),wx(-4),l2);if(gal){c.fillStyle='#ffd23f';c.font='800 '+fsz(3.4)+'px sans-serif';c.fillText('🌌 은하수 ×'+gal+' · 점수 ×'+mult().toFixed(1),wx(-4),l2+Math.max(4.5*K,13*dpr))}
 c.textAlign='right';c.fillStyle='#ffffffb0';c.font=(PH?'800 ':'')+fsz(3.6)+'px sans-serif';const nr=PH?7:5.5,nx=PH?Math.min(JW-17,X1-52/S-nr-2):Math.min(JW-17,X1-56/S-6),ny=PH?-36:-39;c.fillText('다음',wx(nx-nr-2),wy(ny+1.5));blit(nxt,nx,ny,0,Math.min(1,nr/RAD[nxt]));
 const y=JH+7.5;let x=1.5;for(let t=0;t<11;t++){const s=Math.min(1,(PH?2.2+t*.28:1.6+t*.3)/RAD[t]),rr=RAD[t]*s;x+=rr;c.globalAlpha=t<=maxT||t<5?1:.3;blit(t,x,y,0,s);
  if(t===maxT+1&&run&&!over){c.globalAlpha=.55+.45*Math.sin(tm*5);c.strokeStyle='#ffd23f';c.lineWidth=1.4*dpr;c.beginPath();c.arc(wx(x),wy(y),(rr+.8)*K,0,7);c.stroke();c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffd23f';c.font='900 '+fsz(rr*1.3)+'px sans-serif';c.fillText('?',wx(x),wy(y));c.textBaseline='alphabetic'}
  x+=rr+1.1}c.globalAlpha=1;
 c.textAlign='center';c.font=fsz(3)+'px sans-serif';c.fillStyle='#ffffff99';c.fillText(maxT>=1?'지금까지: '+NAME[maxT]:'같은 별사탕끼리 합쳐요',wx(JW/2),wy(JH+15.5))}
// 휴대폰 가로: 왼쪽 빈자리 점수·최고·다음, 오른쪽 빈자리 세로 사다리
function hudSide(){const c=cx,K=S*dpr,ln=u=>Math.max(u*K,14*dpr),lx=wx(X0+3);let y=wy(Y0)+ln(3)+fsz(3.6)*.8;
 c.textAlign='left';c.fillStyle='#ffffffb0';c.font=fsz(3.6)+'px sans-serif';c.fillText('점수',lx,y);y+=fsz(9)+2*dpr;
 c.fillStyle='#fff';c.font='800 '+fsz(9)+'px sans-serif';c.fillText(score.toLocaleString(),lx,y);y+=ln(7);
 c.fillStyle='#ffffffb0';c.font=fsz(3.6)+'px sans-serif';c.fillText('오늘 최고',lx,y);y+=ln(5.5);c.fillText(Math.max(best,score).toLocaleString(),lx,y);
 if(gal){y+=ln(6);c.fillStyle='#ffd23f';c.font='800 '+fsz(3.4)+'px sans-serif';c.fillText('🌌 ×'+gal+' · 점수 ×'+mult().toFixed(1),lx,y)}
 y+=ln(9);c.fillStyle='#ffffffb0';c.font=fsz(3.6)+'px sans-serif';c.fillText('다음',lx,y);const ny=(y/K/1)+Y0+11;blit(nxt,X0+3+8,ny,0,Math.min(1,8/RAD[nxt]));
 const rx=(JW+3+X1)/2;let yy=Math.max(4,Y0+48/S);for(let t=0;t<11;t++){const s=Math.min(1,(1.6+t*.3)/RAD[t]),rr=RAD[t]*s;yy+=rr;c.globalAlpha=t<=maxT||t<5?1:.3;blit(t,rx,yy,0,s);yy+=rr+.9}c.globalAlpha=1;
 c.textAlign='center';c.font=fsz(3.4)+'px sans-serif';c.fillStyle='#ffffff99';yy+=ln(6);c.fillText(maxT>=1?'지금까지':'같은 별사탕',wx(rx),wy(0)+(yy-0)*K);c.fillStyle=maxT>=1?TXC(maxT):'#ffffff99';c.fillText(maxT>=1?NAME[maxT]:'끼리 합쳐요',wx(rx),wy(0)+(yy)*K+ln(5.5))}
// 결과 카드(캔버스 안)
function card(){const c=cx,K=S*dpr,u=Math.min(1,(endT-2)/.25),sc=.85+.15*(1-(1-u)*(1-u)),N=neon();
 c.save();c.globalAlpha=u;c.fillStyle='rgba(5,3,18,.45)';c.fillRect(0,0,cv.width,cv.height);
 c.translate(wx(JW/2),wy(46));c.scale(sc,sc);const w=84*K,h=76*K;c.beginPath();if(c.roundRect)c.roundRect(-w/2,-h/2,w,h,6*K);else c.rect(-w/2,-h/2,w,h);c.fillStyle='rgba(20,12,48,.94)';c.fill();c.lineWidth=2*dpr;c.strokeStyle=N[1];c.shadowColor=N[1];c.shadowBlur=LOWQ?0:14*dpr;c.stroke();c.shadowBlur=0;
 c.textAlign='center';c.fillStyle='#ffffffcc';c.font='800 '+fsz(4.2)+'px sans-serif';c.fillText('병이 가득 찼어요!',0,-h/2+9*K);
 txt(score.toLocaleString()+'점',0,-h/2+23*K,'900 '+fsz(11)+'px sans-serif','#ffd23f',4*dpr);
 const t=maxT,s=Math.min(1.5,9/RAD[t]);c.restore();c.save();c.globalAlpha=u;blit(t,JW/2,46-38*sc+40*sc,0,s*sc);c.restore();
 c.save();c.globalAlpha=u;c.textAlign='center';const by=wy(46)+(-38+52)*K*sc;c.fillStyle=TXC(t);c.font='800 '+fsz(4.4)+'px sans-serif';c.fillText('최고 단계 '+NAME[t],wx(JW/2),by);
 c.fillStyle='#ffffffcc';c.font=fsz(3.6)+'px sans-serif';c.fillText('합친 횟수 '+merges+'번'+(gal?' · 은하수 '+gal+'개':''),wx(JW/2),by+Math.max(6.5*K,15*dpr)*sc);c.restore()}
function blit(t,x,y,a,sc){const set=spr[t];if(!set)return;const im=set.length>1?set[Math.floor(tm*8+t)%set.length]:set[0];const s=sc||1,w=im.width*s;
 cx.save();cx.translate(wx(x),wy(y));if(a)cx.rotate(a);cx.drawImage(im,-w/2,-w/2,w,w);if(a)cx.rotate(-a);cx.drawImage(gls[t],-w/2,-w/2,w,w);cx.restore()}
function blitB(b){const set=spr[b.t];if(!set)return;let s=b.born>-9?spring(tm-b.born):1;if(s<=0)return;const im=set.length>1?set[Math.floor(tm*8+b.t)%set.length]:set[0],w=im.width;
 const c=cx;c.save();c.translate(wx(b.x),wy(b.y));const e=tm-b.sqT;if(e<.2&&b.sqA>0){const u=e/.2,q=b.sqA*(1-u)*Math.cos(u*Math.PI*1.5);c.rotate(b.sqN);c.scale(1-q,1+q);c.rotate(-b.sqN)}
 if(s!==1)c.scale(s,s);if(b.a)c.rotate(b.a);c.drawImage(im,-w/2,-w/2,w,w);if(!LOWQ){if(b.a)c.rotate(-b.a);c.drawImage(gls[b.t],-w/2,-w/2,w,w)}c.restore()}
// ── 루프
function frame(now){if(!run)return;const raw=now-last,dt=Math.min(.05,raw/1000);last=now;if(!LOWQ){ft.push(raw);if(ft.length>30)ft.shift();if(ft.length===30&&ft.reduce((a,v)=>a+v,0)/30>33)LOWQ=true}if(!over)update(dt);else endStep(dt);draw();requestAnimationFrame(frame)}
function start(){size();warm();toGame();reset();run=true;over=false;last=performance.now();cab.classList.remove('done');$('sc-go').style.display='none';$('sc-ov').style.display='none';$('sc-msg').textContent='';requestAnimationFrame(frame);try{AC&&AC.resume()}catch(e){}}
// 이 게임 오늘 최고는 sc_best_ 에 둔다(2026-12-25): 예전엔 nr_best_starcandy_ 에 먼저 적어서 submitScore 가 '최고 아님'으로 보고 순위 서버에 한 번도 안 보냈다
function end(){if(over)return;over=true;endT=0;endBtn=false;tick=0;const s=score;if(s>best){best=s;try{localStorage.setItem('sc_best_'+KST,s)}catch(e){}}
 // 위에서부터 차례로 사라질 시각(그림만, 점수 그대로)
 for(const b of balls)b.ov=b.y-RAD[b.t]<LINE;const ord=balls.slice().sort((p,q)=>p.y-q.y);ord.forEach((b,i)=>b.vt=.6+1.4*i/Math.max(1,ord.length));
 tone(200,.4,.12,'sawtooth');$('sc-go').textContent='↻ 다시 시작';
 $('sc-msg').innerHTML='끝! <b>'+s.toLocaleString()+'점</b> · 최고 단계 '+NAME[maxT]+' · 합체 '+merges+'번'+(gal?' · 🌌 은하수 '+gal+'개':'');
 if(!DEBUG&&window.submitScore)submitScore(s);else if(B())B().played('starcandy');if(B())B().render()}
$('sc-sh').onclick=()=>shareText('5락실 별사탕 합치기 '+KST.slice(5)+'\n🍬 '+score.toLocaleString()+'점 · '+(gal?'은하수 사탕 '+gal+'개 터뜨렸어요':NAME[maxT]+'까지 만들었어요')+'. 이겨 볼래?\n'+challengeUrl(score));
$('sc-rk').onclick=()=>{const b=$('rankbox');if(b)b.scrollIntoView({behavior:'smooth',block:'center'})};
$('sc-go').onclick=e=>{e.stopPropagation();start()};
$('sc-mu').onclick=e=>{e.stopPropagation();muted=!muted;$('sc-mu').textContent=muted?'🔇':'🔊';try{localStorage.setItem('sc_mute',muted?'1':'0')}catch(e){}};$('sc-mu').textContent=muted?'🔇':'🔊';
// ── 조작: 누른 채 좌우 → 떼면 떨어뜨림 / 마우스는 따라다니고 클릭
const toX=e=>{const b=cv.getBoundingClientRect();return (e.clientX-b.left)/b.width*WW+X0};
cv.addEventListener('pointerdown',e=>{if(!run||over)return;drag=true;aim=toX(e);try{cv.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
cv.addEventListener('pointermove',e=>{if(!run||over)return;if(drag||e.pointerType==='mouse')aim=toX(e)});
cv.addEventListener('pointerup',e=>{if(!drag)return;drag=false;aim=toX(e);drop()});
cv.addEventListener('pointercancel',()=>drag=false);
addEventListener('keydown',e=>{if(!run||over){if(e.key==='Enter'&&document.activeElement===document.body&&cab.getBoundingClientRect().top<innerHeight){start();e.preventDefault()}return}
 if(['ArrowLeft','ArrowRight','ArrowDown',' '].includes(e.key))e.preventDefault();keys[e.key]=1;if(e.key===' '||e.key==='ArrowDown'||e.key==='s')drop()});
addEventListener('keyup',e=>keys[e.key]=0);
addEventListener('resize',()=>{if(run){size()}else{size();draw()}});
document.addEventListener('visibilitychange',()=>{last=performance.now();acc=0});
// 꾸미기(모양·병 배경)는 공용 '이 게임 상점'(#gshop)에서. 고르면 바로 다시 그림
const gsx=$('gshop');if(gsx)gsx.addEventListener('click',()=>setTimeout(()=>{sprKey='';bgKey='';if(!run){size();reset();draw()}},30));
// 처음 화면: 미리보기
function idle(){size();reset();const r=seeded('sc-demo');for(let i=0;i<9;i++){const t=Math.floor(r()*6),x=RAD[t]+r()*(JW-2*RAD[t]);const b=nb(t,x,JH-RAD[t]-r()*40);b.a=r()*6;b.py=0;balls.push(b)}
 for(const b of balls)b.py=b.y;for(let i=0;i<600;i++)step();for(const b of balls){b.px=b.x;b.py=b.y;b.sqA=0}score=0;fx=[];maxT=0;combo=0;warm();draw()}
function init(){idle()}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',init);else setTimeout(init,0);
if(DEBUG)window.__sc={start,drop,state:()=>({gal,line:LINE,score,balls:balls.length,maxT,over,merges,endT:+endT.toFixed(2),overT:+overT.toFixed(2),ys:balls.map(b=>[b.t,+b.x.toFixed(1),+b.y.toFixed(1),+b.age.toFixed(2)])}),aim:x=>{aim=x},
 bot(n){let k=0;const go=()=>{if(over||k++>=n)return;aim=8+R()*84;cool=0;drop();setTimeout(go,260)};go()},
 fill(ts){for(const t of ts){const r=RAD[t],x=r+Math.random()*(JW-2*r);const b=nb(t,x,JH-r-Math.random()*60);b.age=2;b.py=0;balls.push(b);b.py=b.y}},
 settle(n){for(let i=0;i<(n||600);i++)step()},draw};
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy=()=>{try{return run&&!over}catch(e){return false}};
})();
