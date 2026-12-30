/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 게이머 면허증 테두리 '봄꽃 엽서'(2027-04-05): 한지에 눌러 말린 봄꽃을 얇은 종이 띠로 붙인 엽서. 글자 자리는 물들인 한지를 손으로 뜯어 덧붙였다
(window.NRS=window.NRS||{})['pixelcard-fr-blossom']=A=>{
const {sr}=A,T=6.28319,{sin,cos,pow,round,max,min,hypot}=Math,ts=t=>sin(3.1416*t);
let S=1;const R=(a=1,b=0)=>b+(a-b)*sr(S++),J=k=>(R()-.5)*2*k; // 늘 같은 난수
const cv=(w,h,k)=>{const c=document.createElement('canvas'),g=c.getContext('2d');c.width=w*k;c.height=h*k;g.scale(k,k);return[c,g]};
const rg=(g,r,q,k=g.createRadialGradient(0,0,0,0,0,r))=>(q.forEach((c,i)=>k.addColorStop(i/(q.length-1),c)),k);
const at=(g,x,y,a,f)=>{g.save();g.translate(x,y);g.rotate(a);f();g.restore()};
const oval=(g,x,y,a,b,c,t=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,t,0,T);g.fill()};
const pen=(g,c,w,p)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';p?g.stroke(p):g.stroke()};
// 점들을 부드럽게 잇는다
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const loop=P=>{const n=P.length,g=new Path2D;g.moveTo(...mid(P[n-1],P[0]));P.forEach((p,i)=>g.quadraticCurveTo(p[0],p[1],...mid(p,P[(i+1)%n])));g.closePath();return g};
const line=(g,P,c,w)=>{const n=P.length-1;g.beginPath();g.moveTo(...P[0]);for(let i=1;i<n;i++)g.quadraticCurveTo(...P[i],...mid(P[i],P[i+1]));g.lineTo(...P[n]);pen(g,c,w)};
/* 눌러 말린 꽃잎(+x 로 뻗음): 얇아서 겹친 곳이 진하고 잎맥이 서고 끝이 갈색으로 말랐다 */
const petal=(g,L,W,{a=1.5,b=.7,nt=0,rf=.06,c,v,e})=>{const P=[[0,0]],m=L<9?5:L<20?8:11;
 for(const s of [-1,1]){if(s>0)P.push([L*(1-nt)+J(L*rf),0]);for(let i=1;i<m;i++){const t=s<0?i/m:1-i/m;P.push([L*t+J(L*rf*t),s*W*pow(ts(pow(t,a)),b)+J(W*rf*1.5)])}}
 const p=loop(P);g.globalAlpha=.88;g.fillStyle=rg(g,L*1.1,c);g.fill(p);g.globalAlpha=1;
 if(L>7)for(let i=0;i<(L<17?1:3);i++)oval(g,L*R(.78,.36),J(W*.42),L*R(.17,.08),W*R(.32,.12),['#7a4a1e30','#fff6e43c','#7a4a1e22'][i],J(.4));
 if(v){g.beginPath();for(let j=-3;j<4;j++){if(L<18&&j%3==0&&j)continue;const y=W*.82*j/3;g.moveTo(L*.05,0);g.quadraticCurveTo(L*.5,y,L*(1-nt)*(.93-.07*j*j/3),y+J(W*.05));if(L>15&&j%2){g.moveTo(L*.5,y*.78);g.quadraticCurveTo(L*.7,y*.6,L*.88,y*.45)}}pen(g,v,max(.35,L*.018))}
 pen(g,e,max(.4,L*.018),p)};
