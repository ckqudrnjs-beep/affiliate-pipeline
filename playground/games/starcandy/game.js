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
const design=()=>B()?part('d',B().design('starcandy')):'base',theme=()=>B()?part('h',B().theme('starcandy')):'base';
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
// 판 도중 휴대폰을 돌리거나 창 크기를 바꾸면 병을 다시 화면 안으로. 병을 보고 있었을 때만(상점이나 순위를 보러 내려간 사람을 끌어올리지 않게), 높이만 바뀐 때(주소창이 접힘)는 병이 다 보이던 때만
let VW=0,VH=0,SEE=true;
const see=()=>{const r=cab.getBoundingClientRect();SEE=r.top>-r.height*.4&&r.bottom<innerHeight+r.height*.4;VW=innerWidth;VH=innerHeight};
function refit(){const r=cab.getBoundingClientRect(),w=innerWidth!==VW,go=w?SEE:r.top>=0&&r.bottom<=VH+8;size();VW=innerWidth;VH=innerHeight;if(!go)return;toGame();if(w)setTimeout(()=>{if(run)toGame()},300)} // 돌린 뒤 브라우저가 스크롤을 한 번 더 맞추는 기기가 있어 0.3초 뒤 다시 확인
// 시작 화면에서 스프라이트·배경 캐시를 미리 만들고 한 번씩 그려 둠(첫 판 긴 프레임 방지)
function warm(){sprites();background();for(let t=0;t<11;t++){cx.drawImage(spr[t],0,0,1,1);cx.drawImage(gls[t],0,0,1,1);if(rims)for(const o of rims[t])cx.drawImage(o,0,0,1,1)}cx.drawImage(fg,0,0,1,1)}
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
// ── 꾸미기 사탕 그림(2026-12-28 새로 그림): 둥근 사탕은 점마다 공의 법선으로 색을 정해 굴러도 입체로 보인다. 빛은 drawGloss 가 늘 왼쪽 위에서
const hx=h=>{const n=parseInt(h.slice(1),16);return [n>>16,n>>8&255,n&255]},mx3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const nz=(()=>{const P=new Uint8Array(512),V=new Float32Array(256);let s=4242;const R1=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<256;i++){P[i]=i;V[i]=R1()}for(let i=255;i>0;i--){const j=Math.floor(R1()*(i+1)),q=P[i];P[i]=P[j];P[j]=q}for(let i=0;i<256;i++)P[i+256]=P[i];
 const f=t=>t*t*(3-2*t);return (x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=f(x-X),v=f(y-Y),w=f(z-Z),a=P[X&255],b=P[X+1&255],aa=P[a+(Y&255)],ab=P[a+(Y+1&255)],ba=P[b+(Y&255)],bb=P[b+(Y+1&255)],z0=Z&255,z1=Z+1&255,l=(p,q,t)=>p+(q-p)*t;
  return l(l(l(V[P[aa+z0]],V[P[ba+z0]],u),l(V[P[ab+z0]],V[P[bb+z0]],u),v),l(l(V[P[aa+z1]],V[P[ba+z1]],u),l(V[P[ab+z1]],V[P[bb+z1]],u),v),w)}})();
const fbm=(x,y,z,o)=>{let a=.5,s=0,n=0;for(let i=0;i<o;i++){s+=a*nz(x,y,z);n+=a;a*=.5;x=x*2.03+7.1;y=y*2.03+3.7;z=z*2.03+1.9}return s/n};
const RBW=['#ff6b7d','#ffb347','#ffe866','#5fe39a','#48d5f5','#6d8bff','#c07bff','#ff6bd0'].map(hx),rbw=t=>{t=(t%1+1)%1*8;const i=Math.floor(t);return mx3(RBW[i],RBW[(i+1)%8],t-i)};
// 공 한 알: f(x,y,z,d,Q)가 Q=[r,g,b,a]를 채운다. res 배 해상도로 그려 r 크기로 놓음
function orb(c,r,res,f){const n=Math.max(14,Math.ceil(r*2*res)),o=document.createElement('canvas');o.width=o.height=n;const g=o.getContext('2d'),im=g.createImageData(n,n),D=im.data,Q=[0,0,0,1];
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){const x=(i+.5)/n*2-1,y=(j+.5)/n*2-1,d=Math.sqrt(x*x+y*y),e=Math.min(1,(1-d)*n/2+.5);if(e<=0)continue;Q[3]=1;f(x,y,d<1?Math.sqrt(1-d*d):0,d,Q);D[k]=Q[0];D[k+1]=Q[1];D[k+2]=Q[2];D[k+3]=255*Q[3]*e}
 g.putImageData(im,0,0);c.imageSmoothingQuality='high';c.drawImage(o,-r,-r,r*2,r*2)}
const ring=(c,r,w,col)=>{c.beginPath();c.arc(0,0,r,0,7);c.lineWidth=w;c.strokeStyle=col;c.stroke()};
// 구슬 사탕: 꼭지에서 감겨 내려오는 줄무늬 왕사탕
const MBN=[5,6,5,6,6,7,6,7,7,8,8];
function marble(c,t,r){const ax=-.36,ay=-.3,az=Math.sqrt(1-ax*ax-ay*ay),ul=Math.hypot(az,ax),ux=az/ul,uz=-ax/ul,vx=ay*uz,vy=az*ux-ax*uz,vz=-ay*ux,n=MBN[t],B=hx(COL[t]),dk=t===10?[34,14,104]:mx3(B,[60,10,70],t===0?.34:.42),lt=mx3(B,[255,255,255],t===0?.9:.82),md=t===10?[122,88,255]:B,px=n/(6.283*r)*1.1;
 orb(c,r*.97,1,(x,y,z,d,Q)=>{const p=Math.min(1,Math.max(-1,x*ax+y*ay+z*az)),ph=Math.acos(p),sp=Math.max(.02,Math.sqrt(1-p*p)),th=Math.atan2(x*vx+y*vy+z*vz,x*ux+z*uz);
  let s=((th+ph*1.25)/6.28319*n%1+1)%1,w=Math.min(.5,px/sp/Math.max(.3,z));
  const a=ss(-w,w,s-.02)-ss(-w,w,s-.5)+ss(-w,w,s-1.02),b=ss(-w,w,s-.6)-ss(-w,w,s-.68),e=ss(-w,w,s-.8)-ss(-w,w,s-.86);
  let C=t===8?mx3([255,250,246],rbw((Math.floor((th+ph*1.25)/6.28319*n)+20)/n),Math.min(1,a+b*.6)):mx3(lt,md,a);if(t!==8){C=mx3(C,dk,b*.8);C=mx3(C,md,e*.7)}
  if(p>.93)C=mx3(C,t===8?[255,255,255]:lt,ss(.93,.985,p)*.75);
  const f=ss(.55,1,d),g=t===0?.16:.26;C=mx3(C,dk,f*(1-ss(.93,1,d))*g*2);C=mx3(C,lt,ss(.9,.99,d)*.3);Q[0]=C[0];Q[1]=C[1];Q[2]=C[2]});
 if(t===10)dots(c,t,r)}
// 젤리 행성: 투명한 젤리 공 안에 단계마다 다른 행성이 떠 있다(노을별부터 고리)
const PLQ=t=>t>=6&&t!==9?.62:.72;
const PLN=[
 [['#7f8ac0','#dfe6ff','#ffffff'],(x,y,z)=>fbm(x*2.4,y*2.4,z*2.4,3)*1.5-.25],
 [['#1a7fb4','#7fe7ff','#f2ffff'],(x,y,z)=>1-Math.pow(Math.abs(fbm(x*2.2+4,y*2.2,z*2.2,3)*2-1),.42)],
 [['#b06a00','#ffc928','#fff2ac'],(x,y,z)=>.5+.42*Math.sin(y*11+fbm(x*2,y*4,z*2,2)*5)],
 [['#0b8a55','#54eda0','#e6fff0'],(x,y,z)=>.5+.45*Math.sin(Math.atan2(y,x)*2+Math.hypot(x,y)*9+fbm(x*3,y*3,z*3,2)*3)],
 [['#e0669f','#ff9ecf','#fff4fa'],(x,y,z)=>ss(.4,.62,fbm(x*2.6+9,y*3.4,z*2.6,4))],
 [['#0c3fb4','#3f8cff','#a9dcff'],(x,y,z)=>.25+.5*fbm(x*3,y*3,z*3,2)],
 [['#a3300c','#ff7a45','#ffd9a6'],(x,y,z)=>{const dx=x-.24,dy=(y-.22)*1.7,k=Math.sqrt(dx*dx+dy*dy);return k<.24?.1+.5*Math.abs(Math.sin(k*30)):.5+.44*Math.sin(y*13+fbm(x*2.2,y*5,z*2.2,3)*6)}],
 [['#6a3fd0','#b48cff','#f3e8ff'],(x,y,z)=>.5+.45*Math.sin(y*8+fbm(x*2.6,y*3,z*2.6,3)*7)],
 [null,(x,y,z)=>y*.42+.5+fbm(x*2,y*3,z*2,2)*.16],
 [['#cfae5e','#fff1b8','#fffdf0'],(x,y,z)=>.35+fbm(x*2.6,y*2.6,z*2.6,4)*.7],
 [['#170a48','#5a35d8','#ffc4f4'],(x,y,z)=>{const a=Math.atan2(y,x),d=Math.hypot(x,y);return Math.max(0,.5+.5*Math.sin(a*2+d*10)-d*.35)*(.55+.6*fbm(x*4,y*4,z*4,3))+Math.max(0,.5-d*1.9)}]];
const CRT=[[-.3,-.2,.2],[.35,.1,.15],[-.05,.42,.13],[.12,-.45,.1],[-.5,.25,.09],[.48,-.35,.08],[.2,.55,.07],[-.15,.08,.07]];
function planet(c,t,r){const B=hx(t===8?'#ff8fd8':t===10?'#7a5cff':COL[t]),dk=mx3(B,[14,6,44],.72),lt=mx3(B,[255,255,255],.45),q=PLQ(t),rg=t>=6&&t!==9,G=PLN[t][0]&&PLN[t][0].map(hx),F=PLN[t][1],sd=seeded('jelly'+t);
 orb(c,r*.97,.6,(x,y,z,d,Q)=>{const f=Math.pow(1-z,1.7),h=Math.exp(-Math.max(0,d-q)*7);let C=mx3(dk,lt,Math.min(1,f*.95+h*.3));Q[0]=C[0];Q[1]=C[1];Q[2]=C[2];Q[3]=.8+.2*f});
 c.fillStyle='#fff';for(let i=0;i<9;i++){const a=sd()*7,d=q+.05+sd()*(.88-q);c.globalAlpha=.4+sd()*.6;c.beginPath();c.arc(Math.cos(a)*d*r,Math.sin(a)*d*r,r*(.01+sd()*.016),0,7);c.fill()}c.globalAlpha=1;
 const rgs=(a0,a1)=>{c.save();c.rotate(-.42);for(const [k,w,al] of [[.9,.05,.95],[.82,.075,.7],[.745,.03,.9]]){c.globalAlpha=al;c.strokeStyle=t===8?rgba('#ffe45c',1):`rgb(${lt.map(Math.round)})`;c.lineWidth=r*w;c.beginPath();c.ellipse(0,0,r*k,r*k*.27,0,a0,a1);c.stroke()}c.restore()};
 if(rg)rgs(Math.PI,Math.PI*2);
 orb(c,r*q,.62,(x,y,z,d,Q)=>{const v=F(x,y,z);let C;if(!G){C=rbw(v*.95)}else{const k=Math.max(0,Math.min(1,v));C=k<.5?mx3(G[0],G[1],k*2):mx3(G[1],G[2],k*2-1)}
  if(t===5){const l=ss(.5,.56,fbm(x*1.7+2.2,y*1.7+5,z*1.7,4));C=mx3(C,mx3([72,198,128],[236,222,150],ss(.56,.7,fbm(x*1.7+2.2,y*1.7+5,z*1.7,4))),l*.92);C=mx3(C,[255,255,255],ss(.55,.7,fbm(x*2.3+20,y*4+3,z*2.3,4))*.85)}
  if(t===9||t===0)for(const [a,b,k] of CRT){const m=Math.hypot(x-a,y-b)/(t?k:k*1.3);if(m<1.25){const e=ss(.75,.95,m)*(1-ss(1,1.25,m));C=mx3(C,G[0],(1-ss(.7,1,m))*.6);C=mx3(C,[255,255,255],e*(y<b?.15:.75))}}
  const s=.62+.38*z,e=ss(.86,1,d);Q[0]=C[0]*s+lt[0]*e*.35;Q[1]=C[1]*s+lt[1]*e*.35;Q[2]=C[2]*s+lt[2]*e*.35});
 if(rg)rgs(0,Math.PI);
 ring(c,r*.93,r*.07,rgba(t===8?'#ffd9f3':t===10?'#a88cff':COL[t],.5))}
// 보석 별: 별 모양 탁상면을 둘러 깎은 보석. 면마다 법선으로 밝기를 정함
const GMN=[4,5,6,5,8,6,7,6,8,7,8];
function gem(c,t,r){const n=GMN[t],P=Math.PI,st=P*2/n,B=hx(t===10?'#6a48ff':COL[t]),dk=mx3(B,[26,4,60],t===0||t===9?.4:.6),lt=mx3(B,[255,255,255],.72),q=seeded('gem'+t),L=[-.52,-.62,.59],R=r*.985,ti=.64,tn=n<6?.36:.44;
 const V=(k,d,z)=>{const a=-P/2+k*st;return [Math.cos(a)*d*R,Math.sin(a)*d*R,z*R]};
 const face=(p,hu,bo)=>{const [a,b,e]=p,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[e[0]-a[0],e[1]-a[1],e[2]-a[2]];let N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...N)||1;N=N.map(w=>w/l*(N[2]<0?-1:1));
  const b0=Math.max(0,N[0]*L[0]+N[1]*L[1]+N[2]*L[2]),m=Math.max(t===9||t===0?.24:.04,Math.min(1,b0*1.05-.12+(q()-.5)*(t===9||t===0?.26:.36)+(bo||0)));let bc=t===8?rbw(hu):B;const lo=t===8?mx3(bc,[40,6,70],.5):dk,hi=t===8?mx3(bc,[255,255,255],.72):lt,C=m<.5?mx3(lo,bc,m*2):mx3(bc,hi,m*2-1),D=mx3(C,m<.45?bc:hi,.42);
  const cx=(p[0][0]+p[1][0]+p[2][0])/3,cy=(p[0][1]+p[1][1]+p[2][1])/3,o=q()<.5?-1:1,g=c.createLinearGradient(cx-o*R*.22,cy-R*.2,cx+o*R*.22,cy+R*.2);g.addColorStop(0,`rgb(${C.map(Math.round)})`);g.addColorStop(1,`rgb(${D.map(Math.round)})`);
  c.beginPath();p.forEach((w,i)=>i?c.lineTo(w[0],w[1]):c.moveTo(w[0],w[1]));c.closePath();c.fillStyle=c.strokeStyle=g;c.lineWidth=Math.max(.8,r*.012);c.lineJoin='round';c.fill();c.stroke()};
 c.beginPath();for(let i=0;i<n*2;i++){const a=V(i/2+.25,1,0);i?c.lineTo(a[0],a[1]):c.moveTo(a[0],a[1])}c.closePath();c.fillStyle=`rgb(${dk.map(Math.round)})`;c.fill();c.shadowBlur=0;outline(c);
 for(let i=0;i<n;i++){const T=V(i,ti,.5),A=V(i-.25,1,0),Z=V(i+.25,1,0),I=V(i+.5,tn,.5),A2=V(i+.75,1,0),T2=V(i+1,ti,.5),h=i/n;
  face([T,A,Z],h,.1);face([T,Z,I],h+.03,0);face([I,Z,A2],h+.06,-.12);face([I,A2,T2],h+.09,0)}
 for(let i=0;i<n;i++){const O=[0,0,R*.62],T=V(i,ti,.5),I=V(i+.5,tn,.5),I0=V(i-.5,tn,.5);face([O,I0,T],i/n,.16);face([O,T,I],i/n+.04,-.02)}
 c.lineJoin='round';c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=Math.max(.7,r*.018);c.beginPath();for(let i=0;i<n*2;i++){const a=i%2?V(i/2,tn,0):V(i/2,ti,0);i?c.lineTo(a[0],a[1]):c.moveTo(a[0],a[1])}c.closePath();c.stroke();
 c.strokeStyle='rgba(255,255,255,.2)';c.beginPath();for(let i=0;i<n;i++){const T=V(i,ti,0),A=V(i-.25,1,0),Z=V(i+.25,1,0);c.moveTo(A[0],A[1]);c.lineTo(T[0],T[1]);c.lineTo(Z[0],Z[1])}c.stroke();if(t===10)dots(c,t,r*.9)}
