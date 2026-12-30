/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 딱 멈춰 맞힘 효과 '눈꽃 팡'(2027-11-15): 게이지 위에서 육각 눈결정이 가지를 치며 자라고, 꽁꽁 얼어 한 번 번쩍인 뒤 조각나 가루눈으로 흩날린다. 틀 윗변에는 성에가 번진다
(window.NRS=window.NRS||{})['stop-fx-snow']=A=>{
const {sin,cos,abs,min,max,PI,exp,floor}=Math,TAU=PI*2,N=10,CR=38,CS=88,BS=36,TI=PI/6+.1,G0=.4; // N 자라는 모습 장수, CR 결정 반지름, CS·BS 칸, TI 기울기, G0 처음 크기
const rnd=(a,b)=>a+Math.random()*(b-a),sat=v=>A.clamp(v,0,1),ease=(t,k)=>1-exp(-t*k),D=q=>[sin(TI+q*PI/3),-cos(TI+q*PI/3)];
// 빛은 왼쪽 위. 면이 향한 쪽(th)에 따라 흰빛·하늘·파랑으로 나뉜다
const tone=th=>{const b=.5+.5*cos(th+PI/4),m=(a,c,k)=>a.map((v,i)=>Math.round(v+(c[i]-v)*k)),c=b<.5?m([128,190,246],[206,236,255],b*2):m([206,236,255],[255,255,255],b*2-1);return`rgb(${c})`};
// 생김새 {B 곁가지 [붙는 자리, 길이], a 갈래 [굵기, 가장 굵은 자리], m 갈래 사이에 돋은 짧은 갈래 [길이, 굵기, 가장 굵은 자리]}. 큰 가지 결정, 바늘 결정, 넓적한 판 결정
const KIND=[{B:[[.35,.15],[.49,.33],[.63,.28],[.76,.19],[.88,.1]],a:[.11,.12],m:[.36,.2,.56]},{B:[],a:[.13,.26],m:[.58,.11,.28]},{B:[],a:[.5,.7],m:[.44,.12,.5]}];
// 결정의 뼈대를 만든다. 가지마다 등마루가 선 길쭉한 여섯모라 왼쪽·오른쪽 두 면으로 나눠 담는다. g 자란 만큼, s0~s1 사이 토막만, arms 갈래 번호
const build=(g,{B,a:[aw,ae],m:[ml,mw,me]},s0,s1,arms)=>{const F=[[],[],[],[],[],[]],P=[],kite=(x,y,q,l,w,e)=>{q=(q+12)%6;const [a,b]=D(q),X=x+a*l*e,Y=y+b*l*e,z=[x+a*l,y+b*l],s=(k,h)=>[(h?X:x)+b*k*w*(h?.5:.32),(h?Y:y)-a*k*w*(h?.5:.32)],L=[[x,y],s(1),s(1,1),z],R=[[x,y],s(-1),s(-1,1),z];const n=floor(q+.5)%6;F[n].push(L);F[(n+3)%6].push(R);P.push([s(1),s(1,1),z,s(-1,1),s(-1)])};
 if(arms[1])for(const i of arms){const [a,b]=D(i+.5),k=min(1,g/.7);kite(a*.08,b*.08,i+.5,ml*k,mw*k,me)}
 for(const i of arms){const [a,b]=D(i),r=max(B[0]?.13:.06,s0),e=min(g,s1);kite(a*r,b*r,i,e-r,aw,ae);if(B[0]&&s1>1&&g>.86){const k=sat((g-.86)/.14);kite(a*(g-.13*k),b*(g-.13*k),i,.19*k,.11*k,.45)}
  for(const [s,l] of B){if(s<s0||s>=s1)continue;const k=l*sat((g-s)/.3);if(k<.02)continue;for(const m of [-1,1]){const q=i+m,[c,d]=D(q),x=a*s,y=b*s;kite(x,y,q,k,.07,.4);if(l>.2)for(const [t,n] of [[.4,.36],[.68,.25]]){const z=k*n*sat((k/l-.35)/.5);if(z>.02){kite(x+c*k*t,y+d*k*t,i,z,.05,.4);if(s<.5)kite(x+c*k*t,y+d*k*t,i+2*m,z*.8,.05,.4)}}}}}return{F,P}};
const hex=(C,r)=>{C.beginPath();for(let i=0;i<6;i++){const [a,b]=D(i);C.lineTo(a*r,b*r)}C.closePath()};
const trace=(C,L,R,o)=>{C.beginPath();for(const q of L){q.forEach((v,i)=>i?C.lineTo(v[0]*R+o*.6,v[1]*R+o*.9):C.moveTo(v[0]*R+o*.6,v[1]*R+o*.9));C.closePath()}};
// 얼음 가지 그리기: 짙은 테두리, 아래쪽 두께, 빛 받은 면 여섯 가지
const ice=(C,b,R,w=1.6)=>{C.lineJoin='round';C.strokeStyle='rgba(22,52,136,.92)';C.lineWidth=w;for(const o of [1,0]){trace(C,b.P,R,o);C.stroke()}C.fillStyle='#4f90dc';trace(C,b.P,R,1);C.fill();b.F.forEach((L,i)=>{C.fillStyle=tone(TI+i*PI/3-PI/2);trace(C,L,R,0);C.fill()})};
// 가운데 육각판: 비스듬히 깎인 여섯 면과 평평한 윗면
const core=(C,r)=>{hex(C,r);C.strokeStyle='rgba(44,98,194,.85)';C.lineWidth=1;C.stroke();for(let i=0;i<6;i++){const [a,b]=D(i),[c,d]=D(i+1);C.beginPath();C.moveTo(a*r,b*r);C.lineTo(c*r,d*r);C.lineTo(c*r*.6,d*r*.6);C.lineTo(a*r*.6,b*r*.6);C.closePath();C.fillStyle=tone(TI+(i+.5)*PI/3);C.fill()}
 hex(C,r*.6);const g=C.createLinearGradient(-r*.5,-r*.5,r*.4,r*.5);[[0,'#fff'],[.5,'#dcf3ff'],[1,'#8fcdfb']].forEach(e=>g.addColorStop(...e));C.fillStyle=g;C.fill();C.strokeStyle='rgba(60,130,214,.55)';C.lineWidth=.5;for(let i=0;i<3;i++){const [a,b]=D(i);C.beginPath();C.moveTo(-a*r*.5,-b*r*.5);C.lineTo(a*r*.5,b*r*.5);C.stroke()}};
const flake=(C,R,g,k)=>{ice(C,build(g,KIND[k],0,2,[0,1,2,3,4,5]),R,k===1?1:1.6);
 if(k>1){C.strokeStyle='rgba(255,255,255,.95)';C.lineWidth=1.1;C.beginPath();for(let i=0;i<6;i++){const [a,b]=D(i),z=(l,w)=>[(a*l+b*w)*R,(b*l-a*w)*R];C.moveTo(...z(.4,.1));C.lineTo(...z(.71,.15));C.lineTo(...z(.86,.03))}C.stroke()} // 판 결정의 빛 받은 모서리
 core(C,R*[.19,.13,.2][k]*min(1,g/.45))};
const grow=h=>{const Q=A.d<1.5?1.5:1;return A.art('snowgrow'+h,CS*2*Q,CS*Q,C=>{C.scale(Q,Q);for(let n=0;n<2;n++){C.save();C.translate((n+.5)*CS,CS/2);flake(C,CR,G0+(1-G0)*(n+h*2)/(N-1),0);C.restore()}})}; // 두 장씩 나눠 굽는다(한 번에 다 구우면 느린 폰이 멈칫한다)
const small=(k,z=1)=>A.art('snowf'+k+z,28*z,28*z,C=>{C.scale(z/2,z/2);C.translate(28,28);flake(C,24,1,k)}),SZ=()=>A.d<1.5?2:1.5; // 옆에 크게 피는 것은 SZ 배로 구워 또렷하게
const mask=()=>A.art('snowmask',CS,CS,C=>{C.translate(CS/2,CS/2);C.fillStyle='#fff';trace(C,build(1,KIND[0],0,2,[0,1,2,3,4,5]).P,CR,0);C.fill();hex(C,CR*.2);C.fill()});
// 부서진 조각: 갈래 안쪽·가운데·끝, 육각판 삼분의 일
const CUT=[[.15,.43,.3],[.43,.7,.6],[.7,2,.9]],bits=()=>A.art('snowbits',BS*4,BS,C=>{for(let k=0;k<4;k++){C.save();C.translate((k+.5)*BS,BS/2);if(k<3){const [a,b]=D(0),c=CUT[k][2]*CR;C.translate(-a*c,-b*c);ice(C,build(1,KIND[0],CUT[k][0],CUT[k][1],[0]),CR)}else{const r=CR*.2,[a,b]=D(0),[c,d]=D(1),[e,f]=D(2);C.translate(-c*r/2,-d*r/2);C.beginPath();for(const v of [[0,0],[a,b],[c,d],[e,f]])C.lineTo(v[0]*r,v[1]*r);C.closePath();C.strokeStyle='rgba(22,52,136,.92)';C.lineWidth=1.6;C.lineJoin='round';C.stroke();C.fillStyle='#f0faff';C.fill();C.fillStyle='#a2d2fa';C.beginPath();for(const v of [[0,0],[c,d],[e,f]])C.lineTo(v[0]*r,v[1]*r);C.fill()}C.restore()}});
// 가루눈 한 알
const dust=()=>A.art('snowdust',8,8,C=>{const g=C.createRadialGradient(3.8,3.7,0,4,4,3.9);[[0,'#fff'],[.4,'#f2faff'],[.62,'rgba(168,214,252,.85)'],[.8,'rgba(58,112,206,.42)'],[1,'rgba(58,112,206,0)']].forEach(e=>g.addColorStop(...e));C.fillStyle=g;C.fillRect(0,0,8,8)});
// 틀 윗변에 번지는 성에: 낮고 고른 눈 테에 짧고 도톰한 얼음 싹이 드문드문 돋는다(길고 촘촘하면 작은 그림에서 풀처럼 보인다). 번지는 모습 FN 장을 아래로 쌓는다. FB 바닥선
const FW=164,FH=15,FB=10,FN=7,frost=()=>A.art('snowfrost',FW,FH*FN,C=>{const H=n=>{n=sin(n*91.7+4.1)*43758.5;return n-floor(n)};C.lineJoin='round';for(let n=0;n<FN;n++){const W=22+58*n/(FN-1),L=[],q=n/(FN-1),env=x=>min(1,max(0,1-abs(x)/W)*3);C.save();C.translate(FW/2,FB+n*FH);
  for(let i=0,x=-76;x<76;i++){const k=1-abs(x)/W;if(k>.08){const m=1+floor(H(i+9)*2.6),h0=(2.8+3.8*H(i)**1.6)*(.5+.5*k)*env(x)*(.65+.35*q);for(let j=0;j<m;j++){const a=(m>1?(j/(m-1)-.5)*1.5:0)+(H(i*7+j)-.5)*.6,h=h0*(.7+.4*H(i*5+j+3)),w=.8+.5*min(1,h/5),c=sin(a),d=-cos(a),z=x+(j-(m-1)/2)*1.5;L.push([a,[z-w*.7,1],[z+c*h*.45+d*w,d*h*.45-c*w],[z+c*h,d*h],[z+c*h*.45-d*w,d*h*.45+c*w],[z+w*.7,1],[z,1]])}}x+=6+9*H(i+80)}
  const pa=(f,I)=>{C.beginPath();for(const q of L){I.forEach((v,i)=>i?C.lineTo(...q[v]):C.moveTo(...q[v]));C.closePath()}C[f]()};
  C.strokeStyle='rgba(30,66,156,.6)';C.lineWidth=1.1;pa('stroke',[1,2,3,4,5]);C.fillStyle='#fff';pa('fill',[1,2,3,6]);C.fillStyle='#a9d3f9';pa('fill',[5,4,3,6]);
  // 눈 테: 위는 둥근 굴곡, 아래는 얇게 흘러내린 자국. 아래쪽에만 옅은 그늘
  const N=Math.ceil(W/4),pt=[],dn=[];for(let i=-N;i<=N;i++){const x=W*i/N,e=env(x);pt.push([x,.6-(1+1.5*H(i+50))*e]);dn.unshift([x,.7+(.7+1.7*H(i+70)**2)*e,e])}
  const cv=(P,o)=>P.forEach(([x,y,e],i)=>{const n=P[i+1]||P[i],v=o&&o*e;C.quadraticCurveTo(x,y+v,(x+n[0])/2,(y+n[1])/2+v)});for(const [c,o] of [['rgba(112,150,216,.66)',.8],['#fbfdff',0]]){C.fillStyle=c;C.beginPath();C.moveTo(-W,.6);cv(pt,0);cv(dn,o);C.closePath();C.fill()}
  C.restore()}});
// 그림 한 조각 찍기(가운데 X·Y, 반폭 hw·hh). save·restore 없이 자리를 바로 적어 가볍다
let E;const put=(x,c,sx,sw,hw,hh,X,Y,a,s,fl,al)=>{if(al<.02||s<.02)return;const d=E.a,m=cos(a)*d*s,n=sin(a)*d*s;x.setTransform(m*fl,n*fl,-n,m,X*d+E.e,Y*d+E.f);x.globalAlpha=al;x.drawImage(c,sx,0,sw,c.height,-hw,-hh,hw*2,hh*2)};
const BAKE=[...[0,1,2,3,4].map(h=>()=>grow(h)),mask,bits,()=>{small(1);small(2);dust()},()=>{small(1,SZ());small(2,SZ())},frost];let tm=0;const bake=i=>{if(BAKE[i]){BAKE[i]();tm=setTimeout(bake,40,i+1)}};tm=setTimeout(bake,200,0);addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(bake,300,0)}); // 맞힌 순간에 굽느라 끊기지 않게 시작 화면에서 미리 굽는다
// 막대 앞은 언제나 막대 차례: 지금 낀 막대(A.bar)의 꼭대기와 몸 모양만큼 비워 두고 찍어서 눈꽃이 그 뒤로 지나가 보인다. [게이지 윗변에서 잰 높이, 반폭]. 기본 막대는 흰색이라 흰 결정과 붙어 보이지 않게 1px 남짓 더 비운다
let hk,hp;const hole=(x,X,g)=>{const b=A.bar||'',q=b+g.gh+'_'+A.W;if(q!==hk){hk=q;const z=A.W<480?1:1.24,w=!b?4.5:b==='yut'?A.yutW(g)/2+1.6:/^(gold|ice|rainbow)$/.test(b)?A.barW(g)/2+2:({pencil:7.3,corn:7.6}[b]||6.6)*(g.gh+26)/75,t=[[-25,8.3],[-22.2,8.7]],
 Q=[...({'':[[-19.5,11.2],[-10.6,3.7],[-7.5,w]],gold:[[-33,7.9],[-26.2,10.2],[-19,5.4],[-12,w]],ice:[[-22.8,.8],[-11,w],[-9.8,10.6],[-4,9.6],[2,w]],rainbow:[[-10,3.6],[-7,9],[-1.5,13],[3.5,13],[8,10.6],[9,w/z]].map(([y,a])=>[y*z-17,a*z]),pencil:[...t,[-16.4,5],[-15,w*.9],[-13,w]]}[b]||[...t,[-13.4,3.2],[-12.6,w*.6],[-9.5,w]]),[g.gh+24,w]];
 hp=new Path2D('M-400-400H400V400H-400ZM'+[...Q,...Q.map(([y,a])=>[y,-a]).reverse()].map(([y,a])=>a.toFixed(2)+' '+y.toFixed(2)).join('L')+'Z')}x.setTransform(E);x.translate(X,g.gy-g.gh/2);x.clip(hp,'evenodd')};
