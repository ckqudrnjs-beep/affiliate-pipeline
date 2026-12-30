/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 게이머 면허증 테두리 '파도 유리'(2027-07-12): 위에서 내려다본 얕은 바다를 담은 두꺼운 유리. 물거품 레이스와 모래톱의 불가사리
(window.NRS=window.NRS||{})['pixelcard-fr-wave']=A=>{
const {sr}=A,T=6.28319,{sin,cos,pow,round,max,min,hypot,abs,sqrt}=Math;
let S=1,Z;const R=(a=1,b=0)=>b+(a-b)*sr(S++),J=k=>(R()-.5)*2*k; 
const cv=(w,h,k)=>{const c=document.createElement('canvas'),g=c.getContext('2d');c.width=w*k;c.height=h*k;g.scale(k,k);return[c,g]};
const rg=(g,r,q,x=0,y=0)=>{const k=g.createRadialGradient(x,y,0,x,y,r);q.forEach((c,i)=>k.addColorStop(i/(q.length-1),c));return k};
const lg=(g,x,y,X,Y,q)=>{const k=g.createLinearGradient(x,y,X,Y);q.forEach((c,i)=>k.addColorStop(i/(q.length-1),c));return k};
const at=(g,x,y,a,f)=>{g.save();g.translate(x,y);g.rotate(a);f();g.restore()};
const oval=(g,x,y,a,b,c,t=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,t,0,T);g.fill()};
const dot=(p,x,y,z)=>{p.moveTo(x+z,y);p.arc(x,y,z,0,T)};
const pen=(g,c,w,p)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';p?g.stroke(p):g.stroke()};
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const loop=(P,g=new Path2D)=>{const n=P.length;g.moveTo(...mid(P[n-1],P[0]));P.forEach((p,i)=>g.quadraticCurveTo(...p,...mid(p,P[(i+1)%n])));g.closePath();return g};
const line=(g,P,c,w)=>{const n=P.length;g.beginPath();g.moveTo(...P[0]);for(let i=1;i<n-1;i++)g.quadraticCurveTo(...P[i],...mid(P[i],P[i+1]));g.lineTo(...P[n-1]);pen(g,c,w)};
const box=(x,y,w,h,r)=>{const p=new Path2D;p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);p.closePath();return p};
/* 3px 마다 [x,y,법선] */
const run=(P,c)=>{const n=P.length,o=[];for(let i=0;i<(c?n:n-1);i++){const k=j=>P[c?(i+j+n)%n:max(0,min(n-1,i+j))],a=k(-1),b=k(0),e=k(1),d=k(2),L=max(1,round(hypot(e[0]-b[0],e[1]-b[1])/3));
 for(let j=0;j<L;j++){const t=j/L,u=t*t,v=u*t;o.push([0,1].map(q=>.5*(2*b[q]+(e[q]-a[q])*t+(2*a[q]-5*b[q]+4*e[q]-d[q])*u+(3*b[q]-a[q]-3*e[q]+d[q])*v)))}}
 const m=o.length;return o.map((p,i)=>{const a=o[c?(i+m-1)%m:max(0,i-1)],b=o[c?(i+1)%m:min(m-1,i+1)],x=b[0]-a[0],y=b[1]-a[1],l=hypot(x,y)||1;return[...p,y/l,-x/l]})};