const over=(g,f)=>{const o=g.globalCompositeOperation;g.globalCompositeOperation='source-over';f();g.globalCompositeOperation=o};
const AZ={a:1.3,b:.72,nt:.01,rf:.075,c:['#ae3492','#d664b4','#ec98ce','#eeaed0','#c28c74'],v:'#8a246c80',e:'#8c4a5c90'};
/* 진달래: 앞모습, 옆모습(s) */
const azalea=(g,x,y,r,a,s)=>at(g,x,y,a,()=>{
 (s?[-.66,.66,-.2,.24]:[.94,-4.08,-.31,-2.83,-1.57]).forEach(k=>at(g,s?r*.1:0,0,k+J(.13),()=>petal(g,r*R(1.08,.93),r*(s?.34:R(.43,.36)),AZ)));
 if(s){at(g,r*.2,0,3.1416,()=>petal(g,r*.85,r*.17,{...AZ,a:.7}));oval(g,-r*.6,0,r*.13,r*.1,'#7a7a3e')}
 else for(let i=0;i<14;i++){const q=R(.62,.24)*r,b=-1.57+J(.34);oval(g,cos(b)*q,sin(b)*q,r*.02,r*.02,'#5e1040d0')}
 over(g,()=>{for(let i=0;i<10;i++){const b=(s?0:1.25)+J(s?.36:.62),l=r*(s?R(1.3,1):R(.98,.62)),X=cos(b)*l,Y=sin(b)*l,q=b>1.25||s&&b>0?-.22:.22;line(g,[[0,0],[X*.55-Y*q,Y*.55+X*q],[X,Y]],i?'#94407cb0':'#7a2258',r*(i?.02:.032));oval(g,X,Y,r*.05,r*.03,'#5a2038',b)}})});
const bud=(g,x,y,r,a)=>at(g,x,y,a,()=>{petal(g,r*1.7,r*.5,{...AZ,a:1.05,c:['#9c2e78','#c25a9c','#b4687e']});oval(g,r*.1,0,r*.34,r*.26,'#7a6a38')});
const twig=(g,P,w0,w1,c='#7a5a42')=>over(g,()=>P.forEach(([x,y],i)=>{if(!i)return;const w=w0+(w1-w0)*i/P.length,[a,b]=P[i-1];line(g,[[a,b],[x,y]],c,w);line(g,[[a,b-w*.2],[x,y-w*.2]],'#b8906a80',w*.25);oval(g,x,y,w*.62,w*.56,c)}));
/* 개나리 가지: 두세 송이씩 뭉쳐 핀다 */
const FO={a:1.15,b:.72,rf:.07,c:['#cc7c08','#f0ac14','#fcca38','#f6cc60','#b88a3c'],v:'#a8620890',e:'#96641490'};
const forsy=(g,P,K,r)=>{twig(g,P,3,1.4,'#76583a');for(const [u,n,z=1] of K){const i=min(P.length-2,u*(P.length-1)|0),q=u*(P.length-1)-i,x=P[i][0]+(P[i+1][0]-P[i][0])*q,y=P[i][1]+(P[i+1][1]-P[i][1])*q;
 for(let k=0;k<n;k++){const s=r*z*R(1.06,.86);at(g,x+(n>1?(k%2*2-1)*r*R(.42,.2):0),y+(k-(n-1)/2)*r*R(1.05,.75),R(1.57),()=>{for(let j=0;j<4;j++)at(g,0,0,j*1.5708+J(.24),()=>petal(g,s*R(1.12,.86),s*R(.37,.27),FO));oval(g,0,0,s*.13,s*.13,'#a8640c')})}}};
