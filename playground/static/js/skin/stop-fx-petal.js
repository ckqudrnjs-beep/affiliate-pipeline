/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 딱 멈춰 맞힘 효과 '꽃잎 팡'(2027-03-22): 막대 끝에서 벚꽃 한 송이가 활짝 피며 터지고, 꽃잎이 둥글게 퍼졌다가 바람을 타고 뒤집히며 날린다
(window.NRS=window.NRS||{})['stop-fx-petal']=A=>{
const {sin,cos,abs,min,max,PI,exp,floor,ceil,round}=Math,TAU=PI*2,N=9,PW=24,PH=24,BW=28,HW=[9.2,8.6,6.8,4.8,4.2,4.8,6.8,8.8,9.2]; // N 돌린 모습 장수, PW·PH 꽃잎 칸, BW 통꽃 칸, HW 모습마다 그림 반폭
const P=s=>new Path2D(s),fil=(C,s,c)=>{C.fillStyle=c;C.fill(P(s))},pen=(C,s,c,w)=>{C.strokeStyle=c;C.lineWidth=w;C.stroke(P(s))};
const lin=(C,x0,y0,x1,y1,q)=>{const g=C.createLinearGradient(x0,y0,x1,y1);q.forEach(([o,c])=>g.addColorStop(o,c));return g};
const rnd=(a,b)=>a+Math.random()*(b-a),ease=(t,k)=>1-exp(-t*k),sat=v=>A.clamp(v,0,1);
// 벚꽃잎: 끝이 갈라지고 뿌리로 갈수록 좁다(아래가 꽃받침 쪽). 두 가지 생김새
const SH=['M0 11C-1.5 10.9-2.6 10.1-3.5 9.1C-7 6-9 1.8-8.7-2.6C-8.4-6.6-6.1-9.7-3.3-10.6C-2-11-1-10.3-.3-8.7C.5-10.4 1.4-11.1 2.7-10.8C5.8-9.9 8.3-6.8 8.7-2.8C9 1.6 7 6 3.6 9.1C2.6 10.1 1.5 10.9 0 11Z',
 'M-.2 11C-1.6 10.9-2.5 10.3-3.3 9.4C-6.6 6.7-8.3 2.4-8-1.8C-7.7-5.9-5.6-9.4-2.9-10.6C-1.4-11.1-.6-10.2 .2-9.2C1.3-10.5 2.5-10.9 3.9-10.2C6.9-8.7 8.6-5.3 8.4-1.4C8.2 2.7 6.4 6.6 3.4 9.3C2.5 10.2 1.4 10.9-.2 11Z'];
// v 생김새, bk 뒷면, q 짙기(-3 그늘 ~ 3 밝음)
const flat=(C,v,bk,q)=>{const S=SH[v];C.lineJoin='round';if(bk)C.scale(-1,1);
 fil(C,S,bk?lin(C,0,-11,0,11,[[0,'#ffc3d8'],[.55,'#fba0c1'],[1,'#e2618f']]):lin(C,-3,-11,2,11,[[0,'#fff1f6'],[.34,'#ffd2e2'],[.68,'#ff9fc2'],[1,'#e8457f']]));
 C.save();C.clip(P(S));for(let i=-4;i<=4;i++)pen(C,`M0 10Q${i*1.05} 3 ${i*2.05} ${-9+abs(i)*.8}`,bk?'rgba(196,58,110,.34)':'rgba(222,74,128,.3)',i%2?.35:.55);
 if(!bk){const g=C.createRadialGradient(-3.6,-3,0,-3.6,-3,6.6);[[0,'rgba(255,255,255,.8)'],[1,'rgba(255,255,255,0)']].forEach(e=>g.addColorStop(...e));C.fillStyle=g;C.fillRect(-11,-12,22,24);pen(C,'M8.4-5C9.2-.7 7 4.2 3 7.9','rgba(226,70,128,.45)',1.6)}
 C.fillStyle=q<0?`rgba(122,16,74,${-q*.13})`:`rgba(255,246,250,${q*.12})`;C.fillRect(-12,-13,24,26);C.restore();
 pen(C,S,bk?'rgba(150,26,80,.8)':'rgba(178,34,92,.72)',.7)};
// 오목하게 굽은 꽃잎을 세로축으로 반 바퀴 돌린 N장. 가는 띠로 나눠 굽은 면에 붙여서, 옆으로 서도 선이 아니라 초승달로 보인다
const sheet=v=>A.art('petal'+v,PW*N,PH,C=>{const d=max(1,A.d),W=ceil(PW*d),H=ceil(PH*d),tex=[0,1].map(b=>[-3,-2,-1,0,1,2,3].map(q=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.scale(W/PW,H/PH);g.translate(PW/2,PH/2);flat(g,v,b,q);return c}));
 const M=18,B=.72,R=9.6,o=document.createElement('canvas'),O=o.getContext('2d');o.width=W;o.height=H;for(let n=0;n<N;n++){const f=PI*n/(N-1),X=u=>(sin(u*B)*cos(f)-(1-cos(u*B)-.5*(1-cos(B)))*sin(f))/B*R,Z=u=>sin(u*B)*sin(f)+(1-cos(u*B))*cos(f),L=[],k=W/PW;
  for(let i=0;i<M;i++)L.push(-1+2*i/M);L.sort((a,b)=>Z(a+1/M)-Z(b+1/M));O.clearRect(0,0,W,H);
  for(const u of L){const a=(u+1/M)*B,x0=X(u),x1=X(u+2/M),bk=cos(a+f)<0,l=cos(a+f-.62)*(bk?-1:1),q=round(A.clamp(l*3.6-.9,-3,3));O.drawImage(tex[+bk][q+3],((bk?-u-2/M:u)*R+PW/2)*k,0,2/M*R*k,H,(PW/2+min(x0,x1)-.2)*k,0,(abs(x1-x0)+.4)*k,H)}
  for(let j=0;j<PH;j++){const y=(j+.5-PH/2)/11;C.drawImage(o,0,j*k,W,k,n*PW+sin(f)*3.4*(.45-min(1,y*y)),j,PW,1.04)}}}); // 길이로도 숟가락처럼 휘어 있다
