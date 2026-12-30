/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 올가미 잡는 효과 '비눗방울'(2027-05-03): 매듭에서 방울들이 거품처럼 부풀어 겹쳤다가 떠오르며 하나씩 톡 터져 물방울로 흩어진다
(window.NRS=window.NRS||{})['lasso-fx-bubble']=A=>{
const M=Math,TAU=M.PI*2,cos=M.cos,sin=M.sin,rnd=(a,b)=>a+M.random()*(b-a),cl=(v,a,b)=>v<a?a:v>b?b:v;
// 막 세 가지: 두께(nm)에 따라 가장자리 색이 하늘·분홍·금빛으로 갈린다. s 는 물결 씨앗
const FILM=[{d:360,s:4.6},{d:284,s:2.1},{d:240,s:.4}],MAP={'#22d3ee':0,'#ff3d7f':1,'#ffd23f':2,'#3ddc84':0,'#ffffff':2,'#b06bff':1},MIST=['#e6fbff','#ffdcf2','#fff6d6'];
// 비누막 몇 줄씩 칠하기(반 크기로 셈해 매끈하게 키운다): 얇은 막의 빛 간섭(빨강·초록·파랑 파장마다 밝기)을 점마다 셈한다. 가장자리일수록 비스듬해 색 띠가 촘촘하고 진하다
const rows=(im,N,f,y0,y1)=>{const D=im.data,R=N/2;for(let j=y0;j<y1;j++)for(let i=0;i<N;i++){const x=(i+.5-R)/(R-1),y=(j+.5-R)/(R-1),q=M.min(1,x*x+y*y);if(x*x+y*y>1.14)continue;const e=1-M.sqrt(1-q);
 const wx=x+.34*sin(2.6*y+f.s)+.16*sin(5.2*y-3.1*x+f.s*2),wy=y+.3*sin(2.9*x+f.s*1.7)+.12*sin(6.1*x+2.3*y);
 const h=f.d+92*wy+46*sin(3.1*wx+4.2*wy+f.s)+24*sin(8.3*wy-3.6*wx+f.s*3),o=2.66*h*M.sqrt(1-q/1.77)*M.PI;
 const c=[640,535,455].map(l=>{const s=sin(o/l);return s*s}),m=M.max(...c),k=(j*N+i)*4;
 // 되비친 빛은 바탕에 더해지는 빛이다: 색은 밝게 두고 약한 곳은 비치게(어둡게 칠하면 갈색으로 탁해진다)
 for(let n=0;n<3;n++)D[k+n]=255*(.3+.7*M.pow(c[n]/m,.9));
 D[k+3]=255*(.3+.7*m)*cl(.1+.95*M.pow(e,.95)+.3*M.pow(e,3),0,.97)}};
// 비침: 왼쪽 위 휘어진 하늘빛 창, 오른쪽 아래 뒤집힌 되비침, 가는 테(크기 1 = 반지름). t 는 작은 방울용 굵은 테
const shine=(k,t)=>{const [c,g]=A.mk(2.2,2.2,k);g.translate(1.1,1.1);g.lineCap='round';
 g.strokeStyle='rgba(24,8,60,.34)';g.lineWidth=t*1.7;g.beginPath();g.arc(0,0,1.0,0,TAU);g.stroke();
 g.strokeStyle=A.lin(g,-.8,-.9,.8,.9,[[0,'rgba(255,255,255,.95)'],[.36,'rgba(232,244,255,.5)'],[.62,'rgba(232,240,255,.3)'],[1,'rgba(255,250,240,.85)']]);g.lineWidth=t;g.beginPath();g.arc(0,0,.975,0,TAU);g.stroke();
 const pane=(a0,a1,r0,r1,f)=>{const P=(a,r)=>[cos(a)*r,sin(a)*r],d=.12;g.beginPath();g.arc(0,0,r1,a0+d,a1-d);g.quadraticCurveTo(...P(a1,r1),...P(a1,r1-.07));g.lineTo(...P(a1-.02,r0+.06));g.quadraticCurveTo(...P(a1-.03,r0),...P(a1-d*1.3,r0));g.arc(0,0,r0,a1-d*1.3,a0+d*1.3,true);g.quadraticCurveTo(...P(a0+.03,r0),...P(a0+.02,r0+.06));g.lineTo(...P(a0,r1-.07));g.quadraticCurveTo(...P(a0,r1),...P(a0+d,r1));g.fillStyle=f;g.fill()};
 pane(-2.86,-1.92,.5,.83,A.lin(g,-.62,-.72,-.26,-.34,[[0,'rgba(255,255,255,.98)'],[.5,'rgba(240,250,255,.7)'],[1,'rgba(214,236,255,.12)']]));
 pane(.5,1.02,.68,.86,A.lin(g,.66,.66,.4,.4,[[0,'rgba(255,250,236,.8)'],[1,'rgba(255,240,250,.2)']]));
 g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=.035;g.beginPath();g.arc(0,0,.88,1.2,1.75);g.stroke();
 g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.ellipse(-.27,-.8,.055,.036,.4,0,TAU);g.fill();return c};
// 튀는 물방울 한 알: 맑은 속, 오른쪽 아래 고인 빛, 왼쪽 위 비침
const bead=(k,c)=>{const [o,g]=A.mk(2.4,2.4,k);g.translate(1.2,1.2);g.fillStyle=A.rad(g,.2,.25,1.05,[[0,A.rgba(c,.9)],[.55,A.rgba(c,.5)],[.85,A.rgba(c,.62)],[1,'rgba(255,255,255,.95)']]);g.beginPath();g.arc(0,0,1,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.ellipse(-.36,-.4,.3,.2,-.7,0,TAU);g.fill();return o};
const bake=()=>{const k=cl(A.S*1.1,1.5,2.6),N=M.round(80*k),n=M.round(26*k),K={q:[],t:0,b:[],s:[],hb:shine(N/2,.024),hs:shine(n/2,.085),d:['#9fe8ff','#e8c6ff','#dcf4ff'].map(c=>bead(4*k,c))};
 FILM.forEach((f,i)=>{const H=N>>1,[h,q]=A.mk(H,H,1),im=q.createImageData(H,H),cut=n=>{const [c,g]=A.mk(n,n,1);g.imageSmoothingQuality='high';g.drawImage(h,0,0,n,n);g.globalCompositeOperation='destination-in';g.beginPath();g.arc(n/2,n/2,n/2-.6,0,TAU);g.fill();return c};
  for(let y=0;y<H;y+=16)K.q.push(()=>rows(im,H,f,y,M.min(H,y+16)));K.q.push(()=>{q.putImageData(im,0,0);K.b[i]=cut(N);K.s[i]=cut(n)})});return K};
const get=()=>{const K=A.own('bubble',bake),t=performance.now();if(t-K.t>8)while(K.q.length&&performance.now()-t<6){K.q.shift()();K.t=performance.now()}return K};
// 방울 하나: 일렁이는 타원(e, 방향 a)으로 눌러 막은 돌리고 비침은 그대로. 터질 때는 h(0~1)만큼 구멍이 번진다
const ball=(g,K,b,x,y,r,e,a,sp,h)=>{const big=r>13,f=(big?K.b:K.s)[b.v];if(!f)return;const c=e*cos(2*a),s=e*sin(2*a);g.save();
 if(h>0){g.beginPath();g.rect(x-r*2,y-r*2,r*4,r*4);g.arc(x+cos(b.h)*r,y+sin(b.h)*r,r*2.1*h,0,TAU,true);g.clip('evenodd')}
 g.transform(r*(1+c),r*s,r*s,r*(1-c),x,y);g.save();g.rotate(sp);g.drawImage(f,-1,-1,2,2);g.restore();g.drawImage(big?K.hb:K.hs,-1.1,-1.1,2.2,2.2);g.restore();
 if(h>0){const a=b.h+M.PI,q=M.acos(M.min(1,1.05*h));g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=M.min(1.5,.5+r*.03);g.beginPath();g.arc(x+cos(b.h)*r,y+sin(b.h)*r,r*2.1*h,a-q,a+q);g.stroke()}};
const HOLE=.075,GR=430;
// 터진 자리에서 튀는 물방울: 막이 걷히는 차례대로 떨어져 나와 몇 줄기로 뻗고(고른 고리가 아니게) 무게로 처진다
const drops=(b,x,y)=>{const n=M.round(b.r*1.35-(b.r<8?3:-3)),F=[...Array(M.round(4+b.r*.09))].map((_,i,q)=>[b.h+M.PI+(i/q.length-.5)*TAU+rnd(-.5,.5),rnd(.55,1.25)]);
 b.D=[...Array(n)].map((_,i)=>{const [f,m]=F[i%F.length],a=f+rnd(-.3,.3),q=rnd(.35,1),o=M.random()<.17,s=(rnd(.15,1)*(110+b.r*7))*m*(o?.75:1);return{x:x+cos(a)*b.r*q,y:y+sin(a)*b.r*q,vx:cos(a)*s-cos(b.h)*60,vy:sin(a)*s-sin(b.h)*60-50,t:b.tp+HOLE*M.hypot(cos(a)*q-cos(b.h),sin(a)*q-sin(b.h))/2.1,o,c:i%4?b.v:i%3,r:o?rnd(1.4,2.1)+b.r*.022:rnd(.35,1.15),L:rnd(.2,.46)}})};
let last;
const foam=(x,y,B)=>{const me={B,T:0};if(last)for(const b of last.B)b.tp=M.min(b.tp,last.T+rnd(.04,.3));last=me;
 const life=M.max(...B.map(b=>b.tp))+.55;
 A.add({x,y,vx:0,vy:0,life,mv(){},dr(g,p){const K=get(),T=me.T=p.maxLife-p.life,W=[[],[],[]];
  for(const b of B){const t=T-b.t0;if(t<=0)continue;const pos=t=>{const e=1-M.exp(-6.5*t);return[b.x*e+b.vx*t+sin(t*b.w+b.a)*2.4,b.y*e+b.vy*t-b.up*t*(.4+t)+cos(t*b.w*.8+b.a)*1.6]},h=(T-b.tp)/HOLE;
   if(h<1){const [X,Y]=pos(t),r=b.r*(1-M.exp(-9*t)*cos(15*t)*(1-t*.4)),e=.2*M.exp(-3.4*t)*cos(21*t+b.a)+.035*sin(t*9+b.a);ball(g,K,b,X,Y,M.max(.5,r),e,b.dir+t*.8,b.sp*t+b.a,h)}
   if(h>0){if(!b.D)drops(b,...pos(b.tp-b.t0));for(const d of b.D){const q=T-d.t,u=q/d.L;if(u<=0||u>=1)continue;const w=M.exp(-4.5*q),k=(1-w)/4.5,X=d.x+d.vx*k,Y=d.y+d.vy*k+GR*q*q/2,r=d.r*(1-u*u*u);if(d.o)g.drawImage(K.d[d.c],X-r*1.2,Y-r*1.2,r*2.4,r*2.4);else W[d.c].push([X,Y,d.vx*w*.012,(d.vy*w+GR*q)*.012,r])}}}
  g.lineCap='round';W.forEach((L,v)=>{g.strokeStyle=MIST[v];for(const [lo,w] of [[0,1],[.65,1.9]]){g.lineWidth=w;g.beginPath();for(const [X,Y,a,b,r] of L)if(r>lo&&r<=lo+.65){g.moveTo(X-a,Y-b);g.lineTo(X+.01,Y)}g.stroke()}})}})};
const mkb=(v,r,x,y,o)=>({v,r,x,y,vx:0,vy:0,up:rnd(26,60),a:rnd(0,TAU),w:rnd(3,5.5),dir:rnd(0,TAU),sp:rnd(-.9,.9),h:rnd(0,TAU),t0:0,tp:1,...o});
return{warm:get,
 pop(x,y,col,n){const v=MAP[col]??0;if(n>8)return burst(x,y,[v],9,.9);foam2(x,y,v)},
 show(c){const n=c.ghosts.length;burst(c.cx,c.cy,n?[...new Set(c.ghosts.map(g=>MAP[g.col]??0))]:[MAP[c.col]??0],M.min(24,8+n*1.2)|0,1+M.min(.36,n*.03))}
};
// 큰 것 하나에 중간 다섯이 셋·둘로 몰리고, 잔 방울은 그 곁에 크기도 제각각 다닥다닥 붙는다(시계판처럼 고르게 서지 않게). 무리는 옆으로만 두어 점수 글씨를 가리지 않는다. 서로 밀어 살짝 겹치게 자리를 잡는다
function burst(x,y,V,n,k){const B=[],g=(M.random()<.5?0:M.PI)+rnd(-.5,.5);for(let i=0;i<n;i++){const o=i>5&&M.random()<.86&&B[1+M.random()*M.random()*5|0],[u,v,w]=[[42,0,.1],[28,0,1],[22,-.72,1.06],[14,.74,1.5],[25,2.5,1.08],[11.5,3.1,1.7]][i]||[],r=(u?u*rnd(.88,1.12):4.2+9*M.random()**1.6)*M.sqrt(k),a=o?M.atan2(o.y,o.x)+rnd(-1.5,1.5):u?g+v+rnd(-.16,.16):rnd(0,TAU),d=o?(o.r+r)*rnd(.95,1.35):(w||rnd(1,1.6))*56*k;B.push(mkb(V[i%V.length],r,(o?o.x:0)+cos(a)*d,(o?o.y:0)+sin(a)*d*.94))}
 for(let s=0;s<40;s++)for(const a of B)for(const b of B){if(a===b)continue;const dx=b.x-a.x,dy=b.y-a.y,d=M.hypot(dx,dy)||1,w=(a.r+b.r)*.93-d;if(w>0){const q=w/d*.5,ma=b.r*b.r/(a.r*a.r+b.r*b.r);a.x-=dx*q*ma;a.y-=dy*q*ma;b.x+=dx*q*(1-ma);b.y+=dy*q*(1-ma)}}
 const O=B.map((_,i)=>i).sort(()=>M.random()-.5);O.splice(O.indexOf(0),1);O.splice(O.length*.7|0,0,0);O.forEach((i,j)=>{const b=B[i];b.tp=.4+.56*(j+rnd(.1,.9))/n;b.t0=i*.007;b.vx=b.x*rnd(.5,1.2);b.vy=b.y*rnd(.3,.9);b.up=rnd(36,70)+(26-M.min(26,b.r))*2});
 B.sort((a,b)=>a.r-b.r);foam(x,y,B)}
function foam2(x,y,v){const B=[0,1,2].map(i=>mkb(v,rnd(4,7.5),rnd(-15,15),rnd(-13,9),{tp:rnd(.15,.34),t0:i*.03}));const l=last;last=null;foam(x,y,B);last=l}
};