const TG=.27,TB=.41; // 다 자란 때, 부서지는 때
const draw=(x,p)=>{if(!A.run)return;const t=p.t,u=p.u,g=A.G(),tr=A.trail,bx=tr.length?tr[tr.length-1]:p.cx,top=g.gy-g.gh/2-10,cx=p.cx,cy=p.cy,R=p.R,veil=(a,b)=>max(sat((b-p.yS-14)/14),sat((abs(a-A.W/2)-62)/16)); // STAGE 글자 앞에서 옅어진다
 x.translate(-p.x,-p.y);E=x.getTransform();let on=0;const cut=n=>{if(n!==!!on){if(on=n){x.save();hole(x,bx,g)}else x.restore()}},near=(X,Y,r)=>cut(abs(X-bx)<11+r&&Y>top-18-r); // 막대에 닿는 조각만 비워 두고 찍는다
 // 성에: 가운데서 양옆으로 번졌다가 녹는다
 {const f=frost(),n=min(FN-1,floor(FN*ease(t,8)*1.12)),m=sat((t-.6)/.4),h=f.cv.height/FN,v=u*(1-m*m*.9);if(m<1){const H=f.cv.width/2,W=FW/2*u*p.z,l=min(W,max(0,cx-g.gx-12)),r=min(W,max(0,g.gx+g.gw-12-cx));cut(bx>cx-l-11&&bx<cx+r+11);x.setTransform(E);x.globalAlpha=min(1,(1-m)*3);x.drawImage(f.cv,0,n*h,H,h,cx-l,top+u-FB*v,l,FH*v);x.drawImage(f.cv,H,n*h,H,h,cx,top+u-FB*v,r,FH*v)}} // 틀 끝에 가까우면 그쪽 반을 줄여 끝이 잘리지 않게 한다
 // 완벽할 때 양옆에 피는 작은 결정
 for(const q of p.S){const e=t-q.d;if(e<0||t>=TB+q.b)continue;const c=small(q.k,SZ()),s=q.s*u*(1-exp(-e*16)*cos(e*30)*.9);near(cx+q.x,top+u-q.s*u*11,14*s);put(x,c.cv,0,c.cv.width,14,14,cx+q.x,top+u-q.s*u*11,q.a,s,1,1)}
 if(t<TB){const k=sat(t/TG),v=G0+(1-G0)*(1-(1-k)**2.3),n=min(N-1,floor((v-G0)/(1-G0)*(N-1)+.001)),c=grow(n>>1).cv,w=c.width/2,s=R/CR*(v/(G0+(1-G0)*n/(N-1)))**.8*(t>TG?1+.05*exp(-(t-TG)*26):1);near(cx,cy,R*1.1);put(x,c,n%2*w,w,CS/2,CS/2,cx,cy,-.3*(1-k)**2,s,1,1);
  // 다 얼면 빛이 왼쪽 위에서 오른쪽 아래로 한 번 훑는다
  const e=(t-TG+.03)/(TB-TG);if(e>0&&e<1){const m=mask(),o=(e*2.6-1.3)*R*.7,b=R*.2,r=R*1.2;x.setTransform(E);x.save();x.beginPath();for(const [i,j] of [[-b,-r],[-b,r],[b,r],[b,-r]])x.lineTo(cx+o+i+j,cy+o+i-j);x.clip();put(x,m.cv,0,m.cv.width,CS/2,CS/2,cx,cy,0,R/CR,1,.92);x.restore()}
 }else{const c=bits().cv,w=c.width/4,e=t-TB;
  for(const q of p.B){const a=q.a,s=R/CR*q.s*(1-sat((e-.1)/q.l)**1.4);if(s<=.03)continue;const [i,j]=D(q.i),r=q.r*R+q.v*ease(e,5)/5,X=cx+i*r+q.w*e,Y=cy+j*r-q.y*e+p.G*e*e/2;near(X,Y,14*s);put(x,c,q.k*w,w,BS/2,BS/2,X,Y,(q.k<3?q.i:q.i-1)*PI/3+q.o*e,s,1-.45*abs(sin(e*q.f)),veil(X,Y)*(1-sat((Y-top)/(6*u))))}}
 // 가루눈과 작은 눈꽃: 느리게 가라앉다 틀에 닿으면 녹는다
 if(t>TB-.05){const c=dust().cv,out=sat((p.l-t)/.3);for(const q of p.P){const e=t-TB-q.d;if(e<0)continue;const X=q.x+q.vx*ease(e,3.4)/3.4+sin(e*q.o+q.f)*q.z,Y=q.y+q.vy*ease(e,3.4)/3.4+q.g*(e-ease(e,5)/5),on=X>g.gx+8&&X<g.gx+g.gw-8,al=out*veil(X,Y)*(on?1-sat((Y-top)/(5*u)):1);if(q.k){const f=small(q.k).cv;near(X,Y,14*q.s);put(x,f,0,f.width,14,14,X,Y,q.f+e*q.r,q.s*min(1,.4+e*5),1-.45*abs(sin(e*q.o*.6+q.f)),al)}else if(abs(X-bx)>8||Y<top-17){cut(false);put(x,c,0,c.width,4,4,X,Y,0,q.s*(.5+.5*out),1,al)}}}
 cut(false);x.setTransform(E)
};
return{pop(X,Y,big){const g=A.G(),low=A.H<400&&A.W>A.H,u=A.clamp(g.gh/46,1,1.4)*(!low&&A.W>600?1.15:1),top=g.gy-g.gh/2-10,yS=low?A.H*.173+10:A.H*.22,z=low?.78:1,R=min((big?36:32)*u,(top-yS-14)/1.78),cy=top+u-R*.88,B=[],P=[],S=[];
 for(let i=0;i<6;i++)for(let k=0;k<4;k++)if(k<3||i%2)B.push({i,k,r:k<3?CUT[k][2]:.1,s:1,v:rnd(50,150)*u,w:rnd(-24,24)*u,y:rnd(10,60)*u,o:rnd(-7,7),f:rnd(3,9),l:rnd(.24,.46)});
 for(let i=0;i<(big?130:90);i++){const a=(i%6)*PI/3+TI,s=rnd(.12,1.02),b=rnd(-.3,.3)*(1-s*.5),h=s*R,c=sin(a)*h+cos(a)*b*R,d=-cos(a)*h+sin(a)*b*R;P.push({x:X+c,y:cy+d,vx:c*rnd(1,4.5)+rnd(-20,20),vy:d*rnd(.6,3)-rnd(0,40)*u,d:rnd(0,.1),g:rnd(34,86)*u,s:(.17+.42*Math.random()**2.2)*u,o:rnd(4,8),f:rnd(0,TAU),z:rnd(1,4)*u})}
 for(let i=0;i<(big?6:3);i++){const a=rnd(0,TAU),r=rnd(.2,.8)*R;P.push({k:1+i%2,x:X+cos(a)*r,y:cy+sin(a)*r,vx:cos(a)*rnd(60,190)*u,vy:sin(a)*rnd(40,110)*u-50*u,d:0,g:rnd(48,80)*u,s:rnd(.56,.9)*u,o:rnd(4,7),f:rnd(0,TAU),z:rnd(3,6)*u,r:rnd(-3,3)})}
 if(big)for(const m of [-1,1])S.push({x:(X+m*54*u*z<g.gx+16||X+m*54*u*z>g.gx+g.gw-16?-m*rnd(80,88):m*rnd(50,56))*u*z,k:m<0?1:2,s:m<0?1.15:.95,d:m<0?.07:.13,b:m*.03,a:rnd(-.2,.2)}); // 틀 끝이라 뜨는 쪽은 반대편에 핀다
 for(const q of S)for(let i=0;i<9;i++)P.push({x:X+q.x+rnd(-9,9)*u,y:top-q.s*u*11+rnd(-9,9)*u,vx:rnd(-60,60)*u,vy:rnd(-60,20)*u,d:q.b+rnd(0,.06),g:rnd(34,80)*u,s:rnd(.17,.42)*u,o:rnd(4,8),f:rnd(0,TAU),z:rnd(1,4)*u});
 A.fx.push({x:X,y:Y,vx:0,vy:0,g:0,t:0,l:1.15,cx:X,cy,R,u,z,yS,G:260*u,B,P,S,f:draw});
 [2093,2637,3136].forEach((f,i)=>A.tone(f,.12,.016,'sine',f*1.02,.02+i*.07));[3729,3136,2489].forEach((f,i)=>A.tone(f,.06,.013,'triangle',f*.8,TB+i*.028))}}};