// 꽃술 뭉치: 한 점에서 부챗살로 뻗은 가는 수술대 스물둘, 끝마다 노란 꽃밥, 한가운데 연둣빛 암술. 길고 짧은 것이 겹겹이 섞인다
const heart=()=>A.art('petalheart',BW,BW,C=>{C.translate(BW/2,BW/2);C.lineCap='round';const g=C.createRadialGradient(0,0,0,0,0,4.8);[[0,'rgba(196,30,88,.95)'],[.45,'rgba(222,52,112,.6)'],[1,'rgba(222,52,112,0)']].forEach(e=>g.addColorStop(...e));C.fillStyle=g;C.fillRect(-6,-6,12,12);
 const L=[...Array(22)].map((_,i)=>[(i*2.4+(i*5%7)*.07)%TAU,[8.8,6.4,3.4,7.6,5.2,2.6,8.1,4.3,6.9,3][i%10]]).sort((a,b)=>b[1]-a[1]);
 for(const [a,r] of L){const X=cos(a)*r,Y=sin(a)*r-.3,bend=(a*7%1-.5)*r*.3;C.beginPath();C.moveTo(0,0);C.quadraticCurveTo(X*.55-sin(a)*bend,Y*.55+cos(a)*bend,X,Y);C.strokeStyle='#b81f5c';C.lineWidth=.62;C.stroke();C.strokeStyle='#ffd9e6';C.lineWidth=.24;C.stroke()}
 L.forEach(([a,r],i)=>{C.save();C.translate(cos(a)*r,sin(a)*r-.3);C.rotate(a+.9);const k=.8+.06*r;C.scale(k,k);for(const [c,w,h,o] of [['#8a3f0c',.98,.74,0],[i%4?'#ffc62e':'#ffe27a',.72,.48,0],['#fff7c8',.26,.17,-.18]]){C.fillStyle=c;C.beginPath();C.ellipse(o,o,w,h,0,0,7);C.fill()}C.restore()});
 for(const [c,w,x,y] of [['#5d7a1e',1.25,0,0],['#cfe27a',.86,0,0],['#fbffd8',.34,-.25,-.28]]){C.fillStyle=c;C.beginPath();C.arc(x,y,w,0,7);C.fill()}});