let TX;const net=()=>{if(TX)return TX;const n=192,V=new Float32Array(n*n),P=new Float32Array(3072),Q=new Float32Array(3072),I=new Float32Array(6),W=[[5,2,20,.66],[-3,6,86,.62],[6,-4,150,.52],[1,7,46,.52],[-7,1,210,.48],[8,4,114,.3]],A=new Float32Array(W.map(w=>w[0]*512/n));
 W.forEach((w,k)=>{for(let i=0;i<512;i++){const q=cos(i*T/512)*w[3]*n/256;P[k<<9|i]=w[0]*q;Q[k<<9|i]=w[1]*q}});
 const row=y=>{W.forEach((w,k)=>I[k]=w[1]*y*512/n+w[2]*2);for(let x=0;x<n;x++){let X=x+n,Y=y+n;for(let k=0;k<6;k++){const i=k<<9|I[k]+A[k]*x&511;X+=P[i];Y+=Q[i]}
  const a=X|0,b=Y|0,u=X-a,v=Y-b,i=b%n*n,j=(b+1)%n*n,c=a%n,d=(a+1)%n;V[i+c]+=(1-u)*(1-v);V[i+d]+=u*(1-v);V[j+c]+=(1-u)*v;V[j+d]+=u*v}};
 const [c,g]=cv(n,n,1),M=g.createImageData(n,n),D=M.data,[q,z]=cv(64,64,1);const px=y=>{const a=y*n,b=(y+1)%n*n,d=(y+n-1)%n*n;for(let x=0,i=a*4;x<n;x++,i+=4){const u=(x+1)%n,v=(x+n-1)%n,e=(V[a+x]*4+2*(V[a+u]+V[a+v]+V[b+x]+V[d+x])+V[b+u]+V[b+v]+V[d+u]+V[d+v])/16-1,k=e>0;D[i]=k?240:0;D[i+1]=k?255:70;D[i+2]=k?246:110;D[i+3]=k?min(255,sqrt(e*sqrt(e))*120):-e*90}};for(const f of [row,px])for(let y=0;y<n;y++)f(y);
 g.putImageData(M,0,0);z.imageSmoothingQuality='high';z.drawImage(c,0,0,64,64);return TX=[c,q]};
/* 물거품: 고리마다 굵기가 다르고 속구멍이 한쪽으로 쏠려 실처럼 가늘거나 끊긴 데가 생긴다 */
const foam=(F,D,a,b,am,th=3)=>{const Q=[],H=Array(5e3),c=b*3,key=(x,y)=>(x/c|0)+9+((y/c|0)+9)*99,near=(x,y,fn)=>{const o=key(x,y);for(let i=-1;i<2;i++)for(let j=-99;j<100;j+=99)H[o+i+j]?.forEach(fn)},n=F.length,B=[[],[]];
 F.forEach((q,i)=>{const e=th*(.75+.3*sin(i*.21)+.25*sin(i*.47+1)+J(.2))*min(1.6,.5+am(i))+2.6,z=.5*sin(i*.9)+.5*sin(i*.37)+J(.3);B[0].push([q[0]+q[2]*z,q[1]+q[3]*z]);B[1].push([q[0]+q[2]*e,q[1]+q[3]*e])});
 for(let d=th;d<D;){const g=a+(b-a)*pow(d/D,.8);for(let s=R(g);s<n*3;s+=g*1.5){const i=s/3|0,p=F[i],m=am(i)*D,r=g*R(1.5,.6);if(d>m)continue;const e=d+J(g*.8),x=p[0]+p[2]*e+J(g*.7),y=p[1]+p[3]*e+J(g*.7);let ok=1;near(x,y,q=>{const u=q[0]-x,v=q[1]-y;if(sqrt(u*u+v*v)<(r+q[2])*.68)ok=0});if(!ok)continue;const q=[x,y,r,d/m,p[2],p[3],e],k=key(x,y);Q.push(q);(H[k]=H[k]||[]).push(q)}d+=g*1.1}
 const U=[0,1,2].map(()=>new Path2D),I=[0,1,2,3,4,5,6,7].flatMap(i=>[cos(i*T/8)*2,sin(i*T/8)*2]);let P=new Float32Array(64),M=new Float32Array(64),m;
 const cut=(u,v,h)=>{let k=0,x=P[m-2],y=P[m-1],p=x*u+y*v-h;for(let i=0;i<m;){const X=P[i++],Y=P[i++],s=X*u+Y*v-h;if(p*s<0){const q=p/(p-s);M[k++]=x+(X-x)*q;M[k++]=y+(Y-y)*q}if(s<=0){M[k++]=X;M[k++]=Y}x=X;y=Y;p=s}const t=P;P=M;M=t;m=k};
 for(const [x,y,r,t,nx,ny,e] of Q){let N=0;for(m=0;m<16;m++)P[m]=I[m]*r;cut(-nx,-ny,max(.2,e-2));
  near(x,y,q=>{const u=q[0]-x,v=q[1]-y,l=sqrt(u*u+v*v),k=r+q[2];if(l&&l<k*1.5){N++;cut(u/l,v/l,l*r/k)}});
  const z=t+J(.2),G=U[z<.45?0:z<.75?1:2],k=r*R(1.8,.3)*(.5*pow(max(0,1-z),1.7)+.07*pow(max(0,1-z),.4));if(m<6||!(N>3&&z<1&&R()>z*.7-.45||e<th*2&&z<.4))continue;
  const ring=(s,f)=>{const A=f?0:J(k),E=f?0:J(k);for(let c=0,i=0,a,b;c<m/2+2;c++,i=(i+s)%m){const q=f||max(.1,1-k/sqrt(P[i]*P[i]+P[i+1]*P[i+1])),u=x+P[i]*q+A,v=y+P[i+1]*q+E;c>1?G.quadraticCurveTo(a,b,(a+u)/2,(b+v)/2):c&&G.moveTo((a+u)/2,(b+v)/2);a=u;b=v}};
  ring(2,z>.4?1.08:1.2);if(R()<z*3.6-.1||e>th*1.6)ring(m-2)}
 const K=loop([...B[0],...B[1].reverse()]),V=[0,1].map(j=>{const p=new Path2D;for(let i=0;i<n*(j?.15:.3);i++){const q=F[R(n)|0],e=pow(R(),2)*D*.4+.8;dot(p,q[0]+q[2]*e,q[1]+q[3]*e,R(.75,.25))}return p});
 return(c,q)=>{c.fillStyle='#fff';c.fill(U[0]);c.fill(K);q||['#ffffffd8','#ffffff98'].forEach((z,i)=>{c.fillStyle=z;c.fill(U[i+1])});q||['#9ad3e480','#5fb3cc80'].forEach((z,i)=>{c.fillStyle=z;c.fill(V[i])})}};
