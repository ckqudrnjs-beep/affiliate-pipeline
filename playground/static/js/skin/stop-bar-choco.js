/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 딱 멈춰 막대 '초코 막대과자'(2027-11-01): 노릇한 비스킷 손잡이, 짙고 반들반들한 초콜릿, 굵은 흰 초콜릿 줄, 아몬드, 리본. 맞히면 윗동이 똑 떨어져 튀었다가 0.2초 안에 착 붙는다. 놓치면 세모 밑의 초콜릿 몸은 그대로 있고 아래 손잡이가 부러져 리본째 옆으로 눕는다
(window.NRS=window.NRS||{})['stop-bar-choco']=A=>{
const {sin,cos,abs,min,max,PI}=Math,H=n=>{n=sin(n*127.1+11.7)*43758.5453;return n-Math.floor(n)},P=s=>new Path2D(s);
const K='#210906',KB='#6b3210',KR='#4c0a1e'; // 외곽선: 초콜릿, 비스킷, 리본
const lin=(C,x0,y0,x1,y1,q)=>{const g=C.createLinearGradient(x0,y0,x1,y1);q.forEach(([o,c])=>g.addColorStop(o,c));return g};
const fil=(C,s,c)=>{C.fillStyle=c;C.fill(P(s))},pen=(C,s,c,w)=>{C.strokeStyle=c;C.lineWidth=w;C.stroke(P(s))},inside=(C,s,f)=>{C.save();C.clip(P(s));f();C.restore()};
const scale=g=>(g.gh+26)/75;
// 부러진 자리: 비스킷 심(JB)이 초콜릿(JC)보다 길게 남는다. 비스듬히, 고르지 않게
const jag=(q,y)=>q.map(([x,d])=>`L${x} ${(y+d).toFixed(2)}`).join(''),rev=q=>[...q].reverse();
const JB=[[-4.2,-1.9],[-3.5,-2.3],[-2.7,-1.4],[-2.1,-1.7],[-1.2,-.1],[-.5,-.5],[.2,.9],[1.1,.4],[1.7,1.2],[2.6,.7],[3.4,1.7],[4.2,1.3]],JC=[[-5.2,-1.2],[-4.1,-1.7],[-2.9,-.6],[-1.4,-.9],[-.3,.6],[1.2,.3],[2.7,1.5],[3.9,1],[5.2,1.6]];
// 초콜릿 옷: 속에 묻힌 아몬드 때문에 옆선이 조금씩 불룩하다. 아래는 흘러내린 자국
const DOME='C-5.6 4.2-3.6 1.3 0 1.3C3.6 1.3 5.6 4.2 5.2 9',SR='C5.6 11 5.7 13 5.2 15.2C4.9 17 5 19 5.2 21',SR2='C5.6 29.6 5.7 31 5.2 33C5 34.4 5.2 35.6 5.2 37',DRIP='C5.4 40.4 4.9 42.6 3.9 42.5C2.8 42.3 3.1 39.6 2 39.4C.9 39.2 1.2 46.8-.5 47C-2.1 47.1-1.3 40.4-2.4 40.1C-3.3 39.8-3 43.4-4.1 43.5C-5.4 43.6-5.4 40.4-5.2 37',SL2='C-4.9 35.4-5.7 33.6-5.5 31.6C-5.4 30-5 28.6-5.2 27',SL='C-5 18-5.7 16-5.5 13.6C-5.4 12-5.1 10.6-5.2 9';
const core=m=>m===3?`M-4.2 34H4.2${jag(rev(JB),54.4)}Z`:m===4?`M-4.2 53${jag(JB,53.4)}L4.4 69.6C4.4 72.4 3 73.4 0 73.4C-3 73.4-4.4 72.4-4.4 69.6Z`:m===2?`M-4.2 16H4.2${jag(rev(JB),25)}Z`:`M-4.2 ${m?24:34}${m?jag(JB,23.6):'H4.2'}L4.4 69.6C4.4 72.4 3 73.4 0 73.4C-3 73.4-4.4 72.4-4.4 69.6Z`;
const coat=m=>m===4?'':m===2?`M-5.2 9${DOME}${SR}${jag(rev(JC),22)}${SL}Z`:`M-5.2 ${m%3?27:9}${m%3?jag(JC,26.4):DOME+SR}L5.2 28${SR2}${DRIP}${SL2}${m%3?'':'L-5.2 21'+SL}Z`;
// 아몬드 [자리, 크기, 기울기, 모양 0 다진 것 1 반달 2 얇게 저민 것]
const NUT=[[2.3,6.2,1,-.3,2],[-2.6,10.8,1.05,.4,0],[4.5,12.2,.95,1.7,1],[-4.5,17.2,.95,1.3,1],[2.2,17.6,1.05,.8,0],[-2.9,29.4,1.05,.9,2],[4.6,30.2,.9,2.6,0],[1.1,35.2,1,.3,0],[-4.4,35.6,.85,2.1,1]];
const NS=['M-1.5-.2Q-1.3-1.1-.2-1.1Q1.1-1.3 1.5-.4Q1.8.4.9.8Q-.1 1.4-1.1.8Q-1.8.4-1.5-.2Z','M-1.5.6Q-1.4-1.2.2-1.2Q1.6-1.1 1.6.5Q.5.9-.1.7Q-.9 1.1-1.5.6Z','M0-2.1C1.4-1.1 1.7.7.9 1.5C.4 2-.4 2-.9 1.5C-1.7.7-1.4-1.1 0-2.1Z'];
const nut=(C,z,k)=>{C.scale(z,z);fil(C,NS[k],lin(C,-1,-1.2,1,1.3,[[0,'#fff6dc'],[.45,'#fbdfa6'],[1,'#d79a52']]));inside(C,NS[k],()=>{if(k===2){pen(C,NS[2],'#b0662a',.7);pen(C,'M0-1.2Q.4.2 0 1.1','rgba(190,120,56,.5)',.3)}else pen(C,k?'M-1.5.7Q-.9 1.1-.1.75Q.5 1 1.6.55':'M1.5-.4Q1.8.4.9.8Q-.1 1.4-1.1.8','#a95f27',.75)});pen(C,k===2?'M-.6-.9Q-.9 0-.6.8':'M-1-.4Q-.6-.9.3-.85','rgba(255,255,250,.95)',.36)};
// 흰 초콜릿 줄 [왼쪽 높이, 기운 정도, 굵기]
const DRZ=[[10.4,4,2.1],[15.6,3.2,1.7],[22.4,4.6,2.2],[28,3.4,1.8],[34.6,4.4,2.2]];
// m: 0 온전함, 1 부러지고 남은 몸, 2 날아가는 윗동, 3 손잡이가 떨어진 몸, 4 떨어진 손잡이(3·4 는 놓쳤을 때). r: 놓쳐서 붉은 기
const pic=(g,m,r)=>A.art('choco'+m+(r?'r':''),14.8*scale(g),(m===2?28.6:75.4)*scale(g),(C,w)=>{const s=w/14.8,co=core(m),ch=coat(m),ok=y=>m===1?y>28.4:m===2?y<20.4:m<4;C.scale(s,s);C.translate(7.1,.2);C.lineJoin=C.lineCap='round';
 pen(C,co,KB,2.2);pen(C,ch,K,2.2);const nuts=f=>{for(const q of NUT)if(ok(q[1])){C.save();C.translate(q[0],q[1]);f(q);C.restore()}};
 nuts(q=>{if(abs(q[0])>4){C.rotate(q[3]);C.scale(q[2],q[2]);pen(C,NS[q[4]],K,2.2/q[2])}});
 // 비스킷: 왼쪽이 밝고 끝이 더 구워졌다
 fil(C,co,lin(C,-4.4,0,4.4,0,[[0,'#ffc964'],[.2,'#ffeab0'],[.46,'#ffc55a'],[.8,'#dd8c2c'],[1,'#f3ae55']]));
 inside(C,co,()=>{C.fillStyle=lin(C,0,56,0,74,[[0,'rgba(170,84,20,0)'],[1,'rgba(160,76,16,.75)']]);C.fillRect(-6,54,12,21);
  for(let i=0;i<110;i++){const y=(m%3?m>3?52:21:38)+H(i)*(m===2?6:m===1?50:m===4?20:35),x=-4.4+8.8*H(i+50);C.fillStyle=H(i+7)<.55?'rgba(150,84,28,.4)':'rgba(255,246,214,.6)';C.beginPath();C.ellipse(x,y,.16+.3*H(i+9),.14+.22*H(i+3),H(i)*3,0,7);C.fill()}
  // 부러진 속: 밝고 푸석한 단면
  if(m){const y=[0,23.6,25,54.4,53.4][m],d=m%3===1?1:-1;pen(C,'M-6 '+(y-2)+jag(JB,y),'#fff0c4',1.7);for(let i=0;i<26;i++){const x=-4+8*H(i+80);C.fillStyle=i%3?'rgba(168,98,38,.65)':'rgba(255,250,226,.9)';C.beginPath();C.ellipse(x,y+x*.36+d*(.9+2.4*H(i+90)),.2+.3*H(i+5),.18+.16*H(i+2),H(i)*3,0,7);C.fill()}}
  // 굽기 전에 콕콕 찍은 구멍
  for(const y of [50.6,57.8]){C.fillStyle='#8a4a1a';C.beginPath();C.ellipse(0,y,.75,.6,0,0,7);C.fill();pen(C,`M-.6 ${y+.55}Q0 ${y+1} .7 ${y+.45}`,'rgba(255,240,200,.9)',.35)}
  // 초콜릿이 비스킷에 지는 그늘
  if(m<2||m===3){C.translate(.5,1.2);pen(C,ch,'rgba(90,36,10,.45)',1.4)}});
 // 초콜릿
 if(m<4){fil(C,ch,lin(C,-5.4,0,5.4,0,[[0,'#5c2a18'],[.13,'#94532f'],[.34,'#5f2b17'],[.62,'#421a0e'],[.88,'#280d06'],[1,'#8a5138']]));
 inside(C,ch,()=>{
  for(const [x,y,z] of [[-.6,5.6,1.4],[1.4,12.6,1.2],[-1.4,19.4,1.3],[2.6,25.6,1.4],[1.6,31.2,1.2],[-2.2,38,1.1]]){C.fillStyle='rgba(20,5,2,.35)';C.beginPath();C.ellipse(x+.4,y+.5,z,z*.85,0,0,7);C.fill();C.fillStyle='rgba(176,104,66,.34)';C.beginPath();C.ellipse(x-.15,y-.2,z*.85,z*.65,0,0,7);C.fill()}
  // 매끈한 초콜릿의 윤기(흰 줄 아래로 지나간다)
  pen(C,'M-3.1 5.2C-3.6 11-3 20-3.4 27S-3.1 34-3.3 40.6','rgba(255,190,140,.3)',2.1);pen(C,'M4.3 8V38','rgba(255,170,124,.4)',.6);
  // 흰 초콜릿 줄: 몸을 감고 돌아 살짝 처진다
  for(const [y,d,z] of DRZ){const L=`M-6.4 ${y}C-3 ${y+.9} 2 ${(y-d+1.7).toFixed(1)} 6.4 ${(y-d).toFixed(1)}`;C.save();C.translate(.25,.8);pen(C,L,'rgba(14,3,1,.6)',z+.3);C.restore();pen(C,L,'#e9c795',z);C.save();C.translate(-.1,-.25);pen(C,L,'#fffaf0',z*.7);C.restore()}
  // 반들거리는 빛은 맨 위에: 왼쪽 긴 줄, 방울마다 한 점
  pen(C,'M-3.4 5.8C-3.8 8.4-3.7 10.6-3.6 14.4M-3.5 23.4V29.8M-3.6 36.6V38.6M-4.2 41V42.2M-.6 43.4V45.6','rgba(255,248,240,.95)',.95)});
 nuts(q=>{C.save();C.translate(.35,.7);C.rotate(q[3]);C.scale(q[2]*1.1,q[2]*1.1);fil(C,NS[q[4]],'rgba(36,10,5,.55)');C.restore();C.rotate(q[3]);nut(C,q[2],q[4])})}
 if(r){C.globalCompositeOperation='source-atop';C.fillStyle='rgba(214,16,24,.24)';C.fillRect(-9,-5,18,84)}
});
// 다시 붙은 자리의 금: 초콜릿이 갈라져 노릇한 속이 비치다가 아문다
const seam=g=>A.art('chocoseam',12*scale(g),9*scale(g),(C,w)=>{C.scale(w/12,w/12);C.translate(6,4.5);C.lineJoin=C.lineCap='round';const L='M'+jag(JC,0).slice(1);pen(C,L,'#170402',2);pen(C,'M-2.9-.6L-3.6-3.2L-3-4M2.7 1.5L3.4 3.4M-.3.6L-1.1 2.8','#170402',.7);pen(C,L,'#ffd98c',.95);pen(C,'M-4.1-1.7L-2.9-.6L-1.4-.9M1.2.3L2.7 1.5','#fff6da',.4)});
// 튀는 아몬드
const almond=(g,k)=>A.art('choconut'+k,6*scale(g),6*scale(g),(C,w)=>{C.scale(w/6,w/6);C.translate(3,3);C.lineJoin=C.lineCap='round';pen(C,NS[k],K,1.5);nut(C,1,k)});
// 리본: 고리·매듭 한 장, 꼬리 한 장(뒤집어 두 번 쓴다)
const RB=[[0,'#ff8b9c'],[.35,'#ec4562'],[1,'#a3173a']],LOOP='M0-.5C-2.4-4.4-7.6-5.6-8.4-2.2C-8.9 0-8 2.6-6.6 2.9C-4.4 3.3-2 1.6 0 .7Z',BACK='M-1.6-.4C-3.4-2.8-6.4-3.4-6.9-1.7C-7.1-.2-4.4.4-1.6 0Z',KNOT='M-1.8-1.9Q0-2.5 1.8-1.9Q2.4 0 1.8 2Q0 2.7-1.8 2Q-2.4 0-1.8-1.9Z',BAND='M-4.8-1.7Q0-.9 4.8-1.7V1.5Q0 2.3-4.8 1.5Z',TAIL='M-.9 0C-1.4 3-3.4 5.6-4.9 8.8L-2.9 8.5L-1.7 10.4C-.9 6.6.9 3.8 1.1 0Z';
const bow=(g,r)=>A.art('chocobow'+r,20*scale(g),10*scale(g),(C,w)=>{C.scale(w/20,w/20);C.translate(10,5.4);C.lineJoin=C.lineCap='round';pen(C,BAND,KR,2);
 for(const d of [-1,1]){C.save();C.scale(-d,1);pen(C,LOOP,KR,2);fil(C,LOOP,lin(C,0,-4,0,3,RB));fil(C,BACK,'#861030');pen(C,'M-1.6-.5C-3.6-3.2-6.8-3.8-7.6-1.9','rgba(255,214,220,.85)',.55);pen(C,'M-1.4.5L-4.8 1.9','rgba(110,8,40,.7)',.5);C.restore()}
 pen(C,KNOT,KR,1.5);fil(C,KNOT,lin(C,-2,-2,2,2,RB));pen(C,'M-1-1.3Q-.6 0-.9 1.4','rgba(110,8,40,.55)',.45);pen(C,'M-.2-1.6Q.5-1.7 1.1-1.4','rgba(255,226,230,.95)',.6);if(r){C.globalCompositeOperation='source-atop';C.fillStyle='rgba(214,16,24,.24)';C.fillRect(-10,-7,20,14)}});
const tail=g=>A.art('chocotail',8.8*scale(g),13.2*scale(g),(C,w)=>{C.scale(w/8.8,w/8.8);C.translate(6.2,1.4);C.lineJoin='round';pen(C,TAIL,KR,2);fil(C,TAIL,lin(C,-3,0,2,4,RB));pen(C,'M-.2.6C-.8 3.6-2.4 5.8-3.4 7.9','rgba(255,206,214,.7)',.6)});
// 부스러기: 비스킷, 초콜릿, 아몬드
const CR=[['#ffe0a0','#b97a34'],['#efb961','#8f531f'],['#9a5430','#431609'],['#fff3d2','#c98a45']],CS=['M-1.1-.2Q-1-.9-.1-.9Q.9-1.1 1.1-.2Q1.4.6.5.8Q-.3 1.1-.8.7Q-1.4.4-1.1-.2Z','M-.9-.6Q-.1-1.1.8-.6Q1.2.1.6.8Q-.2 1-.9.6Q-1.3 0-.9-.6Z','M-1.4.1Q-.8-.7.2-.6Q1.2-.6 1.4 0Q1 .7 0 .6Q-1 .8-1.4.1Z'].map(P);
const crumb=(x,p,a)=>{x.globalAlpha=min(1,a*3);x.rotate(p.r+p.t*p.w);x.scale(p.s,p.s);x.fillStyle=CR[p.c][1];x.fill(CS[p.v]);x.translate(-.14,-.2);x.scale(.74,.7);x.fillStyle=CR[p.c][0];x.fill(CS[p.v])};
const spray=(x,y,n,s,d,v)=>{const R=Math.random;for(let i=0;i<n;i++)A.fx.push({x:x+(R()-.5)*8*s,y:y+(R()-.5)*3*s,vx:d*18+(R()-.5)*v*1.5,vy:-R()*v*1.2-26,t:0,l:.45+R()*.4,g:1.2,c:[0,1,0,2,1,2][i%6],v:i%3,s:(.75+R()*R()*1.7)*s,r:R()*6,w:(R()-.5)*24,f:crumb})};
const nuts=(g,x,y,n,d)=>{const R=Math.random;for(let i=0;i<n;i++){const p=almond(g,[2,0,1][i%3]);A.fx.push({x:x+(R()-.5)*7,y,vx:d*24+((i+.5)/n-.5)*170+(R()-.5)*20,vy:-150-R()*70,t:0,l:.75+R()*.2,g:1.25,r:R()*6,w:(R()-.5)*20,f(C,q,a){C.globalAlpha=min(1,a*4);C.rotate(q.r+q.t*q.w);C.drawImage(p.cv,-p.w/2,-p.h/2,p.w,p.h)}})}};
const flat=(g,x)=>x>g.gx+g.gh/2&&x<g.gx+g.gw-g.gh/2;
let hq=-1,ht=-9,hd=1,pf=0,land=0,dT=0,dd=1,lx=0,lT=0,sw=0,sv=0,zc=null,zk=1; // 지난 q, 맞힌 때·쪽, 한가운데였나, 다시 붙었나, 놓친 때·넘어질 쪽, 지난 자리·때, 리본이 쏠린 정도와 그 빠르기, 지난 초록 칸, 좁아진 정도
const BAKE=[g=>pic(g,1),g=>pic(g,2),g=>pic(g,3,1),g=>pic(g,4,1),g=>bow(g,1),seam,...[0,1,2].map(k=>g=>almond(g,k))];let bk=0,bh=0; // 맞힌 순간에 굽느라 끊기지 않게 시작 화면에서 한 장씩 미리 굽는다
return{c:'#d59a5c',glow:'#ffb071',draw(bx,g,T,o){if(bh!==g.gh)bh=g.gh,bk=0;if(BAKE[bk])BAKE[bk++](g);const s=scale(g),X=A.x,q=o.q,top=g.gy-g.gh/2-13,dt=T-lT,oy=top-g.gy;
 if(q>=0&&(hq<0||q<hq)){ht=T;hd=o.dir;land=0;const z=zc;pf=z&&abs(bx-(z[0]+z[1])/2)<(z[1]-z[0])/12+.5?1:0;spray(bx,top+24*s,pf?22:16,s,hd,pf?155:125);nuts(g,bx,top+20*s,pf?6:3,hd)}
 hq=q;if(o.on&&A.zone)zc=[...A.zone];if(!o.dead)dT=0;else if(!dT){dT=T;ht=-9;dd=flat(g,bx+o.dir*26*s)?o.dir:-o.dir;spray(bx,top+53*s,16,s,dd,90)}
 // 초록 칸이 몸보다 좁아지면 칸의 70%까지 같이 좁아진다(0.2초쯤 걸려 부드럽게)
 {const Z=A.zone,m=min(1,(Z[1]-Z[0])*.7/(12.8*s));zk+=(m-zk)*(dt>0&&dt<.2?1-Math.exp(-dt*14):1)}
 const t=T-ht,f=(t-.04)/.11,e=max(0,t-.05),jolt=t<.5?-hd*.07*Math.exp(-9*e)*sin(min(1,e*30)*1.57)*cos(e*26):0,df=o.dead?T-dT:9,shake=df<.3?sin(df*74)*.025*(1-df/.3):0;
 if(f>=1&&f<3&&!land){land=1;spray(bx-4*s,top+24*s,3,s,-2.6,40);spray(bx+4*s,top+24*s,3,s,2.6,40)}
 // 리본은 용수철처럼 늦게 따라온다
 if(dt>0&&dt<.2){const v=o.on?max(-300,min(300,(bx-lx)/dt)):0,h=min(.033,dt);sv+=((-v/300-sw+(jolt+shake)*6)*170-sv*12)*h;sw+=sv*h}else if(dt)sw=sv=0;lx=bx;lT=T;
 const down=f>=1&&f<2?sin((f-1)*PI)*.05*(2-f):0,r=o.dead?1:0;
 X.save();X.translate(bx,g.gy);X.rotate((o.on?o.dir*.035:0)+jolt+shake);X.translate(0,37*s);X.scale(zk*(1+down),1-down);X.translate(0,-37*s);
 const put=m=>{const p=pic(g,m,r);X.drawImage(p.cv,-7.1*s,oy-.2*s,p.w,p.h)},half=(x,y,a)=>{const p=pic(g,2,r);X.save();X.translate(x*s,oy+y*s);X.scale(1/zk,1);X.rotate(a);X.scale(zk,1);X.drawImage(p.cv,-7.1*s,-12.7*s,p.w,p.h);X.restore()};
 let hx=0,hy=0,ha=0; // 부러진 손잡이: 톡 튀었다가 틀 위에 눕는다
 if(o.dead){put(3);const k=min(1,max(0,df-.05)/.3),b=min(1,max(0,df-.35)/.2);hx=dd*(17*k+3*b);hy=3.6*k*k-9*k*(1-k)*2-7*b*(1-b);ha=-dd*(1.36*k*(2-k)+.24*sin(b*PI)*(1-b)-.04*b)}
 else if(t<.04){put(1);half(-hd*.9,12,-hd*.1)}
 else if(f<1){put(1);const k=4*max(0,f)*(1-f);half(-hd*(.9*(1-f)+1.6*k),12.5-(pf?14:9)*k,-hd*(.1*(1-f)+(pf?.5:.34)*k))}
 else{put(0);if(t<.62){const c=seam(g);X.globalAlpha=min(1,(.62-t)*3.4);X.drawImage(c.cv,-6*s,oy+19.9*s,c.w,c.h);X.globalAlpha=1}}
 // 리본
 const tl=tail(g),bw=bow(g,r);X.translate(hx*s,oy+(63+hy)*s);if(r){const p=pic(g,4,1);X.scale(1/zk,1);X.rotate(ha);X.scale(zk,1);X.drawImage(p.cv,-7.1*s,-63.2*s,p.w,p.h);X.translate(0,3*s);X.rotate(-ha*.45)}else X.translate(0,3*s);X.scale(.88,.88);for(const d of [-1,1]){X.save();X.translate(d*-.6*s,1*s);X.scale(d<0?1:-1,d<0?1:.84);X.rotate((d<0?-1:1)*-(sw*.75+sin(T*2.6+d)*.04)+.06);X.drawImage(tl.cv,-6.2*s,-1.4*s,tl.w,tl.h);X.restore()}
 X.rotate(sw*.05);X.scale(1,1-abs(sw)*.06);X.drawImage(bw.cv,-10*s,-5.4*s,bw.w,bw.h);
 X.restore();
}}};
