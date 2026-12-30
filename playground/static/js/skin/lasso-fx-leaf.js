/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 올가미 잡는 효과 '낙엽 회오리'(2027-10-18): 매듭에서 바람이 돌며 단풍·은행·참나무·벚나무 잎을 말아 올리고, 꼭대기에서 놓인 잎이 나풀나풀 떨어진다. 잎은 가운데 맥에서 접힌 두 쪽이라 돌 때마다 앞뒤와 볕·그늘이 바뀐다
(window.NRS=window.NRS||{})['lasso-fx-leaf']=A=>{
const M=Math,TAU=M.PI*2,cos=M.cos,sin=M.sin,rnd=(a,b)=>a+M.random()*(b-a),cl=(v,a,b)=>v<a?a:v>b?b:v;
const qc=(g,...p)=>g.quadraticCurveTo(...p);
// ---- 잎 오른쪽 반의 윤곽(잎 길이 100, 잎자루 붙는 곳이 0,0, 끝이 y-). 왼쪽은 뒤집어 쓴다
// 단풍: 손바닥처럼 갈라진 갈래마다 끝을 향한 톱니
const LB=[[0,100,15],[.7,91,14.5],[1.42,71,11.5],[2.2,38,7]],lp=([d,L],s,w)=>[sin(d)*L*s+cos(d)*w,-cos(d)*L*s+sin(d)*w];
const maple=()=>{const P=[],side=(b,m,up)=>{const Q=[],n=b[1]>60?6:3;for(let i=0;i<n;i++){const s=.92-i*.5/(n-1)*.98,w=b[2]*M.pow(1-s,.62)*(.62+.75*s)*1.35;Q.push(lp(b,s+.012,m*w*.74),lp(b,s-.012,m*(w*1.02+1.2)))}up&&Q.reverse();P.push(...Q)};
 LB.forEach((b,i)=>{if(i){const a=(b[0]+LB[i-1][0])/2,r=[0,33,27,15][i];P.push([sin(a)*r,-cos(a)*r]);side(b,-1,1)}P.push(lp(b,1,0));side(b,1)});P.push([5,7],[0,5]);return P};
// 벚나무·느티나무: 끝이 뾰족한 타원에 잔 톱니
const oval=(W,n,q)=>{const P=[[0,2]];for(let i=1;i<n;i++){const t=i/n,w=W*M.pow(sin(M.PI*M.pow(t,q)),.82)*(1-.22*t);P.push([w*1.06+.8,-100*t],[w*.92,-100*t-1.6])}P.push([0,-103]);return P};
const smooth=(P,n=5)=>{const Q=[],p=i=>P[cl(i,0,P.length-1)];for(let i=0;i<P.length-1;i++)for(let j=0;j<n;j++){const t=j/n,[a,b,c,d]=[p(i-1),p(i),p(i+1),p(i+2)];Q.push([0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)))}Q.push(P[P.length-1]);return Q};
const GK=smooth([[0,4],[6,-7],[22,-19],[43,-28],[60,-37],[64,-47],[58,-56],[57,-66],[47,-72],[42,-82],[31,-84],[23,-92],[12,-91],[6,-84],[3,-66],[0,-52]]),OK=smooth([[0,2],[4,-5],[8,-13],[14,-19],[12,-26],[22,-32],[19,-39],[29,-46],[26,-53],[36,-60],[32,-67],[37,-76],[29,-81],[28,-90],[17,-92],[10,-99],[0,-101]]);
// 잎 여섯(단풍·담쟁이·은행·참나무·벚나무·느티나무): L 길이, W 폭, P 윤곽, B 갈래, c 맥 둘레·바탕·가장자리 색, s 그늘, u 뒷면, b 잎자루, y 맥.
// 기뢰(주황빨강 별)와 헷갈리지 않게 단풍은 작게, 짙은 와인빛으로
const SP={
M:{L:44,W:76,P:maple(),v:'m',B:LB,c:['#dc5670','#a5224c','#5c1036'],s:'#a878a8',u:'#dca4a4',b:'#6a1230',y:'#f8c0a0'},
R:{L:36,W:66,P:[[0,-100],[6,-90],[11,-89],[15,-79],[21,-77],[25,-67],[31,-65],[31,-55],[39,-59],[48,-64],[58,-69],[58,-59],[64,-53],[60,-44],[64,-36],[58,-28],[58,-18],[50,-11],[45,-2],[35,2],[25,9],[12,8],[0,1]],v:'m',B:[[0,100,24],[.7,88,20],[1.55,58,14]],c:['#e8906c','#b63c4c','#6c1c3c'],s:'#ac7ca4',u:'#e8bca8',b:'#6a1830',y:'#fcd4b4'},
G:{L:39,W:68,P:GK,v:'g',c:['#fff29a','#ffd42e','#eda012'],s:'#eccb92',u:'#fff2bc',b:'#c88a1e'},
O:{L:50,W:41,P:OK,v:'p',n:7,c:['#e2a55a','#bd7432','#84491f'],s:'#a87c98',u:'#dcb98c',b:'#6e3c1a',y:'#f6d7a0'},
C:{L:44,W:34,P:oval(31,13,.86),v:'p',n:8,c:['#ffc85a','#e87a30','#a03a22'],s:'#b07c94',u:'#f2c496',b:'#7c2a20',y:'#ffe9b0'},
K:{L:33,W:28,P:oval(25,9,.8),v:'p',n:7,c:['#f2e68a','#c2b03e','#7c802e'],s:'#94a090',u:'#eae6b0',b:'#6c5a24',y:'#fbf8d4'}
};
// 반쪽 굽기: 바탕색 번짐, 얼룩, 맥(맥 옆 그늘로 도톰하게), 뒷면은 허옇게
const Y0=-105,YH=140,CY=-44;
const half=(s,u,k)=>{const q=s.L/100,[c,g]=A.mk((s.W+6)*q+2,YH*q+2,k);g.translate(4*q,1-Y0*q);g.scale(q,q);g.lineJoin=g.lineCap='round';const line=()=>{g.beginPath();s.P.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p))};
 g.save();g.beginPath();g.rect(-3,-120,130,180);g.clip();line();g.strokeStyle='#2a0c1a';g.lineWidth=2.1/q;g.stroke();g.beginPath();s.P.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.lineTo(-3,s.P[s.P.length-1][1]);g.lineTo(-3,4);g.closePath();g.clip();
 g.fillStyle=s.v==='m'?A.rad(g,0,0,96,[[0,s.c[0]],[.42,s.c[1]],[1,s.c[2]]]):s.v==='g'?A.rad(g,0,0,94,[[0,s.c[2]],[.35,s.c[1]],[.8,s.c[0]],[1,s.c[1]]]):A.lin(g,0,-30,s.W*.9,-46,[[0,s.c[0]],[.4,s.c[1]],[1,s.c[2]]]);g.fillRect(-4,-120,140,180);
 for(const [x,y,r,i,a] of [[s.W*.3,-70,26,0,.55],[s.W*.55,-34,18,2,.4],[s.W*.2,-92,16,2,.45],[s.W*.12,-20,18,0,.4]]){g.fillStyle=A.rad(g,x,y,r,[[0,A.rgba(s.c[i],a)],[1,A.rgba(s.c[i],0)]]);g.fillRect(x-r,y-r,r*2,r*2)}
 // 맥
 const V=(w,c,o)=>{g.strokeStyle=c;g.beginPath();const L=(a,b,c,d,e,f)=>{g.moveTo(a+o,b+o);qc(g,c+o,d+o,e+o,f+o)};
  if(s.v==='m')for(const b of s.B){const t=lp(b,.93,0);L(0,0,t[0]*.5,t[1]*.5,...t);for(const z of [.34,.5,.66])for(const m of [-1,1]){const p=lp(b,z,0),e=lp(b,z+.17,m*b[2]*.72);if(p[0]>=0)L(...p,(p[0]+e[0])/2,(p[1]+e[1])/2,...e)}}
  else if(s.v==='g')for(let i=0;i<13;i++){const a=.05+i*.082,r=i<1?56:92;L(0,2,sin(a*.62)*r*.5,-cos(a*.62)*r*.5,sin(a)*r,-cos(a)*r)}
  else for(let i=0;i<s.n;i++){const y=-9-i*80/s.n,x=s.W*.86;L(0,y,x*.5,y-9,x,y-26)}
  g.lineWidth=w;g.stroke()};
 if(s.v==='g'){V(.9,'rgba(176,104,8,.4)',.8);V(.7,'rgba(255,250,200,.5)',0)}else{V(3,'rgba(70,8,20,.3)',1.6);V(1.5,A.rgba(s.y,u?.6:.9),0)}
 // 가장자리 그늘, 왼쪽 위 윤기
 line();g.strokeStyle=A.rgba(s.c[2],.6);g.lineWidth=7;g.stroke();g.fillStyle=A.lin(g,0,-100,s.W*.6,-30,[[0,'rgba(255,246,214,.3)'],[.6,'rgba(255,246,214,.05)'],[1,'rgba(255,246,214,0)']]);g.fillRect(-4,-120,140,180);
 if(u){g.fillStyle=A.rgba(s.u,.5);g.fillRect(-4,-120,140,180)}
 g.restore();return c};