/* 제비꽃: 위 두 장은 좁고 뒤로, 옆 두 장, 아래 한 장은 넓고 흰 바탕에 보라 줄 */
const VI={a:1.35,b:.64,rf:.06,c:['#efe4f6','#8c6ed0','#6c50b8','#7c66b8','#7e6a90'],v:'#2c126890',e:'#30186e90'},VL={...VI,a:1.6,nt:.05,c:['#fffaf0','#f6eef4','#a890d8','#6c50b8','#7e6a90'],v:'#3a1a74d0'};
const violet=(g,x,y,r,a)=>over(g,()=>at(g,x,y,a,()=>{for(const [k,l,w,o] of [[-2.02,.9,.27],[-1.12,.9,.27],[2.84,.88,.3],[.3,.88,.3],[1.57,1.06,.44,VL]])at(g,0,0,k+J(.1),()=>petal(g,r*l,r*w,o||VI));oval(g,0,r*.02,r*.09,r*.13,'#e0b43c')}));
/* 잎: 가운데 맥과 곁맥 */
const LF={a:.95,b:.85,rf:.03,c:['#5e6430','#76803e','#8a8a4a','#8c7c46'],e:'#3e4014a0'};
const leaf=(g,x,y,l,w,a)=>at(g,x,y,a,()=>{petal(g,l,w,LF);line(g,[[0,0],[l*.5,J(w*.1)],[l*.97,0]],'#454214c0',max(.6,l*.014));g.beginPath();for(let i=1;i<8;i++)for(const s of [-1,1]){const t=i*.105;g.moveTo(l*t,0);g.quadraticCurveTo(l*(t+.05),s*w*.4,l*(t+.13),s*w*.88*pow(ts(pow(t+.13,.95)),.85))}pen(g,'#45421478',.55)});
/* 제비꽃 한 포기: 뿌리째 눌렀다. 키 h */
const viola=(g,x,y,h,k=1)=>at(g,x,y,0,()=>{for(let i=0;i<7;i++){const b=1.57+J(k),l=h*R(.2,.1);line(g,[[0,0],[cos(b)*l*.5+J(h*.03),l*.4],[cos(b)*l,sin(b)*l]],'#7a5a3a',R(1.3,.6))}
 for(const [d,l,w] of [[-.72,.5,.062],[.66,.54,.066],[-.38,.62,.07],[.32,.64,.072],[-.02,.5,.06]]){const q=h*.2,a=d*k-1.57;line(g,[[0,0],[cos(a)*q,sin(a)*q]],'#75763c',h*.018);leaf(g,cos(a)*q*.9,sin(a)*q*.9,h*l,h*w,a+J(.08))}
 for(const [u,v,a] of k<.5?[[-.1,-.44,-.2],[.1,-.75,.2],[-.06,-1.06,0]]:[[-.4,-.74,-.25],[.4,-.68,.3],[.02,-.97,.05]]){const X=u*h*k;line(g,[[0,0],[X*.35,v*h*.55],[X*1.02,(v-.1)*h],[X,v*h]],'#7c6c44',h*.014);violet(g,X,v*h,h*.08+10,a)}});
