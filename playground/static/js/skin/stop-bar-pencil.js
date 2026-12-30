/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 딱 멈춰 막대 '새 학기 연필'(2027-02-22): 갓 깎은 노란 육각 연필. 움직이면 심 끝이 아래 테두리에 선을 긋고, 맞히면 사각사각 낙서와 흑심 가루(한가운데면 연필밥도), 놓치면 심이 뚝 부러진다
(window.NRS=window.NRS||{})['stop-bar-pencil']=A=>{
const {sin,cos,abs,min,max,PI}=Math,H=n=>{n=sin(n*127.1+11.7)*43758.5453;return n-Math.floor(n)},P=s=>new Path2D(s);
const K='#3a1a08',LEAD='46,40,62'; // 외곽선, 흑심 자국
const lin=(C,x0,y0,x1,y1,q)=>{const g=C.createLinearGradient(x0,y0,x1,y1);q.forEach(([o,c])=>g.addColorStop(o,c));return g};
// 원뿔 면: 뾰족한 끝(0,70)에서 부챗살로 번지는 빛
const cone=(C,q)=>{if(!C.createConicGradient)return lin(C,-5,0,5,0,q);const g=C.createConicGradient(-PI/2-.27,0,70);q.forEach(([o,c])=>g.addColorStop(o*.086,c));return g};
const fil=(C,s,c)=>{C.fillStyle=c;C.fill(P(s))},pen=(C,s,c,w)=>{C.strokeStyle=c;C.lineWidth=w;C.stroke(P(s))},inside=(C,s,f)=>{C.save();C.clip(P(s));f();C.restore()};
const ERA='M-5.2 9.5V3.7C-5.2 1 -3.6 .1 -1.2 0C2.2 -.1 5.2 .5 5.2 4V9.5Z',
 FER='M-6 7.8C-6.9 8.2-6.9 9.5-6.1 9.9C-6.9 10.3-6.9 11.5-6.1 11.9V14.4C-6.9 14.8-6.9 16.1-6 16.5H6C6.9 16.1 6.9 14.8 6.1 14.4V11.9C6.9 11.5 6.9 10.3 6.1 9.9C6.9 9.5 6.9 8.2 6 7.8Z',
 WOOD='M-6.5 16.2H6.5V45L2.6 60L-2.6 60L-6.5 45Z',TIP='M-2.75 59.4L-.55 69.2Q0 70.6 .55 69.2L2.75 59.4Z',STUB='M-2.75 59.4L-1.95 62.6L-1 61.6L-.2 63.2L.9 61.9L2.05 62.4L2.75 59.4Z',CHIP='M-1.95 62.6L-1 61.6L-.2 63.2L.9 61.9L2.05 62.4L.55 69.2Q0 70.6-.55 69.2Z',
 EDGE='M-6.5 44.4Q-4.9 52.6-3.25 45.2Q0 57.4 3.25 45.2Q4.9 52.6 6.5 44.4';
const scale=g=>(g.gh+20)/70,flat=(g,x)=>x>g.gx+g.gh/2&&x<g.gx+g.gw-g.gh/2; // 게이지 양 끝은 둥글어 테두리에 선을 못 긋는다
// m: 0 멀쩡함, 1 심이 부러짐
const pic=(g,m)=>A.art('pencil'+m,18.8*scale(g),74*scale(g),(C,w)=>{const s=w/18.8;C.scale(s,s);C.translate(8.2,1.6);C.lineJoin=C.lineCap='round';
 // 심이 닿은 자리의 그림자
 if(!m){C.save();C.translate(1.5,68.2);C.scale(1,.42);const q=C.createRadialGradient(0,0,1,0,0,9);[[0,.6],[.4,.34],[1,0]].forEach(([o,a])=>q.addColorStop(o,`rgba(${LEAD},${a})`));C.fillStyle=q;C.fillRect(-9,-9,18,18);C.restore()}
 pen(C,m?STUB:TIP,K,1.5);for(const q of [ERA,FER,WOOD])pen(C,q,K,2.3);
 // 지우개
 fil(C,ERA,lin(C,-5.2,0,5.2,0,[[0,'#ff9fb0'],[.25,'#ffc6cf'],[.55,'#fb8ea2'],[1,'#c94f6e']]));
 inside(C,ERA,()=>{C.fillStyle=lin(C,0,4,0,9,[[0,'rgba(150,30,70,0)'],[1,'rgba(150,30,70,.45)']]);C.fillRect(-6,4,12,6)});pen(C,'M-3.5 2.6Q-2.6 1.5-.6 1.5','rgba(255,255,255,.9)',1);
 // 눌러 조인 쇠테
 fil(C,FER,lin(C,-6.5,0,6.5,0,[[0,'#59606e'],[.12,'#b4bcc8'],[.27,'#ffffff'],[.42,'#d5dbe4'],[.7,'#8c95a4'],[.9,'#4f5665'],[1,'#8d95a3']]));
 inside(C,FER,()=>{for(const y of [9.6,11.6,14.2]){pen(C,`M-7 ${y}Q0 ${y+.9} 7 ${y}`,'rgba(38,40,60,.7)',.7);pen(C,`M-7 ${y+.7}Q0 ${y+1.6} 7 ${y+.7}`,'rgba(255,255,255,.7)',.5)}});
 // 나무: 뾰족한 끝으로 모이는 결
 fil(C,WOOD,cone(C,[[0,'#d39a56'],[.16,'#ffe9c4'],[.4,'#fbd8a4'],[.66,'#dfa866'],[1,'#a9692c']]));
 inside(C,WOOD,()=>{for(let i=0;i<7;i++){const a=-.23+i*.076;C.strokeStyle=i%2?'rgba(150,84,30,.42)':'rgba(255,246,220,.5)';C.lineWidth=.45;C.beginPath();C.moveTo(sin(a)*8,70-cos(a)*8);C.lineTo(sin(a)*16+H(i)*.5,70-cos(a)*16);C.lineTo(sin(a+.01)*28,70-cos(a)*28);C.stroke()}});
 // 칠: 색을 먼저 깔고 세 면에 빛을 얹는다
 inside(C,EDGE+'V16H-6.5Z',()=>{const R=(x,y,a,b,f)=>{C.fillStyle=f;C.fillRect(x,y,a,b)};
  R(-7,16,14,42,'#ffc627');R(-7,16,14,4,'#d93a2c');R(-7,20.7,14,.8,'#fff1c0');
  R(-7,16,3.75,42,lin(C,-6.5,0,-3.25,0,[[0,'rgba(190,110,0,.35)'],[.3,'rgba(255,255,235,.6)'],[1,'rgba(255,255,220,.46)']]));
  R(-3.25,16,6.5,42,lin(C,-3.25,0,3.25,0,[[0,'rgba(255,255,220,.18)'],[1,'rgba(200,90,0,.18)']]));
  R(3.25,16,4,42,lin(C,3.25,0,6.5,0,[[0,'rgba(140,56,0,.44)'],[.72,'rgba(116,40,0,.62)'],[1,'rgba(190,96,20,.4)']]));
  C.save();C.translate(.15,33.4);C.rotate(PI/2);C.font='900 5.2px sans-serif';C.textAlign='center';C.textBaseline='middle';C.fillStyle='rgba(122,44,6,.92)';C.fillText('새 학기',0,.2);C.restore();
  R(-5.4,22.6,1.1,21,lin(C,0,22.6,0,43.6,[[0,'rgba(255,255,255,0)'],[.12,'rgba(255,255,255,.9)'],[.5,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,0)']]));
  pen(C,'M-3.25 16V46','rgba(255,255,240,.95)',.5);pen(C,'M3.25 16V46','rgba(255,226,130,.75)',.4);
  R(-7,16,14,3,lin(C,0,16,0,19,[[0,'rgba(70,20,0,.5)'],[1,'rgba(70,20,0,0)']]))});
 // 칠이 끝나는 물결: 나무 위에 얇은 그림자와 흰 밑칠
 inside(C,WOOD,()=>{C.translate(0,1);pen(C,EDGE,'rgba(120,58,16,.5)',.9);C.translate(0,-.8);pen(C,EDGE,'#fff6da',.55)});
 // 흑심
 fil(C,m?STUB:TIP,cone(C,[[0,'#4b4860'],[.28,'#b4b3cf'],[.45,'#5a566e'],[1,'#17131f']]));pen(C,'M-2.4 60.2Q-1 61.2 .2 60.4Q1.4 59.8 2.4 60.5','rgba(40,20,30,.6)',.5);
 if(m){C.globalCompositeOperation='source-atop';C.fillStyle='rgba(196,24,20,.38)';C.fillRect(-12,-4,24,80)}
});
const chip=g=>A.art('pencilchip',8*scale(g),12*scale(g),(C,w)=>{C.scale(w/8,w/8);C.translate(4,-60);C.lineJoin='round';pen(C,CHIP,K,1.5);fil(C,CHIP,cone(C,[[0,'#4b4860'],[.28,'#b4b3cf'],[.45,'#5a566e'],[1,'#17131f']]))});
// 연필밥: 물결 가장자리에 노란 칠이 남은 부채꼴
const shaving=()=>A.art('pencilshave',16,16,C=>{C.translate(8,11);C.lineJoin='round';C.beginPath();C.moveTo(0,0);const n=7;for(let i=0;i<=n;i++){const a=-2.62+i/n*2.1,b=a-.15;if(i)C.quadraticCurveTo(cos(b)*8.6,sin(b)*8.6,cos(a)*7,sin(a)*7);else C.lineTo(cos(a)*7,sin(a)*7)}C.closePath();
 C.strokeStyle='rgba(70,30,8,.8)';C.lineWidth=1.4;C.stroke();const g=C.createRadialGradient(0,0,0,0,0,8);[[0,'#c98a48'],[.3,'#f6d3a0'],[.76,'#ffe9c6'],[.8,'#ffc627'],[1,'#f2a400']].forEach(q=>g.addColorStop(...q));C.fillStyle=g;C.fill();
 C.strokeStyle='rgba(160,96,40,.5)';C.lineWidth=.5;C.beginPath();for(let i=1;i<6;i++){const a=-2.62+i/6*2.1;C.moveTo(cos(a)*1.5,sin(a)*1.5);C.lineTo(cos(a)*6.2,sin(a)*6.2)}C.stroke()});
// 낙서: 심 끝이 아래 테두리에 남기는 지그재그
const ZIG=[[-9,1.5],[-5,-3.2],[-5.6,1.8],[-.6,-3.4],[-1.4,2],[3.6,-3],[2.8,1.6],[7.4,-2.6],[10,.6]];
let ln=[],no=0,hq=-1,zn=[0,0],sc=null,dT=0,dd=1,zk=1,zt=0; // 그은 선, 점 번호, 지난 q, 지난 초록 칸, 낙서, 심이 부러진 때와 방향, 좁아진 정도와 그때
const grain=(x,p,a)=>{x.globalAlpha=min(1,a*2.4);x.rotate(p.r+p.t*p.w);x.fillStyle=p.col;x.beginPath();x.moveTo(-p.s,p.s*.3);x.lineTo(-p.s*.2,-p.s*.7);x.lineTo(p.s,-p.s*.1);x.lineTo(p.s*.3,p.s*.6);x.fill()};
const curl=(x,p,a,dt)=>{const c=shaving();p.vx*=1-1.4*dt;x.globalAlpha=min(1,a*3);const k=p.s*min(1,.3+p.t*5);x.rotate(p.r+sin(p.t*7+p.r)*.6+p.t*p.w);x.scale(k,k*(.45+.55*abs(cos(p.t*p.w*1.6+p.r))));x.drawImage(c.cv,-c.w/2,-c.h/2,c.w,c.h)};
const hit=(bx,y,s,pf)=>{for(let i=0;i<20;i++){const r=Math.random;A.fx.push({x:bx+(r()-.5)*8,y,vx:(r()-.5)*150,vy:-30-r()*95,t:0,l:.4+r()*.35,g:1.15,col:i%5?`rgb(${LEAD})`:'#8f8ba8',s:(.7+r()*1.1)*s,r:r()*6,w:(r()-.5)*20,f:grain})}
 if(pf)for(let i=0;i<4;i++){const r=Math.random;A.fx.push({x:bx,y:y-8*s,vx:(i-1.5)*52+(r()-.5)*24,vy:-60-r()*30,t:0,l:.7+r()*.2,g:1.1,col:'#fff',s:s*(.8+r()*.4),r:r()*6,w:(r()-.5)*6,f:curl})}};
const BAKE=[g=>pic(g,1),chip,shaving];let bk=0,bh=0; // 맞힌 순간에 굽느라 끊기지 않게 시작 화면에서 한 장씩 미리 굽는다
return{c:'#ffc627',glow:'#ffb42e',draw(bx,g,T,o){if(bh!==g.gh)bh=g.gh,bk=0;if(BAKE[bk])BAKE[bk++](g);const s=scale(g),X=A.x,yT=g.gy+g.gh/2+7,q=o.q; // yT = 심 끝(아래 테두리 한가운데)
 if(q>=0&&(hq<0||q<hq)){const h=zn[1]-zn[0],pf=abs(bx-(zn[0]+zn[1])/2)<h/12+.5;sc=flat(g,bx)?{x:bx,t:T,d:o.dir}:null;hit(bx,yT,s,pf)}hq=q;zn=A.zone;
 // 초록 칸이 몸보다 좁아지면 칸의 70%까지 같이 좁아진다(0.2초쯤 걸려 부드럽게)
 {const m=min(1,(zn[1]-zn[0])*.7/(15*s)),e=T-zt;zt=T;zk+=(m-zk)*(e>0&&e<.2?1-Math.exp(-e*14):1)}
 // 테두리에 그은 연필 선(0.5초쯤 남음)과 맞힌 자리의 낙서
 const lean=o.on?o.dir*.032:0;if(o.on){const x=bx-lean*(yT-g.gy),l=ln[ln.length-1];
  if(!l||abs(l[0]-x)>60){ln=[];for(let k=28;k-->0;){const q=x-o.dir*(k+1)*1.9;if(flat(g,q))ln.push([q,T-(k+1)/60,no++])}} // 자리가 뛰었으면 지나온 선을 이어 준다
  const e=ln[ln.length-1]||[x,T],n=max(1,Math.ceil(abs(x-e[0])/3));if(flat(g,x))for(let k=1;k<=n;k++)ln.push([e[0]+(x-e[0])*k/n,e[1]+(T-e[1])*k/n,no++]);dT=0;dd=o.dir}else if(o.dead&&!dT)dT=T;while(ln.length&&(T-ln[0][1]>.5||T<ln[0][1]))ln.shift();
 X.save();X.strokeStyle=`rgb(${LEAD})`;
 for(let i=ln.length-1;i>0;){let j=i-1;while(j>0&&ln[j][2]%4)j--;const a=ln[j],b=ln[i],h=.5+.3*sin(a[2]*.13)+.2*sin(a[2]*.31);i=j;if(abs(b[0]-a[0])>60)continue;X.globalAlpha=.8*(1-(T-b[1])/.5)*(.72+.28*h);X.lineWidth=(1.1+.35*h)*s;X.beginPath();X.moveTo(a[0],yT-.4);X.lineTo(b[0],yT-.4);X.stroke()}
 X.lineCap=X.lineJoin='round';
 if(sc){const t=T-sc.t;if(t>.95||t<0)sc=null;else{const n=min(1,t/.2)*(ZIG.length-1),F=(d,w,al)=>{X.globalAlpha=al*min(1,(.95-t)/.35);X.lineWidth=w*s;X.beginPath();ZIG.forEach((p,i)=>{if(i>n+1)return;const k=min(1,n-i+1),z=ZIG[max(0,i-1)];X[i?'lineTo':'moveTo'](sc.x+(z[0]+(p[0]-z[0])*k)*s*sc.d,yT-2+d+(z[1]+(p[1]-z[1])*k)*s)});X.stroke()};F(0,1.5,.75);F(.6,.6,.6)}}
 X.restore();
 // 맞히면 멈춘 동안(0.06초)은 똑바로 꾹 누르고, 떠나면서 사각사각 흔든다
 const wag=q>.17?sin((q-.17)*25)*.2*(1-q)**1.4:0,push=q>=0&&q<.34?1-.06*sin(q/.34*PI):1,p=pic(g,o.dead?1:0);
 X.save();X.translate(bx,g.gy);X.rotate(lean+wag);X.translate(0,yT-g.gy);X.scale(zk*(2-push),push);X.drawImage(p.cv,-8.2*s,-71.6*s,p.w,p.h);X.restore();
 // 부러진 심: 톡 튀어 테두리 위에 눕는다
 if(o.dead){const t=min(1,(T-dT)/.42),c=chip(g);X.save();X.translate(bx+dd*13*s*t,yT-4*s+(5*t-26*t*(1-t))*s);X.rotate(-dd*1.35*min(1,t*1.2));X.drawImage(c.cv,-4*s,-6*s,c.w,c.h);X.restore()}
}}};