// 통꽃 한 송이(한가운데를 맞혔을 때만 섞여 난다)
const bloom=()=>A.art('petalbloom',BW,BW,C=>{C.translate(BW/2,BW/2);[1,-1,0,2,0].forEach((q,i)=>{C.save();C.rotate(i*TAU/5+[.04,-.05,.02,.06,-.03][i]);C.translate(0,-7.1);C.scale(.62,.6);flat(C,i%2,0,q);C.restore()});const h=heart();C.drawImage(h.cv,-8,-8,16,16)});
// 그림 한 조각 찍기: E 바탕 자리(d, x, y), a 누운 방향, kx·ky 크기, fl 틀 위에 누운 납작함. save·restore 없이 자리를 바로 적어 가볍다
let E;const stamp=(x,c,sx,sw,hw,hh,X,Y,a,kx,ky,fl,al)=>{if(al<.02)return;const D=E.a,m=cos(a)*D,n=sin(a)*D;x.setTransform(m*kx,n*kx*fl,-n*ky,m*ky*fl,X*D+E.e,Y*D+E.f);x.globalAlpha=al;x.drawImage(c,sx,0,sw,c.height,-hw,-hh,hw*2,hh*2)};
// 꽃잎: f 돌린 각에 맞는 모습을 고른다
const put=(x,S,X,Y,a,s,f,k,fl,al)=>{f%=TAU;if(f<0)f+=TAU;const m=f>PI?-1:1,n=round((m<0?TAU-f:f)/PI*(N-1)),w=S.cv.width/N,h=HW[n]/PW*w;stamp(x,S.cv,(n+.5)*w-h,h*2,HW[n],PH/2,X,Y,a,s*m,s*k,fl,al)};
const pic=(x,c,X,Y,a,s,k,al)=>stamp(x,c.cv,0,c.cv.width,BW/2,BW/2,X,Y,a,s,s,k,al);
const BAKE=[()=>sheet(0),()=>sheet(1),bloom];let tm=0;const bake=i=>{if(BAKE[i]){BAKE[i]();tm=setTimeout(bake,40,i+1)}};tm=setTimeout(bake,200,0);addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(bake,300,0)}); // 맞힌 순간에 굽느라 끊기지 않게 시작 화면에서 미리 굽는다
// 막대 앞은 언제나 막대 차례: 지금 낀 막대(A.bar)의 꼭대기와 몸 모양만큼 비워 두고 찍어서 꽃잎이 그 뒤로 지나가 보인다. [게이지 윗변에서 잰 높이, 반폭]
let hk,hp;const hole=(x,X,g)=>{const b=A.bar||'',q=b+g.gh+'_'+A.W;if(q!==hk){hk=q;const z=A.W<480?1:1.24,w=!b?4.5:b==='yut'?A.yutW(g)/2+1.6:/^(gold|ice|rainbow)$/.test(b)?A.barW(g)/2+2:({pencil:7.3,corn:7.6}[b]||6.6)*(g.gh+26)/75,t=[[-25,8.3],[-22.2,8.7]],
 Q=[...({'':[[-19.5,11.2],[-10.6,3.7],[-7.5,w]],gold:[[-33,7.9],[-26.2,10.2],[-19,5.4],[-12,w]],ice:[[-22.8,.8],[-11,w],[-9.8,10.6],[-4,9.6],[2,w]],rainbow:[[-10,3.6],[-7,9],[-1.5,13],[3.5,13],[8,10.6],[9,w/z]].map(([y,a])=>[y*z-17,a*z]),pencil:[...t,[-16.4,5],[-15,w*.9],[-13,w]]}[b]||[...t,[-13.4,3.2],[-12.6,w*.6],[-9.5,w]]),[g.gh+24,w]];
 hp=new Path2D('M-400-400H400V400H-400ZM'+[...Q,...Q.map(([y,a])=>[y,-a]).reverse()].map(([y,a])=>a.toFixed(2)+' '+y.toFixed(2)).join('L')+'Z')}x.setTransform(E);x.translate(X,g.gy-g.gh/2);x.clip(hp,'evenodd')};