const star=(g,x,y,r,a)=>at(g,x,y,a,()=>{const M=[0,1,2,3,4].map(i=>[i*T/5-1.57+J(.1),r*R(1.06,.9),J(.3)]),q=([b,l,c],t,k)=>{const z=b+c*t*t,w=r*(.235*(1-t)+.062)*k*(t>1?.7:1);return[cos(z)*l*t-sin(z)*w,sin(z)*l*t+cos(z)*w]};
 const P=[];M.forEach(m=>[[.37,-1],[.56,-1],[.78,-1],[.94,-.95],[1.01,-.4],[1.01,.4],[.94,.95],[.78,1],[.56,1],[.37,1]].forEach(([t,k])=>P.push(q(m,t,k))));const p=loop(P);
 g.fillStyle=rg(g,r*1.05,['#ffb066','#f98a3e','#ef6d33','#f7924e'],-r*.1,-r*.12);g.fill(p);if(Z)return;g.save();g.clip(p);
 const u=cos(a+.9),v=-sin(a+.9);M.forEach(m=>{const d=-sin(m[0])*u+cos(m[0])*v>0?1:-1;for(const [k,l,c] of [[.1,1.3,'#b03a1c5c'],[.6,1.3,'#9c2c1648'],[-.12,-1.2,'#ffd49a40']]){g.fillStyle=c;g.beginPath();g.moveTo(...q(m,.31,l*d));g.lineTo(...q(m,.1,k*d));for(let t=.4;t<1.1;t+=.1)g.lineTo(...q(m,t,k*d));for(let t=1.1;t>.3;t-=.1)g.lineTo(...q(m,t,l*d));g.fill()}});g.restore();
 const D=[0,1,2].map(()=>new Path2D);M.forEach(m=>{for(const k of [0,-.5,.5,-.86,.86])for(let t=k?.34+abs(k)*.1:.06;t<.98;t+=k?.075:.09){const [X,Y]=q(m,t+J(.012),k),z=r*(k?.021:.036)*(1.15-t*.5);dot(D[0],X+z*.4,Y+z*.5,z*1.1);dot(D[k?1:2],X,Y,z)}});['#a63a1a80','#ffd8a8','#fff0d6'].forEach((c,i)=>{g.fillStyle=c;g.fill(D[i])});pen(g,'#8c2f16a0',r*.022,p)});
