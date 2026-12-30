/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별사탕 합치기 '크리스마스 볼'(2027-11-29): 은방울·눈꽃 유리·거울 공·금줄 소용돌이·니트·스팽글·반사경·벨벳과 진주·꼬마전구·포인세티아 도자기·눈 마을
(window.NRS=window.NRS||{})['starcandy-d-ball']=A=>{
const MC={},{COL,hx,mx3:M,ss,seeded}=A,{PI:P,sin,cos,abs,max,min,sqrt,atan2,acos,asin,ceil,floor,round,exp}=Math,hypot=(x,y)=>sqrt(x*x+y*y);
let c,q,Z,K,E,F,G,$=[0,0,0],_,ID='';// 그림판, 난수, 반지름, 단계 색, 가장자리 거리, 꼭지 각, 둘레 각, 빛깔, 윤, 조각 이름
const st=(g,k)=>(k.forEach((v,i)=>v.map?g.addColorStop(...v):g.addColorStop(i/(k.length-1),v)),g),
lg=(a,b,d,e,...k)=>st(c.createLinearGradient(a,b,d,e),k),rg=(x,y,R,...k)=>st(c.createRadialGradient(x,y,0,x,y,R),k),
dot=(...v)=>A.dot(c,...v),ov=(...v)=>A.oval(c,...v),
// 빛깔은 세 글자씩('fd1' = #ffdd11)
T=s=>s.map?s:s.match(/.../g).map(k=>[...k].map(v=>parseInt(v,16)*17)),
ga=(x,w)=>exp(-x*x/w/w),cl=(x,a=0,b=1)=>max(a,min(b,x)),
// 번진 얼룩: 난수 표 하나를 이어 붙여 쓴다
NT=Float32Array.from({length:4096},seeded('ball')),
n1=(x,y)=>{const X=floor(x),Y=floor(y),a=X&63,b=X+1&63,i=(Y&63)*64,j=(Y+1&63)*64;x-=X;y-=Y;x*=x*(3-2*x);y*=y*(3-2*y);const s=NT[i+a],t=NT[j+a],u=s+(NT[i+b]-s)*x;return u+(t+(NT[j+b]-t)*x-u)*y},
fb=(x,y,o=3)=>{let s=0,a=1,t=0;for(;o-->0;a/=2,x=x*2+9,y=y*2+5){s+=a*n1(x,y);t+=a}return s/t},
// 높이로 빚는 공: h(x,y) 가 빛깔을 적고 높이를 돌려준다. 옆 점과 견줘 기울기·그늘·그림자를 얻는다. 빛은 왼쪽 위. 창 크기가 바뀌면 구운 것을 다시 쓴다
LX=-.5,LY=-.62,LZ=.605,
form=(X,Y,s,h,{g:[g1,k1]=[60,.5],b:[g2,k2]=[8,.12],r=.35,a:ka=1,k:ks=7,l=1,w:wh=.5,d:dk=.5}={})=>{const zz=Z*cl(115/s/Z,.5,1),n=ceil(2*s*zz);let v=MC[ID+='.'];if(!v||abs(v.width-n)>n/4){v=MC[ID]=document.createElement('canvas');v.width=v.height=n;const u=1/zz,b=ceil(.26*zz)+2,N=n+2*b,H=new Float32Array(N*N),S=new Float32Array(N*N),g=v.getContext('2d'),I=g.createImageData(n,n),D=I.data;
 for(let j=0,m=0;j<n;j++)for(let i=0;i<n;i++,m+=4){E=-1;_=1;const z=h(((i+.5)/n*2-1)*s+X,((j+.5)/n*2-1)*s+Y),a=E/u+.5;if(a<=0)continue;const k=(j+b)*N+i+b;H[k]=max(0,z);S[k]=_;D[m]=$[0];D[m+1]=$[1];D[m+2]=$[2];D[m+3]=255*min(1,a)}
 const w=[],R=hx(K);for(let i=0;i<7;i++)for(const r of [.035,.1])w.push(round(cos(i*.9)*r*zz)+round(sin(i*.9)*r*zz)*N);
 const O=[.03,.06,.1,.16,.25].map(t=>[round(LX*t*zz)+round(LY*t*zz)*N,LZ*t]);
 for(let j=0,m=0;j<n;j++)for(let i=0;i<n;i++,m+=4){if(!D[m+3])continue;const k=(j+b)*N+i+b,z=H[k];let x=((H[k-1]||z)-(H[k+1]||z))/2/u,y=((H[k-N]||z)-(H[k+N]||z))/2/u,e=1/sqrt(x*x+y*y+1),a=0,sh=0;x*=e;y*=e;
  for(let i=0;i<14;i++){const d=H[k+w[i]]-z;if(d>0)a+=i&1?d*11:d*31}a=1/(1+a*.11*ka);
  if(l)for(const t of O){const p=(H[k+t[0]]-z-t[1])*ks;if(p>sh)sh=p}if(sh>1)sh=1;
  const li=l?max(0,x*LX+y*LY+e*LZ)*(1-sh*.85):e*e*.72,L=min(1,li*.78+a*(.12+.2*e)),sp=l?e*.895-x*.28-y*.347:0,p=sp>.5?S[k]*(1-sh)*((sp>.8&&sp**g1*k1)+sp**g2*k2)*255:0,f=(1-e)*(1-e)*(1-e)*r*a+(l?max(0,x*.6+y*.62)*a*.2:0);
  for(let i=0;i<3;i++){const B=D[m+i],W=B+(255-B)*wh,O=B*B/255*dk;D[m+i]=(L<.55?O+(B-O)*L/.55:B+(W-B)*(L-.55)/.45)+p+f*R[i]}}
 g.putImageData(I,0,0)}c.save();c.imageSmoothingQuality='high';c.shadowColor='#0008';c.shadowBlur=.1*Z;c.shadowOffsetX=.03*Z;c.shadowOffsetY=.05*Z;c.drawImage(v,X-s,Y-s,2*s,2*s);c.restore()},
// 꼭지가 보는 쪽으로 t 만큼 기운 공(반지름 R, 세로로 ky 배). W 로 둘레를 울퉁불퉁하게
ba=(X,Y,R,ky,t,W,f,o)=>{const S=sin(t),C=cos(t);form(X,Y,R*1.1,(x,y)=>{x=(x-X)/R;y=(y-Y)/R;const Y1=y/ky,d=hypot(x,Y1);if(d>1.1)return 0;const z=d<1?sqrt(1-d*d):0,k=d>1?1/d:1,a=x*k,b=Y1*k;F=acos(cl(z*S-b*C,-1));G=atan2(a,b*S+z*C);const r=1+(W?W(G,F):0);E=(r-d)*R;return E<-.02?0:f(x,y,E>0?sqrt(r*r-d*d):0)*R},o)},
// 잎: 밑동(0,b)에서 갈래 m=[각,길이]마다 가운데 맥, 곁맥 사이가 볼록하다. k = 바탕·맥·가장자리 색
lf=(X,Y,s,a,w,k,{m=[[0,2]],b=1,n=6,z:zg=.03,...o}={})=>{k=T(k);const U=m.map(([t,l])=>[sin(a+t),cos(a+t),l]),S=sin(a)*b,C=cos(a)*b;form(X,Y,s,(x,y)=>{x=(x-X)/s/.96+S;y=(y-Y)/s/.96-C;let H=-1,e=-1,V=0,R=0;
  for(const [S,C,l] of U){const u=(x*S-y*C)/l;if(u<=0||u>=1)continue;const v=abs((x*C+y*S)/l+.12*u*(1-u)),W=w*2.6*sqrt(u)*(1-u)*(1+zg*(u*13%1*2-1)),d0=(W-v)*l*s*.8;if(d0>e)e=d0;if(d0<0)continue;
   const p=(u-v*.8)*n,d=abs(p-round(p)),h=.3+l*(.16*v-.5*v*v/w+.03*sqrt(d))-.03*ga(v,.02)*l;if(h>H){H=h;V=min(1,ga(d,.05)*(1-v/W)*.8+ga(v,.012+.012*(1-u)));R=v/W}}
  E=e;if(e<-.02)return 0;$=M(M(k[0],k[2],ss(.35,1.1,R*.6+fb(x*4+a*9,y*4)*.8)),k[1],V*.7);return s*H},{g:[16,.2],b:[5,.12],k:5,...o})},
cy=x=>x-floor(x),at=(x,y,s,a,f)=>A.at(c,x,y,s,a,f),
GO=T('b71fea'),gl=(x,y)=>M(GO[0],GO[1],NT[floor(x*70+99)*61+floor(y*70+99)&4095]),// 금가루
// 공 하나: 꼭지가 앞으로 t 만큼 기운다. 꼭지 둘레는 금 모자와 고리(h 가 없으면 모자만)
S=(t,h,o,Y=-cos(t)*.97-.05)=>{const k=T('fd6962ffc');ba(0,0,.97,1,t,0,(x,y,z)=>{if(h)z=h(x,y,z);else if(F>.29)E=-1;const a=ss(.29,.27,F);if(a){$=M($,F>.2?M(k[0],k[1],.5+.5*cos(G*18)):M(k[2],k[0],ss(0,.2,F)),a);z+=a*.06+.05*ss(.2,.17,F)}return z},{l:0,r:.6,...o});
 for(const [w,l] of [[.045,'#7a4c10'],[.022,'#ffe79a']]){c.lineWidth=w;c.strokeStyle=l;c.beginPath();c.arc(0,Y,.07,0,7);c.stroke()}},
// 전나무: 층마다 처진 가지와 눈
fir=(x,y,s,n,L)=>at(x,y,s,0,()=>{for(let i=0;i<n;i++){const w=.46*(1-i/(n+.7)),h=1.7/n,Y=-.04-i*.86/n-h,
 p=m=>{c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(w*.3,h*.7,w,h);for(let j=0;j<m;j++){const X=w-w*2*j/m;c.quadraticCurveTo(X-w*.8/m,h*(1.22+.16*sin(j*4+i)),X-w*2/m,h*(.95+.1*sin(j/m*P)))}c.quadraticCurveTo(-w*.3,h*.7,0,0);c.fill()};
 at(0,Y,1,0,()=>{c.fillStyle=lg(-w,0,w,h,'#58b884','#1b6a62','#0a3040');p(6);c.scale(.95,.66);c.fillStyle=lg(-w,0,w,h,'#fff','#dfe7ff','#7f90e4');p(5)});
 if(L)for(let j=-2;j<3;j++){const X=j*w*.36+.03*sin(i*3),y=Y+h*(1.02-j*j*.03),k=['#ffd75a','#ff6a6a','#7fe0ff'][(i+j+9)%3];dot(X,y,.05,rg(X,y,.05,k,k+'00'));dot(X,y,.016,'#fffbe0')}}
 if(L)at(0,-1.03,.1,0,()=>{dot(0,0,2.4,rg(0,0,2.4,'#ffe27acc','#ffe27a00'));A.star5(c,1);c.fillStyle='#ffe885';c.fill()})}),
// 오두막: 앞면(반너비 w, 벽 높이 h)과 오른쪽 옆면(L)
hut=(x,y,w,h,L,k)=>at(x,y,1,0,()=>{const g=h+w*.95,p=(f,...a)=>{c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();c.fillStyle=f;c.fill()};
 p(lg(w,0,w+L,0,k[1],k[2]),w,0,w,-h,w+L,-h,w+L,0);p(lg(-w,-h,w,0,k[0],k[1]),-w,0,-w,-h,0,-g,w,-h,w,0);
 const v=(a,b,r,s)=>{dot(a,b,r*3.4,rg(a,b,r*3.4,'#ffb84a99','#ffb84a00'));c.fillStyle=lg(a,b-s,a,b+s,'#fff3b0','#ffa92e');c.fillRect(a-r,b-s,r*2,s*2);c.strokeStyle='#5a2c22';c.lineWidth=.011;c.strokeRect(a-r,b-s,r*2,s*2);c.beginPath();c.moveTo(a,b-s);c.lineTo(a,b+s);c.moveTo(a-r,b);c.lineTo(a+r,b);c.stroke()};
 v(0,-h*.95,w*.2,w*.24);v(w+L*.3,-h*.52,w*.18,w*.22);v(w+L*.72,-h*.52,w*.18,w*.22);
 p(lg(-w*.3,0,w*.3,0,'#a8433a','#6a2030'),-w*.24,0,-w*.24,-h*.62,w*.24,-h*.62,w*.24,0);dot(0,-h*.42,w*.12,'#2f8a52');dot(0,-h*.42,w*.06,'#a8433a');
 // 지붕의 눈
 p(lg(0,-g,w*.6+L,-h,'#f4f7ff','#a9b8f4','#7f8ee0'),0,-g-.05,L,-g-.05,w+L+.05,-h+.02,w+.05,-h+.02);
 c.lineCap=c.lineJoin='round';c.lineWidth=.075;c.strokeStyle='#8f9ce8';c.beginPath();c.moveTo(-w-.03,-h+.015);c.lineTo(0,-g-.01);c.lineTo(w+.03,-h+.015);c.stroke();c.lineWidth=.055;c.strokeStyle=lg(-w,0,w,0,'#fff','#dbe4ff');c.beginPath();c.moveTo(-w-.035,-h);c.lineTo(0,-g-.025);c.lineTo(w+.03,-h);c.stroke()}),
// 구 위의 자리(꼭지에서 잰 각, 둘레 각) → 화면
at3=(t,f,g)=>[sin(f)*sin(g)*.95,(sin(f)*cos(g)*sin(t)-cos(f)*cos(t))*.95,sin(f)*cos(g)*cos(t)+cos(f)*sin(t)],
// 구르는 층
V={
0(){// 은방울: 허리띠 아래에만 가는 홈, 홈 끝마다 동그란 구멍
 const k=T('def89c213aac');S(-.36,(x,y,z)=>{const b=F-1.45,r=P-F,u=abs(r*sin(G)),v=abs(r*cos(G)),m=max(u,v),n=min(u,v),d=min(m<.78?n-.036:9,hypot(m-.78,n)-.12),a=ss(.02,-.02,d);$=M(M(k[0],k[1],ga(abs(b)-.12,.05)*.8),k[2],a);return z+.06*ss(.11,.05,abs(b))-.3*a+.04*ga(d-.05,.03)},{w:.8,d:.35},-.92)
},
1(){// 하늘빛 유리에 서리 눈꽃
 const k=T('8df07cbef');S(.5,(x,y,z)=>{$=M(M(k[1],k[0],z*.9+.1*n1(x*5,y*5)),k[2],ss(.62,.8,fb(x*5+9,y*5)+ss(.6,1,hypot(x,y))*.25)*.6);return z},{w:.35});c.shadowColor='#036';c.shadowBlur=.05*Z;A.hexFlake(c,0,.08,.64,0,1);for(let i=0;i<6;i++){const a=i*1.047+.52;A.hexFlake(c,sin(a)*.7,.08-cos(a)*.66,.14,.3,.8)}
},
2(){// 거울 조각 공
 const k=T('630b71fd6ffefbc9ee');S(.5,(x,y,z)=>{const h=.17,j=floor(F/h),m=max(3,round(6.283*sin((j+.5)*h)/h)),g=(G/6.283+.5)*m,i=floor(g),u=g-i,v=F/h-j,r=NT[i*31+j*57&4095],e=min(u,1-u,v,1-v);$=M(k[0],M(k[1],r>.9?k[3]:r<.05?k[4]:r<.1?k[5]:k[2],cl((r<.1?.9:r)+(u+v-1)*(r*9%1>.5?.45:-.45))),ss(.02,.09,e));if(r>.97&&e>.05)$=[255,255,255];return z-.03*ss(.12,0,e)},{w:.5});
 for(let j=2;j<18;j++){const m=max(3,round(6.283*sin((j+.5)*.17)/.17));for(let i=0;i<m;i++)NT[i*31+j*57&4095]>.97&&glint(...at3(.5,(j+.5)*.17,((i+.5)/m-.5)*6.283))}
},
3(){// 초록 유리에 금가루 소용돌이
 const k=T('0635d9dffeb3');S(.5,(x,y,z)=>{const s=abs(cy(G/6.283*7+F*.75)-.5)*2,g=ga(s-.6,.08)>.4;$=g?gl(x,y):M(M(k[0],k[1],ss(-.1,1,z)),k[2],ss(.62,.66,s)*.95);return z+.02*g},{w:.4})
},
4(){// 분홍 니트
 const k=T('f7affed48'),C='............,w.w.w.w.w.w.,............,......w.....,...w..w..w..,....w.w.w...,w....www....,.wwwww.wwwww,w....www....,....w.w.w...,...w..w..w..,......w.....,............,w.w.w.w.w.w.,.w.w.w.w.w.w,w.w.w.w.w.w.'.split(',');
 S(.5,(x,y,z)=>{const v=F/.112,j=floor(v),g=G/6.283*48+.5,i=floor(g),u=g-i-.5,w=v-j,d=(abs(u)-.13-.22*(1-w))/.25,s=sqrt(max(0,1-d*d));$=M(k[2],(C[j-2]||'')[(i+54)%12]==='w'?k[1]:k[0],.35+.65*s);return z+.04*s*(.7+.3*sin(w*P))+.006*n1(x*60,y*60)},{w:.35,a:1.5})
},
5(){// 파란 스팽글
 const k=T('0275bfcefdef');S(.5,(x,y,z)=>{const h=.135;$=k[0];for(let j=max(1,ceil((F-.125)/h));j<F/h+1;j++){const m=round(6.283*sin(j*h)/.2)||1,g=G/6.283*m+j%2*.5,i=round(g),u=(g-i)*6.283*sin(j*h)/m,v=F-j*h,d=hypot(u,v)/.122;if(d<1){const r=NT[j*71+(i+m)%m*13&4095];$=M(M(k[0],k[1],cl(.3+r*.5+v*4)),k[2],max(ga(d-.88,.08)*.8,r>.86?.7:0));if(r>.982)$=[255,255,255];if(d<.22)$=k[3];return z+.4*v+.02}}return z-.05},{w:.45});
 for(let j=2;j<20;j++){const m=round(6.283*sin(j*.135)/.2)||1;for(let i=0;i<m;i++)NT[j*71+i*13&4095]>.982&&glint(...at3(.5,j*.135,(i-j%2*.5)*6.283/m))}
},
6(){// 옛날 반사경 공
 const k=T('f62a21fd6fffc12ea2');S(.5,(x,y,z)=>{const r=hypot(x,y),p=cy(atan2(x,-y)/6.283*10),s=abs(p-.5)*2,g=ga(r-.66,.04);$=M(k[1],k[0],ss(0,.8,z));if(r<.66){const R=.18+.38*s**1.3;z-=.3*ss(.66,.1,r);$=M(M(k[4],k[0],.5+.5*sin(r*70)),M(p<.5?k[2]:k[5],k[3],ss(R,0,r)*.8),ss(.01,-.01,r-R));if(r<R)z+=.08*(1-r/R)}if(g>.5)$=gl(x,y);return z+.04*g},{w:.45})
},
7(){// 보라 벨벳에 진주 줄
 const k=T('74cb9fdce');S(.5,(x,y,z)=>{$=M(k[0],k[1],(1-z)**1.3*.9+n1(x*40,y*40)*.18);return z},{w:.15,r:1});
 const L=[];for(let r=0;r<4;r++)for(let i=0;i<8;i++){const f=.5+r*.46,g=(i+r%2/2)*P/4;L.push([...at3(.5,f,g),.055,1]);for(let s=1;s<8;s++)L.push([...at3(.5,f+.3*(1-(s/4-1)**2),g+s*P/32),.032])}
 for(const [x,y,z,R,b] of L)if(z>.18){const r=R*(.6+.4*z);dot(x+.01,y+.02,r*1.25,'#2038');dot(x,y,r,rg(x,y,r,'#fff',[.5,b?'#ffeec8':'#f6ecff'],b?'#b98a3c':'#a58ac8'))}
},
8(){// 유리 속 꼬마전구
 dot(0,0,.97,rg(0,0,.97,'#8a1268',[.55,'#4a063c'],[.88,'#a8187f'],'#ff7ade'));
 const W=[];for(let i=0;i<1240;i++){const a=i/48,f=.55+a*.076+.2*sin(a*.7+1),R=.76+.05*sin(a*1.7);W.push([sin(f)*sin(a)*R,(sin(f)*cos(a)*.42-cos(f)*.9)*R+.04,sin(f)*cos(a)])}
 // 두 가닥으로 꼰 전선: 뒤쪽을 먼저, 앞쪽을 나중에
 for(const b of [0,1]){for(const [w,v,l] of [[.054,0,'#062516'],[.021,1,b?'#2f8a50':'#17482f'],[.021,-1,b?'#1d6238':'#123a28']]){c.lineWidth=w;c.strokeStyle=l;c.beginPath();let o=0;for(let i=1;i<1239;i+=v?1:4){const [x,y,z]=W[i],X=W[i+1][0]-x,Y=W[i+1][1]-y,d=.013*v*sin(i*1.1)/hypot(X,Y);if(z>0!=b)o=0;else o++?c.lineTo(x-Y*d,y+X*d):c.moveTo(x-Y*d,y+X*d)}c.stroke()}
  for(let i=25;i<1240;i+=55){const [x,y,z]=W[i];if(z>0!=b)continue;const h=['#ffb81e','#1fd47c','#2fa4ff','#ff4a3c','#ffe08a'][i/5%5],r=.085+.025*z;
   c.globalCompositeOperation='lighter';dot(x,y,r*2.8,rg(x,y,r*2.8,h+'88',[.4,h+'33'],h+'00'));c.globalCompositeOperation='source-over';
   at(x,y,r,i*.48,()=>{c.fillStyle='#0c3a22';c.fillRect(-.36,-.25,.72,.6);c.beginPath();c.moveTo(-.34,.3);c.bezierCurveTo(-1.05,1,-.55,1.75,0,2.35);c.bezierCurveTo(.55,1.75,1.05,1,.34,.3);c.fillStyle=rg(-.15,.95,1.4,'#fff',[.16,'#fffc'],[.5,h],h);c.fill();dot(-.3,.9,.13,'#fff')})}}
 S(.5)
},
9(r){// 크림 도자기에 포인세티아
 const k=T('fecda8');S(.5,(x,y,z)=>{$=M(k[1],k[0],ss(-.2,.7,z)+.1*n1(x*4,y*4));return z},{w:.6,d:.8});
 for(const [n,d,s,w,l,b] of [[5,.5,.34,.3,'384be8162',.63],[6,.36,.36,.32,'c13f88902',.1],[5,.22,.24,.34,'e24faab02',0]]){const g0=c,o=A.mk(ceil(s*r),x=>{c=x;c.scale(r,r);lf(0,0,s,0,w,l,{l:0,z:.01,n:5,w:.3})});c=g0;for(let i=0;i<n;i++)at(0,.08,.9+q()*.2,i*P*2/n+b+(q()-.5)*.16,()=>{c.shadowColor='#0007';c.shadowBlur=.09*Z;c.shadowOffsetY=.03*Z;c.drawImage(o,-s,-d-s,2*s,2*s)})}
 for(let i=0;i<9;i++){const a=i*2.4,d=sqrt(i)*.032,x=sin(a)*d,y=.08-cos(a)*d;dot(x,y,.038,rg(x,y,.038,'#ffe96a',[.6,'#e0a818'],'#7a7a18'))}
},
10(){// 눈 내리는 밤하늘
 dot(0,0,.97,rg(0,0,.97,'#4a4ae0',[.5,'#2a28a8'],[.85,'#14106a'],'#5a3cff'));for(let i=0;i<110;i++){const a=q()*7,d=sqrt(q())*.9;dot(cos(a)*d,sin(a)*d,.006+q()*q()*.022,'#fffc')}
}},
// 하얗게 빛나는 조각 한 장
glint=(x,y,z)=>z>.35&&dot(x,y,.17,rg(x,y,.17,'#fff9',[.35,'#fff3'],'#fff0')),
hill=(y,a,b,f)=>{c.beginPath();c.moveTo(-1,1);for(let x=-1;x<1.05;x+=.05)c.lineTo(x,y+a*sin(x*2.6+b)+a*.3*sin(x*7+b));c.lineTo(1,1);c.fillStyle=f;c.fill()},
// 바로 서 있는 층
U={
10(){// 눈 마을
 c.save();dot(0,0,.95,'#0000');c.clip();dot(.05,.3,.85,rg(.05,.3,.85,'#ffa85a88',[.5,'#c86ad044'],'#c86ad000'));
 hill(.2,.05,1,lg(0,.1,0,.5,'#9fb0ff','#4a4cc0'));for(const [x,y,s] of [[-.8,.26,.3],[-.66,.24,.36],[.52,.26,.34],[.84,.24,.3],[.68,.22,.26]])fir(x,y,s,4);
 hill(.36,.04,3,lg(0,.3,0,.7,'#c3d0ff','#6a72e0'));
 hut(-.2,.42,.09,.12,.17,['#a86a5a','#74404a','#4a2a44']);hut(.5,.47,.11,.15,.2,['#b8806a','#7a4650','#4a2c4a']);
 fir(.16,.66,1.05,6,1);hut(-.6,.6,.14,.2,.26,['#c08468','#8a4c50','#54304c']);
 hill(.62,.045,.4,lg(0,.55,0,1,'#fff','#b9c6ff','#6f74e6'));
 // 눈사람
 at(-.08,.84,.1,0,()=>{for(const [y,r] of [[0,1],[-1.35,.72]])dot(0,y,r,rg(-.3*r,y-.4*r,1.6*r,'#fff','#d5deff','#7a88dc'));c.fillStyle='#d8433f';c.fillRect(-.66,-.98,1.32,.26);c.fillStyle='#2a2350';c.fillRect(-.78,-2,1.56,.14);c.fillRect(-.45,-2.6,.9,.62);dot(-.2,-1.5,.08,'#223');dot(.25,-1.5,.08,'#223');c.fillStyle='#ff9a3a';c.beginPath();c.lineTo(0,-1.4);c.lineTo(.5,-1.25);c.lineTo(0,-1.2);c.fill()});
 c.restore();S(.5)
}},
// 빛의 갈래: 0 천·도자기, 1 유리, 2 은방울, 3 반짝이
GL=[2,1,3,1,0,3,3,0,1,0,1],BP={};
return {ball:1,
draw(g,t,r){c=g;q=seeded(ID='b'+t);Z=r;K=COL[t];c.save();c.scale(r,r);V[t](r);c.restore()},
gloss(g,t,r){c=g;q=seeded(ID='g'+t);Z=r;K=COL[t];const m=GL[t],R=(...k)=>dot(0,0,.97,rg(...k));c.save();c.scale(r,r);U[t]&&U[t]();
 // 공 전체의 빛과 그늘
 R(-.32,-.4,1.5,m?'#fff6':'#fff5',[.3,'#fff0'],[.45,'#0000'],[.75,'#1003'],m===1?'#1007':'#1009');
 if(m===2){R(-.34,-.44,.5,'#fff',[.3,'#fffa'],'#fff0');R(0,1.9,2.2,[.6,'#2350'],[.85,'#2353'],[.87,'#fff5'],[.95,'#fff0'])}
 if(m===3)R(-.4,-.44,.34,'#fffa',[.35,'#fff4'],'#fff0');
 if(m===1){// 창문 비침: 마개는 어디로 굴러도 .68 밖에 있으니 그 안쪽에만 비춘다. 10단계는 마개가 늘 위라서 유리 가장자리에 붙인다
  const o=t>9;c.fillStyle=o?lg(-.75,-.4,-.4,-.3,'#fffd','#fff2'):lg(-.6,-.45,-.2,-.35,'#ffffffe0','#ffffff28');for(const [a,b] of o?[[-2.78,-2.42],[-2.38,-2.02]]:[[-2.8,-2.38],[-2.33,-1.95]])for(const [d,e] of o?[[.86,.77],[.75,.63]]:[[.65,.52],[.5,.36]]){c.beginPath();c.arc(0,0,d,a,b);c.arc(0,0,e,b,a,1);c.fill()}}
 if(m)R(-.13,-.16,1.14,[.86,K+'00'],[.95,K+'99'],[1,K+'00']);
 c.lineWidth=.02;c.strokeStyle=lg(-.68,-.68,.68,.68,'#fffc',[.35,'#fff0'],[.7,'#fff0'],'#fff8');c.beginPath();c.arc(0,0,.955,0,7);c.stroke();c.restore()},
// 흩날리는 눈송이·금별·작은 볼
bit(g,s,f){if(f.i&2)return;const i=f.i%3,k=i+f.c,o=BP[k]||(BP[k]=A.mk(40,x=>{c=x;Z=40;c.scale(40,40);if(!i)A.hexFlake(c,0,0,.9,0,1);else if(i<2){A.star5(c,.95);c.fillStyle=rg(-.3,-.3,1.3,'#fffbd0','#ffc93a','#c77f10');c.fill()}else{c.fillStyle='#ffd76a';c.fillRect(-.17,-.9,.34,.4);dot(0,.1,.75,rg(-.25,-.2,1.1,'#fff',[.3,f.c],'#2b1040'))}})),w=s*(1.5+f.i*7%5*.2);g.drawImage(o,-w/2,-w/2,w,w)}}};
