/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 딱 멈춰 막대 '찰옥수수'(2027-08-23): 흰 알과 보라 알이 섞인 찰옥수수, 반쯤 벗긴 껍질과 수염. 움직이면 수염과 껍질이 뒤로 쏠리고, 맞히면 알 몇 개가 위로 톡 튀었다 다시 찬다. 놓치면 알이 우수수 떨어져 속대만 남는다
(window.NRS=window.NRS||{})['stop-bar-corn']=A=>{
const {sin,cos,abs,min,max,PI}=Math,H=n=>{n=sin(n*127.1+11.7)*43758.5453;return n-Math.floor(n)},P=s=>new Path2D(s);
const K='#3a1636',KG='#2c4a12'; // 알 외곽선, 껍질 외곽선
const lin=(C,x0,y0,x1,y1,q)=>{const g=C.createLinearGradient(x0,y0,x1,y1);q.forEach(([o,c])=>g.addColorStop(o,c));return g};
const fil=(C,s,c)=>{C.fillStyle=c;C.fill(P(s))},pen=(C,s,c,w)=>{C.strokeStyle=c;C.lineWidth=w;C.stroke(P(s))},inside=(C,s,f)=>{C.save();C.clip(P(s));f();C.restore()};
// 알 [밝은 곳, 본색, 가장자리]: 흰, 보라, 연보라, 검보라
const KC=[['#fffef8','#fcedc8','#cb9c5c'],['#c08fda','#7a3a99','#3d1555'],['#fff2f7','#e2bcd6','#95589a'],['#9670b2','#4e2464','#260d36']];
// 알 하나의 자리: 원기둥에 네 줄(줄 사이 골이 한가운데), 이웃 줄은 반 칸 어긋난다. 끝으로 갈수록 잘아진다. 몸 너비는 외곽선까지 14
const GRID=[];for(let i=0;i<17;i++)for(let c=0;c<4;c++){const y=4.6+(i+(c&1?.5:0))*3.4,t=max(0,26-y)/26,R=1-.46*t**2,n=i*4+c;if(y<6&&(c<1||c>2))continue;
 GRID.push({n,c,x:R*[-4.7,-1.86,1.86,4.7][c],y:y+.4*(H(n)-.5),w:R*(c%3?3.76:2.5)*(.97+.06*H(n+31)),h:(3.6-.6*t)*(.96+.08*H(n+77)),k:(v=>v<.56?0:v<.78?1:v<.86?2:3)(H(n*5.1+9)*.74+.26*(.5+.5*sin(i*.9+c*1.7)))})}
const box=(C,o,z)=>{const w=o.w*z,h=o.h*z,r=min(w,h);C.beginPath();C.roundRect?C.roundRect(o.x-w/2,o.y-h/2,w,h,[r*.46,r*.46,r*.32,r*.32]):C.ellipse(o.x,o.y,w/2,h/2,0,0,7)};
const SH=[[.99,.96,.93],[1,1,1],[.95,.89,.87],[.76,.6,.64]]; // 줄마다 받는 빛(왼쪽 위에서 온다)
const ker=(C,o,z)=>{const q=KC[o.k].map(h=>A.rgb(A.hx(h).map((v,i)=>v*SH[o.c][i]))),e=o.c-1.5,g=C.createRadialGradient(o.x-o.w*(.15+.06*e),o.y-o.h*.2,.2,o.x,o.y+.1,o.h*.76*z);g.addColorStop(0,q[0]);g.addColorStop(.6,q[1]);g.addColorStop(1,q[2]);C.fillStyle=g;box(C,o,z);C.fill();
 if(o.c>2){C.strokeStyle='rgba(255,196,226,.34)';C.lineWidth=.45;C.beginPath();C.moveTo(o.x+o.w*.36,o.y-o.h*.22);C.lineTo(o.x+o.w*.36,o.y+o.h*.24);C.stroke()}
 C.fillStyle=`rgba(255,255,255,${(o.k?.62:.95)*[.85,1,.8,.38][o.c]})`;C.beginPath();C.ellipse(o.x-o.w*(.16+.06*e),o.y-o.h*.27,o.w*.2*z,.38*z,-.2,0,7);C.fill()};
// 알이 빠진 자리: 속대의 오목한 홈
const cup=(C,o)=>{C.fillStyle=['#e8cd9a','#f2dcae','#e6c998','#b48b6e'][o.c];box(C,o,1.03);C.fill();C.fillStyle=lin(C,0,o.y-o.h*.4,0,o.y+o.h*.4,[[0,'#6f4226'],[1,'#c9a067']]);C.beginPath();C.ellipse(o.x,o.y+.1,o.w*.36,o.h*.27,0,0,7);C.fill()};
// 껍질: 옆 두 장, 앞에서 엇갈리는 두 장, 젖혀져 늘어진 한 장
const LL='M-1.4 69C-4.6 67-5.9 61.4-5.9 52C-5.9 44.6-5.7 39.4-6 33.4C-4.2 37.4-3.2 42-2.9 48C-2.6 55-2 60.6 0 66Z',LR='M1.4 69C4.6 67 5.9 62 5.9 54C5.9 48.6 5.7 45 6 40.4C4.4 43.6 3.4 47.4 3.1 51.6C2.8 57.4 2 62 0 66Z',
 FA='M.8 69.6C4.2 68.6 5.2 63.4 4.7 57.6C4.3 53.8 3.5 50.4 2.4 46.4C1.7 51 .4 56.8-1.8 62.4C-2.1 66-1.2 69.4 .8 69.6Z',FB='M-.8 69.6C-4.2 68.6-5.4 63.6-4.9 58.4C-4.5 54.8-3.7 51.4-2.6 48.2C-1.5 53.4 .1 58.2 2.6 62.4C2.9 66 1.8 69.6-.8 69.6Z',
 STEM='M-2.2 66H2.2L2.7 73.2C2.7 75.3-2.7 75.3-2.7 73.2Z',DROOP='M-1 3.6C.4 .4 2.8 0 4.2 2C5.5 4.2 5.3 9 4 13.4C3.4 9.6 2.6 7.4 .4 6.4Z';
const vein=(x0,x1,y,tx,ty,bow,n)=>[...Array(n)].map((_,i)=>{const x=x0+(x1-x0)*i/(n-1);return[`M${x} ${y}Q${x*bow} ${(y+ty)/2+2} ${tx} ${ty}`,i%2?'rgba(255,255,220,.7)':'rgba(74,108,22,.5)',.45]});
const leaf=(C,s,g,V)=>{fil(C,s,g);inside(C,s,()=>{for(const [d,c,w] of V)pen(C,d,c,w)})};
const scale=g=>(g.gh+26)/75;
// m: 0 온전함, 1 알 몇 개가 튀어 빈 모습, 2 놓쳐서 속대만 남은 모습, 3 놓친 순간(아직 알이 붙어 있음)
const HOLE=[21,22,26,29,30,33,35,38],HS=GRID.filter(o=>HOLE.includes(o.n)),gone=o=>H(o.n*1.9+5)<.8; // 맞히면 튀는 알, 놓치면 빠지는 알
const PWD=15,pic=(g,m)=>A.art('corn'+m,PWD*scale(g),75.2*scale(g),(C,w)=>{const s=w/PWD;C.scale(s,s);C.translate(PWD/2,-1.3);C.lineJoin=C.lineCap='round';
 pen(C,STEM,KG,2.1);C.strokeStyle=K;C.lineWidth=2.1;for(const o of GRID){box(C,o,.98);C.stroke()}for(const q of [LL,LR,FA,FB])pen(C,q,KG,2);
 fil(C,STEM,lin(C,-3,0,3,0,[[0,'#b7cf6a'],[.3,'#e9f2b2'],[1,'#7d9a3a']]));C.fillStyle='#f6f3d2';C.beginPath();C.ellipse(0,73.4,2.2,.9,0,0,7);C.fill();
 C.save();C.beginPath();C.rect(-9,0,18,66);C.clip();C.fillStyle='#6a3a44';for(const o of GRID){box(C,o,1.08);C.fill()}
 for(const o of GRID){m===1&&HS.includes(o)||m===2&&gone(o)?cup(C,o):ker(C,o,.985)}C.restore();
 leaf(C,LL,lin(C,-6,0,-1.6,0,[[0,'#f5f7c6'],[.4,'#d3e383'],[1,'#8aa63c']]),vein(-4.4,0,69,-5.8,33.4,1.6,5));
 leaf(C,LR,lin(C,1.6,0,6,0,[[0,'#a9c150'],[.55,'#8fae41'],[1,'#5d7c22']]),vein(4.4,0,69,5.8,40.4,1.5,5));
 // 앞 껍질이 옆 껍질과 알 위에 지는 그늘
 inside(C,'M-6 30H6V70H-6Z',()=>{C.translate(.5,-1);fil(C,FA,'rgba(40,50,10,.4)')});
 leaf(C,FA,lin(C,-2,0,5,0,[[0,'#c3d76c'],[.5,'#b3cb5b'],[1,'#6f8f2c']]),vein(-1.2,4,69,2.4,46.4,1.25,6));pen(C,FB,KG,1);
 leaf(C,FB,lin(C,-5,0,2.4,0,[[0,'#eef4b4'],[.4,'#dbe88c'],[1,'#a3be4c']]),vein(-4,1.8,69,-2.6,48.2,1.25,6));
 if(m>1){C.globalCompositeOperation='source-atop';C.fillStyle='rgba(214,16,24,.24)';C.fillRect(-12,-4,24,83)}
});
// 젖혀져 늘어진 껍질: 뿌리(0,4)를 잡고 흔들린다
const droop=m=>A.art('corndroop'+m,8.6,17,C=>{C.translate(2.2,1.7);C.lineJoin=C.lineCap='round';pen(C,DROOP,KG,2);leaf(C,DROOP,lin(C,0,0,5,8,[[0,'#a9c150'],[.4,'#e6efa6'],[1,'#8aa63c']]),[['M0 4.6C1.8 1.8 4.6 2.4 4 13','rgba(74,108,22,.5)',.45],['M0 5.6C2 3.6 3.8 5 4 13','rgba(255,255,220,.8)',.45]]);if(m){C.globalCompositeOperation='source-atop';C.fillStyle='rgba(214,16,24,.24)';C.fillRect(-3,-3,14,20)}});
// 떨어져 나온 알 하나: 위는 둥글고 아래는 하얀 뿌리로 좁아진다
const SEED='M-2.3-1.2C-2.4-3.2 2.4-3.2 2.3-1.2C2.2 .8 1.1 2.8 0 3C-1.1 2.8-2.2 .8-2.3-1.2Z';
const seed=(g,k)=>A.art('cornk'+k,8*scale(g),8*scale(g),(C,w)=>{C.scale(w/8,w/8);C.translate(4,4);C.lineJoin='round';pen(C,SEED,K,1.5);const q=KC[k];inside(C,SEED,()=>{const r=C.createRadialGradient(-.7,-1.7,.2,0,-.6,3.4);r.addColorStop(0,q[0]);r.addColorStop(.55,q[1]);r.addColorStop(1,q[2]);C.fillStyle=r;C.fillRect(-4,-4,8,8);C.fillStyle=lin(C,0,.6,0,3,[[0,'rgba(248,222,160,0)'],[.6,'#f8dea0']]);C.fillRect(-4,.6,8,3)});C.fillStyle='rgba(255,255,255,.95)';C.beginPath();C.ellipse(-.9,-1.8,.6,.38,-.4,0,7);C.fill()});
// 게이지의 둥근 양 끝에는 받쳐 줄 테두리가 없다
const flat=(g,x)=>x>g.gx+g.gh/2&&x<g.gx+g.gw-g.gh/2;
// 알이 날아가 테두리에서 통통 튀다 멎는다. up 이면 위 테두리(맞힘: 초록 칸을 지나지 않는다), 아니면 아래 테두리에 떨어진 자리(x)와 가까울수록 소복이 쌓인다
const toss=(g,x,y,k,vx,vy,l,w,r,up)=>{const e=seed(g,k),h=Math.random(),z0=scale(g);let n=0,yB=1e9;A.fx.push({x,y,vx,vy,t:-w,l,g:1.25,f(C,p,a,dt){
 if(!n)yB=up?g.gy-g.gh/2-(11.6+h*2.4)*z0:g.gy+g.gh/2+(8.2-h*(3+7*max(0,1-abs(p.x-x)/16/z0)))*z0;if(p.vy>0&&p.y>=yB&&n<3&&p.y<yB+9&&flat(g,p.x)){p.y=yB;p.vx*=up?.8:.5;r[1]*=-.45;if(++n>2||p.vy<34)p.vx=p.vy=r[1]=0,p.g=1e-6,n=3;else p.vy*=-.36}
 const z=min(1,.8+p.t*2);C.globalAlpha=min(1,a*4);C.rotate(r[0]+=r[1]*dt);C.scale(z,z);C.drawImage(e.cv,-e.w/2,-e.h/2,e.w,e.h)}})};
let hq=-1,ht=-9,hd=1,dT=0,lx=0,lT=0,sw=0,sv=0,zc=null,zk=1; // 지난 q, 맞힌 때·쪽, 놓친 때, 지난 자리·때, 수염이 쏠린 정도와 그 빠르기, 지난 초록 칸, 좁아진 정도
// 수염: 끝이 가늘게 빠지는 올을 세 겹(뒤, 오른쪽 짧은 것, 왼쪽으로 넘어간 것)으로 굽고, 겹마다 따로 쏠린다
const SB=[[10.6,9.9,5.2,5],[8,10,2.2,3.1],[9,19.8,6.8,4.1]]; // 겹마다 그림판 크기와 뿌리 자리
const silk=(g,m)=>A.art('cornsilk'+m,SB[m][0]*scale(g),SB[m][1]*scale(g),(C,w)=>{C.scale(w/SB[m][0],w/SB[m][0]);C.translate(SB[m][2],SB[m][3]);C.lineJoin='round';const E=[];
 for(let i=0;i<[20,10,22][m];i++){const h=k=>H(i*7+m*131+k),f=h(1),long=m>1&&i%5===2,X1=m?m>1?1.8-(7.8+(long?1.2:0))*f**.8:1+5*f:-5+10*f,Y1=m?(m>1?long?17:5+8*h(2):3+7*h(2))*(.3+.7*f):1+4*h(2),x0=(h(7)-.5)*2.4,u=m?m>1?2.2+2.6*h(3):1.4+2.4*h(3):3+2.6*h(3),c=(h(4)-.5)*2.4,y0=1+1.6*h(8),G=[[],[],[],[]];let px=x0,py=y0;
  for(let j=1;j<=14;j++){const t=j/14,v=1-t,x=v*v*v*x0+3*v*v*t*(x0*.7+X1*.16)+3*v*t*t*X1*.94+t*t*t*X1+sin(t*6.6)*c*t*.45,y=y0*v*v*v-3*v*v*t*u*1.35-3*v*t*t*u*.8+t*t*t*Y1,n=Math.hypot(x-px,y-py)||1,q=(.6-.26*h(5))*min(1,t*4)*(1-t**2.4)/2+.03;for(const [k,z] of [[0,q],[2,q+.46*(1-t**3)]]){G[k].push([px-(y-py)/n*z,py+(x-px)/n*z]);G[k+1].unshift([px+(y-py)/n*z,py-(x-px)/n*z])}px=x;py=y}
  E.push([...[0,2].map(k=>P('M'+[...G[k],[px,py],...G[k+1]].map(a=>a[0].toFixed(2)+' '+a[1].toFixed(2)).join('L')+'Z')),h(6)])}
 C.fillStyle='#5a2618';for(const e of E)C.fill(e[1]);
 for(const [q,,v] of E){C.fillStyle=lin(C,0,-4,0,14,v<.45?[[0,'#fff3c4'],[.35,'#f6cd7c'],[1,'#c9742e']]:v<.8?[[0,'#ffe09a'],[.4,'#e39a48'],[1,'#a9521f']]:[[0,'#e2a458'],[1,'#8f421c']]);C.fill(q)}});
const BAKE=[1,2,3].map(m=>g=>pic(g,m)).concat([0,1,2,3].map(k=>g=>seed(g,k)),()=>droop(1));let bk=0,bh=0; // 맞힌 순간에 굽느라 끊기지 않게 시작 화면에서 한 장씩 미리 굽는다
return{c:'#f3e2b8',glow:'#ffd98a',draw(bx,g,T,o){if(bh!==g.gh)bh=g.gh,bk=0;if(BAKE[bk])BAKE[bk++](g);const s=scale(g),X=A.x,q=o.q,top=g.gy-g.gh/2-13,dt=T-lT,oy=top-g.gy,R=Math.random,Z=A.zone;
 // 초록 칸이 몸보다 좁아지면 칸의 70%까지 같이 좁아진다(0.2초쯤 걸려 부드럽게)
 {const m=min(1,(Z[1]-Z[0])*.7/(14.2*s));zk+=(m-zk)*(dt>0&&dt<.2?1-Math.exp(-dt*14):1)}
 if(q>=0&&(hq<0||q<hq)){ht=T;hd=o.dir;const z=zc,pf=z&&abs(bx-(z[0]+z[1])/2)<(z[1]-z[0])/12+.5,w=bx<(Z[0]+Z[1])/2?-1:1; // 한가운데면 더 높이, 더 많이. w 다음 칸의 반대쪽
  const up=(y,h)=>-Math.sqrt(1e3*s*(y+h)); // 막대 머리 위 h 까지 솟는 빠르기
  HS.forEach((e,i)=>toss(g,bx+e.x*s*zk,top+e.y*s,e.k,w*(16+R()*50)+e.x*9,up(e.y,(pf?22:12)+R()*20),.95+R()*.2,i*.006,[R()*2-1,(R()-.5)*26],1));
  if(pf)for(let i=0;i<5;i++)toss(g,bx+(i-2)*1.6*s,top+16*s,i%3?0:1,w*(24+R()*70)+(i-2)*20,up(16,28+R()*18),1+R()*.2,.01+i*.012,[R()*6,(R()-.5)*30],1)}
 hq=q;if(o.on)zc=[...Z];if(!o.dead)dT=0;
 else if(!dT){dT=T;ht=-9;for(const e of GRID)if(gone(e)&&(e.n%2||e.y<14))toss(g,bx+e.x*s,top+e.y*s,e.k,((R()-.5)*(R()<.3?150:56)+e.x*5)*s,-10-R()*46,1.7+R()*.5,max(0,(e.y-6)/52*.3+R()*.05),[R()*2-1,(R()-.5)*20])}
 const t=T-ht,e=max(0,t-.05),jolt=t<.7?-hd*.12*Math.exp(-7*e)*sin(min(1,e*30)*1.57)*cos(e*24):0,df=o.dead?T-dT:9,shake=df<.36?sin(df*70)*.03*(1-df/.36):0;
 // 수염과 껍질은 용수철처럼 늦게 따라온다
 if(dt>0&&dt<.2){const v=o.on?max(-300,min(300,(bx-lx)/dt)):0,h=min(.033,dt);sv+=((-v/300-sw+(jolt+shake)*5)*170-sv*13)*h;sw+=sv*h}else if(dt)sw=sv=0;lx=bx;lT=T;
 X.save();X.translate(bx,g.gy);X.rotate((o.on?o.dir*.035:0)+jolt+shake);X.scale(zk,1);if(t<.05){X.translate(0,30*s);X.scale(1.07,.95);X.translate(0,-30*s)}
 const lf=droop(o.dead?1:0),hang=(x,y,m,z,r)=>{X.save();X.translate(x*s,oy+y*s);X.scale(m*z*s,z*s);X.rotate(r);X.drawImage(lf.cv,-2.2,-5.7,lf.w,lf.h);X.restore()};
 hang(2,60.4,1,.86,-sw*.34+.04);hang(-2.1,62,-1,.74,sw*.34+.06);
 // 몸: 맞히면 빈 홈이 보였다가 알이 하나씩 다시 차오른다. 놓치면 위에서부터 알이 빠진다
 const p0=pic(g,o.dead?3:0),put=(p,a,b)=>{const c=p.cv;if(b>a)X.drawImage(c,0,c.height*a,c.width,c.height*(b-a),-PWD/2*s,oy+1.3*s+p.h*a,p.w,p.h*(b-a))};
 if(o.dead){const f=min(1,df/.3);put(pic(g,2),0,f);put(p0,f,1)}else if(t<.86){put(pic(g,1),0,1);HS.forEach((e,i)=>{const f=(t-.36-(i*5%8)*.045)/.13;if(f>0){const z=f<1?f*(1.9-.9*f):1,u=p0.cv.width/PWD,w=e.w+.5,h=e.h+.5;X.drawImage(p0.cv,(e.x-w/2+PWD/2)*u,(e.y-h/2-1.3)*u,w*u,h*u,(e.x-w/2*z)*s,oy+(e.y-h/2*z)*s,w*z*s,h*z*s)}})}else put(p0,0,1);
 X.translate(0,oy+4.8*s);for(let k=0;k<3;k++){const c=silk(g,k);X.save();X.transform(1,0,sw*(.34+.08*k)+sin(T*2.6+k*1.9)*.035,1-abs(sw)*.08,0,0);X.drawImage(c.cv,-SB[k][2]*s,-SB[k][3]*s,c.w,c.h);X.restore()}
 X.restore();
}}};