const draw=(x,p)=>{if(!A.run)return;const t=p.t,u=p.u,S=[sheet(0),sheet(1)],g=A.G(),z=A.zone,top=g.gy-g.gh/2-10;
 // 첫 장면에서 바람을 정한다: 다음 칸 반대쪽으로. 아래쪽(게이지 앞)으로 온 꽃잎은 떠올라 자리를 비켜 준다
 if(!p.w){p.w=(z[0]+z[1])/2<p.cx?1:-1;for(const q of p.L){const b=sin(q.a+p.w*.5)*q.r*q.y;q.up=b>2*u?b+q.up:0;if(q.up)q.h=min(q.h,.2)}}
 // 비켜 주기(크기로): STAGE 글자 앞, 게이지 창 안의 다음 칸 둘레에서는 작아져 사라지고, 창 안에 남은 것도 0.4초 안에 사라진다. 옅은 채로 남으면 어두운 창에서 회색 얼룩이 된다
 const veil=(a,b)=>{const i=a>g.gx-6&&a<g.gx+g.gw+6?sat((b-top-3)/8)*sat((g.gy+g.gh/2+13-b)/5):0;return(max(sat((b-p.yS-12)/14),sat((abs(a-A.W/2)-58)/16))*(1-i*(1-sat((max(z[0]-a,a-z[1])-4)/11)))*(1-i*sat((t-.2)/.2)))**.6};
 x.translate(-p.x,-p.y);E=x.getTransform();
 const tr=A.trail,bx=tr.length?tr[tr.length-1]:p.cx,T=g.gy-g.gh/2,W=[[],[]]; // W [막대에 닿는 것, 나머지]
 for(const q of p.L){const e=t-q.d;if(e<0||e>q.l)continue;const w=max(0,e-q.h),up=min(1,w/.42),th=q.a+p.w*.55*ease(e,5),r=q.r*(.4+.6*ease(e,q.k)),sw=min(1,w*3),sn=sin(e*q.o+q.f),out=min(1,(q.l-e)/.24),s=q.s*u*min(1,.6+e*5)*(.3+.7*out);
  let X=p.cx+cos(th)*r+p.w*(q.v*w*w/(w+.35)*1.9+sn*q.z*sw),Y=p.cy+sin(th)*r*q.y-q.up*up*up*(3-2*up)+q.g*w*w/(w+.25)+cos(e*q.o*.9+q.f)*q.z*.4*sw,a=th+PI/2+w*q.b+sn*.35*sw,k=1-.28*sw*abs(sin(e*3+q.f)),f=q.n*sat(e*4)+w*q.m;
  // 내려오다 게이지 틀 윗변에 닿은 꽃잎은 그 자리에 살포시 눕는다
  if(!q.st&&q.y1<=top&&Y>top&&w>.1&&X>g.gx+8&&X<g.gx+g.gw-8)q.st=[e,X,a,f];q.y1=Y;
  if(q.st){const [e0,x0,a0,f0]=q.st,c=min(1,(e-e0)/.1);X=x0+p.w*7*u*c*(2-c);Y=top+u;a=a0+(round(a0/PI-.5)*PI+PI/2-a0)*c;f=f0+(round(f0/PI)*PI-f0)*c;k=1;q.fl=1-.54*c}
  const v=q.st?1:veil(X,Y);if(v>.12)W[abs(X-bx)<13+13*s&&Y>T-33-13*s?0:1].push([q,X,Y,a,s*v,f,k,q.fl||1,min(1,out*2.6)])}
 const go=L=>{for(const [q,X,Y,a,s,f,k,fl,al] of L)if(q.i<0)pic(x,bloom(),X,Y,a,s,k*fl,al);else put(x,S[q.i],X,Y,a,s,f,k,fl,al)},mid=()=>{if(t<.42)pic(x,heart(),p.cx,p.cy+40*t*t*u,p.w*.55*ease(t,5),u*(.66+.5*ease(t,14))*min(1,(.42-t)/.16),1,1)},n=t<.42&&abs(bx-p.cx)<13+13*u;
 if(!n)mid();if(n||W[0].length){x.save();hole(x,bx,g);if(n)mid();go(W[0]);x.restore()}go(W[1]);
};
return{pop(X,Y,big){const g=A.G(),u=A.clamp(g.gh/46,1,1.4),low=A.H<400&&A.W>A.H,R=(low?.72:1)*u,L=[],
 // n 장을 반지름 r 로 둥글게. d 늦게 나옴, h 바람을 타기 시작하는 때, m 뒤집히는 빠르기, i 생김새(-1 통꽃)
 add=(n,r,s,d,o)=>{const a0=rnd(0,TAU);for(let i=0;i<n;i++)L.push({a:a0+(i+rnd(-.17,.17))/n*TAU,r:r*rnd(.9,1.1)*R,y:.94,s:s*rnd(.8,1.14)*(low?.85:1),d:d&&d+rnd(0,.03),k:rnd(9,12),h:rnd(.08,.34),l:rnd(.78,1.08),v:rnd(50,120)*R,g:rnd(16,52)*R,up:rnd(8,34)*R,o:rnd(5,8),f:rnd(0,6),z:rnd(4,9)*R,b:rnd(-2,2),m:rnd(4,13)*(i%2?-1:1),n:rnd(-.7,.7),i:i%2,...o})};
 if(big)add(15,66,.76,.06,{y:.82});add(big?12:11,44,.88,.03);add(5,17,.95,0,{k:14,n:0,b:0});if(big)add(3,50,.9,.05,{i:-1,y:.8,h:.12,b:3.4,l:1.1});
 A.fx.push({x:X,y:Y,vx:0,vy:0,g:0,t:0,l:1.2,cx:X,cy:g.gy-g.gh/2-10-13*u,yS:low?A.H*.173+10:A.H*.22,u,w:0,L,f:draw});
 [1568,1760,2093].forEach((f,i)=>A.tone(f,.16+i*.03,.03,'sine',f*.86,.03+i*.055))}}};