// 은하수 별사탕(전설): 무지개 유리 테 안에 단계 색 나선 은하. 은하 그림은 한 번만 그려 두고 테만 돈다
let NEB={};
function nebula(t,r){const k=t+'|'+r;if(NEB[k])return NEB[k];const B=hx(t===8?'#ff7ad9':t===10?'#7a5cff':COL[t]),dk=t===9?mx3(B,[168,98,30],.27):mx3(B,[14,4,50],.3),lt=mx3(B,[255,255,255],.66),p=Math.ceil(r),o=document.createElement('canvas');o.width=o.height=p*2;const c=o.getContext('2d'),q=seeded('neb'+t);c.translate(p,p);
 orb(c,r,.6,(x,y,z,d,Q)=>{const a=Math.atan2(y*1.25,x),e=Math.hypot(x,y*1.25),w=fbm(x*2.6+t,y*2.6,1.3,4),arm=Math.pow(.5+.5*Math.sin(a*2+e*7.5+w*2.6),1.8)*Math.max(0,1-e*.72),co=Math.exp(-e*e*13),cl=t===8?rbw(a/6.283+e*.4):B;let C=mx3(t===8?mx3(cl,[30,6,70],.3):dk,cl,Math.min(1,arm*(.95+w*.9)+.3));C=mx3(C,lt,Math.min(1,arm*arm*w*1.25+co));Q[0]=C[0];Q[1]=C[1];Q[2]=C[2]});
 for(let i=0;i<26;i++){const a=q()*7,d=Math.sqrt(q())*r*.8;c.globalAlpha=.45+q()*.55;c.fillStyle=i%5?'#fff':'#ffe9a8';c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d,r*(.012+q()*q()*.034),0,7);c.fill()}
 for(let i=0;i<4;i++){const a=i*1.7+.5+q(),d=r*(.38+q()*.3);c.save();c.globalAlpha=.95;c.translate(Math.cos(a)*d,Math.sin(a)*d);twk(c,r*(.09+q()*.06),'#fff');c.restore()}c.globalAlpha=1;return NEB[k]=o}
function twk(c,s,col){c.fillStyle=col;c.beginPath();c.moveTo(0,-s);c.quadraticCurveTo(s*.1,-s*.1,s,0);c.quadraticCurveTo(s*.1,s*.1,0,s);c.quadraticCurveTo(-s*.1,s*.1,-s,0);c.quadraticCurveTo(-s*.1,-s*.1,0,-s);c.fill()}
const RIMC=['#ff3f74','#ff9a2e','#ffe03a','#35dd86','#2accf6','#5a7cff','#b259ff','#ff4bbf'];
function rim(c,t,r,k){const nb=5+Math.min(6,t);bumps(c,r,nb,.07);let g;try{g=c.createConicGradient(k,0,0);for(let i=0;i<=16;i++)g.addColorStop(i/16,RIMC[i%8])}catch(e){g='#ff8fd8'}c.fillStyle=g;c.fill();c.shadowBlur=0;outline(c);
 c.save();c.clip();const v=c.createRadialGradient(0,0,r*.7,0,0,r);v.addColorStop(0,'rgba(20,4,60,.4)');v.addColorStop(.42,'rgba(20,4,60,.12)');v.addColorStop(.6,'rgba(255,255,255,.22)');v.addColorStop(.74,'rgba(255,255,255,.04)');v.addColorStop(1,'rgba(40,4,80,.12)');c.fillStyle=v;c.fillRect(-r,-r,r*2,r*2);c.restore()}
function galaxy(c,t,r){const nb=5+Math.min(6,t);rim(c,t,r,0);bumps(c,r*.84,nb,.07);c.save();c.clip();const o=nebula(t,r*.84);c.drawImage(o,-o.width/2,-o.height/2);const h=c.createRadialGradient(0,0,r*.5,0,0,r*.84);h.addColorStop(0,'rgba(10,2,40,0)');h.addColorStop(1,'rgba(10,2,40,.2)');c.fillStyle=h;c.fillRect(-r,-r,r*2,r*2);c.restore();
 bumps(c,r*.84,nb,.07);c.lineWidth=Math.max(1,r*.022);c.strokeStyle='rgba(255,255,255,.75)';c.stroke()}
const SHAPE={marble,planet,gem,galaxy};
// 고정 빛(모양별): 왼쪽 위 창문 빛, 오른쪽 아래 그늘, 아래에서 올라오는 반사광
function glossOf(c,t,r,d){const P=Math.PI,R=r*.97,moon=al=>{const g=c.createRadialGradient(0,-R*.3,R*.98,0,-R*.3,R*1.27);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.45,`rgba(255,255,255,${al*.55})`);g.addColorStop(.85,`rgba(255,255,255,${al})`);g.addColorStop(1,`rgba(255,255,255,${al*.3})`);c.fillStyle=g;ball(c,R*.965);c.fill()};c.save();
 if(d!=='gem'){const g=c.createRadialGradient(-R*.34,-R*.42,R*.25,-R*.08,-R*.1,R*1.12);g.addColorStop(0,'rgba(255,255,255,.16)');g.addColorStop(.35,'rgba(255,255,255,0)');g.addColorStop(.62,'rgba(24,4,58,.05)');g.addColorStop(1,`rgba(24,4,58,${d==='planet'?.42:.5})`);c.fillStyle=g;if(d==='galaxy')bumps(c,r*.98,5+Math.min(6,t),.07);else ball(c,R);c.fill()}
 if(d==='planet'){const q=PLQ(t)*r,g=c.createLinearGradient(-q*.55,-q*.6,q*.8,q*.85);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(.42,'rgba(12,2,44,0)');g.addColorStop(1,'rgba(12,2,44,.72)');c.fillStyle=g;ball(c,q);c.fill()}
 if(d==='gem'){const g=c.createRadialGradient(-r*.42,-r*.5,0,-r*.42,-r*.5,r*1.5);g.addColorStop(0,'rgba(255,255,255,.42)');g.addColorStop(.3,'rgba(255,255,255,.06)');g.addColorStop(.6,'rgba(30,4,70,0)');g.addColorStop(1,'rgba(30,4,70,.38)');c.fillStyle=g;ball(c,r*.94);c.fill();c.translate(-r*.4,-r*.46);twk(c,r*.34,'rgba(255,255,255,.95)');c.restore();return}
 moon(d==='marble'?.5:.4);
 // 창문 모양 빛
 c.save();c.rotate(-.66);c.beginPath();const a=R*.5,b=R*.86,w=.36;c.arc(0,0,b,-P/2-w,-P/2+w);c.arc(0,0,a+R*.06,-P/2+w*.82,-P/2-w*.82,true);c.closePath();const h=c.createLinearGradient(0,-b,0,-a);h.addColorStop(0,'rgba(255,255,255,.96)');h.addColorStop(1,`rgba(255,255,255,${d==='marble'?.36:.1})`);c.fillStyle=h;c.lineJoin='round';c.fill();c.restore();
 c.fillStyle='rgba(255,255,255,.92)';c.beginPath();c.ellipse(R*.1,-R*.79,R*.085,R*.05,.12,0,7);c.fill();c.beginPath();c.arc(R*.5,R*.62,R*.045,0,7);c.globalAlpha=.6;c.fill();c.restore()}
const ball=(c,r)=>{c.beginPath();c.arc(0,0,r,0,7)};
function drawPiece(c,t,r,d,k){
 const gc=t===10?'#9d7bff':t===8?'#ff9ad5':COL[t];
 c.save();const gg=c.createRadialGradient(0,0,r*.75,0,0,r*1.42);gg.addColorStop(0,rgba(gc,.18));gg.addColorStop(1,rgba(gc,0));c.fillStyle=gg;c.fillRect(-r*1.45,-r*1.45,r*2.9,r*2.9);
 c.shadowColor=gc;c.shadowBlur=r*.12;
 if(SHAPE[d]){if(d==='marble'||d==='planet'||OWN[d]&&OWN[d].ball){ball(c,r*.97);c.fillStyle='#1a0a34';c.fill();c.shadowBlur=0;outline(c)}SHAPE[d](c,t,r,k)}
 else{ // 기본 네온 별사탕
  bumps(c,r,5+Math.min(6,t),.07);c.fillStyle=fillFor(c,t,r,k);c.fill();c.shadowBlur=0;outline(c);
  c.save();c.clip();pat(c,t,r);dots(c,t,r);c.restore();
  c.fillStyle='#ffffff22';star5(c,r*.5);c.fill();c.strokeStyle='#ffffff55';c.lineWidth=Math.max(1,r*.04);c.stroke()}
 c.restore()}
// 고정 빛: 왼쪽 위 하이라이트 + 아래 가장자리 반사광 초승달
function drawGloss(c,t,r,d){const W=OWN[d];if(W)return W.gloss?W.gloss(c,t,r):glossOf(c,t,r,'marble');if(SHAPE[d])return glossOf(c,t,r,d);const P=Math.PI;c.save();
 c.fillStyle=rgba(t===10?'#c9b8ff':t===8?'#ffffff':'#ffffff',.42);c.beginPath();c.arc(0,0,r*.9,P*.18,P*.82);c.arc(0,-r*.16,r*.86,P*.78,P*.22,true);c.closePath();c.fill();
 c.fillStyle='#ffffffc0';c.beginPath();c.ellipse(-r*.36,-r*.42,r*.22,r*.12,-.6,0,7);c.fill();
 c.fillStyle='#ffffffe0';c.beginPath();c.arc(-r*.12,-r*.58,r*.055,0,7);c.fill();c.restore()}
const LEGF=6,LEGC=['#ff5d8f','#ffb347','#ffe66d','#5dffa0','#5dc8ff','#b18cff'];let rims=null,ORB=null,OWD=null;
const mk=(p,f)=>{const o=document.createElement('canvas');o.width=o.height=p*2;const c=o.getContext('2d');c.translate(p,p);f(c);return o};
function sprites(){const d=design(),key=d+'|'+S+'|'+dpr;if(key===sprKey)return;sprKey=key;OWD=OWN[d]||null;spr={};gls={};rims=d==='galaxy'?{}:null;
 for(const p of PC){p.k='';p.b=null;p.o.width=0;if(p.B)p.B.width=0}PC=[];MINI={}; // 비운 그림은 이름표(k)도 지운다: 남겨 두면 같은 모양을 다시 만들 때 별이 빈 그림을 그대로 쓴다
 for(let t=0;t<11;t++){const r=RAD[t]*S*dpr;spr[t]=mk(Math.ceil(r*1.45),c=>drawPiece(c,t,r,d));gls[t]=mk(Math.ceil(r*1.02),c=>drawGloss(c,t,r,d));
  if(rims){rims[t]=[];for(let f=0;f<LEGF;f++)rims[t].push(mk(Math.ceil(r*1.02),c=>{rim(c,t,r,f*Math.PI/LEGF);c.globalCompositeOperation='destination-out';bumps(c,r*.85,5+Math.min(6,t),.07);c.fill()}))}}
 if(rims)ORB=mk(Math.ceil(2.6*S*dpr),c=>{const q=2.6*S*dpr,g=c.createRadialGradient(0,0,0,0,0,q);g.addColorStop(0,'rgba(255,244,190,.95)');g.addColorStop(.25,'rgba(255,214,120,.45)');g.addColorStop(1,'rgba(255,190,240,0)');c.fillStyle=g;c.fillRect(-q,-q,q*2,q*2);twk(c,q*.86,'#fff')});NEB={}}
// 무지개 테: 이웃한 두 장을 섞어 끊김 없이 돌림(몸통과 같은 자리·각도에서 부름)
function rimOn(c,t,s){if(!rims)return;const q=tm*2.4+t,i=Math.floor(q)%LEGF,w=rims[t][0].width*s,al=c.globalAlpha;c.drawImage(rims[t][i],-w/2,-w/2,w,w);if(LOWQ||RAD[t]<9)return;c.globalAlpha=al*(q%1);c.drawImage(rims[t][(i+1)%LEGF],-w/2,-w/2,w,w);c.globalAlpha=al}
// 별마다 합친 한 장(2026-12-28): 몸·무지개 테·윤기를 한 장에 모아 두고 그대로 옮겨 찍음. 별마다 네 장씩 매번 돌려 그리니 병이 가득 찬 은하수가 휴대폰에서 초당 32장까지 떨어졌음.
// 다시 그리는 때: 별이 0.75px 넘게 굴렀을 때(한꺼번에 많이 구르면 몇 개는 다음 장에), 무지개 테는 세 장에 한 번씩 돌아가며
let PC=[],MINI={},fno=0,bud=0;
function pcOf(b){const t=b.t,im=spr[t],w=im.width,h=w/2;let p=b.pc,add=0;
 if(!p||p.k!==sprKey||p.t!==t||p.b!==b){p=PC.find(q=>q.t===t&&q.n<fno-1);if(!p){const o=document.createElement('canvas');o.width=o.height=w;p={t,k:sprKey,o,c:o.getContext('2d'),s:PC.length};if(rims){p.B=document.createElement('canvas');p.B.width=p.B.height=w;p.g=p.B.getContext('2d')}PC.push(p)}p.b=b;b.pc=p;add=1}
 p.n=fno;const turn=add||Math.abs(b.a-p.a)*RAD[t]*S*dpr>(bud>0?.75:4);if(!turn&&!(rims&&(fno+p.s)%3===0))return p.o;
 const c=p.c,base=g=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,w);g.translate(h,h);g.rotate(b.a);g.drawImage(im,-h,-h)};
 if(turn){bud-=RAD[t]*RAD[t];p.a=b.a}
 if(rims){if(turn)base(p.g);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,w);c.drawImage(p.B,0,0);c.translate(h,h);c.rotate(p.a);rimOn(c,t,1)}else base(c);
 const l=gls[t];c.setTransform(1,0,0,1,0,0);c.drawImage(l,h-l.width/2,h-l.width/2);return p.o}
// 줄지어 놓는 작은 별(사다리·다음): 크기에 맞춘 그림을 한 번만 만들어 둠
function mini(t,x,y,s){const k=t+'|'+s.toFixed(3),q=tm*2.4+t,i=rims?Math.floor(q)%LEGF:0,c=cx,m=MINI[k]||(MINI[k]=(rims?[0,1,2,3,4,5]:[0]).map(f=>mk(Math.ceil(spr[t].width*s/2)+1,g=>{g.imageSmoothingQuality='high';for(const o of [spr[t],rims&&rims[t][f],gls[t]])if(o){const w=o.width*s;g.drawImage(o,-w/2,-w/2,w,w)}})));
 const h=m[0].width/2,X=Math.round(wx(x))-h,Y=Math.round(wy(y))-h;c.drawImage(m[i],X,Y);if(!rims||LOWQ)return;const al=c.globalAlpha;c.globalAlpha=al*(q%1);c.drawImage(m[(i+1)%LEGF],X,Y);c.globalAlpha=al}