/* 네잎클로버 */
const CL={a:2,b:.62,nt:.2,rf:.03,c:['#465c2c','#5e7638','#7c8a4a','#8a8048'],v:'#26381680',e:'#2a381499'};
const clover=(g,x,y,r,a,s=1)=>at(g,x,y,a,()=>{line(g,[[0,0],[s*r*.5,r*.8],[s*r*.5,r*1.5],[s*r*.1,r*2.1]],'#6e7438',r*.09);for(let i=0;i<4;i++)at(g,0,0,i*1.5708+.78+J(.14),()=>{petal(g,r*R(1.05,.92),r*.47,CL);line(g,[[r*.45,-r*.2],[r*.6,-r*.03],[r*.6,r*.03],[r*.45,r*.2]],'#e6e4b880',r*.06)})});
/* 고사리 */
const fern=(g,x,y,l,a,k,d=.25)=>at(g,x,y,a,()=>{const P=t=>[l*t,k*l*.16*t*t],n=round(l/6.4);for(let i=0;i<=n;i++){const t=.09+.89*i/n,q=l*d*(t<.3?.4+t*2:1-pow((t-.3)/.7,1.4))+1.5,m=max(3,round(q/2.4));for(const s of [-1,1])at(g,...P(t),s*(1.2-t*.45)+k*.3*t+J(.09),()=>{const e=[-1,1].map(z=>Array.from({length:m*2},(_,j)=>{const u=j/m/2;return[q*u,z*(j%2?1.1:2.5)*(1-u*u*.75)*min(1,q/14+.3)+s*q*.07*u*u]}));g.fillStyle=['#6c7434','#7c7e3c','#8a8042'][(i+(s>0))%3];g.beginPath();[...e[0],[q,s*q*.07],...e[1].reverse()].forEach(p=>g.lineTo(...p));g.fill();pen(g,'#3c3c1090',.45);q>8&&line(g,[[0,0],[q*.5,s*q*.02],[q*.9,s*q*.06]],'#3c3c1070',.5)})}line(g,[0,.3,.6,1].map(P),'#5f4a28',1.4)});
/* 얇은 한지 띠: 줄기를 눌러 붙인다 */
const strip=(g,x,y,l,b,a)=>at(g,x,y,a,()=>{const P=loop(torn([[-l/2,-b/2],[l/2,-b/2],[l/2,b/2],[-l/2,b/2]],.5,2.4));g.fillStyle='#3a240c30';g.translate(.4,.8);g.fill(P);g.translate(-.4,-.8);g.fillStyle='#fffaecd0';g.fill(P);fib(g,3,l*.4,b*.4,l*.4,[['#c8a87060',.5],['#ffffffb0',.5]],-l*.2,-b*.2);pen(g,'#a8885850',.5,P)});
/* 닥 섬유: 길게 휜 실 */
const fib=(g,n,w,h,l,C,X=0,Y=0,no)=>C.forEach(([c,z])=>{g.beginPath();for(let i=0;i<n;i++){const x=X+R(w),y=Y+R(h);if(no&&no(x,y))continue;const b=R(T),q=R(l,l*.25),p=t=>[x+cos(b)*q*t+J(q*.34),y+sin(b)*q*t+J(q*.34)];g.moveTo(x,y);g.bezierCurveTo(...p(.3),...p(.7),x+cos(b)*q,y+sin(b)*q)}pen(g,c,z)});
/* 손으로 뜯은 가장자리: 꼭짓점 사이를 잘게 나눠 흔든다 [x,y,바깥쪽] */
const torn=(Q,k,s)=>{const P=[],p=R(T);let d=0;Q.forEach(([a,b],i)=>{const [c,e]=Q[(i+1)%Q.length],l=hypot(c-a,e-b),n=max(1,round(l/s)),u=(e-b)/l,v=(a-c)/l;for(let j=0;j<n;j++){const o=l*j/n+d,z=k*(.7*sin(o*.047+p)+.5*sin(o*.13+p*3)+J(.9));P.push([a+(c-a)*j/n+u*z,b+(e-b)*j/n+v*z,u,v])}d+=l});return P};
const hair=(g,P,l,c,m)=>{g.beginPath();P.forEach(([x,y,u,v])=>{if(R()>m)return;const q=R(l,l*.2),k=J(q);g.moveTo(x-u*2,y-v*2);g.quadraticCurveTo(x+u*q*.6,y+v*q*.6,x+u*q-v*k,y+v*q+u*k)});pen(g,c,.55)};
/* 제비 우표와 소인 */
const stamp=(g,x,y,w,a,ink)=>{const H=44.6,h=w*H/36,[c,q]=cv(36,H,w/8);q.fillStyle='#fffaf0';q.fillRect(0,0,36,H);q.save();q.beginPath();q.rect(3.2,3.2,29.6,H-6.4);q.clip();q.fillStyle=rg(q,0,['#86c9e4','#fff3cf'],q.createLinearGradient(0,3,0,26));q.fillRect(0,0,36,H);
 for(const [y0,z,f,p] of [[25,'#9cc7b4',.2,1],[29,'#6fa877',.26,4],[34,'#f3c51d',.14,2]]){q.fillStyle=z;for(let i=0;i<=36;i++)q.fillRect(i,y0+sin(i*f+p)*1.9,1.2,H)}
 for(let i=0;i<110;i++){const y=R(H-3,34);q.fillStyle=['#ffe45a','#fff2a0','#d79a0c','#7d9a2c'][i%4];q.fillRect(R(36),y,.5+(y-32)*.09,.5+(y-32)*.07)}
 q.translate(20,17);q.rotate(-.3);q.scale(10,10);q.fillStyle='#1c2450';q.fill(new Path2D('M.78-.04Q.6-.2 .36-.16Q.1-.62-.62-.92Q-.2-.44-.1-.08Q-.5-.06-1.05-.2Q-.7 0-.5 .07Q-.8 .14-1.08 .34Q-.6 .26-.2 .14Q-.12 .5-.36 .86Q.16 .56 .26 .12Q.56 .12 .78-.04Z'));oval(q,.2,.04,.34,.08,'#fff6e6');oval(q,.55,-.01,.12,.07,'#b8482c');q.restore();
 q.fillStyle='#7a3a5c';q.font='900 6.4px sans-serif';q.fillText('봄',5,10.4);q.fillStyle='#5a3c10';q.font='900 4.6px sans-serif';q.textAlign='right';q.fillText('5락실',31.4,H-5);
 q.globalCompositeOperation='destination-out';for(let i=0;i<12;i++){for(const Y of [0,H])oval(q,i*4,Y,1.15,1.15,'#000');for(const X of [0,36])oval(q,X,i*H/11,1.15,1.15,'#000')}
 at(g,x,y,a,()=>{g.fillStyle='#3a240c38';for(const o of [.5,1.1])g.fillRect(o-w/2,o-h/2,w,h);g.drawImage(c,-w/2,-h/2,w,h);const r=w/2,X=-w*.92;
  for(const [m,l] of [[1,1.1],[.72,.7]]){g.beginPath();g.arc(X,0,r*m,0,T);pen(g,ink,l)}g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';g.font=`900 ${r*.62}px sans-serif`;g.fillText('봄',X,r*.03);g.font=`800 ${r*.2}px sans-serif`;w>40&&[...'5락실에서온봄편지'].forEach((t,i)=>at(g,X,0,(i-4)*.62,()=>g.fillText(t,0,-r*.86)));for(let i=-2;i<3;i++)line(g,Array.from({length:13},(_,j)=>[X+r*1.06+j*w*.095,i*w*.15+sin(j*1.35)*w*.035]),ink,.9)})};
/* 되풀이되는 종이 결 */
let TX;const tex=()=>{if(TX)return TX;const n=96,V=new Float32Array(n*n),[c,g]=cv(n,n,1),I=g.createImageData(n,n),D=I.data;for(let i=0;i<n*n;i++)V[i]=sr(i);for(let y=0,i=3;y<n;y++){const a=y*n,b=(y+1)%n*n,d=(y+n-1)%n*n;for(let x=0;x<n;x++,i+=4){const u=(x+1)%n,v=(x+n-1)%n;D[i]=9+3*cos(y*.7854)+8*(V[a+v]+V[d+v]+V[d+x]-V[a+u]-V[b+u]-V[b+x])}}g.putImageData(I,0,0);const [d,f]=cv(192,192,1);f.globalAlpha=.4;f.fillStyle=f.createPattern(c,'repeat');f.fillRect(0,0,192,192);f.globalAlpha=.6;f.drawImage(c,0,0,192,192);return TX=d};
const art=(g,w,h)=>{S=7;const wide=w>h,sq=w===h,ink='#5a326ea0';let [p,b]=cv(w,h,.25),Q;
 const V=wide?[[0,0,44,h],[760,290,40,210],[596,80,140,104],[380,430,220,70]]:sq?[[0,0,134,h],[506,0,134,h],[134,0,372,88],[134,464,372,176]]:[[0,0,46,h],[554,0,46,h],[46,0,508,44],[46,816,508,44]],
  put=(G,m,k,o)=>V.forEach(([x,y,X,Y])=>G.drawImage(m,x*k,y*k,X*k,Y*k,x+o*.7,y+o,X,Y)),pat=(c,k)=>{const m=g.createPattern(c,'repeat');m.setTransform(new DOMMatrix([k,0,0,k,0,0]));g.fillStyle=m};
 const spot=(x,y,r,c,k,X=1,Y=1)=>at(b,x,y,0,()=>{b.scale(X,Y);b.fillStyle=rg(b,r,[k,k*.7,k*.24,0].map(z=>`rgba(${c},${z})`));b.fillRect(-r,-r,r*2,r*2)});
 // 한지: 고르지 않은 두께, 닥 섬유, 바랜 가장자리
 b.fillStyle='#f7eedb';b.fillRect(0,0,w,h);for(let i=0;i<70;i++)spot(R(w),R(h),R(70,20),i%2?'255,252,240':'214,186,136',i%2?.5:.2,1.6,.7);for(let i=0;i<5;i++){b.strokeStyle='#c0904a1c';b.lineWidth=4+i*7;b.strokeRect(0,0,w,h)}
 // 글자 자리: 물들인 한지를 뜯어 붙였다(P 가장자리, O 뜯긴 속살, I 물든 면)
 if(wide){const P=torn([[17,17],[783,17],[783,87],[609,88],[597,100],[598,168],[611,180],[766,181],[766,479],[598,480],[586,452],[572,441],[466,440],[452,452],[441,479],[34,480],[33,87],[17,86]],.9,3.2),O=loop(P),I=loop(P.map(([x,y,u,v])=>{const z=R(3.6,1.4);return[x-u*z,y-v*z]})),m=p;
  Q=[I,new Path2D(O)];Q.forEach(q=>q.rect(-9,-9,w+18,h+18));at(b,.6,2.2,0,()=>{b.fillStyle='#3a240c99';b.fill(O)});[p,b]=cv(w,h,.25);
  b.fillStyle='#1a3a30';b.fillRect(0,0,w,h);for(let i=0;i<48;i++)spot(R(w),R(h),R(120,30),['80,130,96','4,22,18','110,120,70','4,22,18'][i%4],.15,1.8,.6);b.fillStyle='#4c2144e0';b.fillRect(0,0,w,81);
  g.drawImage(p,0,0,w,h);fib(g,80,w-120,h-120,64,[['#dcecd022',.8],['#04120e48',.8]],60,60);g.fillStyle='#cfdcc6';g.fill(Q[0],'evenodd');pat(m,4);g.fill(Q[1],'evenodd');hair(g,P,6,'#e2ead6c0',.4)}
 else{g.fillStyle='#efe3ca';g.fillRect(0,0,w,h);put(g,p,.25,0)}
 const no=wide?(x,y)=>x>60&&x<740&&y>190&&y<430:(x,y)=>!V.some(([a,c,X,Y])=>x>a&&y>c&&x<a+X&&y<c+Y);
 g.save();Q&&g.clip(Q[1],'evenodd');fib(g,100,w,h,74,[['#b08a5068',.7],['#ffffffc0',.8]],0,0,no);fib(g,40,w,h,9,[['#7a5228a0',.9]],0,0,no);g.restore();
 S=wide?6714:sq?1881:1419;const [c,f]=cv(w,h,2),K=(F,Q)=>Q.forEach(q=>F(f,...q));f.globalCompositeOperation='multiply';
 if(wide){
  forsy(f,[[24,2],[16,50],[20,110],[15,175],[20,240],[15,312]],[[.07,2],[.25,3],[.45,1,.9],[.56,3,1.05],[.74,2,.9],[.9,1,.7],[.98,1,.5]],14.5);
  viola(f,650,168,68);
  K(twig,[[[[398,493],[440,489],[486,487],[530,488],[578,480]],2.6,3.6],[[[486,487],[492,474]],2,1.6],[[[530,488],[532,470]],2,1.6],[[[440,489],[428,484]],1.6,1.4]]);K(bud,[[428,484,6,-2.6],[399,493,7,3.1]]);K(azalea,[[569,475,18,-.45,1],[483,467,27,-.25],[534,463,30,.2]]);
  fern(f,781,494,192,-1.5,-.22,.08);clover(f,17,440,15,-.2)}
 else if(sq){
  forsy(f,[[30,4],[20,60],[25,130],[17,190],[24,250]],[[.08,2],[.26,3],[.44,1],[.56,3],[.76,2,.8],[.95,1,.6]],19);viola(f,59,456,146,.52);
  K(twig,[[[[636,482],[614,430],[600,380],[590,320],[584,262],[574,214]],7,3],[[[609,414],[586,424],[571,428]],3.2,2],[[[590,320],[612,300]],3.4,2.4]]);K(bud,[[574,214,12,-1.9],[584,250,10,-.6]]);K(azalea,[[606,288,28,-.9,1],[566,322,35,-.3],[599,367,37,.3],[568,430,36,-.1]]);
  fern(f,330,624,150,-.02,-.1,.1);clover(f,30,610,15,1.4);}
 else{
  forsy(f,[[26,4],[19,70],[24,150],[17,230],[24,300],[18,372]],[[.06,2],[.2,3],[.36,2],[.5,1],[.6,3],[.76,2,.85],[.92,1,.7]],16);viola(f,21,802,112,.3);
  K(twig,[[[[592,640],[580,590],[577,520],[581,450],[577,380],[582,310],[576,230]],5,2.4]]);K(bud,[[576,230,10,-1.7],[583,300,8,-.5]]);K(azalea,[[579,346,18,-1.4,1],[578,400,19,.3],[580,452,19,-.4],[578,520,20,.2],[581,580,18,-.2],[316,838,17,.6],[354,843,13,.5,1]]);
  fern(f,579,836,170,-1.57,0,.11);clover(f,92,838,13,1.45)}
 // 종이에 붙은 가는 그늘 → 꽃 → 그 위로 비치는 종이 결
 const [m,d]=cv(w,h,.5);put(d,c,2,0);d.globalCompositeOperation='source-in';d.fillStyle='#4e2c10';d.fillRect(0,0,w,h);g.globalAlpha=.42;put(g,m,.5,.8);g.globalAlpha=1;put(g,c,2,0);
 pat(tex(),.5);Q?g.fill(Q[0],'evenodd'):V.forEach(q=>g.fillRect(...q));
 for(const q of wide?[[17,30,24,6,.3],[15,205,22,5.5,-.2],[650,163,24,5.5,.1],[455,489,6,17,.05],[783,440,24,5.5,.08]]:sq?[[23,40,34,8,.2],[64,440,40,9,-.1],[618,442,34,9,.28],[400,622,8,24,.1]]:[[23,44,30,7,.2],[22,790,34,7,-.1],[580,490,32,7,.12],[579,790,34,7,-.1]])strip(g,...q);
 stamp(g,...wide?[761,134,51,.05]:sq?[597,122,56,.08]:[577,27,31,.06],ink);
 const E=torn([[2.6,2.6],[w-2.6,2.6],[w-2.6,h-2.6],[2.6,h-2.6]],1,3.4),e=loop(E);e.rect(-9,-9,w+18,h+18);
 g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.fill(e,'evenodd');g.globalCompositeOperation='source-atop';pen(g,'#a8824c66',2.6,e);g.globalCompositeOperation='source-over';hair(g,E,4,'#e6d6b2b0',.16)
};
return{c1:'#ff9cc4',c2:'#c3ec9c',bg1:'#1c3f35',bg2:'#17302a',nw:304,art}};