// 빛에 따른 세 가지 밝기와, 옆으로 납작할 때 쓸 좁은 그림
const tone=(o,m,c)=>{const w=o.width,h=o.height,[n,g]=A.mk(w,h,1),[t,j]=A.mk(w/5,h,1);g.drawImage(o,0,0);if(m){g.globalCompositeOperation=m;g.fillStyle=c;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-in';g.drawImage(o,0,0)}j.imageSmoothingQuality='high';j.drawImage(n,0,0,t.width,h);return[n,t]};
// 가운데 맥과 잎자루
const stem=(s,k)=>{const q=s.L/100,g0=s.v==='g',[c,g]=A.mk(40*q+2,176*q+2,k);g.translate(20*q+1,1-Y0*q);g.scale(q,q);g.lineCap='round';const P=()=>{g.beginPath();g.moveTo(0,g0?-2:-10);g.lineTo(0,2);g.bezierCurveTo(1,22,8,g0?44:34,4,g0?66:52)};P();g.strokeStyle='#2a0c1a';g.lineWidth=5.6;g.stroke();P();g.strokeStyle=s.b;g.lineWidth=3;g.stroke();
 if(!g0){g.beginPath();g.moveTo(-1,0);g.lineTo(-.3,-97);g.lineTo(.3,-97);g.lineTo(1.3,0);g.fillStyle=s.y;g.fill()}return c};
const KEY='MGCORK';
const bake=()=>{const k=cl(A.S*1.3,1.5,3.2),K={q:[],t:0};for(const n of KEY){const s=SP[n],o=K[n]={w:[]};for(const u of [0,1]){let c;const w=o.w[u]=[];K.q.push(()=>{c=half(s,u,k)},()=>{w[0]=tone(c,'multiply',s.s)},()=>{w[1]=tone(c)},()=>{w[2]=tone(c,'overlay','rgba(255,240,200,.45)');if(u)o.b=stem(s,k)})}}return K};
const get=()=>{const K=A.own('leaf',bake),t=performance.now();if(t-K.t>8)while(K.q.length&&performance.now()-t<6){K.q.shift()();K.t=performance.now()}return K};
// 잎 한 장: 끝 방향 h, 앞뒤 기울기 p, 옆 기울기 r, 접힌 각 th, 뒤쪽에 있으면 어둡게 dm
const LX=-.48,LY=-.64,LZ=.6;
const lay=(g,o,s,X,Y,z,h,p,r,th,dm)=>{const ch=cos(h),sh=sin(h),cp=cos(p),sp=sin(p),cr=cos(r),sr=sin(r),Fx=ch*cp,Fy=sh*cp,Ux=-ch*sp,Uy=-sh*sp,Rx=-sh*cr+Ux*sr,Ry=ch*cr+Uy*sr,Rz=cp*sr,Vx=Ux*cr+sh*sr,Vy=Uy*cr-ch*sr,Vz=cp*cr,c=cos(th),q=sin(th),f=s.L/100,W=[1,-1].map(m=>[Rx*m*c+Vx*q,Ry*m*c+Vy*q,Rz*m*c+Vz*q,Vx*c-Rx*m*q,Vy*c-Ry*m*q,Vz*c-Rz*m*q]).sort((a,b)=>a[2]-b[2]);
 const bd=()=>{g.save();g.transform(-sh*z,ch*z,-Fx*z,-Fy*z,X,Y);g.drawImage(o.b,-20*f-1,(Y0-CY)*f-1,40*f+2,176*f+2);g.restore()};let done=0;
 for(const w of W){if(w[2]>=0&&!done){bd();done=1}const b=w[5]<0?-1:1,l=(w[3]*LX+w[4]*LY+w[5]*LZ)*b-dm;g.save();g.transform(w[0]*z,w[1]*z,-Fx*z,-Fy*z,X,Y);g.drawImage(o.w[b<0?1:0][l>.6?2:l<.16?0:1][M.abs(w[0]*Fy-w[1]*Fx)<.3?1:0],-4*f,(Y0-CY)*f-1,(s.W+6)*f+2,YH*f+2);g.restore()}
 if(!done)bd()};
const MAP={'#22d3ee':'CGO','#ff3d7f':'RMC','#ffd23f':'GKR','#3ddc84':'GOR','#ffffff':'GKC','#b06bff':'MCO'};
// 회오리 길: 아래는 좁고 위는 넓은 기둥을 돌며 오른다. 놓인 뒤에는 던져진 쪽으로 가다가 좌우로 흔들리며 내려온다
const spin=(a,F,rr,k,e)=>{const R=(8+72*M.pow(cl(F,0,1.2),1.35))*k*rr;return[(cos(a)*R+(F*F*22-6)*k)*e,(104-F*196+sin(a)*R*.3)*e*M.sqrt(k),sin(a)]};
const wind=(b,t,k)=>spin(b.a+b.w*(t-.3*t*t),b.h0+b.vh*t,b.rr,k,1-M.exp(-11*t));
const at=(b,t,k)=>{if(t<b.tr)return wind(b,t,k);const P=b.P||(b.P=wind(b,b.tr,k)),Q=b.Q||(b.Q=wind(b,b.tr-.02,k)),q=t-b.tr,e=(1-M.exp(-3*q))/3;return[P[0]+((P[0]-Q[0])*16+b.sx*k)*e+(sin(5.5*q+b.f)-sin(b.f))*12*M.min(1,q*3),P[1]+((P[1]-Q[1])*20+b.sy*k)*e+b.g*(q-e),P[2]]};
// 자리를 견줄 때(초)와 그때의 무게
const TM=[.2,.34,.5,.72,.95],TW=[4.4,2.2,1.2,1,1];
let last;
const whirl=(x,y,cols,n,k)=>{const B=[],ct={},me={B,T:0};if(last)for(const b of last.B)b.end=M.min(b.end,last.T+.36);last=me;
 // 큰 참나무 잎과 맞은편 큰 은행잎이 앞장선다. 자리는 후보 스물넷 가운데 다른 잎과 가장 멀리 도는 것으로 고른다(뭉치지 않게)
 for(let i=0;i<n;i++){const C=MAP[cols[i%cols.length]]||'MGC',id=i>1?C[(i/cols.length|0)%3]:'OG'[i],s=SP[id],sd=1-((ct[id]=(ct[id]||0)+1)+KEY.indexOf(id))%2*2;let best,far=-1;
  for(let j=0;j<24;j++){const h0=i>1?rnd(-.28,.46):.04+i*.14,vh=rnd(1.05,1.45),b={id,s,z:(i>1?rnd(.66,1.02):1.24-i*.04)*(id==='M'?.62:1),a:i>1?rnd(0,TAU):i*2.9-1.2,w:rnd(8.6,10.6),rr:rnd(.82,1.14),h0,vh,tr:M.min(.62,(rnd(.7,1)-h0)/vh),sx:rnd(60,680)*sd,sy:rnd(-330,260),g:rnd(200,340),f:rnd(0,TAU),t0:i*.006,end:rnd(.82,1.06),h:rnd(0,TAU),hw:rnd(-4,4),p:rnd(.4,.9),pw:rnd(5,8),r:rnd(.5,1.35),rw:rnd(4,7),fo:rnd(.28,.55)},P=TM.map(t=>at(b,t,k));let d=99;for(const o of B){const e=(s.L*b.z+o.s.L*o.z)**2*(o.id===id?4:1);for(let v=0;v<5;v++){const X=P[v][0]-o.V[v][0],Y=P[v][1]-o.V[v][1];d=M.min(d,(X*X+Y*Y)/e*TW[v])}if(d<=far)break}if(d>far){far=d;best=b;b.V=P}}B.push(best)}
 const D=[...Array(16+n)].map((_,i)=>({h0:rnd(-.15,.5),vh:rnd(1,1.7),a:i*2.4,w:rnd(10,14),rr:rnd(.8,1.35),c:i%3,r:rnd(1.2,2.8),q:rnd(0,TAU)})),S=[];
 // 기둥 전체를 감아 오르는 긴 나선 둘(저마다 넓은 바람 띠와 굵은 가닥, 실오라기 둘)과 높이마다 도는 짧은 가닥 아홉
 for(let i=0;i<17;i++){const o=i<8,j=i>>2,q=i&3;S.push({o,q:o&&!q,h:(i-8)/9,a:o?j*M.PI+[0,0,.3,-.34][q]:i*2.3+rnd(-.5,.5),l:o?[11,11.6,9.4,8][q]:rnd(1.8,3.2),w:o?10:rnd(9,11.5),t:o?0:rnd(0,.08),rr:o?1.05+[0,0,.07,-.07][q]:rnd(.92,1.22),b:o?[9,1.5,.6,.5][q]:rnd(.5,1.05)})}
 A.add({x,y,vx:0,vy:0,life:1.1,mv(){},dr(g,p){const K=get(),T=me.T=p.maxLife-p.life;
  // 바람 줄기: 아래 매듭에서 위까지 기둥을 감아 도는 줄. 양 끝이 가늘고 뒤쪽은 흐리다
  const gust=front=>{for(const wide of [1,0]){g.beginPath();for(const s of S){if(!s.q===!!wide)continue;const t=T-s.t,al=cl(t/.12,0,1)*cl((.7-t)/.28,0,1),n=s.o?56:16;if(al<=0)continue;let q;for(let i=0;i<=n;i++){const u=i/n,v=(1-u)*s.l,F=(s.o?M.min(1.08,.42+t*2.2):s.h+t*.5)-v*.092,a=s.a+s.w*(t-.3*t*t)-v,[X,Y,z]=spin(a,F,s.rr,k,1-M.exp(-11*t)),w=F<-.12?0:s.b*al*M.pow(sin(M.PI*u),.7)*(.72+.45*z)*(.25+.75*M.min(1,M.abs(z)*2))*(wide?.4+.6*F:1),c=[X-cos(a)*w*.4,Y-w,X+cos(a)*w*.4,Y+w];if(q&&(z>0)===front){g.moveTo(q[0],q[1]);g.lineTo(c[0],c[1]);g.lineTo(c[2],c[3]);g.lineTo(q[2],q[3])}q=c}}g.fillStyle=wide?front?'rgba(255,232,196,.15)':'rgba(214,190,220,.1)':front?'rgba(255,242,218,.8)':'rgba(255,214,170,.42)';g.fill()}};
  gust(false);
  // 잎 부스러기
  for(let c=0;c<3;c++){g.fillStyle=['#ff8a3a','#ffd257','#c0562a'][c];g.beginPath();for(const d of D)if(d.c===c){const u=cl((1-T)/.4,0,1);if(u<=0)continue;const P=wind(d,T,k),r=d.r*u*M.min(1,T/.08),a=d.q+T*11,s=.3+.7*M.abs(cos(T*9+d.q)),C=cos(a)*r,E=sin(a)*r;g.moveTo(P[0]+C*1.5,P[1]+E*1.5);g.lineTo(P[0]-E*s,P[1]+C*s);g.lineTo(P[0]-C*1.1,P[1]-E*.8);g.lineTo(P[0]+E*s*.7,P[1]-C*s*.9)}g.fill()}
  const L=B.map(b=>{const t=T-b.t0;return t>0&&t<b.end?[b,t,at(b,t,k)]:null}).filter(Boolean).sort((a,b)=>a[2][2]-b[2][2]);let mid=0;
  for(const [b,t,P] of L){if(P[2]>.2&&!mid){gust(true);mid=1}const o=K[b.id];if(!o.b)continue;const f=cl((t-b.end+.28)/.28,0,1),q=M.max(0,t-b.tr),m=t-q*.55;g.globalAlpha=1-f*f;lay(g,o,b.s,P[0],P[1],b.z*(1+.2*P[2])*(.26+.74*sin(M.min(1,t/.27)*1.57))*(1-.3*f),b.h+b.hw*m,b.p*sin(b.pw*m+b.f),b.r*sin(b.rw*m+b.h),b.fo+.12*sin(9*m+b.f),P[2]<0?-.2*P[2]*cl(1-q*4,0,1):0)}
  g.globalAlpha=1;if(!mid)gust(true)}})};
return{warm:get,
 // 묶이는 순간 코어마다 부스러기 몇 톨(그사이 잎 그림을 조금씩 굽는다)
 pop(x,y,col,n){if(n>8)return whirl(x,y,[col],10,.85);const m=[...Array(7)].map((_,i)=>[i*2.4+rnd(-.4,.4),rnd(10,34),rnd(1.6,3),rnd(0,TAU)]),C=A.mix(SP[(MAP[col]||'M')[0]].c[1],'#fff0c0',.15);
  A.add({x,y,vx:0,vy:0,life:.5,mv(){},dr(g,p,u){get();const e=1-u*u*u;g.fillStyle=C;g.beginPath();for(const [a,R,r,q] of m){const X=cos(a)*R*e,Y=sin(a)*R*e+18*e*e,b=q+e*6,c=cos(b)*r*u,s=sin(b)*r*u;g.moveTo(X+c*1.5,Y+s*1.5);g.lineTo(X-s*.8,Y+c*.8);g.lineTo(X-c*1.1,Y-s);g.lineTo(X+s*.6,Y-c*.7)}g.fill()}})},
 show(c){const n=c.ghosts.length;whirl(c.cx,c.cy,n?[...new Set(c.ghosts.map(g=>g.col))]:[c.col],M.min(25,11+n*1.2|0),1+M.min(.4,n*.035))}
}};
