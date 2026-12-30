/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 딱 멈춰 막대 '막대 아이스크림'(2027-06-28): 소다·우유·수박이 층층이 언 얼음과자. 움직이면 녹은 방울이 아래 테두리에 똑똑 떨어지고, 맞히면 앞쪽을 한입 베어 물었다가 다시 언다. 놓치면 주르륵 녹는다
(window.NRS=window.NRS||{})['stop-bar-icepop']=A=>{
const {sin,cos,abs,min,max,PI}=Math,H=n=>{n=sin(n*127.1+11.7)*43758.5453;return n-Math.floor(n)},P=s=>new Path2D(s);
const K='#1c2256',KW='#4a2208',RED='#ff4a60'; // 얼음 외곽선, 나무 외곽선, 수박 물
const lin=(C,x0,y0,x1,y1,q)=>{const g=C.createLinearGradient(x0,y0,x1,y1);q.forEach(([o,c])=>g.addColorStop(o,c));return g};
const fil=(C,s,c)=>{C.fillStyle=c;C.fill(P(s))},pen=(C,s,c,w)=>{C.strokeStyle=c;C.lineWidth=w;C.stroke(P(s))},inside=(C,s,f)=>{C.save();C.clip(P(s));f();C.restore()};
const oval=(C,x,y,a,b,c,r)=>{C.fillStyle=c;C.beginPath();C.ellipse(x,y,a,b,r||0,0,7);C.fill()};
// 얼음 윤곽: 아래쪽 녹은 자락 + 오른쪽 옆 + 왼쪽 옆. 베어 문 쪽은 이 자국 셋
const LOW='M-5.4 51C-5.5 55.6-5.3 58.8-4.1 58.8C-2.9 58.8-3.2 55.9-1.9 55.7C-.9 55.5-1 56.7-.2 56.7C.7 56.7 .5 55.6 1.4 55.6C2.5 55.6 2.2 57.6 3.1 57.6C4.1 57.6 3.8 55.8 4.5 55.4C5.2 55 5.4 53.6 5.4 51',
 MELT='M-5.4 51C-5.6 57.8-5.5 67.2-4.1 67.2C-2.8 67.2-3.4 57.6-2.4 57C-1.5 56.6-1.6 60-.7 60C.3 60 .1 56.4 1.1 56.4C2.2 56.4 1.9 63.6 3 63.6C4.2 63.6 3.7 57.4 4.5 57C5.3 56.4 5.4 54 5.4 51',
 RB='A4 4 0 0 1 2.4 16.2A4.3 4.3 0 0 1 1.7 8.6A4.6 4.6 0 0 1 1.1 .1',LB='A4.6 4.6 0 0 1-1.7 8.6A4.3 4.3 0 0 1-2.4 16.2A4 4 0 0 1-5.2 22.6',
 body=m=>(m===2?MELT:LOW)+(m===1?'L5.2 22.6'+RB+'L0 0':'L5.1 6.4C5.1 2.2 2.9 0 0 0')+(m===-1?'L-1.1 .1'+LB+'Z':'C-2.9 0-5.1 2.2-5.1 6.4Z');
const STICK='M-2.4 52H2.4V71.8C2.4 74.8-2.4 74.8-2.4 71.8Z';
// 층마다 아래 끝이 녹아 다음 층으로 흘러내린다
const SODA='M-7-2V14.4C-5.6 14.4-5.3 19.8-3.9 19.8C-2.5 19.8-2.7 15.8-1.1 15.8C.6 15.8 .4 16.9 1.6 16.9C2.5 16.9 2 22 3.4 22C4.8 22 4.4 15.6 7 15.4V-2Z',
 MILK='M-7-2V24.6C-5.3 24.6-5.1 25.9-4 25.9C-2.7 25.9-2.9 24.4-1.9 24.4C-.6 24.4-.9 29.8 .5 29.8C1.9 29.8 1.5 25 2.9 25C4.1 25 4.3 26.2 7 25.4V-2Z',
 FLESH='M-7-2V45.4C-5.6 45.4-5.5 50.4-4.2 50.4C-2.9 50.4-3.1 46.6-1.8 46.4C-.6 46.2-.4 47.4 .7 47.4C1.9 47.4 1.8 45.8 2.6 45.8C3.7 45.8 3.5 48.8 4.4 48.8C5.3 48.8 5.4 45.8 7 45.6V-2Z',
 FLOW='M-7-2V45C-5.6 45-5.7 72-4.1 72C-2.5 72-3.3 52.4-2.3 51C-1.4 50.2-1.6 61.6-.7 61.6C.3 61.6 0 49.4 .9 47.4C1.6 45.8 1.8 45.8 2.4 46C3.7 46.4 3.1 56 4.1 56C5.1 56 4.9 45.6 7 45.4V-2Z';
const scale=g=>(g.gh+26)/75,flat=(g,x)=>x>g.gx+g.gh/2&&x<g.gx+g.gw-g.gh/2; // 게이지 양 끝은 둥글어 테두리에 아무것도 못 남긴다
// m: 0 온전함, 1·-1 오른쪽·왼쪽을 베어 문 모습, 2 놓쳐서 녹은 모습
const PWD=14,pic=(g,m)=>A.art('icepop'+m,PWD*scale(g),77.4*scale(g),(C,w)=>{const s=w/PWD,B=body(m);C.scale(s,s);C.translate(PWD/2,1.6);C.lineJoin=C.lineCap='round';
 pen(C,STICK,KW,2.3);pen(C,B,K,2.4);
 // 나무 막대
 fil(C,STICK,lin(C,-3,0,3,0,[[0,'#e0ab6a'],[.25,'#ffe6bc'],[.6,'#f3c78b'],[1,'#b87a3c']]));
 inside(C,STICK,()=>{for(let i=0;i<4;i++)pen(C,`M${-1.8+i*1.2} 50Q${-2.2+i*1.3+H(i)} 62 ${-1.7+i*1.15} 76`,'rgba(150,88,34,.38)',.35);C.fillStyle=lin(C,0,55,0,62,[[0,'rgba(120,40,30,.75)'],[1,'rgba(150,60,40,0)']]);C.fillRect(-4,52,8,11)});
 inside(C,B,()=>{const R=(x,y,a,b,f)=>{C.fillStyle=f;C.fillRect(x,y,a,b)};
  // 수박 껍질
  R(-7,40,14,22,lin(C,0,46,0,60,[[0,'#fbfbe2'],[.17,'#eaf5bd'],[.28,'#7fc85e'],[.42,'#38a053'],[1,'#237f42']]));
  for(let i=0;i<4;i++){const x=-4.9+i*3.1;pen(C,`M${x} 50.4L${x+.9} 52.6L${x-.3} 54.6L${x+.6} 58`,'rgba(10,78,40,.75)',1.1)}
  const lay=(s,c,sh)=>{C.save();C.translate(.35,.9);fil(C,s,sh);C.restore();fil(C,s,c)};
  lay(m===2?FLOW:FLESH,lin(C,0,22,0,60,[[0,'#ff7383'],[.3,RED],[.62,'#ef2c4c'],[1,'#ff5f70']]),'rgba(120,20,50,.35)');
  for(const [x,y,r,a] of [[-3.5,31.6,.3,1],[1.2,34.2,-.2,1],[3.7,38.6,-.35,1],[-1.7,38.4,.15,1],[-3.8,42.8,.25,.6],[1.6,43,-.1,1],[3.6,31.4,-.3,.5]]){C.globalAlpha=a;C.save();C.translate(x,y);C.rotate(r);fil(C,'M0-1.7C1-.6 1.05 1.2 0 1.3C-1.05 1.2-1-.6 0-1.7Z','#33101c');oval(C,-.3,.1,.22,.45,'rgba(255,220,225,.85)');C.restore()}C.globalAlpha=1;
  lay(MILK,lin(C,0,14,0,30,[[0,'#ffffff'],[.6,'#fff4ea'],[1,'#ffe3dc']]),'rgba(150,20,60,.35)');
  lay(SODA,lin(C,0,0,0,22,[[0,'#a9efff'],[.3,'#4fccfb'],[.7,'#1ea2ee'],[1,'#3cb6f5']]),'rgba(40,80,150,.35)');
  for(const [x,y,r] of [[-3,9.5,.7],[.5,12.6,.55],[3.1,8.2,.8],[-.5,6,.45],[3.4,14.4,.5]]){C.strokeStyle='rgba(235,252,255,.8)';C.lineWidth=.3;C.beginPath();C.arc(x,y,r,0,7);C.stroke()}
  pen(C,'M-3.4 5.4L-1 8.2L-1.8 11.6M1.2 4.6L2.6 7L2 10.4L3.7 12.6M-.2 20.4L1.2 22.4M-2.6 28.6L-3.7 30.4M2.6 34.6L1.3 36.8L2.4 39.4','rgba(255,255,255,.34)',.35);
  // 둥근 몸의 빛: 왼쪽이 밝고 오른쪽 끝에 되비친 하늘빛
  R(-7,-2,14,64,lin(C,-5.4,0,5.4,0,[[0,'rgba(255,255,255,.2)'],[.13,'rgba(255,255,255,.5)'],[.3,'rgba(255,255,255,0)'],[.6,'rgba(30,10,90,0)'],[.9,'rgba(30,10,90,.42)'],[1,'rgba(150,215,255,.4)']]));
  // 틀에서 찍힌 세로 골 둘: 가운데 줄을 또렷하게
  for(const x of [-1.9,1.9]){pen(C,`M${x} 8V47`,'rgba(40,20,110,.13)',1.5);pen(C,`M${x-.1} 8.6V46.4`,'rgba(40,20,110,.2)',.7);pen(C,`M${x+.7} 8.6V46.6`,'rgba(255,255,255,.5)',.45)}
  // 성에: 위쪽과 가장자리에 하얗게
  C.fillStyle=(()=>{const q=C.createRadialGradient(-2,-1,0,-2,-1,10);[[0,'rgba(255,255,255,.95)'],[.45,'rgba(255,255,255,.5)'],[1,'rgba(255,255,255,0)']].forEach(v=>q.addColorStop(...v));return q})();C.fillRect(-7,-2,14,14);
  for(let i=0;i<130;i++){const e=i%5<2,x=e?(H(i)<.5?-1:1)*(5.5-H(i+9)**3*1.8):-5.2+10.4*H(i+5),y=e?8+44*H(i+7)**1.5:13*H(i+7)**1.8;oval(C,x,y,.18+.3*H(i+11),.16+.24*H(i+13),`rgba(255,255,255,${(.35+.5*H(i+17))*(e?.7:1)})`,H(i)*3)}
  // 젖은 윤기
  pen(C,'M-3.8 9V18.4M-3.9 22.6V24','rgba(255,255,255,.95)',1.05);pen(C,'M-4.3 47.4V48.8M-4 53V56.4','rgba(255,245,235,.8)',.6);pen(C,'M3.2 18.4V20.6','rgba(235,250,255,.9)',.5);pen(C,'M.2 26V28.2','rgba(255,255,255,.95)',.5);
  if(m===1||m===-1){// 베어 문 속: 얼음 알갱이가 보이는 밝은 단면
   const E=m>0?'M5.2 22.6'+RB:'M-1.1 .1'+LB;pen(C,E,'rgba(20,50,120,.3)',3.7);pen(C,E,lin(C,0,1,0,23,[[0,'#bdeeff'],[.6,'#a5e2fd'],[.8,'#fff0e6'],[1,'#ffe9e0']]),2.9);pen(C,E,'#f6feff',1.1);
   C.save();C.lineCap='butt';C.setLineDash([.4,.9,.25,1.6]);pen(C,E,'rgba(255,255,255,.9)',2.7);C.setLineDash([.3,2.1,.2,1.2]);pen(C,E,'rgba(70,150,215,.5)',2);C.restore()}
 });
 if(m===2){C.globalCompositeOperation='source-atop';C.fillStyle='rgba(214,16,24,.24)';C.fillRect(-12,-4,24,83)}
});
// 녹은 방울 한 알, 테두리에 고인 물
const drop=()=>A.art('icedrop',7,9,C=>{C.translate(3.5,5);const D='M0-4.2C1.4-1.8 2.2-.5 2.2 .8A2.2 2.2 0 0 1-2.2 .8C-2.2-.5-1.4-1.8 0-4.2Z';C.lineJoin='round';pen(C,D,'rgba(110,8,40,.9)',1.2);fil(C,D,lin(C,-2,0,2,0,[[0,'#ff9aa8'],[.5,RED],[1,'#d81e44']]));oval(C,-.8,.2,.5,.95,'rgba(255,255,255,.95)',.2)});
const splat=()=>A.art('icesplat',10,6,C=>{C.translate(5,3);const D='M-3.7 .5C-3.9-.8-1.8-1.5 0-1.5C2-1.5 3.9-.8 3.6 .5C3.4 1.5 1.6 1.7 0 1.6C-1.7 1.8-3.5 1.5-3.7 .5Z';C.lineJoin='round';pen(C,D,'rgba(110,8,40,.8)',1);fil(C,D,lin(C,-3,-1,3,1,[[0,'#ff9aa8'],[.5,RED],[1,'#d81e44']]));pen(C,'M-1.9-.4Q-1-.9 .1-.8','rgba(255,255,255,.95)',.6)});
const pool=()=>A.art('icepool',30,9,C=>{C.translate(15,4.5);const D='M-13.4 .4C-13-2-8-2.4-4-2.2C0-3.4 7-2.8 11-1.8C14.6-.8 14 1.8 9 2.2C5 3.4 0 2.6-5 3C-10 3.2-13.8 2.4-13.4 .4Z';C.lineJoin='round';pen(C,D,'rgba(110,8,40,.8)',1.4);fil(C,D,lin(C,-13,0,13,0,[[0,'#ff8796'],[.35,RED],[.6,'#fff0ea'],[.74,'#7fd8fb'],[1,'#37b4ef']]));pen(C,'M-9-.6C-6-1.4-3-1.2-1-1.4M4-1.4H7','rgba(255,255,255,.9)',.7)});
const fall=(x,p,a,dt)=>{const c=drop();if(p.y>=p.f1&&!p.hit){p.hit=p.t;p.y=p.f1;p.vx=p.vy=0;p.g=1e-6;p.l=p.t+.75}if(p.hit){const h=min(1,(p.t-p.hit)/.1),q=splat();x.globalAlpha=min(1,(p.l-p.t)/.35);x.scale(p.s*(.5+.5*h),p.s*(1.5-.5*h));x.drawImage(q.cv,-5,-3,10,6)}else{x.globalAlpha=min(1,(p.l-p.t)/.3);x.scale(p.s,p.s);x.drawImage(c.cv,-c.w/2,-5.2,c.w,c.h)}};
// 베어 물 때 튀는 얼음 조각
const CUT=[[-1.5,.2,-.2,-.6,1.6,-.15,.3,.5],[-1.1,-.3,.7,-.9,.9,.3,-.2,.7],[-1.9,.1,.1,-.35,1.3,.05,0,.38]].map(q=>[q.slice(0,8),[q[0],q[1],q[2],q[3],q[4],q[5],q[2]*.2,(q[3]+q[7])*.3]]);
const shard=(x,p,a)=>{x.globalAlpha=min(1,a*2.6);x.rotate(p.r+p.t*p.w);CUT[p.v].forEach((q,i)=>{x.fillStyle=i?'rgba(255,255,255,.85)':p.col;x.beginPath();for(let j=0;j<8;j+=2)x.lineTo(q[j]*p.s,q[j+1]*p.s);x.fill()})};
const bite=(bx,y,s,d)=>{const r=Math.random;for(let i=0;i<13;i++)A.fx.push({x:bx+d*(2+r()*4)*s,y:y+(3+r()*18)*s,vx:d*(20+r()*150)+(r()-.5)*40,vy:-70-r()*150,t:0,l:.5+r()*.35,g:1.2,col:['#4fccfb','#d5f5ff','#1ea2ee','#9be3ff','#ff7383'][i%5],v:i%3,s:(.9+r()*1.3)*s,r:r()*6,w:(r()-.5)*22,f:shard})};
let hq=-1,bt=null,dT=0,wT=0,dn=0,lx=0,lT=0,v=0,zk=1; // 지난 q, 베어 문 때·쪽, 놓친 때, 방울이 맺히기 시작한 때와 번호, 지난 자리·때, 빠르기, 좁아진 정도
const BAKE=[g=>pic(g,1),g=>pic(g,-1),g=>pic(g,2),splat,pool];let bk=0,bh=0; // 맞힌 순간에 굽느라 끊기지 않게 시작 화면에서 한 장씩 미리 굽는다
return{c:'#7fe0ff',glow:'#58cdf5',draw(bx,g,T,o){if(bh!==g.gh)bh=g.gh,bk=0;if(BAKE[bk])BAKE[bk++](g);const s=scale(g),X=A.x,q=o.q;
 const top=g.gy-g.gh/2-13,dt=T-lT;if(dt>0&&dt<.2&&o.on)v=max(-260,min(260,(bx-lx)/dt));lx=bx;lT=T;
 // 초록 칸이 몸보다 좁아지면 칸의 70%까지 같이 좁아진다(0.2초쯤 걸려 부드럽게)
 {const Z=A.zone,m=min(1,(Z[1]-Z[0])*.7/(13.2*s));zk+=(m-zk)*(dt>0&&dt<.2?1-Math.exp(-dt*14):1)}
 if(q>=0&&(hq<0||q<hq)){bt={t:T,d:o.dir};bite(bx,top,s,o.dir)}hq=q;if(!o.dead)dT=0;else if(!dT){dT=T;bt=null}
 // 녹은 물이 고인다
 const k=o.dead?min(1,(T-dT)/.7):0;if(k&&flat(g,bx)){const c=pool(),z=s*(.25+.75*k);X.drawImage(c.cv,bx-15*z,top+67*s-4.5*z,30*z,9*z)}
 // 맞히면 앞쪽을 한입, 0.55초 뒤부터 다시 언다. 물린 반동으로 뒤로 젖혔다 돌아온다
 const t=bt?T-bt.t:9,e=max(0,t-.06),rec=t<.7?-bt.d*.15*Math.exp(-7*e)*sin(min(1,e*30)*1.57)*cos(e*22):0,ang=(o.on?o.dir*.035:0)+rec;
 X.save();X.translate(bx,g.gy+k*2.4*s);X.rotate(ang+k*.03);X.scale(zk,1-.03*k);const put=c=>X.drawImage(c.cv,-PWD/2*s,top-g.gy-1.6*s,c.w,c.h);
 if(o.dead)put(pic(g,2));else if(t<.8){put(pic(g,bt.d));if(t>.55){X.globalAlpha=(t-.55)/.25;put(pic(g,0));X.globalAlpha=1}}else{bt=null;put(pic(g,0))}
 // 맺히는 방울: 왼쪽 자락 끝에서 부풀다 떨어져 테두리에 남는다
 const w=T-wT,n=.22+.42*H(dn+3),big=.55+.6*H(dn+8),c=drop(),tip=[-4.1*s,top-g.gy+(o.dead?66.8:58.4)*s];if(abs(w)>1.5)wT=T;else if(w>0&&w<n){const z=big*(.25+.75*w/n);X.drawImage(c.cv,tip[0]-c.w/2*z*s/zk,tip[1]-1.4*s,c.w*z*s/zk,c.h*z*s)}
 X.restore();
 if(w>=n&&w<=1.5){wT=T+.05+.5*H(dn+5)**2;dn++;if(!o.dead){const X0=bx+tip[0]*zk-sin(ang)*tip[1],on=flat(g,X0+v*.05);A.fx.push({x:X0,y:g.gy+tip[1]+3*s,vx:v*.35,vy:10,t:0,l:on?2:.8,g:1.3,s:s*big,f1:on?g.gy+g.gh/2+5.5*s:1e9,f:fall})}}
}}};