const shell=(g,x,y,r,a,c)=>at(g,x,y,a,()=>{const n=11,A=i=>(i/n-.5)*2.2-1.5708,L=i=>r*(1-pow(i/n-.5,2)*.42),q=(i,k)=>[cos(A(i))*L(i)*k,sin(A(i))*L(i)*k];
 g.fillStyle=c[3];g.beginPath();g.moveTo(-r*.36,-r*.02);g.quadraticCurveTo(-r*.3,-r*.2,-r*.34,-r*.36);g.lineTo(r*.34,-r*.36);g.quadraticCurveTo(r*.3,-r*.2,r*.36,-r*.02);g.closePath();g.fill();pen(g,'#7a3a3066',r*.02);
 const p=new Path2D;p.moveTo(-r*.1,0);for(let i=0;i<n;i++){p.lineTo(...q(i,.97));p.quadraticCurveTo(...q(i+.5,1.09),...q(i+1,.97))}p.lineTo(r*.1,0);p.closePath();g.fillStyle=rg(g,r*1.06,c);g.fill(p);if(Z)return;g.save();g.clip(p);
 for(const [d,k,w] of [[0,'#8a3c3080',.032],[.2,'#8a3c3038',.05],[-.42,'#fff6e8a0',.045]])for(let i=0;i<=n;i++){g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(...q((i+d-n/2)*.92+n/2,.55),...q(i+d,1.08));pen(g,k,r*w)}
 for(const k of [.38,.56,.71,.83,.93]){g.beginPath();for(let i=0;i<=n;i+=.5)g.lineTo(...q(i,k+(i%1?.022:-.012)));pen(g,'#a8503c48',r*.022)}
 g.fillStyle=lg(g,-r*.7,-r,r*.7,0,['#ffffff50','#ffffff00','#6a201848']);g.fillRect(-r*1.2,-r*1.2,r*2.4,r*1.4);g.restore();pen(g,'#7a302c90',r*.026,p)});
const glass=(g,x,y,r,a,c,n=5)=>at(g,x,y,a,()=>{const P=[];for(let i=0;i<n;i++){const b=i*T/n+J(.24),l=r*R(1.12,.8);P.push([cos(b)*l*1.18,sin(b)*l*.86],[cos(b+.42)*l*1.12,sin(b+.42)*l*.82])}const p=loop(P);g.fillStyle=c+'e6';g.fill(p);if(Z)return;g.save();g.clip(p);g.rotate(-a);
 g.fillStyle=lg(g,-r,-r,r,r,['#ffffffa8','#ffffff22','#ffffff00','#ffffff66']);g.fillRect(-r*2,-r*2,r*4,r*4);oval(g,r*.3,r*.34,r*.62,r*.4,'#ffffff30',-.6);for(let i=0;i<r*2.4;i++)oval(g,J(r*1.1),J(r*.9),R(.7,.3),R(.6,.3),i%2?'#ffffff70':'#00303a26');g.restore();pen(g,'#ffffffb0',r*.09,p)});