// ── 병 속 풍경 다섯(2026-12-28 새로 그림): 병 안에 작은 세상 하나. 한 번 그려 두고 화면 크기에 맞춰 늘여 씀. 단위는 병 좌표 그대로
const sg=(c,x0,y0,x1,y1,...s)=>{const g=c.createLinearGradient(x0,y0,x1,y1);for(const [t,v] of s)g.addColorStop(t,v);return g};
const blob=(c,x,y,r,k,a,ky)=>{c.save();c.translate(x,y);c.scale(1,ky||1);const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgba(${k},${a})`);g.addColorStop(.45,`rgba(${k},${a*.5})`);g.addColorStop(1,`rgba(${k},0)`);c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()};
const poly=(c,p,f)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();if(f){c.fillStyle=f;c.fill()}};
const dot=(c,x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()},oval=(c,x,y,a,b,t,f)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,a,b,t||0,0,7);c.fill()};
const at=(c,x,y,s,a,f)=>{c.save();c.translate(x,y);if(a)c.rotate(a);c.scale(s,s);f(c);c.restore()};
// 한 몸 구름·덤불: 겉모양을 합쳐 칠한 뒤 안쪽에만 빛과 그늘
function puffs(P,k,lit,sh,al){const o=document.createElement('canvas');let a=1e9,b=1e9,d=-1e9,e=-1e9;for(const [x,y,r] of P){a=Math.min(a,x-r);b=Math.min(b,y-r);d=Math.max(d,x+r);e=Math.max(e,y+r)}const Z=7;o.width=Math.ceil((d-a)*Z)+2;o.height=Math.ceil((e-b)*Z)+2;const g=o.getContext('2d');g.scale(Z,Z);g.translate(-a,-b);g.fillStyle=typeof k==='function'?k(g,b,e):k;g.beginPath();for(const [x,y,r] of P){g.moveTo(x+r,y);g.arc(x,y,r,0,7)}g.fill();g.globalCompositeOperation='source-atop';for(const [x,y,r] of P.slice().sort((p,q)=>p[1]-q[1])){blob(g,x+r*.15,y+r*.6,r*1.1,sh,al||.4);blob(g,x-r*.2,y-r*.5,r*1.05,lit,.6)}return {o,a,b,w:o.width/Z,h:o.height/Z}}
const lay=(c,p,x,y,s,al)=>{c.save();c.globalAlpha=al===undefined?1:al;c.drawImage(p.o,x+p.a*(s||1),y+p.b*(s||1),p.w*(s||1),p.h*(s||1));c.restore()};
// 딸기: 심지에서 끝까지 볼록한 몸, 씨는 줄 맞춰
function berryF(c,x,y,s,a,cut){at(c,x,y,s,a,()=>{const body=k=>{c.beginPath();c.moveTo(0,-.6*k);c.bezierCurveTo(.5*k,-.95*k,1.06*k,-.6*k,.92*k,.02*k);c.bezierCurveTo(.8*k,.56*k,.34*k,1.02*k,0,1.06*k);c.bezierCurveTo(-.34*k,1.02*k,-.8*k,.56*k,-.92*k,.02*k);c.bezierCurveTo(-1.06*k,-.6*k,-.5*k,-.95*k,0,-.6*k);c.closePath()};
 body(1);const g=c.createRadialGradient(-.34,-.36,.05,0,.05,1.25);[[0,'#ff9a9c'],[.3,'#fb4560'],[.68,'#d3173f'],[1,'#7c0a2f']].forEach(q=>g.addColorStop(...q));c.fillStyle=g;c.fill();c.lineWidth=.06;c.strokeStyle='rgba(80,4,36,.8)';c.stroke();c.save();body(1);c.clip();
 if(cut){body(.84);const h=c.createRadialGradient(0,.05,.05,0,.05,.95);[[0,'#fff3ec'],[.35,'#ffd8d0'],[.62,'#ff9a9a'],[1,'#ef3b55']].forEach(q=>h.addColorStop(...q));c.fillStyle=h;c.fill();c.strokeStyle='rgba(255,244,240,.75)';c.lineWidth=.035;for(let i=0;i<22;i++){const t=i/22*6.283;c.beginPath();c.moveTo(Math.cos(t)*.2,.05+Math.sin(t)*.28);c.lineTo(Math.cos(t)*.66,.05+Math.sin(t)*.78);c.stroke()}oval(c,0,.02,.11,.3,0,'rgba(255,255,255,.85)')}
 else for(let j=0;j<6;j++){const Y=-.44+j*.27,w=.86*Math.sqrt(Math.max(0,1-Math.pow((Y+.1)/1.16,2))),n=Math.max(1,Math.round(w*4.6));for(let i=0;i<n;i++){const X=(n>1?(i+(j%2?.5:.05))/n*2-1:0)*w*.96+(n>1?.07:0);oval(c,X,Y,.055,.085,X*.4,'rgba(96,4,34,.55)');oval(c,X-.008,Y-.014,.036,.062,X*.4,'#ffdf86')}}
 oval(c,-.42,-.3,.26,.15,-.7,'rgba(255,255,255,.5)');oval(c,-.6,.0,.05,.14,.2,'rgba(255,255,255,.35)');c.restore();
 for(let i=0;i<7;i++){const t=-Math.PI/2+(i-3)*.62;at(c,0,-.68,1,t+Math.PI/2,()=>{c.beginPath();c.moveTo(0,.06);c.quadraticCurveTo(.2,-.16,.02,-.56);c.quadraticCurveTo(-.2,-.16,0,.06);c.fillStyle=sg(c,0,-.5,0,.05,[0,'#a9ec6a'],[1,'#2d8a3a']);c.fill();c.lineWidth=.035;c.strokeStyle='#14532a';c.stroke()})}
 c.strokeStyle='#4da047';c.lineWidth=.1;c.lineCap='round';c.beginPath();c.moveTo(0,-.7);c.quadraticCurveTo(.05,-1,.2,-1.12);c.stroke()})}
function flower(c,x,y,s,a,k){at(c,x,y,s,a,()=>{for(let i=0;i<5;i++)at(c,0,0,1,i*1.2566,()=>{c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-.62,-.3,-.5,-1.06,0,-.94);c.bezierCurveTo(.5,-1.06,.62,-.3,0,0);c.fillStyle=sg(c,0,-1,0,0,[0,k||'#ffffff'],[1,'#ffc4da']);c.fill();c.lineWidth=.04;c.strokeStyle='rgba(150,40,90,.35)';c.stroke()});dot(c,0,0,.25,'#ffcf4a');for(let i=0;i<8;i++)dot(c,Math.cos(i*.785)*.25,Math.sin(i*.785)*.25,.055,'#e08a1c')})}
// 왕관처럼 튀는 우유
function crown(c,x,y,rx,ry,n,h,sd){const q=seeded(sd),A=[];for(let i=0;i<n;i++)A.push(.55+.6*q());const H=a=>{const u=((a/6.28319*n)%n+n)%n,i=Math.floor(u);return h*(.42+Math.pow(Math.sin((u-i)*Math.PI),1.7)*A[i]*.72)},P=a=>{const k=H(a);return [x+Math.cos(a)*(rx+k*.55),y+Math.sin(a)*(ry+k*.16)-k]};
 const wall=(a0,a1,f)=>{c.beginPath();for(let i=0;i<=90;i++){const p=P(a0+(a1-a0)*i/90);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}for(let i=30;i>=0;i--){const a=a0+(a1-a0)*i/30;c.lineTo(x+Math.cos(a)*rx*1.05,y+Math.sin(a)*ry*1.2)}c.closePath();c.fillStyle=f;c.fill();c.lineWidth=.5;c.strokeStyle='rgba(255,240,247,.75)';c.beginPath();for(let i=0;i<=90;i++){const p=P(a0+(a1-a0)*i/90);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.stroke()};
 for(let i=0;i<4;i++){c.strokeStyle=`rgba(255,235,244,${.42-i*.09})`;c.lineWidth=.7;c.beginPath();c.ellipse(x,y+ry*.4,rx*(1.35+i*.32),ry*(1.5+i*.36),0,0,7);c.stroke()}
 wall(Math.PI,Math.PI*2,sg(c,0,y-h,0,y+ry,[0,'#ffd0e3'],[1,'#d9709f']));oval(c,x,y,rx*1.02,ry*1.1,0,sg(c,0,y-ry,0,y+ry,[0,'#c65a8c'],[1,'#f3a3c4']));wall(0,Math.PI,sg(c,0,y-h,0,y+ry*1.6,[0,'#fff4f8'],[.5,'#ffc6dc'],[1,'#ee92b8']));
 for(let i=0;i<n;i++){const a=(i+.5)/n*6.28319,p=P(a),r=1.3+.7*q();drop3(c,p[0],p[1]+.2,r);const u=1+q()*2.4;drop3(c,p[0]+Math.cos(a)*(1.4+u),p[1]-2.6-u*2.2,.6+.8*q())}}
const drop3=(c,x,y,r)=>{const g=c.createRadialGradient(x-r*.3,y-r*.35,r*.1,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.55,'#ffd2e4');g.addColorStop(1,'#df7da8');dot(c,x,y,r,g)};
function berryJar(c){const q=seeded('berryjar');c.fillStyle=sg(c,0,-4,0,138,[0,'#4a0f36'],[.3,'#8a2a5e'],[.62,'#c24f86'],[1,'#d9689a']);c.fillRect(-2,-5,104,144);
 for(let i=0;i<20;i++){const x=q()*100,y=q()*96,r=3+q()*8;oval(c,x,y,r,r,0,`rgba(255,196,220,${.05+q()*.06})`);c.lineWidth=.35;c.strokeStyle='rgba(255,214,230,.14)';c.stroke()}
 blob(c,58,58,62,'255,170,205',.42);
 // 쏟아지는 우유 줄기
 const st=(o,w,f)=>{c.beginPath();for(let i=0;i<=40;i++){const y=-5+i*2.3,k=(3.4+w+Math.sin(y*.12)*1.1-y*.012)*(1-.24*Math.sin(y*.06));c.lineTo(60+o+Math.sin(y*.05)*2.4-k,y)}for(let i=40;i>=0;i--){const y=-5+i*2.3,k=(3.4+w+Math.sin(y*.12+1)*1.1-y*.012)*(1-.24*Math.sin(y*.06));c.lineTo(60+o+Math.sin(y*.05)*2.4+k,y)}c.closePath();c.fillStyle=f;c.fill()};
 st(0,0,sg(c,54,0,67,0,[0,'#e88fb6'],[.3,'#ffe9f2'],[.62,'#ffcfe2'],[1,'#d56a9c']));st(-1.1,-2.7,'rgba(255,255,255,.65)');c.fillStyle=sg(c,0,-5,0,20,[0,'rgba(80,20,60,1)'],[.3,'rgba(84,22,62,.9)'],[1,'rgba(104,30,74,0)']);c.fillRect(48,-5,26,25);
 // 우유 바다
 const wv=(y,a,l,p,f)=>{c.beginPath();c.moveTo(-3,140);for(let x=-3;x<=104;x+=1.5)c.lineTo(x,y+Math.sin(x/l+p)*a+Math.sin(x/l*2.3+p*2)*a*.35);c.lineTo(104,140);c.closePath();c.fillStyle=f;c.fill()},cr=(y,a,l,p,al)=>{c.beginPath();for(let x=-3;x<=104;x+=1.5)c.lineTo(x,y+Math.sin(x/l+p)*a+Math.sin(x/l*2.3+p*2)*a*.35);c.lineWidth=.8;c.strokeStyle=`rgba(255,246,250,${al})`;c.stroke()};
 wv(82,2.2,9,1,sg(c,0,80,0,100,[0,'#f0a0c2'],[1,'#c85a8e']));cr(82,2.2,9,1,.6);wv(90,2.4,11,3.2,sg(c,0,88,0,112,[0,'#ffc3da'],[1,'#d97ba6']));cr(90,2.4,11,3.2,.8);
 crown(c,60,97,17,4.6,11,15,'crown');berryF(c,17,102,9,-.5);
 wv(108,2.6,13,5,sg(c,0,106,0,136,[0,'#ffd3e4'],[.4,'#eb9cbf'],[1,'#b94c82']));cr(108,2.6,13,5,.9);
 for(let i=0;i<26;i++){const x=q()*100,y=112+q()*24,r=.5+q()*1.3;c.lineWidth=.3;c.strokeStyle='rgba(255,250,252,.65)';c.beginPath();c.arc(x,y,r,0,7);c.stroke();dot(c,x-r*.3,y-r*.35,r*.24,'rgba(255,255,255,.8)')}
 for(let i=0;i<2;i++){c.strokeStyle=`rgba(255,248,251,${.7-i*.3})`;c.lineWidth=.5;c.beginPath();c.ellipse(17,109.6,11+i*4,2+i*.8,0,Math.PI*.05,Math.PI*.95);c.stroke()}
 // 던져진 딸기와 꽃
 berryF(c,24,30,12.5,-.42);berryF(c,82,20,9.2,.5);berryF(c,30,66,8.6,.62,1);berryF(c,86,62,10.4,-.2,1);
 flower(c,8,9,4.6,.3);flower(c,43,12,3.6,1);flower(c,92,41,4.2,.2);flower(c,10,52,3.2,.8);c.fillStyle='rgba(138,42,94,.2)';c.fillRect(-2,-5,104,86);
 for(const [x,y,r] of [[38,44,2],[44,54,1.2],[12,78,1.6],[72,40,1.8],[75,50,1],[48,28,1.3],[70,8,1.2],[94,80,1.7],[20,49,1],[36,20,1],[52,70,1.6]])drop3(c,x,y,r)}
// 바닷속: 햇살·먼 산호 언덕·거북이·물고기 떼·산호 정원
function coral(c,x,y,h,a,w,k,q,d){const x1=x+Math.sin(a)*h,y1=y-Math.cos(a)*h;c.lineCap='round';c.strokeStyle=k[0];c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.sin(a*.4)*h*.5,y-Math.cos(a*.4)*h*.55,x1,y1);c.stroke();c.strokeStyle=k[1];c.lineWidth=w*.34;c.beginPath();c.moveTo(x-w*.2,y);c.quadraticCurveTo(x+Math.sin(a*.4)*h*.5-w*.2,y-Math.cos(a*.4)*h*.55,x1-w*.2,y1);c.stroke();if(d>0){const n=d>2?3:2;for(let i=0;i<n;i++)coral(c,x1,y1,h*(.62+.2*q()),a+(i-(n-1)/2)*.75+(q()-.5)*.3,w*.74,k,q,d-1)}else dot(c,x1,y1,w*.62,k[2])}
function kelp(c,x,y,h,sw,k,q){c.lineCap='round';const X=t=>x+Math.sin(t*4+sw)*3.4*t;for(let i=0;i<Math.floor(h/5);i++){const t=(i+1)/(h/5),s=i%2?1:-1,l=(12-5*t)*(.85+.3*q());at(c,X(t),y-h*t,l,s*(.62+.4*q())+Math.sin(t*5+sw)*.2,()=>{c.beginPath();c.moveTo(0,.06);c.bezierCurveTo(.2,-.1,.02,-.34,.17,-.52);c.bezierCurveTo(.24,-.74,.04,-.86,0,-1.1);c.bezierCurveTo(-.06,-.84,-.17,-.74,-.1,-.5);c.bezierCurveTo(-.04,-.3,-.16,-.16,0,.06);c.fillStyle=k[i%2];c.fill();c.strokeStyle=k[2];c.lineWidth=.05;c.beginPath();c.moveTo(0,.05);c.quadraticCurveTo(.1,-.5,0,-1);c.stroke()})}c.strokeStyle=k[2];c.lineWidth=.9;c.beginPath();for(let i=0;i<=20;i++)c.lineTo(X(i/20),y-h*i/20);c.stroke()}
function fish(c,x,y,s,a,k){at(c,x,y,s,a,()=>{c.beginPath();c.moveTo(-.7,0);c.lineTo(-1.35,-.52);c.quadraticCurveTo(-1.12,0,-1.35,.52);c.closePath();c.fillStyle=k[1];c.fill();c.beginPath();c.moveTo(-.1,-.42);c.quadraticCurveTo(-.4,-.86,-.62,-.5);c.lineTo(-.4,-.2);c.fill();c.beginPath();c.moveTo(1,0);c.quadraticCurveTo(.3,-.72,-.8,-.06);c.quadraticCurveTo(.3,.72,1,0);c.fillStyle=sg(c,0,-.5,0,.5,[0,k[0]],[.55,k[1]],[1,k[2]]);c.fill();c.fillStyle='rgba(255,255,255,.75)';c.beginPath();c.ellipse(.2,0,.1,.4,.1,0,7);c.fill();dot(c,.64,-.08,.11,'#fff');dot(c,.67,-.08,.065,'#10203a')})}
function turtle(c,x,y,s,a){at(c,x,y,s,a,()=>{const skin=sg(c,0,-1,0,1.2,[0,'#bdf0b4'],[.5,'#5fb38a'],[1,'#23675f']),fin=(p,l)=>{c.beginPath();c.moveTo(...p[0]);c.bezierCurveTo(...p[1],...p[2],...p[3]);c.bezierCurveTo(...p[4],...p[5],...p[6]);c.closePath();c.fillStyle=skin;c.fill();c.lineWidth=.045;c.strokeStyle='rgba(12,52,66,.75)';c.stroke();c.save();c.clip();for(const [X,Y,r] of l)oval(c,X,Y,r,r*.72,.6,'rgba(20,84,78,.5)');c.restore()};
 fin([[.5,-.34],[.62,-.9],[.3,-1.35],[-.05,-1.5],[.06,-1.1],[.02,-.7],[.08,-.4]],[[.34,-.7,.1],[.24,-1,.1],[.1,-1.25,.08]]);fin([[-.72,-.2],[-1,-.5],[-1.3,-.56],[-1.45,-.44],[-1.3,-.2],[-1.05,-.02],[-.75,.06]],[[-1.05,-.3,.08]]);
 oval(c,1.2,-.1,.32,.24,-.12,skin);c.lineWidth=.045;c.strokeStyle='rgba(12,52,66,.75)';c.stroke();c.fillStyle=skin;c.fillRect(.78,-.22,.3,.28);for(const [X,Y] of [[1.12,-.22],[1.26,-.24],[1.02,-.16]])oval(c,X,Y,.06,.045,0,'rgba(20,84,78,.55)');dot(c,1.3,-.12,.06,'#0b2030');dot(c,1.32,-.14,.02,'#fff');c.strokeStyle='rgba(12,52,66,.7)';c.lineWidth=.03;c.beginPath();c.arc(1.34,-.06,.12,.5,1.5);c.stroke();
 c.beginPath();c.moveTo(1,.06);c.bezierCurveTo(.8,.5,-.5,.62,-1,.12);c.bezierCurveTo(-.4,.3,.5,.3,1,.06);c.fillStyle='#e9dfa6';c.fill();c.stroke();
 c.beginPath();c.moveTo(1.02,.06);c.bezierCurveTo(.9,-.74,-.6,-.98,-1.04,.1);c.bezierCurveTo(-.5,.36,.5,.34,1.02,.06);c.closePath();const g=c.createRadialGradient(-.1,-.6,.05,0,-.1,1.15);[[0,'#ffd98a'],[.35,'#cf8a3c'],[.8,'#7a4420'],[1,'#4a2614']].forEach(v=>g.addColorStop(...v));c.fillStyle=g;c.fill();c.lineWidth=.05;c.strokeStyle='#2f1a12';c.stroke();c.save();c.clip();c.strokeStyle='rgba(60,28,12,.75)';c.lineWidth=.045;for(const p of [[[-.3,-.52],[.18,-.55],[.36,-.24],[.06,0],[-.4,-.02],[-.56,-.28]],[[.18,-.55],[.6,-.5],[.84,-.14],[.62,.08],[.36,-.24]],[[-.3,-.52],[-.7,-.5],[-.94,-.1],[-.56,-.28]]]){poly(c,p);c.stroke();c.fillStyle='rgba(255,220,140,.16)';c.fill()}c.beginPath();c.moveTo(.06,0);c.lineTo(.1,.3);c.moveTo(-.4,-.02);c.lineTo(-.46,.26);c.moveTo(.62,.08);c.lineTo(.62,.3);c.moveTo(-.56,-.28);c.lineTo(-.86,.06);c.stroke();c.restore();
 fin([[.62,.1],[.72,.6],[.4,1.22],[-.12,1.5],[-.02,1.1],[0,.6],[.16,.2]],[[.46,.5,.11],[.34,.8,.11],[.14,1.15,.09]]);fin([[-.66,.14],[-.86,.42],[-1.1,.62],[-1.3,.62],[-1.22,.4],[-1.02,.16],[-.86,.08]],[[-1,.36,.07]])})}
function seaJar(c){const q=seeded('seajar');c.fillStyle=sg(c,0,-4,0,138,[0,'#45c9d6'],[.22,'#1f9cc4'],[.55,'#0f659f'],[1,'#0a3a72']);c.fillRect(-2,-5,104,144);
 // 물결 그물 빛
 c.save();c.lineCap='round';for(let i=0;i<46;i++){const y=-3+Math.pow(q(),1.8)*30,x=q()*104-2,l=4+q()*9;c.strokeStyle=`rgba(230,255,255,${(.34-y*.009)*(.5+q()*.6)})`;c.lineWidth=.35+q()*.5;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l*.5,y+1.6*(q()-.3),x+l,y+.6*(q()-.5));c.stroke()}c.restore();
 // 햇살
 c.save();c.globalCompositeOperation='lighter';for(const [x,w,a,l] of [[14,9,.2,96],[31,5,.14,80],[44,12,.2,112],[66,6,.15,88],[80,11,.17,100]]){const g=sg(c,0,-6,0,l,[0,`rgba(170,250,255,${a})`],[.6,`rgba(120,220,240,${a*.4})`],[1,'rgba(90,190,230,0)']);for(let k=0;k<3;k++){const o=w*(.5-.14*k);c.fillStyle=g;c.globalAlpha=.42;c.beginPath();c.moveTo(x-o,-6);c.lineTo(x+o,-6);c.lineTo(x+o*1.9-l*.24,l);c.lineTo(x-o*1.9-l*.24,l);c.fill()}}c.restore();
 // 먼 산호 언덕 두 겹
 const hill=(y,k,sd,n)=>{const r=seeded(sd),P=[];for(let i=0;i<n;i++)P.push([i/(n-1)*108-4,y+6-r()*13,6+r()*7]);c.fillStyle=k;c.beginPath();for(const [X,Y,R1] of P){c.moveTo(X+R1,Y);c.arc(X,Y,R1,0,7)}c.fill();c.fillRect(-4,y+4,112,60);c.strokeStyle=k;c.lineCap='round';const f=(x,Y,l,a,d)=>{if(d<0)return;const x1=x+Math.sin(a)*l,y1=Y-Math.cos(a)*l;c.lineWidth=.5+d*.42;c.beginPath();c.moveTo(x,Y);c.lineTo(x1,y1);c.stroke();f(x1,y1,l*.78,a-.3-r()*.25,d-1);f(x1,y1,l*.78,a+.3+r()*.25,d-1)};c.save();for(let i=0;i<n*.8;i++){const X=(i+r())/(n*.8)*104-2;if(r()<.6)f(X,y+2,3+r()*2.2,(r()-.5)*.4,3);else for(let j=0;j<3;j++){const h=7+r()*9,x=X+j*2.6;c.lineWidth=2;c.beginPath();c.moveTo(x,y+4);c.lineTo(x+(r()-.5)*1.4,y-h);c.stroke()}}c.restore()};
 hill(92,'rgba(38,142,182,.55)','sh1',10);blob(c,50,96,60,'90,200,220',.2,.4);hill(104,'rgba(16,98,150,.85)','sh2',9);
 for(let i=0;i<11;i++){const a=i*.9,x=22+Math.cos(a)*9+i*.8,y=52+Math.sin(a*1.3)*6;fish(c,x,y,1.9+q()*.7,-.12+q()*.1,['#fff2a8','#ffc23d','#e07a1e'])}
 for(let i=0;i<7;i++)fish(c,72+i*3.4+q()*2,72+Math.sin(i*1.7)*3.4,1.3+q()*.4,Math.PI+.1,['#cfeaff','#6fb8f0','#2b6cb8']);
 turtle(c,62,31,12.5,-.2);
 // 모래 바닥
 c.beginPath();c.moveTo(-3,140);for(let x=-3;x<=104;x+=2)c.lineTo(x,121+Math.sin(x*.09+1)*2.4+Math.sin(x*.23)*.7);c.lineTo(104,140);c.closePath();c.fillStyle=sg(c,0,118,0,138,[0,'#e6d6a0'],[.4,'#b59f80'],[1,'#5a5f84']);c.fill();for(let i=0;i<16;i++){const y=124+q()*13,x=q()*96;c.strokeStyle='rgba(255,246,206,.3)';c.lineWidth=.5;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+5,y-1.3,x+11,y+.2);c.stroke()}
 // 산호 정원
 const K1=['#1d7a5c','#2ea46e','#0f4f4c'],K2=['#23907a','#5cc88c','#14605a'];kelp(c,4.5,128,96,0,K1,q);kelp(c,10,130,70,1.6,K2,q);kelp(c,96,128,86,2.4,K1,q);kelp(c,91,130,58,.6,K2,q);
 // 부채 산호
 at(c,80,124,1,.08,()=>{const f=(x,y,l,a,d)=>{if(d<0)return;const x1=x+Math.sin(a)*l,y1=y-Math.cos(a)*l;c.strokeStyle=d>3?'#8a2a8e':'#d45ac0';c.lineWidth=.32+d*.26;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke();f(x1,y1,l*.8,a-.36-q()*.12,d-1);f(x1,y1,l*.8,a+.36+q()*.12,d-1)};f(0,0,7,0,5)});
 coral(c,24,126,9,-.06,3.6,['#d43a62','#ff9aa8','#ffd3d0'],q,3);coral(c,68,129,5.6,.1,2.5,['#e0702a','#ffc07a','#fff0c4'],q,3);
 // 관 해면
 for(const [x,y,h,w,k] of [[38,130,17,3.1,0],[43.6,131,12,2.8,0],[33.4,131.4,10,2.6,0],[54,131,9,2.4,1],[58.4,132,13,2.7,1]]){const k0=k?['#ffd25e','#d98a1c','#7a3f10']:['#c79bff','#8a4ae0','#3d1c86'];c.fillStyle=sg(c,x-w,0,x+w,0,[0,k0[1]],[.35,k0[0]],[1,k0[2]]);c.beginPath();c.moveTo(x-w*.8,y);c.quadraticCurveTo(x-w*1.1,y-h*.5,x-w,y-h);c.lineTo(x+w,y-h);c.quadraticCurveTo(x+w*1.1,y-h*.5,x+w*.8,y);c.closePath();c.fill();oval(c,x,y-h,w,w*.42,0,k0[0]);oval(c,x,y-h+.15,w*.68,w*.25,0,k0[2])}
 // 뇌산호·말미잘·불가사리
 at(c,48,134,1,0,()=>{c.beginPath();c.arc(0,0,6.4,Math.PI,0);c.closePath();const g=c.createRadialGradient(-2,-4.4,.5,0,-1,7.6);g.addColorStop(0,'#b8ffcf');g.addColorStop(.5,'#3fbf92');g.addColorStop(1,'#14605e');c.fillStyle=g;c.fill();c.save();c.clip();c.strokeStyle='rgba(8,70,72,.55)';c.lineWidth=.55;for(let j=0;j<6;j++){c.beginPath();for(let x=-7;x<=7;x+=.5)c.lineTo(x,-.6-j*1.15+Math.sin(x*2.1+j*2)*.42-(1-x*x/49)*.6);c.stroke()}c.restore()});
 at(c,15,132,1,0,()=>{for(let i=0;i<21;i++){const a=(i/20-.5)*2.3,l=5.4+q()*2;c.strokeStyle=i%2?'#ff9fd0':'#f06ab0';c.lineWidth=1;c.lineCap='round';c.beginPath();c.moveTo(Math.sin(a)*1.6,0);c.quadraticCurveTo(Math.sin(a)*3,-l*.6,Math.sin(a)*l*.9+Math.sin(i*2)*.7,-Math.cos(a)*l);c.stroke();dot(c,Math.sin(a)*l*.9+Math.sin(i*2)*.7,-Math.cos(a)*l,.75,'#ffe3f2')}});
 at(c,75,134.4,3,.3,()=>{c.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.283,r=.56+.44*Math.cos(a*5);c.lineTo(Math.sin(a)*r,-Math.cos(a)*r*.72)}c.fillStyle='#ff9d3f';c.fill();c.lineWidth=.08;c.strokeStyle='#a84a12';c.stroke();for(let i=0;i<5;i++)for(let j=1;j<4;j++)dot(c,Math.sin(i*1.2566)*j*.22,-Math.cos(i*1.2566)*j*.16,.055,'#fff0c0')})}
// 눈꽃: 가지마다 상고대가 핀 나무 두 그루, 보름달, 눈 덮인 정자
function frostTree(c,x,y,l,a,w,d,q,B){const x1=x+Math.sin(a)*l,y1=y-Math.cos(a)*l,mx=(x+x1)/2+Math.cos(a)*l*.09*(q()-.5)*2,my=(y+y1)/2;c.lineCap='round';c.strokeStyle=d>2?'#2c2558':'#4a4488';c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,x1,y1);c.stroke();c.strokeStyle=d>3?'rgba(214,228,255,.85)':'rgba(240,247,255,.95)';c.lineWidth=Math.max(.45,w*.42);c.beginPath();c.moveTo(x-w*.24,y-w*.1);c.quadraticCurveTo(mx-w*.24,my-w*.18,x1-w*.18,y1-w*.18);c.stroke();
 if(d<3)for(let i=0;i<3;i++){const t=.3+q()*.8;B.push([x+(x1-x)*t+(q()-.5)*2.4,y+(y1-y)*t+(q()-.5)*2.4,.8+q()*1.5])}if(d>0){const n=d>3?2:2+(q()<.55?1:0);for(let i=0;i<n;i++)frostTree(c,x1,y1,l*(.68+.18*q()),a+(i-(n-1)/2)*(.72+.2*q())+(q()-.5)*.2,w*.66,d-1,q,B)}}
function hexFlake(c,x,y,s,a,al){at(c,x,y,s,a,()=>{c.globalAlpha=al;c.strokeStyle='#ffffff';c.lineCap='round';for(let i=0;i<6;i++)at(c,0,0,1,i*Math.PI/3,()=>{c.lineWidth=.09;c.beginPath();c.moveTo(0,0);c.lineTo(0,-1);for(const [p,l] of [[.42,.24],[.64,.3],[.84,.16]]){c.moveTo(-l*.86,-p-l*.5);c.lineTo(0,-p);c.lineTo(l*.86,-p-l*.5)}c.stroke();c.lineWidth=.06;c.beginPath();c.moveTo(0,-.3);c.lineTo(.26,-.15);c.stroke()})})}
function snowJar(c){const q=seeded('snowjar');c.fillStyle=sg(c,0,-4,0,138,[0,'#1c1f5a'],[.28,'#3f46a0'],[.52,'#8180cf'],[.72,'#dcb4dc'],[.84,'#ffd9da'],[1,'#fff0ea']);c.fillRect(-2,-5,104,144);
 for(let i=0;i<60;i++)dot(c,q()*100,q()*62-3,.16+q()*.34,`rgba(255,255,255,${.3+q()*.6})`);
 blob(c,52,45,40,'205,215,255',.5);const g=c.createRadialGradient(48,40,1,52,45,13.5);g.addColorStop(0,'#ffffff');g.addColorStop(.7,'#eef0ff');g.addColorStop(1,'#c9d0f6');dot(c,52,45,13,g);for(const [x,y,r] of [[48,41,2.4],[56,48,3],[50,51,1.6],[57.5,39,1.5],[46.5,47.5,1.2]])oval(c,x,y,r,r*.9,0,'rgba(176,186,232,.5)');
 hexFlake(c,31,21,6.8,.2,.55);hexFlake(c,75,27,5,.5,.5);hexFlake(c,55,14,3.4,.1,.45);
 // 겹겹이 먼 산
 const rg=(y,h,sd,n,k0,k1,sn)=>{const r=seeded(sd);for(let i=0;i<n;i++){const x=(i+.2+.6*r())/n*112-6,H=h*(.6+.5*r()),w=H*(1.05+.35*r());poly(c,[[x-w,y],[x,y-H],[x+w,y]],k1);poly(c,[[x-w,y],[x,y-H],[x-w*.1,y-H*.55],[x+w*.12,y-H*.3],[x-w*.08,y]],k0);if(sn){poly(c,[[x-w*.34,y-H*.66],[x,y-H],[x+w*.34,y-H*.66],[x+w*.2,y-H*.58],[x+w*.1,y-H*.7],[x-w*.02,y-H*.52],[x-w*.14,y-H*.68],[x-w*.24,y-H*.56]],sn)}}};
 rg(96,34,'sm2',4,'#9a96da','#7d79c4','rgba(255,250,255,.95)');c.fillStyle=sg(c,0,81,0,99,[0,'rgba(255,220,232,0)'],[1,'rgba(255,224,232,.8)']);c.fillRect(-2,81,104,18);
 // 안개 낀 전나무 숲
 for(let i=0;i<24;i++){const x=i*4.6-3+q()*2,h=9+q()*8,y=102+q()*2,f=q();for(let j=0;j<4;j++){const w=(j+1.4)*h*.105,Y=y-h+j*h*.23;poly(c,[[x-w,Y+h*.3],[x,Y],[x+w,Y+h*.3]],f<.5?'#7d83c9':'#666cb8');poly(c,[[x-w*.8,Y+h*.24],[x,Y],[x+w*.3,Y+h*.14]],'rgba(244,246,255,.8)')}}
 // 눈 언덕
 const hill=(y,a,l,p,k0,k1)=>{c.beginPath();c.moveTo(-3,140);for(let x=-3;x<=104;x+=2)c.lineTo(x,y+Math.sin(x/l+p)*a);c.lineTo(104,140);c.closePath();c.fillStyle=sg(c,0,y-a,0,y+30,[0,k0],[1,k1]);c.fill()};
 hill(104,3,16,0,'#eef0ff','#a9b2ea');
 // 정자
 at(c,51,106.5,1.12,0,()=>{blob(c,0,-6,16,'255,206,120',.75);for(const x of [-7,-2.6,2.6,7]){c.fillStyle='#7a2f3a';c.fillRect(x-.55,-10.5,1.1,11)}c.fillStyle='#ffcf7a';c.globalAlpha=.55;c.fillRect(-6.6,-9.6,13.2,8);c.globalAlpha=1;c.fillStyle='#5a2230';for(const x of [-4.6,0,4.6])c.fillRect(x-.2,-9.6,.4,8);c.fillRect(-7.4,-3.2,14.8,.7);c.fillStyle='#8a3a42';c.fillRect(-8.2,-1.4,16.4,1.7);c.fillStyle='#e8ecff';c.fillRect(-9,.2,18,1.2);
  c.beginPath();c.moveTo(-12.6,-9.6);c.quadraticCurveTo(-7.4,-11,-3,-18);c.lineTo(3,-18);c.quadraticCurveTo(7.4,-11,12.6,-9.6);c.quadraticCurveTo(12.4,-8.6,11,-8.7);c.quadraticCurveTo(0,-11.2,-11,-8.7);c.quadraticCurveTo(-12.4,-8.6,-12.6,-9.6);c.fillStyle='#3a4a8c';c.fill();c.beginPath();c.moveTo(-12.8,-10.2);c.quadraticCurveTo(-7.4,-12,-3.2,-18.8);c.lineTo(3.2,-18.8);c.quadraticCurveTo(7.4,-12,12.8,-10.2);c.quadraticCurveTo(9.4,-9.7,7,-11);c.quadraticCurveTo(4.6,-10.2,2.6,-11.8);c.quadraticCurveTo(0,-10.6,-2.8,-11.8);c.quadraticCurveTo(-5,-10.2,-7.2,-11);c.quadraticCurveTo(-9.4,-9.7,-12.8,-10.2);c.fillStyle=sg(c,0,-19,0,-10,[0,'#ffffff'],[1,'#c3cdf7']);c.fill();oval(c,0,-19.2,1.5,1.7,0,'#ffffff');dot(c,0,-6.6,1.5,'#ff9a4a');dot(c,0,-6.8,.8,'#fff0b8')});
 hill(119,3.4,21,2.4,'#ffffff','#a4b0ec');
 for(let i=0;i<40;i++)dot(c,q()*100,116+q()*20,.2+q()*.3,'rgba(255,255,255,.9)');
 // 상고대 나무
 for(const [x,y,l,a,w,sd] of [[3,133,27,-.02,4.6,'ft4'],[98,131,24,.03,4,'ft7']]){const r=seeded(sd),B=[];frostTree(c,x,y,l,a,w,5,r,B);for(const [X,Y,s] of B)blob(c,X,Y,s*2.3,'226,236,255',.34);for(const [X,Y,s] of B){dot(c,X,Y,s*.52,r()<.2?'#ffe3f1':r()<.5?'#dfe9ff':'#ffffff')}oval(c,x,y+.6,9,2.2,0,'#f4f6ff')}
 hill(130,1.6,14,.6,'#f7f8ff','#98a4e4')}
// 노을: 구름바다로 지는 해, 열기구 셋
function balloon(c,x,y,s,K,band){at(c,x,y,s,0,()=>{const W=v=>v<0?Math.sqrt(Math.max(0,1-v*v)):.26+.74*Math.pow(Math.cos(Math.min(1,v/1.42)*Math.PI/2),.8),side=(k0,k1)=>{c.beginPath();for(let i=0;i<=40;i++){const v=-1+i/40*2.42;c.lineTo(W(v)*k0,v)}for(let i=40;i>=0;i--){const v=-1+i/40*2.42;c.lineTo(W(v)*k1,v)}c.closePath()};
 c.strokeStyle='#5a2a2e';c.lineWidth=.035;for(const k of [-.24,-.1,.1,.24]){c.beginPath();c.moveTo(k,1.4);c.lineTo(k*.72,1.98);c.stroke()}
 blob(c,0,1.5,.5,'255,214,120',.9);poly(c,[[-.09,1.62],[0,1.34],[.09,1.62]],'#fff3b0');
 for(let i=0;i<10;i++){side(Math.sin(-Math.PI/2+i*Math.PI/10),Math.sin(-Math.PI/2+(i+1)*Math.PI/10)+.006);c.fillStyle=K[i%K.length];c.fill()}
 if(band){c.save();side(-1,1);c.clip();for(const [v,h,k] of band){c.beginPath();for(let i=0;i<=20;i++){const u=i/10-1;c.lineTo(u,v+(1-u*u)*.16)}for(let i=20;i>=0;i--){const u=i/10-1;c.lineTo(u,v+h+(1-u*u)*.16)}c.closePath();c.fillStyle=k;c.fill()}c.restore()}
 side(-1,1);let g=c.createRadialGradient(-.36,-.42,.08,0,.05,1.35);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.35,'rgba(255,255,255,.06)');g.addColorStop(.7,'rgba(70,10,70,.14)');g.addColorStop(1,'rgba(60,8,70,.6)');c.fillStyle=g;c.fill();g=c.createRadialGradient(.1,1.3,0,.1,1.2,1.1);g.addColorStop(0,'rgba(255,224,130,.75)');g.addColorStop(1,'rgba(255,190,110,0)');c.fillStyle=g;c.fill();c.lineWidth=.035;c.strokeStyle='rgba(70,16,60,.6)';c.stroke();
 oval(c,0,1.42,.26,.06,0,'#6a2338');c.fillStyle=sg(c,0,1.96,0,2.34,[0,'#d08a4a'],[1,'#7a3d22']);c.beginPath();if(c.roundRect)c.roundRect(-.2,1.96,.4,.36,.07);else c.rect(-.2,1.96,.4,.36);c.fill();c.strokeStyle='rgba(70,30,18,.6)';c.lineWidth=.025;for(let i=1;i<4;i++){c.beginPath();c.moveTo(-.2,1.96+i*.09);c.lineTo(.2,1.96+i*.09);c.stroke()}c.fillStyle='#f2c078';c.fillRect(-.23,1.93,.46,.07)})}
function sunsetJar(c){const q=seeded('sunsetjar');c.fillStyle=sg(c,0,-4,0,138,[0,'#2d1a66'],[.2,'#6a2a86'],[.36,'#c04482'],[.52,'#f8745e'],[.63,'#ffb060'],[.72,'#ffe09a'],[1,'#ff9a68']);c.fillRect(-2,-5,104,144);
 for(let i=0;i<34;i++)dot(c,q()*100,q()*34-3,.14+q()*.28,`rgba(255,240,230,${.3+q()*.5})`);
 // 높은 새털구름
 for(let i=0;i<17;i++){const x=q()*100,y=6+q()*62,l=8+q()*22;c.save();c.translate(x,y);c.scale(1,.075);const g=c.createRadialGradient(0,0,0,0,0,l);const k=y<30?'255,150,190':'255,214,150';g.addColorStop(0,`rgba(${k},.5)`);g.addColorStop(1,`rgba(${k},0)`);c.fillStyle=g;c.beginPath();c.arc(0,0,l,0,7);c.fill();c.restore()}
 blob(c,50,86,62,'255,226,140',.85);const g=sg(c,0,64,0,100,[0,'#fffbe0'],[.5,'#ffe27a'],[1,'#ff9a52']);dot(c,50,82,17,g);for(let i=0;i<4;i++){c.fillStyle='rgba(255,150,96,.55)';c.beginPath();c.ellipse(50+(i%2?5:-4),82+i*4,13-i,.55+i*.16,0,0,7);c.fill()}
 // 구름바다 네 겹
 const sea=(y,rr,sd,k,lit,sh,al)=>{const r=seeded(sd),P=[];for(let x=-8;x<112;x+=rr*.85)P.push([x+r()*3,y-r()*rr*.85,rr*(.62+.6*r())]);const e=puffs(P,k,lit,sh,al);lay(c,e,0,0);c.fillStyle=k instanceof Function?k(c,y,y+40):k;};
 const gr=(a,b)=>(g,y0,y1)=>sg(g,0,y0,0,y1,[0,a],[1,b]);
 sea(97,6.5,'cs1',gr('#ffd9a0','#ff9c74'),'255,250,214','240,120,96',.3);sea(104,8.4,'cs2',gr('#ffc08a','#ea6a74'),'255,232,178','196,72,110',.36);
 balloon(c,24,37,13.5,['#ff5a5f','#fff0d0','#ffb52e','#fff0d0'],[[-.12,.2,'rgba(122,30,80,.75)'],[-.05,.06,'#ffe08a']]);balloon(c,74,33,9.4,['#2fb6b0','#e9fff4','#1f7fae','#e9fff4'],[[-.08,.16,'#ffd25e']]);balloon(c,60,62,5,['#8d5cf0','#ffd6f4','#c04ad0','#ffd6f4']);balloon(c,89,60,3.6,['#ffb52e','#ff7a4a']);
 c.strokeStyle='#5a2050';c.lineCap='round';for(const [x,y,s] of [[43,21,2],[47.5,18,1.6],[52,20.5,1.4],[39,24.5,1.3],[10,72,1.5],[14,69.6,1.2]]){c.lineWidth=s*.26;c.beginPath();c.moveTo(x-s,y-s*.3);c.quadraticCurveTo(x-s*.4,y-s*.75,x,y);c.quadraticCurveTo(x+s*.4,y-s*.75,x+s,y-s*.3);c.stroke()}
 sea(114,10,'cs3',gr('#ff9f86','#b8457c'),'255,214,170','130,40,104',.42);c.fillStyle='#6a2c78';c.fillRect(-2,117,104,22);sea(125,11,'cs4',gr('#d8628a','#5a2470'),'255,168,150','74,22,92',.5);c.fillStyle='#5a2470';c.fillRect(-2,129,104,11)}
// 반딧불 숲: 달빛 드는 빈터, 그루터기 집, 빛나는 버섯
function mush(c,x,y,s,k,a){at(c,x,y,s,a||0,()=>{blob(c,0,-1,2.1,k[3],.5);c.beginPath();c.moveTo(-.2,0);c.quadraticCurveTo(-.12,-.6,-.17,-1);c.lineTo(.17,-1);c.quadraticCurveTo(.12,-.6,.24,0);c.closePath();c.fillStyle=sg(c,-.2,0,.2,0,[0,'#fff8df'],[1,'#a9c2a4']);c.fill();c.beginPath();c.moveTo(-.92,-.86);c.bezierCurveTo(-.86,-1.6,-.4,-1.94,0,-1.94);c.bezierCurveTo(.4,-1.94,.86,-1.6,.92,-.86);c.quadraticCurveTo(0,-1.1,-.92,-.86);c.closePath();const g=c.createRadialGradient(-.25,-1.6,.05,0,-1.2,1.05);g.addColorStop(0,k[0]);g.addColorStop(.5,k[1]);g.addColorStop(1,k[2]);c.fillStyle=g;c.fill();c.fillStyle='rgba(255,255,255,.8)';for(const [X,Y,r] of [[-.34,-1.5,.11],[.14,-1.66,.08],[.4,-1.3,.12],[-.04,-1.28,.09],[-.62,-1.12,.08]]){c.beginPath();c.ellipse(X,Y,r,r*.75,0,0,7);c.fill()}oval(c,0,-.93,.78,.1,0,'rgba(255,250,214,.55)')})}
function fernJ(c,x,y,l,a,k,w){c.lineCap='round';const n=11;for(let i=1;i<=n;i++){const t=i/n,X=x+Math.sin(a*(.3+t*.9))*l*t,Y=y-Math.cos(a*(.3+t*.9))*l*t,L=l*.3*Math.sin(Math.min(1,t*1.15)*Math.PI*.86+.3);for(const s of [-1,1])at(c,X,Y,L,a*(.3+t)+s*1.15,()=>{c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.2,-.5,0,-1);c.quadraticCurveTo(-.2,-.5,0,0);c.fillStyle=i%2?k[0]:k[1];c.fill()})}c.strokeStyle=k[1];c.lineWidth=w||.4;c.beginPath();for(let i=0;i<=10;i++){const t=i/10;c.lineTo(x+Math.sin(a*(.3+t*.9))*l*t,y-Math.cos(a*(.3+t*.9))*l*t)}c.stroke()}
function fireflyJar(c){const q=seeded('fireflyjar');c.fillStyle=sg(c,0,-4,0,138,[0,'#04202a'],[.3,'#0b463f'],[.6,'#2b7d55'],[.76,'#7fbf66'],[1,'#1b4a34']);c.fillRect(-2,-5,104,144);
 blob(c,52,78,54,'214,240,140',.6);blob(c,52,60,30,'240,255,190',.4);
 const trunk=(x,w,y0,y1,k0,k1,lean)=>{c.beginPath();c.moveTo(x-w*1.7,y1);c.quadraticCurveTo(x-w*.6,y1-w*3,x-w*.55+lean,y0);c.lineTo(x+w*.55+lean,y0);c.quadraticCurveTo(x+w*.6,y1-w*3,x+w*1.8,y1);c.closePath();c.fillStyle=sg(c,x-w,0,x+w,0,[0,k0],[.4,k1],[1,k0]);c.fill()};
 for(const [x,w,l] of [[17,2.2,2],[29,1.6,-1],[41,1.2,1],[66,1.3,-1],[77,1.9,2],[88,1.6,-2],[52,.9,0]])trunk(x,w,-6,98,'rgba(52,118,88,.75)','rgba(92,160,108,.75)',l);
 c.fillStyle=sg(c,0,62,0,104,[0,'rgba(200,236,150,0)'],[1,'rgba(196,232,146,.75)']);c.fillRect(-2,62,104,42);
 for(const [x,w,l] of [[10,3.6,-3],[36,2.5,3],[84,3,2]])trunk(x,w,-6,112,'#0f3f38','#1f6350',l);
 // 빛줄기
 c.save();c.globalCompositeOperation='lighter';for(const [x,w,a] of [[30,8,.17],[46,5,.12],[62,10,.16],[78,5,.11]])for(let k=0;k<3;k++){const o=w*(.5-.14*k);c.globalAlpha=.45;c.fillStyle=sg(c,0,-6,0,104,[0,`rgba(236,255,180,${a})`],[.7,`rgba(214,246,150,${a*.55})`],[1,'rgba(200,240,150,0)']);c.beginPath();c.moveTo(x-o,-6);c.lineTo(x+o,-6);c.lineTo(x+o*1.7-26,104);c.lineTo(x-o*1.7-26,104);c.fill()}c.restore();
 // 덤불
 for(const [y,sd,k,l,s] of [[104,'bs1','#2c7a52','120,214,130','6,50,44'],[112,'bs2','#17574a','70,170,110','4,34,36']]){const r=seeded(sd),P=[];for(let x=-6;x<110;x+=5)P.push([x+r()*3,y+3-r()*6,4+r()*4]);lay(c,puffs(P,k,l,s,.5),0,0)}
 // 바닥과 오솔길
 c.beginPath();c.moveTo(-3,140);for(let x=-3;x<=104;x+=2)c.lineTo(x,114+Math.sin(x*.07+.6)*2.4);c.lineTo(104,140);c.closePath();c.fillStyle=sg(c,0,111,0,138,[0,'#3f8a4c'],[.35,'#1f5b41'],[1,'#0a2c2c']);c.fill();
 c.beginPath();c.moveTo(66,117);c.bezierCurveTo(60,121,40,122,44,128);c.bezierCurveTo(47,133,60,134,58,140);c.lineTo(30,140);c.bezierCurveTo(30,132,30,130,34,125);c.bezierCurveTo(40,119,58,120,62,117);c.closePath();c.fillStyle=sg(c,0,116,0,140,[0,'#e6d79a'],[1,'#6f7a55']);c.fill();for(let i=0;i<16;i++)oval(c,38+q()*16,121+q()*17,1+q()*1.3,.5+q()*.4,0,'rgba(90,96,66,.5)');
 // 그루터기 집
 at(c,70,118,1,0,()=>{c.fillStyle=sg(c,-11,0,12,0,[0,'#7a5230'],[.35,'#b98650'],[1,'#4a2e20']);c.beginPath();c.moveTo(-14,1);c.quadraticCurveTo(-9.6,-3,-9.4,-10);c.lineTo(-9,-19);c.lineTo(9,-19);c.quadraticCurveTo(9,-6,15,1.4);c.quadraticCurveTo(8,.2,5,2);c.quadraticCurveTo(0,.4,-5,2);c.quadraticCurveTo(-8,.2,-14,1);c.fill();c.strokeStyle='rgba(56,30,18,.55)';c.lineWidth=.45;for(let i=0;i<9;i++){const x=-8.4+i*2.1;c.beginPath();c.moveTo(x,-18);c.quadraticCurveTo(x+Math.sin(i*2),-9,x*1.16,0);c.stroke()}
  blob(c,0,-6,14,'255,206,110',.5);c.fillStyle='#5a3218';c.beginPath();c.moveTo(-3.8,.6);c.lineTo(-3.8,-6.4);c.arc(0,-6.4,3.8,Math.PI,0);c.lineTo(3.8,.6);c.fill();c.fillStyle=sg(c,0,-10,0,0,[0,'#ffe9a0'],[1,'#ff9f3c']);c.beginPath();c.moveTo(-3,.6);c.lineTo(-3,-6.4);c.arc(0,-6.4,3,Math.PI,0);c.lineTo(3,.6);c.fill();c.strokeStyle='#7a4420';c.lineWidth=.5;c.beginPath();c.moveTo(0,-9.4);c.lineTo(0,.6);c.moveTo(-3,-5);c.lineTo(3,-5);c.stroke();
  for(const x of [-6.6,6.6]){dot(c,x,-12.6,2.1,'#5a3218');dot(c,x,-12.6,1.6,'#ffe08a');c.strokeStyle='#7a4420';c.lineWidth=.4;c.beginPath();c.moveTo(x-1.6,-12.6);c.lineTo(x+1.6,-12.6);c.moveTo(x,-14.2);c.lineTo(x,-11);c.stroke()}
  c.fillStyle='#8a5a34';c.fillRect(6,-32,2.8,8);c.fillStyle='#5a3218';c.fillRect(5.6,-32.6,3.6,1.2);for(let i=0;i<4;i++)blob(c,8+i*1.6+Math.sin(i)*1.2,-35-i*4.2,2.6+i*.9,'236,246,226',.32-i*.05);
  c.beginPath();c.moveTo(-14.4,-17.4);c.bezierCurveTo(-13.4,-27,-6,-32.4,0,-32.4);c.bezierCurveTo(6,-32.4,13.4,-27,14.4,-17.4);c.quadraticCurveTo(0,-21.6,-14.4,-17.4);c.closePath();const g=c.createRadialGradient(-5,-28,.6,0,-23,15);g.addColorStop(0,'#ff9a86');g.addColorStop(.45,'#e23f4e');g.addColorStop(1,'#7a1636');c.fillStyle=g;c.fill();c.fillStyle='#fff3dc';for(const [x,y,r] of [[-7,-24.4,1.9],[1,-28.6,1.6],[7.4,-23.6,2],[-1.4,-23.4,1.3],[-11.4,-20.2,1.1],[11.6,-20.4,1]]){c.beginPath();c.ellipse(x,y,r,r*.74,x*.03,0,7);c.fill()}c.strokeStyle='rgba(255,240,206,.6)';c.lineWidth=.6;c.beginPath();c.moveTo(-14,-17.8);c.quadraticCurveTo(0,-21.8,14,-17.8);c.stroke()});
 // 앞쪽 큰 나무
 trunk(-1,6,-6,136,'#06201f','#12433a',-2);trunk(101,5,-6,134,'#06201f','#12433a',2);
 mush(c,15,126,6.4,['#d6ffff','#5fd6ee','#1a6a9c','120,230,255']);mush(c,22.4,130,4,['#ffe6fb','#f58ad8','#8a2c86','255,150,230'],.12);mush(c,9.4,131,3.6,['#fff6c4','#ffc84a','#a8651a','255,214,110'],-.14);mush(c,90,128,5,['#d6ffff','#5fd6ee','#1a6a9c','120,230,255'],.06);mush(c,84.6,131.6,3.2,['#ffe6fb','#f58ad8','#8a2c86','255,150,230'],-.1);
 for(const [x,y,l,a] of [[4,136,20,-.3],[6,137,22,.5],[2,136,17,1],[27,138,12,-.6],[29,138,13,.4],[97,136,21,-.6],[99,136,19,.1],[80,139,10,-.5],[78,139,11,.4],[94,138,15,-1.05]])fernJ(c,x,y,l,a,['#2f8f5a','#17614a']);
 // 머리 위 나뭇잎
 for(let i=0;i<96;i++){const x=q()*108-4,e=Math.pow(Math.abs(x-50)/54,1.6),y=-7+q()*(5+e*26),l=3.4+q()*3.6;at(c,x,y,l,Math.PI+(q()-.5)*1.7,()=>{c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.5,-.3,.4,-.86,0,-1.08);c.bezierCurveTo(-.4,-.86,-.5,-.3,0,0);const d=q();c.fillStyle=d<.4?'#0c3a34':d<.75?'#15594a':'#2a855a';c.fill();c.strokeStyle='rgba(150,226,150,.35)';c.lineWidth=.05;c.beginPath();c.moveTo(0,0);c.lineTo(0,-1);c.stroke()})}
 for(let i=0;i<20;i++){const x=q()*96+2,y=20+q()*92,r=.6+q()*1.1;blob(c,x,y,r*3,'240,255,130',.5);dot(c,x,y,r*.38,'#fdffd8')}}
const JARS={berry:berryJar,sea:seaJar,snow:snowJar,sunset:sunsetJar,firefly:fireflyJar};
const jarPath=c=>{c.beginPath();c.moveTo(-1.5,-4);c.lineTo(-1.5,JH-6);c.quadraticCurveTo(-1.5,JH+1.5,6,JH+1.5);c.lineTo(JW-6,JH+1.5);c.quadraticCurveTo(JW+1.5,JH+1.5,JW+1.5,JH-6);c.lineTo(JW+1.5,-4);c.closePath()};
let JC={};// 그려 둔 풍경(테마마다 한 장). 화면 크기가 조금 바뀐 것만으로는 다시 그리지 않음
function jarPic(th,K){const h=JC[th];if(h&&K<h.K*1.35)return h;const k=Math.max(3,Math.min(9,K)),o=document.createElement('canvas');o.width=Math.ceil(103*k);o.height=Math.ceil(141.5*k);const c=o.getContext('2d');c.scale(k,k);c.translate(1.5,4);JARS[th](c);o.K=k;return JC[th]=o}
// 병 입술 장식(병 바깥 가장자리에만 얹어 떨어지는 사탕을 가리지 않음)
const LIPS={
 berry(c){const m=(x,s)=>at(c,x,-4.8,1,0,()=>{c.beginPath();c.moveTo(-4.6*s,-1.6);c.bezierCurveTo(-3*s,-2.8,1*s,-2.6,2.2*s,-1);c.quadraticCurveTo(2.6*s,.8,1*s,.9);c.quadraticCurveTo(.2*s,.7,-.4*s,1.2);c.lineTo(-1.2*s,1.4);c.quadraticCurveTo(-1.5*s,6.4,-2.6*s,6.6);c.quadraticCurveTo(-3.6*s,6.2,-3.4*s,3);c.quadraticCurveTo(-4*s,2.4,-4.4*s,4.4);c.quadraticCurveTo(-5.6*s,4.4,-5.4*s,1.4);c.quadraticCurveTo(-5.6*s,-.8,-4.6*s,-1.6);c.closePath();c.fillStyle=sg(c,0,-3,0,7,[0,'#ffffff'],[.5,'#ffd6e6'],[1,'#f0a0c4']);c.fill();c.lineWidth=.22;c.strokeStyle='rgba(140,40,90,.6)';c.stroke()});m(0,1);m(JW,-1);berryF(c,-3.4,-8,2.5,-.3);flower(c,JW+3.4,-7.4,2,.4)},
 sea(c){const q=seeded('lip');coral(c,-3.6,-5.4,2.6,-.2,1.1,['#d43a62','#ff9aa8','#ffd3d0'],q,2);at(c,JW+3.6,-6.4,2.6,.4,()=>{c.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.283,r=.56+.44*Math.cos(a*5);c.lineTo(Math.sin(a)*r,-Math.cos(a)*r)}c.fillStyle='#ffa646';c.fill();c.lineWidth=.1;c.strokeStyle='#a84a12';c.stroke();for(let i=0;i<5;i++)for(let j=1;j<4;j++)dot(c,Math.sin(i*1.2566)*j*.22,-Math.cos(i*1.2566)*j*.22,.07,'#fff0c0')})},
 snow(c){for(const [x,s] of [[0,1],[JW,-1]])at(c,x,-4.8,1,0,()=>{c.fillStyle=sg(c,0,-3.4,0,1.4,[0,'#ffffff'],[1,'#c6d4ff']);c.beginPath();c.moveTo(-5.2*s,.8);c.bezierCurveTo(-5.6*s,-2.4,-3.4*s,-3.6,-1.8*s,-3);c.bezierCurveTo(-.2*s,-3.8,2.2*s,-2.2,2*s,.4);c.quadraticCurveTo(0,1.4,-5.2*s,.8);c.fill();c.lineWidth=.2;c.strokeStyle='rgba(90,100,180,.5)';c.stroke();for(const [X,l,w] of [[-4.6,6.4,.62],[-3.4,9.6,.8],[-2.4,5,.55]])poly(c,[[(X-w)*s,.8],[(X+w)*s,.8],[X*s,.8+l]],sg(c,0,1,0,1+l,[0,'rgba(236,244,255,.95)'],[1,'rgba(170,205,255,.35)']))})},
 sunset(c){for(const [x,s] of [[0,1],[JW,-1]]){const e=puffs([[-3.4*s,.2,1.7],[-1.2*s,-1,2.1],[1*s,.3,1.4],[-4.9*s,1,1.1]],g=>sg(g,0,-3,0,2,[0,'#ffe9c4'],[1,'#ff9f8a']),'255,250,220','214,80,110',.3);lay(c,e,x,-5.6)}},
 firefly(c){for(const [x,s] of [[0,1],[JW,-1]]){const q=seeded('ivy'+s);c.strokeStyle='#2c7a4a';c.lineWidth=.5;c.beginPath();c.moveTo(x+2*s,-5.6);c.quadraticCurveTo(x-3*s,-7,x-4*s,-2);c.quadraticCurveTo(x-5*s,6,x-3.4*s,16);c.stroke();for(let i=0;i<13;i++){const t=i/12,X=x+(t<.3?2-6*t/.3:-4+Math.sin(t*7)*.7)*s,Y=t<.3?-5.8-Math.sin(t/.3*3)*.8:-4+(t-.3)*28;at(c,X,Y,2+q()*.7,(i%2?1.9:-1.7)+q()*.6,()=>{c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.62,-.2,.5,-.7,0,-1);c.bezierCurveTo(-.5,-.7,-.62,-.2,0,0);c.fillStyle=i%3?'#3f9e58':'#74c96a';c.fill();c.lineWidth=.08;c.strokeStyle='rgba(8,50,34,.7)';c.stroke()})}}mush(c,-3.4,-5.6,2.4,['#ffe6fb','#f58ad8','#8a2c86','255,150,230'],-.1)}};
// 병 속에서 움직이는 것: 작은 그림을 한 번 만들어 두고 옮겨 그림
const MOV={berry:[11,3.6,c=>{c.beginPath();c.moveTo(0,.9);c.bezierCurveTo(-1.1,.2,-.8,-1,0,-.62);c.bezierCurveTo(.8,-1,1.1,.2,0,.9);c.fillStyle=sg(c,0,-1,0,1,[0,'#ffffff'],[1,'#ffb4d0']);c.fill()}],
 sea:[17,3.2,c=>{const g=c.createRadialGradient(0,0,.5,0,0,.95);g.addColorStop(0,'rgba(220,255,255,.06)');g.addColorStop(.8,'rgba(210,250,255,.34)');g.addColorStop(1,'rgba(240,255,255,.85)');dot(c,0,0,.95,g);oval(c,-.38,-.42,.24,.15,-.7,'rgba(255,255,255,.95)')}],
 snow:[34,2.6,c=>hexFlake(c,0,0,.95,0,1)],
 sunset:[16,2.2,c=>blob(c,0,0,1,'255,240,190',.95)],
 firefly:[20,7,c=>{blob(c,0,0,1,'226,255,110',.85);dot(c,0,0,.15,'#fdffdc')}]};
let mvS=null,mvK='';
function mvPic(th,K){const k=th+'|'+Math.round(K*4);if(k===mvK)return mvS;mvK=k;const [,u,f]=MOV[th],p=Math.ceil(u*K/2),o=document.createElement('canvas');o.width=o.height=p*2;const c=o.getContext('2d');c.translate(p,p);c.scale(p,p);f(c);return mvS=o}
function mvStep(th,dt){th=WAY[th]||th;for(const p of parts){if(th==='firefly'){p.x=p.hx+Math.sin(tm*.31*p.s+p.p)*9+Math.sin(tm*.73+p.p*3)*2.4;p.y=p.hy+Math.cos(tm*.27*p.s+p.p*2)*8+Math.sin(tm*.9+p.p)*1.6;continue}
 const up=th==='sea'?1:th==='sunset'?.35:0;p.y+=(up?-up:.62)*p.v*dt;p.x+=Math.sin(tm*(th==='sea'?1.7:.9)+p.p)*(th==='berry'?4.6:2.6)*dt;if(p.y>JH-1)p.y=-2;if(p.y<-3)p.y=JH-2;p.x=Math.max(1,Math.min(JW-1,p.x))}}
function mvDraw(th,c,K){const o=mvPic(th,K);th=WAY[th]||th;for(const p of parts){const a=th==='firefly'?Math.max(.08,.55+.45*Math.sin(tm*2.1+p.p*5)):th==='sunset'?.35+.3*Math.sin(tm*1.3+p.p):th==='snow'?.55+p.s*.3:.8,w=o.width*p.s*(th==='firefly'?.7+.3*a:1),X=wx(p.x),Y=wy(p.y);c.globalAlpha=Math.min(1,a)*Math.min(1,(p.y+3)/8);if(th==='berry'||th==='snow'){c.save();c.translate(X,Y);c.rotate(p.p+tm*(p.v-8)*.12);if(th==='berry')c.scale(1,.45+.55*Math.abs(Math.sin(tm*1.4+p.p)));c.drawImage(o,-w/2,-w/2,w,w);c.restore()}else c.drawImage(o,X-w/2,Y-w/2,w,w)}c.globalAlpha=1}
// 꾸미기 하나에 파일 하나(static/js/skin/starcandy-*.js, 고른 사람만 받음: build.py 의 Bonus.part): 파일이 window.NRS 에 적어 둔 함수에 그리기 도구(SCA)를 건네고, 돌려받은 사탕은 SHAPE·OWN, 병 속 풍경은 JARS·LIPS·MOV·THM·GLO·DIM 에 끼운다. 겉모습만이고 크기·무게·점수는 건드릴 수 없다. 쓰는 법은 docs/SHOP_CALENDAR.md
const OWN={},WAY={},LIVE={},SCA={JW,JH,RAD,COL,NAME,TXC,hx,mx3,ss,nz,fbm,rbw,orb,ring,ball,twk,rim,bumps,star5,outline,rgba,shade,seeded,mk,glossOf,sg,blob,poly,dot,oval,at,puffs,lay,fish,coral,kelp,turtle,flower,hexFlake,mush,fernJ,jarPath,get tm(){return tm},get dpr(){return dpr},get S(){return S},get B4(){return [X0,Y0,X1,Y1,LAND]},
 // 흐린 그림 한 겹: u(병 좌표 길이)만큼 흐리게. 작게 그려 두 배씩 키운다(사파리에는 붓 흐림이 없다). f 는 병 좌표로 그리고, 칸 [왼,위,오른,아래] 을 주면 거기만 굽는다. 받는 붓 c 는 병 좌표라야 한다
 soft(c,u,f,[x,y,X,Y]=[X0,Y0,X1,Y1]){const k=S*dpr,w=(X-x)*k,h=(Y-y)*k,mk=q=>{const o=document.createElement('canvas');o.width=Math.ceil(w/q);o.height=Math.ceil(h/q);return [o,o.getContext('2d')]};let q=Math.max(1,u*k),[o,g]=mk(q);g.scale(k/q,k/q);g.translate(-x,-y);g.lineJoin=g.lineCap='round';f(g);
  for(;q>2;q/=2){const [p,r]=mk(q/2);r.drawImage(o,0,0,p.width,p.height);o=p}c.drawImage(o,x,y,X-x,Y-y)}};
// ── 계절 옷(파는 것 아님: 병 배경이 '기본'인 사람의 병 뒤 창밖만 철마다 저절로 바뀜, static/js/skin/starcandy-s-<계절>.js). 옷을 껐거나 파일이 아직이면 원래 배경. 판 도중에는 안 바꿈
let SN='',SB=null,SQ=null;const SEAS={},CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)');
function season(){let n='';try{if(theme()==='base')n=B().season('starcandy')}catch(e){}const F=n&&window.NRS&&NRS['starcandy-s-'+n];SB=F?SEAS[n]||(SEAS[n]=F(SCA)):null;SN=SB?n:''}
function part(k,id){if(id==='base'||(k==='d'?SHAPE[id]:JARS[id]))return id;const F=window.NRS&&window.NRS['starcandy-'+k+'-'+id];if(!F)return id;const q=F(SCA);if(k==='d'){SHAPE[id]=q.draw;OWN[id]=q}else{THM[id]=q.thm;GLO[id]=q.glo;DIM[id]=q.dim;LIPS[id]=q.lip;MOV[id]=q.mov;WAY[id]=q.way;LIVE[id]=q.live;JARS[id]=q.jar}return id}
// ── 병 배경 테마(겉모습만) + 유리병 뒤 비네트·바닥 안쪽 빛(캐시)
const THM={base:['#0b1030','#1c0f3f','#ffffff'],berry:['#26081e','#561a3e','#ffc2dc'],sea:['#02142a','#083c5e','#9fe8ff'],snow:['#0c1130','#2a3168','#ffffff'],firefly:['#03120f','#0c3226','#d8ff7a'],sunset:['#1c0c34','#5a2350','#fff1c8']};
const GLO={berry:'255,140,190',sea:'70,200,235',snow:'170,180,255',sunset:'255,150,110',firefly:'150,230,130'},DIM={berry:['64,6,48',.28],sea:['2,22,62',.24],snow:['40,38,120',.2],sunset:['58,12,64',.24],firefly:['2,30,30',.26]};let parts=[];
function background(){const th=theme(),N=neon(),Q=th==='base'&&SB,key=th+SN+'|'+CW+'|'+CH+'|'+LAND+'|'+dpr+'|'+N[1];if(key===bgKey)return;bgKey=key;const T=Q?Q.thm:THM[th]||THM.base;
 bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;const c=bg.getContext('2d');const g=c.createLinearGradient(0,0,0,bg.height);g.addColorStop(0,T[0]);g.addColorStop(1,T[1]);c.fillStyle=g;c.fillRect(0,0,bg.width,bg.height);
 const r=seeded('scbg'+th);c.fillStyle=T[2];if(!Q)for(let i=0;i<70;i++){c.globalAlpha=.15+r()*.5;c.beginPath();c.arc(r()*bg.width,r()*bg.height,(.4+r()*1.2)*dpr,0,7);c.fill()}c.globalAlpha=1;
 const SC=JARS[th]?jarPic(th,S*dpr):null;
 const K=S*dpr;
 // 병 뒤 흐린 큰 달(기본 배경) 또는 그 계절 창밖. 창밖은 한 장 떠 두고(SQ), 판 도중 창 크기가 바뀌면(가로 폰은 첫 터치에 전체 화면이 열림) 다시 굽는 대신 그 장을 늘려 쓴다. 제 크기로는 다음 판을 시작할 때 굽는다
 if(Q){if(run&&!over&&SQ&&SQ.k===SN+LAND&&SQ.width*1.5>bg.width)c.drawImage(SQ,0,0,bg.width,bg.height);else{c.save();c.setTransform(K,0,0,K,wx(0),wy(0));c.lineJoin=c.lineCap='round';Q.bg(c);c.restore();SQ=document.createElement('canvas');SQ.width=bg.width;SQ.height=bg.height;SQ.k=SN+LAND;SQ.getContext('2d').drawImage(bg,0,0)}}else if(!SC){const mx=wx(JW*.78),my=wy(24),mr=21*K,h=c.createRadialGradient(mx,my,mr*.6,mx,my,mr*2.1);h.addColorStop(0,'rgba(255,226,160,.16)');h.addColorStop(1,'rgba(255,236,190,0)');c.fillStyle=h;c.fillRect(mx-mr*2.2,my-mr*2.2,mr*4.4,mr*4.4);
  const d=c.createRadialGradient(mx-mr*.3,my-mr*.3,mr*.1,mx,my,mr);d.addColorStop(0,'rgba(255,240,190,.24)');d.addColorStop(.8,'rgba(255,214,140,.12)');d.addColorStop(1,'rgba(255,214,140,.03)');c.fillStyle=d;c.beginPath();c.arc(mx,my,mr,0,7);c.fill();
  c.fillStyle='rgba(120,90,160,.08)';for(const [a,b,q] of [[-.3,-.2,.18],[.25,.15,.13],[-.05,.4,.1]]){c.beginPath();c.arc(mx+a*mr,my+b*mr,q*mr,0,7);c.fill()}
  }
 const v=c.createRadialGradient(wx(JW/2),wy(JH*.55),K*40,wx(JW/2),wy(JH*.55),K*120);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=v;c.fillRect(0,0,bg.width,bg.height);
 // 병 속 풍경: 사탕이 잘 보이게 아래로 갈수록 한 겹 어둡게, 입구는 바깥과 이어지게
 if(SC){c.save();c.setTransform(K,0,0,K,wx(0),wy(0));blob(c,JW/2,JH*.5,JH*.86,GLO[th],.3);jarPath(c);c.clip();c.imageSmoothingQuality='high';c.drawImage(SC,-1.5,-4,103,141.5);const D=DIM[th],q=a=>`rgba(${D[0]},${a})`;c.fillStyle=sg(c,0,-4,0,JH,[0,q(.1)],[.45,q(D[1]*.4)],[1,q(D[1])]);c.fillRect(-2,-5,104,144);c.fillStyle=sg(c,0,-4,0,11,[0,rgba(T[0],.97)],[.3,rgba(T[0],.62)],[1,rgba(T[0],0)]);c.fillRect(-2,-5,104,17);
  for(const x of [-1.5,JW+1.5]){const g=sg(c,x,0,x<0?x+11:x-11,0,[0,q(.6)],[1,q(0)]);c.fillStyle=g;c.fillRect(x<0?x:x-11,-5,11,144)}c.restore()}
 c.fillStyle='rgba(255,255,255,.035)';c.fillRect(wx(-1.5),wy(-4),(JW+3)*K,(JH+5.5)*K);
 const bl=c.createRadialGradient(wx(JW/2),wy(JH),K*4,wx(JW/2),wy(JH),K*48);bl.addColorStop(0,rgba(N[1].length===7?N[1]:'#b06bff',SC?.1:.28));bl.addColorStop(1,rgba(N[1].length===7?N[1]:'#b06bff',0));c.save();c.beginPath();c.rect(wx(0),wy(0),JW*K,JH*K);c.clip();c.fillStyle=bl;c.fillRect(wx(0),wy(JH-50),JW*K,50*K);c.restore();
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
  f.lineWidth=.7*K;f.strokeStyle='rgba(255,255,255,.75)';f.beginPath();f.moveTo(wx(-3.8),wy(-5.2));f.lineTo(wx(.8),wy(-5.2));f.moveTo(wx(JW-.8),wy(-5.2));f.lineTo(wx(JW+3.8),wy(-5.2));f.stroke();if(SC){f.save();f.setTransform(K,0,0,K,wx(0),wy(0));LIPS[th](f);f.restore()}}
 parts=[];if(SC)for(let i=0;i<MOV[th][0];i++){const x=2+r()*(JW-4),y=r()*JH;parts.push({x,y,hx:6+r()*(JW-12),hy:12+r()*(JH-30),v:4+r()*8,s:.4+r()*.6,p:r()*7})}}
// ── 판 시작
function pick(){const W=dropW(),r=R(),tw=W.reduce((a,b)=>a+b,0);let x=r*tw;for(let i=0;i<W.length;i++){if((x-=W[i])<0)return i}return 0}
function reset(){gal=0;LINE=LINE0;R=seeded('starcandy'+KST);balls=[];fx=[];seq=0;cur=pick();nxt=pick();aim=JW/2;cool=0;score=0;over=false;overT=0;combo=0;comboT=0;maxT=0;acc=0;tm=0;merges=0;dropped=0;shk=0;endT=0;endBtn=false}
function nb(t,x,y){return {id:uid++,t,x,y,px:x,py:y,a:0,age:0,born:-9,sqA:0,sqT:-9,sqN:0}}
// 그림만 눌림(물리·충돌 반지름은 그대로)
function hit(b,nx,ny,A){const e=tm-b.sqT,cur=e<.2?b.sqA*(1-e/.2):0;if(A>cur){b.sqA=A;b.sqT=tm;b.sqN=Math.atan2(ny,nx)}}
function drop(){if(!run||over||cool>0)return;const r=RAD[cur],x=Math.max(r,Math.min(JW-r,aim));const b=nb(cur,x,-r-4);balls.push(b);hit(b,0,1,.1);dropped++;
 cur=nxt;nxt=pick();cool=.42;tone(240,.08,.06,'triangle')}
function addFx(x,y,t,txt){const n=(8+t*2)>>(LOWQ?1:0);for(let i=0;i<n;i++){const a=i/n*Math.PI*2,s=20+RAD[t]*3;fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:.5+.07,L:.57,c:rims?LEGC[i%6]:OWD&&OWD.fx?OWD.fx(t,i):TXC(t),k:0,i})}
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
 if(parts.length)mvStep(theme(),dt)}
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
function draw(){sprites();background();fno++;bud=1100;const c=cx,K=S*dpr;c.setTransform(1,0,0,1,0,0);c.drawImage(bg,0,0);
 if(shk>0)c.setTransform(1,0,0,1,Math.round((Math.random()*2-1)*shkA*K*(shk/.12)),Math.round((Math.random()*2-1)*shkA*K*(shk/.12)));
 const th=theme();if(th==='base'&&SB&&SB.live){c.save();SB.live(c,CALM&&CALM.matches?0:tm,wx,wy,K);c.restore()}if(LIVE[th]){c.save();c.beginPath();c.rect(wx(-1.5),wy(-4),(JW+3)*K,(JH+5.5)*K);c.clip();LIVE[th](c,tm,wx,wy,K);c.restore()}if(parts.length)mvDraw(th,c,K);
 const N=neon();
 // 넘침선
 const warn=overT>0||(over&&endT<.6);c.save();if(over&&endT<.6){c.strokeStyle='#ff3d5a';c.lineWidth=4*dpr;c.shadowColor='#ff3d5a';c.shadowBlur=LOWQ?0:10*dpr}else{if(JARS[th]){/* 병 풍경이 밝거나 잘아도 선이 한 줄로 이어져 보이게 밑에 어두운 띠 */c.strokeStyle='rgba(8,12,28,.45)';c.lineWidth=4*dpr;c.beginPath();c.moveTo(wx(0),wy(LINE));c.lineTo(wx(JW),wy(LINE));c.stroke()}c.setLineDash([6*dpr,6*dpr]);c.strokeStyle=warn?(Math.floor(tm*8)%2?'#ff3d5a':'#ffd23f'):JARS[th]?'#ffffffb8':'#ffffff40';c.lineWidth=(warn?2.2:JARS[th]?1.6:1.2)*dpr}c.beginPath();c.moveTo(wx(0),wy(LINE));c.lineTo(wx(JW),wy(LINE));c.stroke();c.restore();
 // 조준선 + 들고 있는 별사탕(병 입구 바로 위)
 if(run&&!over){const r=RAD[cur],x=Math.max(r,Math.min(JW-r,aim)),y=-r-4;c.strokeStyle=JARS[th]?'#ffffff8c':'#ffffff30';c.lineWidth=(JARS[th]?1.4:1)*dpr;c.setLineDash([3*dpr,5*dpr]);c.beginPath();c.moveTo(wx(x),wy(y+r));c.lineTo(wx(x),wy(JH));c.stroke();c.setLineDash([]);
  c.globalAlpha=cool>0?.45:1;blit(cur,x,y,Math.sin(tm*2)*.15,cool>0?.92:1);c.globalAlpha=1}
 // 접촉 그림자
 if(!LOWQ){c.fillStyle='rgba(0,0,0,.28)';for(const b of balls){if(b.gone)continue;const r=RAD[b.t];c.beginPath();c.ellipse(wx(b.x),wy(b.y+r*.9),r*.78*K,r*.2*K,0,0,7);c.fill()}}
 for(const b of balls)if(!b.gone)blitB(b);
 if(over&&endT<.6&&Math.floor(endT*10)%2===0){c.save();c.fillStyle='rgba(255,40,70,.45)';c.strokeStyle='#ff3d5a';c.lineWidth=2.5*dpr;for(const b of balls)if(b.ov){c.beginPath();c.arc(wx(b.x),wy(b.y),RAD[b.t]*K,0,7);c.fill();c.stroke()}c.restore()}
 if(rims){c.save();c.globalCompositeOperation='lighter';for(const b of balls){if(b.gone)continue;const r=RAD[b.t],a=tm*1.9+b.id,w0=ORB.width*Math.min(1.25,.42+r*.035);for(let k=0;k<2;k++)for(let j=LOWQ?0:2;j>=0;j--){const q=a+k*Math.PI-j*.2,w=w0*(1-j*.26);c.globalAlpha=(j?.4-.12*j:.8+.2*Math.sin(tm*6+k));c.drawImage(ORB,wx(b.x+Math.cos(q)*r*1.04)-w/2,wy(b.y+Math.sin(q)*r*.5)-w/2,w,w)}}c.restore()}
 // 사탕 반짝임(가끔, 별 모양 십자)
 c.fillStyle='#fff';if(!LOWQ)for(const b of balls){if(b.gone)continue;const ph=(tm*.35+b.id*.618)%1;if(ph>.06)continue;const q=Math.sin(ph/.06*Math.PI),r=RAD[b.t],X=wx(b.x-r*.45),Y=wy(b.y-r*.5),L=Math.max(3*dpr,r*.32*K)*q,w=L*.18;
  c.globalAlpha=.9*q;c.beginPath();c.moveTo(X,Y-L);c.lineTo(X+w,Y-w);c.lineTo(X+L,Y);c.lineTo(X+w,Y+w);c.lineTo(X,Y+L);c.lineTo(X-w,Y+w);c.lineTo(X-L,Y);c.lineTo(X-w,Y-w);c.closePath();c.fill()}c.globalAlpha=1;
 // 병(유리): 캐시
 c.drawImage(fg,0,0);
 // 효과
 for(const f of fx){const e=f.L-f.l;
  if(f.k===2){const u=1-f.l/f.L,s=1-.15*u;blit(f.t,f.x0+(f.x1-f.x0)*u*.55,f.y0+(f.y1-f.y0)*u*.55,f.a,s)}
  else if(f.k===3){if(e<.07||LOWQ)continue;const u=(e-.07)/.12,r=RAD[f.t]*1.7*K*(.75+.25*u),X=wx(f.x),Y=wy(f.y);c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,'rgba(255,255,255,'+(.95*(1-u))+')');g.addColorStop(.55,'rgba(255,255,255,'+(.5*(1-u))+')');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.arc(X,Y,r,0,7);c.fill();c.restore()}
  else if(f.k===5){if(e<.07)continue;const u=(e-.07)/.3;c.save();if(rims){/* 전설: 도는 무지개 고리 두 겹 */for(let j=0;j<2;j++){const v=u-j*.24;if(v<0)continue;c.globalAlpha=Math.max(0,1-v)*(j?.65:1);c.lineWidth=Math.max(1,(j?1.2:2.1)*K*(1-v));for(let i=0;i<6;i++){c.strokeStyle=LEGC[i];c.beginPath();c.arc(wx(f.x),wy(f.y),RAD[f.t]*K*(1+1.3*v),i*1.0472+e*(j?-5:5),i*1.0472+1.07+e*(j?-5:5));c.stroke()}}}
  else{c.globalAlpha=Math.max(0,1-u);c.strokeStyle=TXC(f.t);c.lineWidth=Math.max(1,1.8*K*(1-u));c.beginPath();c.arc(wx(f.x),wy(f.y),RAD[f.t]*K*(1+1.2*u),0,7);c.stroke()}c.restore()}
  else if(f.k===1){const sc=e<.15?1.6-.6*(e/.15):1;c.save();c.globalAlpha=Math.min(1,f.l*2.5);c.translate(wx(f.x),wy(f.y));c.scale(sc,sc);c.textAlign='center';txt(f.txt,0,0,'900 '+fsz(4.2+f.t*.5)+'px sans-serif',f.c,(3+f.t*.25)*dpr);c.restore()}
  else if(f.k===4){const sc=e<.18?1.8-.8*(e/.18):1;c.save();c.globalAlpha=Math.min(1,f.l*2.5);c.translate(wx(f.x),wy(f.y));c.scale(sc,sc);c.textAlign='center';txt(f.txt,0,0,'900 '+fsz(9)+'px sans-serif','#ffd23f',5*dpr);c.restore()}
  else{c.globalAlpha=Math.max(0,Math.min(1,f.l*2));if(rims){c.save();c.translate(wx(f.x),wy(f.y));c.rotate(e*2.4);twk(c,(2.5+.6*Math.sin(e*24+f.y))*K,f.c);c.restore()}else if(OWD&&OWD.bit){c.save();c.translate(wx(f.x),wy(f.y));c.rotate(e*(f.i%2?4:-4)+f.i);OWD.bit(c,1.9*K,f);c.restore()}else{c.fillStyle=f.c;c.beginPath();c.arc(wx(f.x),wy(f.y),1*K,0,7);c.fill()}}}c.globalAlpha=1;
 c.setTransform(1,0,0,1,0,0);
 if(LAND)hudSide();else hudTop();
 if(over&&endT>=2)card()}
// 세로·PC: 위 줄 점수·최고(왼쪽)/다음(오른쪽, 소리 버튼 피함), 아래 11단계 사다리
function hudTop(){const c=cx,K=S*dpr;
 c.textAlign='left';c.fillStyle='#fff';c.font='800 '+fsz(7)+'px sans-serif';c.fillText(score.toLocaleString(),wx(-4),wy(-37));
 c.font=fsz(3.6)+'px sans-serif';c.fillStyle='#ffffffb0';const l2=wy(-37)+Math.max(5.5*K,14*dpr);c.fillText('오늘 최고 '+Math.max(best,score).toLocaleString(),wx(-4),l2);if(gal){c.fillStyle='#ffd23f';c.font='800 '+fsz(3.4)+'px sans-serif';c.fillText('🌌 은하수 ×'+gal+' · 점수 ×'+mult().toFixed(1),wx(-4),l2+Math.max(4.5*K,13*dpr))}
 c.textAlign='right';c.fillStyle='#ffffffb0';c.font=(PH?'800 ':'')+fsz(3.6)+'px sans-serif';const nr=PH?7:5.5,nx=PH?Math.min(JW-17,X1-52/S-nr-2):Math.min(JW-17,X1-56/S-6),ny=PH?-36:-39;c.fillText('다음',wx(nx-nr-2),wy(ny+1.5));mini(nxt,nx,ny,Math.min(1,nr/RAD[nxt]));
 const y=JH+7.5;let x=1.5;for(let t=0;t<11;t++){const s=Math.min(1,(PH?2.2+t*.28:1.6+t*.3)/RAD[t]),rr=RAD[t]*s;x+=rr;c.globalAlpha=t<=maxT||t<5?1:.35;mini(t,x,y,s);
  if(t===maxT+1&&run&&!over){c.globalAlpha=.55+.45*Math.sin(tm*5);c.strokeStyle='#ffd23f';c.lineWidth=1.4*dpr;c.beginPath();c.arc(wx(x),wy(y),(rr+.8)*K,0,7);c.stroke();c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffd23f';c.font='900 '+fsz(rr*1.3)+'px sans-serif';c.fillText('?',wx(x),wy(y));c.textBaseline='alphabetic'}
  x+=rr+1.1}c.globalAlpha=1;
 c.textAlign='center';c.font=fsz(3)+'px sans-serif';c.fillStyle='#ffffff99';c.fillText(maxT>=1?'지금까지: '+NAME[maxT]:'같은 별사탕끼리 합쳐요',wx(JW/2),wy(JH+15.5))}
// 휴대폰 가로: 왼쪽 빈자리 점수·최고·다음, 오른쪽 빈자리 세로 사다리
function hudSide(){const c=cx,K=S*dpr,ln=u=>Math.max(u*K,14*dpr),lx=wx(X0+3);let y=wy(Y0)+ln(3)+fsz(3.6)*.8;
 c.textAlign='left';c.fillStyle='#ffffffb0';c.font=fsz(3.6)+'px sans-serif';c.fillText('점수',lx,y);y+=fsz(9)+2*dpr;
 c.fillStyle='#fff';c.font='800 '+fsz(9)+'px sans-serif';c.fillText(score.toLocaleString(),lx,y);y+=ln(7);
 c.fillStyle='#ffffffb0';c.font=fsz(3.6)+'px sans-serif';c.fillText('오늘 최고',lx,y);y+=ln(5.5);c.fillText(Math.max(best,score).toLocaleString(),lx,y);
 if(gal){y+=ln(6);c.fillStyle='#ffd23f';c.font='800 '+fsz(3.4)+'px sans-serif';c.fillText('🌌 ×'+gal+' · 점수 ×'+mult().toFixed(1),lx,y)}
 y+=ln(9);c.fillStyle='#ffffffb0';c.font=fsz(3.6)+'px sans-serif';c.fillText('다음',lx,y);const ny=(y/K/1)+Y0+11;mini(nxt,X0+3+8,ny,Math.min(1,8/RAD[nxt]));
 const rx=(JW+3+X1)/2;let yy=Math.max(4,Y0+48/S);for(let t=0;t<11;t++){const s=Math.min(1,(1.6+t*.3)/RAD[t]),rr=RAD[t]*s;yy+=rr;c.globalAlpha=t<=maxT||t<5?1:.35;mini(t,rx,yy,s);yy+=rr+.9}c.globalAlpha=1;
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
function blit(t,x,y,a,sc){const im=spr[t];if(!im)return;const s=sc||1,w=im.width*s,g=gls[t].width*s;
 cx.save();cx.translate(wx(x),wy(y));if(a)cx.rotate(a);cx.drawImage(im,-w/2,-w/2,w,w);rimOn(cx,t,s);if(a)cx.rotate(-a);cx.drawImage(gls[t],-g/2,-g/2,g,g);cx.restore()}
function blitB(b){if(!spr[b.t])return;let s=b.born>-9?spring(tm-b.born):1;if(s<=0)return;const c=cx,o=pcOf(b),h=o.width/2,e=tm-b.sqT,sq=e<.2&&b.sqA>0;
 if(s===1&&!sq){c.drawImage(o,Math.round(wx(b.x))-h,Math.round(wy(b.y))-h);return}
 c.save();c.translate(wx(b.x),wy(b.y));if(sq){const u=e/.2,q=b.sqA*(1-u)*Math.cos(u*Math.PI*1.5);c.rotate(b.sqN);c.scale(1-q,1+q);c.rotate(-b.sqN)}
 if(s!==1)c.scale(s,s);c.drawImage(o,-h,-h);c.restore()}
// ── 루프
let loopOn=false;function frame(now){if(!run){loopOn=false;return}if(fno%15===0)see();const raw=Math.max(0,now-last),dt=Math.min(.05,raw/1000);last=now;if(!LOWQ){ft.push(Math.min(raw,100));if(ft.length>30)ft.shift();if(ft.length===30&&ft.reduce((a,v)=>a+v,0)/30>33)LOWQ=true}if(!over)update(dt);else endStep(dt);draw();requestAnimationFrame(frame)}
function start(){season();size();if(SQ&&SQ.width!==cv.width)SQ=bgKey='';warm();toGame();reset();run=true;over=false;last=performance.now();cab.classList.remove('done');$('sc-go').style.display='none';$('sc-ov').style.display='none';$('sc-msg').textContent='';if(!loopOn){loopOn=true;requestAnimationFrame(frame)}try{AC&&AC.resume()}catch(e){}}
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
addEventListener('keydown',e=>{const tg=e.target;if(tg&&(/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)||tg.isContentEditable))return;if(!run||over){if(e.key==='Enter'&&document.activeElement===document.body&&cab.getBoundingClientRect().top<innerHeight){start();e.preventDefault()}return}
 if(['ArrowLeft','ArrowRight','ArrowDown',' '].includes(e.key))e.preventDefault();keys[e.key]=1;if(e.key===' '||e.key==='ArrowDown'||e.key==='s')drop()});
addEventListener('keyup',e=>keys[e.key]=0);addEventListener('blur',()=>{keys={}});document.addEventListener('visibilitychange',()=>{if(document.hidden)keys={}});
addEventListener('resize',()=>{if(run)refit();else{size();draw()}});
document.addEventListener('visibilitychange',()=>{last=performance.now();acc=0});
// 꾸미기(모양·병 배경)는 공용 '이 게임 상점'(#gshop)에서. 고르면 바로 다시 그림
addEventListener('bonus-look',()=>{if(!run){season();sprKey='';bgKey='';draw()}});
// 처음 화면: 미리보기
function idle(){season();size();reset();const r=seeded('sc-demo');for(let i=0;i<9;i++){const t=Math.floor(r()*6),x=RAD[t]+r()*(JW-2*RAD[t]);const b=nb(t,x,JH-RAD[t]-r()*40);b.a=r()*6;b.py=0;balls.push(b)}
 for(const b of balls)b.py=b.y;for(let i=0;i<600;i++)step();for(const b of balls){b.px=b.x;b.py=b.y;b.sqA=0}score=0;fx=[];maxT=0;combo=0;warm();draw()}
function init(){idle()}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',init);else setTimeout(init,0);
if(DEBUG)window.__sc={start,drop,state:()=>({gal,line:LINE,score,balls:balls.length,maxT,over,merges,endT:+endT.toFixed(2),overT:+overT.toFixed(2),ys:balls.map(b=>[b.t,+b.x.toFixed(1),+b.y.toFixed(1),+b.age.toFixed(2)])}),aim:x=>{aim=x},
 bot(n){let k=0;const go=()=>{if(over||k++>=n)return;aim=8+R()*84;cool=0;drop();setTimeout(go,260)};go()},
 fill(ts){for(const t of ts){const r=RAD[t],x=r+Math.random()*(JW-2*r);const b=nb(t,x,JH-r-Math.random()*60);b.age=2;b.py=0;balls.push(b);b.py=b.y}},
 settle(n){for(let i=0;i<(n||600);i++)step()},draw,still(){run=false;balls=[];fx=[];LINE=-99;draw()}};
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy=()=>{try{return run&&!over}catch(e){return false}};
})();