const conch=(g,x,y,l,a)=>at(g,x,y,a,()=>{let X=0;for(let i=0;i<7;i++){const h=l*(.035+.03*i),w=l*(.075+.022*i);X+=w*.78;at(g,X,0,-.16,()=>{g.fillStyle=lg(g,0,-h,0,h,['#fff8ea','#f7dcb4','#d9a06c','#9c6240','#c48a60']);g.beginPath();g.ellipse(0,0,w,h,0,0,T);g.fill();g.save();g.clip();for(let j=-3;j<4;j++)oval(g,w*.12+J(w*.1),j*h*.3,w*.2,h*.1,'#8a4a2866',.2);g.beginPath();g.ellipse(-w*.55,0,w*.9,h*1.04,0,-1.4,1.4);pen(g,'#6a341c70',l*.012);g.restore()})}
 at(g,X+l*.05,l*.05,.5,()=>{oval(g,0,0,l*.17,l*.1,'#fff1dc');oval(g,l*.012,l*.008,l*.13,l*.066,'#8a4a34');oval(g,l*.03,l*.02,l*.09,l*.04,'#5c2a20')})});
const drop=(g,x,y,r,k=1)=>at(g,x,y,J(.5),()=>{const p=loop([0,1,2,3,4,5,6].map(i=>{const l=r*R(1.12,.92);return[cos(i*.8976)*l*k,sin(i*.8976)*l]}));g.save();g.shadowColor='#002a4099';g.shadowBlur=r*.7;g.shadowOffsetX=r*.5;g.shadowOffsetY=r*.8;g.fillStyle=lg(g,-r,-r,r,r,['#0b6c94b0','#4fc6dcb0','#e6fff8e0']);g.fill(p);g.restore();pen(g,'#ffffff80',r*.08,p);oval(g,-r*.4*k,-r*.42,r*.26,r*.16,'#fff',-.7);oval(g,r*.42*k,r*.4,r*.34,r*.12,'#ffffffb0',-.75)});
const grain=()=>{const [c,g]=cv(128,128,1),I=g.createImageData(128,128),D=I.data;for(let i=0;i<16384;i++){const e=sr(i+.5),k=sr(i*3+9);D[i*4]=e>.5?255:96;D[i*4+1]=e>.5?244:58;D[i*4+2]=e>.5?214:30;D[i*4+3]=k>.94?120:k*52}g.putImageData(I,0,0);return c};
const PK=['#fff2e2','#ffc9a8','#f58f78','#e8a08a'],CR=['#fffaf0','#f6e3c4','#d9b48a','#e2c39c'];
const art=(g,w,h)=>{S=11;const wide=w>h,sq=w===h,[p,b]=cv(w,h,.25),[o,d]=cv(w,h,.25);
 const spot=(x,y,r,c,k,X=1,Y=1)=>at(b,x,y,0,()=>{b.scale(X,Y);b.fillStyle=rg(b,r,[k,k*.7,k*.24,0].map(z=>`rgba(${c},${z})`));b.fillRect(-r,-r,r*2,r*2)});
 const [N1,N2]=net(),pat=(c,k,a=0)=>{const m=g.createPattern(c,'repeat');m.setTransform(new DOMMatrix([k,0,0,k,0,0]).rotate(a));return m},way=(...F)=>{const W=new Path2D;F.forEach(q=>W.lineTo(q[0],q[1]));return W};
 const wash=(q,f)=>{b.fillStyle=q;f?b.fill(f):b.fillRect(0,0,w,h)},haze=(a,k,t,f)=>{b.globalAlpha=a;wash(pat(N2,k,t),f);b.globalAlpha=1};
 const tint=z=>{d.globalCompositeOperation='source-in';d.fillStyle=z;d.fillRect(0,0,w,h);d.globalCompositeOperation='source-over'};
 const put=(L,a,X,Y,z)=>{const F=g=>L.forEach(([f,...q])=>f(g,...q)),s=S=wide?11:101;d.clearRect(0,0,w,h);Z=1;F(d);Z=0;tint(z);g.globalAlpha=a;L.forEach(([f,x,y,r])=>{const q=r*1.4;g.drawImage(o,(x-q)/4,(y-q)/4,q/2,q/2,x-q+X,y-q+Y,q*2,q*2)});g.globalAlpha=1;S=s;F(g)};
 const lay=(f,V,k,B)=>{b.globalAlpha=.6;b.drawImage(o,1.5,2.5,w,h);for(const q of wide||sq?[[0,0,w,h]]:[[0,0,46,h],[554,0,46,h],[46,0,508,42],[46,818,508,42]])g.drawImage(p,...q.map(v=>v/4),...q);if(B){g.fillStyle=pat(grain(),.5);g.fill(B)}g.fillStyle=pat(N1,k*1.33333,17);g.fill(V,'evenodd');f(g)},shade=f=>{f(d,1);tint('#03304a');S=11;return f};
 const sand=(B,z)=>{b.save();b.clip(B);wash(lg(b,0,sq||!wide?h*.4:0,w,h,['#f0d6a4','#f6e2b8','#ecca92']));for(let i=0;i<(wide?9:30);i++)spot(R(w),R(h,wide?0:h*.4),R(90,30),i%2?'255,240,204':'206,160,104',.3,1.6,.6);for(let i=0;i<14;i++)z(i);b.restore()};
 if(wide){
  const F=run([[24,20],[120,19],[220,22],[330,19],[392,21],[440,32],[494,38],[540,30],[572,21],[660,19],[776,20],[782,50],[781,82],[730,89],[660,94],[616,116],[611,146],[646,168],[704,176],[742,190],[770,214],[777,270],[773,350],[777,430],[769,470],[700,477],[606,476],[572,456],[522,441],[476,450],[440,476],[330,478],[200,475],[60,478],[33,466],[34,400],[26,300],[32,220],[24,120],[20,60]],1);
  const W=way(...F),V=way(...F),B=way(...F.filter(q=>q[0]>600&&q[1]>85&&q[1]<204),[812,222],[812,80]);W.closePath();V.rect(0,0,w,h);V.addPath(B);S=90;
  const f=shade(foam(F,32,2.6,6,i=>max(0,.36+.34*sin(i*.05)+.22*sin(i*.13+2)+(F[i][0]>600&&F[i][1]>84&&F[i][1]<220?.35:0)),2.4));
  wash(lg(b,0,0,w,h,['#5fe6dc','#22c0d4','#1497cc','#19b4d2','#58e0d8']));
  haze(.6,4.4,-31);sand(B,i=>pen(b,'#7a52301a',50-i*3.4,W));pen(b,'#0b5f9c80',22,W);pen(b,'#07457a80',10,W);
  wash(lg(b,0,0,w,h,['#0c4a70','#07324f','#05233f','#062a4a','#0b4166']),W);haze(.13,7,9,W);pen(b,'#7fe9ff50',5,W);lay(f,V,.62,B);
  put([[star,752,139,37,.25],[conch,664,136,40,-.35],[glass,704,152,7,.4,'#3fae7c'],[shell,782,483,19,-.5,PK],[glass,17,459,10,.4,'#3fae7c'],[glass,30,478,8,-.5,'#d8892f',4],[glass,15,439,6.5,1.2,'#bfe9e2',4]],.7,2,3,'#03304a');
 }else{
  const F=run(sq?[[-20,352],[30,322],[80,326],[130,356],[320,340],[470,262],[530,232],[590,228],[660,262]]:[[-20,520],[14,492],[50,500],[300,560],[540,602],[576,584],[620,600]]),W=way(...F),B=way(...F,[w+20,h+9],[-20,h+9]),V=way(...F.filter(q=>sq||q[0]<48),...sq?[]:[[48,500],[48,44],[552,44],...F.filter(q=>q[0]>552)],[w+20,-9],[-20,-9]);S=sq?1065:120;const f=shade(foam(F,sq?110:80,2.7,sq?12:9,i=>abs(F[i][0]-w/2)<(sq?186:248)?0:.62+.3*sin(i*.05+1)));
  wash(lg(b,0,0,0,h*.62,['#0c78bd','#1398cc','#22bfd6','#54dcd8']));pen(b,'#a6f2e060',90,W);pen(b,'#d8fbe880',40,W);haze(.55,5,-31);
  sand(B,i=>wash('#7a52301a',way(...F,...F.map(q=>[q[0],q[1]+66-i*4.6]).reverse())));pen(b,'#c8f6f266',9,W);lay(f,V,sq?.8:.66,B);sq||(g.fillStyle=lg(g,0,40,0,820,['#0c5f96','#0a3350']),g.fillRect(46,42,508,776));
  put(sq?[[star,580,414,50,.3],[shell,64,472,46,-.3,PK],[conch,534,296,66,.42],[glass,40,226,17,.4,'#3fae7c'],[glass,82,262,12,-.5,'#d8892f',4],[glass,600,160,13,1.2,'#bfe9e2',4],[shell,232,623,17,.5,CR],[glass,420,615,9,.9,'#3f8fc8',4],[glass,612,600,10,.2,'#3fae7c'],[conch,16,560,30,1.2]]
  :[[star,575,730,20,.3],[shell,24,776,23,.25,PK],[conch,24,574,58,1.66],[glass,22,700,8,.4,'#3fae7c'],[glass,200,833,11,.2,'#d8892f',4],[shell,410,842,15,-.5,CR],[glass,434,833,7,1,'#3f8fc8',4],[glass,30,420,10,.7,'#bfe9e2',4]],.6,2,3.4,'#20303a')}
 // 유리 판: 비친 창 빛, 테, 아래로 보이는 옆면
 const k=h*(wide?.42:.8),z=h*h+k*k;for(const [x,q,a] of [[.61,.15,.17],[.57,.02,.15],[1.13,.3,.2]]){const X=w*x,W=w*q;g.fillStyle=lg(g,X,0,X+W*h*h/z,W*h*k/z,[`rgba(255,255,255,${a})`,'#fff0']);g.fill(way([X,0],[X+W,0],[X+W-k,h],[X-k,h]))}
 const e=box(4,4,w-8,h-16,21),m=box(0,0,w,h,26),u=new Path2D;m.addPath(e);g.fillStyle=lg(g,0,0,w,h,['#ffffffd0','#ffffff50','#00405a60','#00304a70','#a8f4ee90']);g.fill(m,'evenodd');
 u.moveTo(4,h-34);u.arcTo(4,h-12,60,h-12,21);u.arcTo(w-4,h-12,w-4,h-50,21);g.save();for(let i=0;i<13;i++){g.translate(0,1);pen(g,`hsl(185,${62+i}%,${23+66*pow(abs(i/6.5-1),1.6)}%)`,1.8,u)}g.restore();
 pen(g,lg(g,0,0,w,h,['#fffffff0','#ffffff50','#d8fbff50','#ffffff70','#ffffffd0']),1.3,e);
 line(g,[[2.6,70],[2.6,28],[11,11],[28,2.6],[96,2.6]],'#fff',2.2);
 for(const q of wide?[[62,11,6],[79,8,2.4],[238,10,3.4],[10,250,5.4,.8],[791,330,4.4],[785,348,2.4]]:sq?[[30,60,9],[52,48,4],[610,40,7],[72,612,7]]:[[22,60,8],[34,82,4],[580,300,7],[300,20,6]])drop(g,...q);
 g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.beginPath();for(const [x,y] of [[0,0],[w,0],[w,h],[0,h]]){const X=x?w-26:26,Y=y?h-26:26;g.moveTo(x,y);g.lineTo(X,y);g.arcTo(x,y,x,Y,26);g.closePath()}g.fill();g.globalCompositeOperation='source-over'};
return{c1:'#59d3ff',c2:'#ffb38a',bg1:'#0a3b5e',bg2:'#052033',nw:304,art}};
