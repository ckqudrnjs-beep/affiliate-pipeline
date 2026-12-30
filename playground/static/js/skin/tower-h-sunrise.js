/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 하늘 탑 배경 '새해 해돋이'(2027-12-27): 층을 쌓는 만큼 동해의 첫 해가 떠오른다
(window.NRS=window.NRS||{})['tower-h-sunrise']=A=>{
const {putP,rs}=A,{sin,cos,min,max,abs,sqrt,ceil,floor,exp,log}=Math,now=()=>performance.now(),FA=n=>new Float32Array(n);
let G;
const cl=v=>v<0?0:v>1?1:v,mx=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},li=(t,a,b)=>a+(b-a)*t;
const lg=(...a)=>A.lg(G,...a),FL=(s,...a)=>{G.fillStyle=s;G.fillRect(...a)},CO=v=>{G.globalCompositeOperation=v},AL=v=>{A.cx.globalAlpha=v},DI=(g,...a)=>{g.imageSmoothingQuality='high';g.drawImage(...a)},D=(f,d,s,w=.4)=>{const p=new Path2D(d);if(f){G.fillStyle=f;G.fill(p)}if(s){G.strokeStyle=s;G.lineWidth=w;G.stroke(p)}};
const ra=(x,y,r,...c)=>{const l=G.createRadialGradient(x,y,0,x,y,r);c.forEach((v,i)=>l.addColorStop(i/(c.length-1),v));FL(l,x-r,y-r,r*2,r*2)};
const QT=(...a)=>G.quadraticCurveTo(...a),PB=(x,y)=>{G.beginPath();G.moveTo(x,y)},sk=(c,w,x,y,...q)=>{G.strokeStyle=c;G.lineWidth=w;PB(x,y);QT(...q);G.stroke()};
const nz=(c,s)=>{const R=rs(s),T=FA(10140);for(let i=0;i<10140;i++)T[i]=i<9973?R():T[i-9973];return(x,y=0)=>{const X=(x*.8+y*.6+1800)/c,Y=(y*.8-x*.6+1800)/c,i=floor(X),j=floor(Y),k=((i+j*157)%9973+9973)%9973,p=T[k],q=T[k+157];let u=X-i,v=Y-j;u*=u*(3-2*u);v*=v*(3-2*v);const a=p+(T[k+1]-p)*u;return a+(q+(T[k+158]-q)*u-a)*v}};
const n1=nz(1.3,1),n2=nz(4,2),n3=nz(11,3),n4=nz(34,4);
// 깨진 바위 면. fe 는 모서리까지의 거리
const HT=Float32Array.from({length:4096},rs(77));let fe=0;
const fac=(x,y,a,b)=>{x=x/a+300;y=y/b+300;const i=x|0,j=y|0;let d=-9,e=-9;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const h=(i+u)*131+(j+v)*57,X=x-i-u-HT[h&4095],Y=y-j-v-HT[h+911&4095],q=HT[h+401&4095]*.6+(HT[h+77&4095]-.5)*X*1.7+(HT[h+203&4095]-.5)*Y*1.7-(X*X+Y*Y)*.8;if(q>d){e=d;d=q}else if(q>e)e=q}fe=d-e;return d};
// M 은 짬짬이 굽는다: 바다, 빛기둥 하나, 모래, 나머지. yield 1 무거운 걸음
const M={},J=[];let run=0,WT=0,WN=0;
const work=ms=>{const t=now();while(J[0]&&now()-t<ms){const r=J[0][1].next();if(r.done)M[J.shift()[0]]=r.value;else if(r.value&&now()-t>ms/2)break}},tick=()=>{const i=A.phase==='idle';work(max(i?28:14,min(45,WT/(i?2:4))));J[0]?setTimeout(tick):run=0};
const mst=(id,f)=>{if(M[id]===undefined){M[id]=0;J.splice(A.camY>600?1:/^[achkt]/.test(id)?99:id[0]=='p'?1:3,0,[id,f()]);if(!run)run=setTimeout(tick)}return M[id]};
// 옮기기는 한 장에 6ms 쯤
const BK={};let bt=0;
const ok=k=>{const q=A.S0*A.dpr+'|'+A.W;return BK[k]===q||bt<6&&(bt+=2,BK[k]=q)},tm=f=>{const t=now(),r=f();bt+=now()-t;return r};
const im=(id,w,h,f)=>{const m=mst(id,f);if(!m)return;const p=ok(id)&&tm(()=>A.pic('sr'+id,w,h,g=>DI(g,m,0,0,w,h)))||m;p.u=w;if(w>90)p.m=m;return p};
const cv=(w,h,k)=>{const c=document.createElement('canvas');c.width=ceil(w*k);c.height=ceil(h*k);c.k=k;c.g=c.getContext('2d');return c};
const vec=(w,h,k,f)=>function*(){const c=cv(w,h,k);G=c.g;G.scale(k,k);G.lineCap=G.lineJoin='round';for(const v of f()||[]){fl(c);yield v}fl(c);return c},fl=c=>cv(1,1,1).g.drawImage(c,0,0,1,1);
// 화소 그림 f(x,y) → [r,g,b,a]
const pxl=(w,h,k,f)=>function*(){const c=cv(w,h,k),W=c.width,H=c.height,x=c.g,m=x.createImageData(W,H),d=m.data;for(let j=0;j<H;j++){for(let i=0;i<W;i++){const v=f((i+.5)/k-w/2,(j+.5)/k);if(v&&v[3]>0){const o=(j*W+i)*4;d[o]=v[0];d[o+1]=v[1];d[o+2]=v[2];d[o+3]=min(1,v[3])*255}}if(j%6<1)yield}x.putImageData(m,0,0);return c};
// 지형: Z 높이, C 색, Q 덮임, s 그늘 밝기. 빛은 왼쪽 낮은 해
let W,H,K,X0,Y0,Z,C,Q;
const each=(x0,y0,x1,y1,f)=>{for(let j=max(1,(y0+Y0)*K|0),J=min(H-1,(y1+Y0)*K);j<J;j++)for(let i=max(1,(x0+X0)*K|0),I=min(W-1,(x1+X0)*K);i<I;i++)f((i+.5)/K-X0,(j+.5)/K-Y0,j*W+i)};
const set=(o,z,r,g,b,q)=>{Z[o]=z;Q[o]=max(Q[o],q);o*=3;C[o]=r;C[o+1]=g;C[o+2]=b};
const rel=(w,h,ox,oy,k,f,s=.36)=>function*(){const c=cv(w,h,K=k),r=3;W=c.width;H=c.height;X0=ox;Y0=oy;const n=W*H;Z=FA(n);C=FA(n*3);Q=FA(n);yield*f();const B=FA(n),b=FA(n);
 for(let o=r+1,a=0;o<n-r;o++)B[o]=a+=(Z[o+r]-Z[o-r-1])/7;yield;for(let o=0;o<n;o++)b[o]=o<W*4?0:b[o-W]+((o<n-W*r?B[o+W*r]:0)-B[o-W*4])/7;yield;
 const x=c.g,m=x.createImageData(W,H),d=m.data;
 for(let y=1;y<H-1;y++){for(let o=y*W,e=o+W;o<e;o++)if(Q[o]>0){const i=o*4,j=o*3,gx=(Z[o+1]-Z[o-1])*K*.5,gy=(Z[o+W]-Z[o-W])*K*.5,t=max(0,(gx*.74+gy*.34+.56)/sqrt(gx*gx+gy*gy+1))-min(.4,max(0,b[o]-Z[o])*.16);
  d[i]=C[j]*(s+(1.3-s)*t);d[i+1]=C[j+1]*(s+(1.06-s)*t);d[i+2]=C[j+2]*(s+.14+(.78-s)*t)+12*(1-t);d[i+3]=min(1,Q[o])*255}if(y%14<1)yield}
 x.putImageData(m,0,0);return c};
const px=m=>m&&m.k?m.u*A.S0/m.width:A.S0/max(1,min(4,A.S0*A.dpr)),put=(m,X,Y,ax=.5,ay=.5,r=0,k=1,f=1)=>{if(!m)return;const c=A.cx,z=px(m)*k,w=m.width*z,h=m.height*z;if(X+w<0||X-w>A.W||Y+h<0||Y-h>A.H)return;c.save();if(m.m)c.globalAlpha*=fade(m.m);if(!r&&k===1&&f===1&&!m.k)putP(m,X-w*ax,Y-h*ay);else{c.translate(X,Y);c.rotate(r);c.scale(f,1);c.drawImage(m,-w*ax,-h*ay,w,h)}c.restore()};
// 창 너비(안 좁힌다). 새것이 될 때까지 앞 그림
let WD=0;const BG={},SC=()=>min(innerWidth/360,innerHeight/(innerWidth>innerHeight*1.2?400:560)),KK=max(1.6,min(2.7,SC()*devicePixelRatio)),wid=()=>{const q=max(A.W/A.S0,innerWidth/SC())+10;return WD=max(WD,[440,560,740,900,1200].find(v=>v>=q)||1600)};
const big=(id,f)=>{const w=wid(),n=mst(id+w,()=>f(w)()),o=BG[id];if(n&&n!==o){if(o)delete M[id+o.w],n.t=o.t;n.w=w;BG[id]=n}return BG[id]},fade=m=>m?cl((now()-(m.t||(m.t=now())))/300):0;
// 띠 m 을 높이 y 에. L 아래는 안 그린다
const band=(id,m,y,fill,L=A.H)=>{const {cx:c,W,S0:s,dpr:d}=A,rd=v=>Math.round(v*d)/d,hu=m.h||m.height/m.k;y=rd(y);if(y>L||y+hu*s<0)return;let q=m,e=s/m.k;if(m.f||ok('b'+id)){q=tm(()=>A.wide('sr'+id+m.w,hu,m.f||((g,wu)=>DI(g,m,(wu-m.w)/2,0,m.w,hu))));e=px()}
 const n=min(q.height,ceil((L-y)/e));c.drawImage(q,0,0,q.width,n,rd((W-q.width*e)/2),y,q.width*e,n*e);const b=y+q.height*e-1;if(fill&&b<L){c.fillStyle=fill;c.fillRect(0,b,W,L-b)}};
// 자리: 땅에서 h 위, 시차 p, 가운데에서 x. hw 화면 반너비, SX 해의 x
const YY=(p,h)=>A.H+A.camY*A.S*p-(85*(1-p)+h)*A.S0,XX=x=>A.W/2+x*A.S0,hw=()=>A.W/2/A.S0,SX=()=>-min(hw()*.75+5,232);
// 해가 오른 높이: 시작하면 조금씩, 층을 쌓으면 더
const up=()=>{const c=max(0,A.camY*A.S/A.S0+85);return(A.phase==='idle'?0:35-35*exp(-A.T/6))+c*.3+min(c,600)*.12};
const GL={h:215,f(g,w){const l=g.createLinearGradient(0,215,0,0);['e8573cff','fb6f42ff','ff9355ff','ffb878f0','ffd6a8c8','f2c8c690','c4b2dc48','a9aee000'].forEach((q,i)=>l.addColorStop([0,.05,.14,.28,.48,.68,.86,1][i],'#'+q));g.fillStyle=l;g.fillRect(0,0,w,215)}};
// 해: 붉은 새벽 해 0, 눈부신 아침 해 1, 둘레 빛
const disc=v=>im('u'+v,84,84,vec(84,84,4,()=>{G.translate(42,42);if(v)return ra(0,0,42,'#fffdf0','#fff6cc','#ffec98','#ffde6a','#ffce50','#ffc24ab0','#ffba4600');G.fillStyle=lg(0,-40,0,40,'#ffa24a','#fb6428','#f2401e','#e42e1a','#cc2218');G.beginPath();G.arc(0,0,40,0,7);G.fill();G.clip();ra(0,0,41,'#ffb04a55','#ff903a33','#ff5a1c00','#f2381c44','#dd2a1a88')}));
const glow=()=>im('w',310,310,vec(310,310,.8,()=>ra(155,155,155,'#ffeeb0f0','#ffecb0b8','#ffeec466','#fff2dc2a','#fff4e80c','#fff4e800')));
const wave=(x,d,o=0)=>{const e=max(0,d-50),p=d-e+4+e*.35,u=x*20/p,v=245*log(d-e+4)+700*log(1+e*.0065)+o;return n3(u,v)*.5+n2(u*1.1,v*1.1)*.34+n2(u*3,v*2.6)*.16};
const sea=w=>pxl(w,170,1.6,(x,d)=>{const a=wave(x,d),L=n4(x*9/(d+9),130*log(d+9)+300),t=.5+(sm(.38,.62,a*.84+L*.18)-.5)*cl((d+3)/26);return[...mx(mx([150,104,124],[30,60,102],sm(0,70,d)),mx([255,176,140],[176,150,176],sm(0,110,d)),t*(.62-.24*sm(20,140,d))),1]});
// 빛기둥 세 장
const pil=v=>im('p'+v,120,150,pxl(120,150,1.5,(x,d)=>{const s=5+d*.16;if(abs(x)>s*2.6)return 0;const g=exp(-(((x+(n3(d*2,v*50)-.5)*s*1.3)/s)**2)),a=wave(x+300,d,v*173),q=sm(.62-g*.3,.72-g*.2,a)*sm(0,.25,g)+max(0,1-d/7)*g*.7;return[...mx([255,104,52],mx([255,240,180],[255,186,128],sm(5,90,d)),cl(g*1.15-.1)),q*(1-d/150)]}));
// 구름 덩이와 뭉게구름 [x, 반너비, 높이]
const pf=()=>mst('e',function*(){const L=[];for(let v=0;v<5;v++)L.push(yield*pxl(110,110,1,(x,y)=>{y-=55;const X=x+v*170,h=n3(X*.62,y*.62)*.6+n2(X*.55,y*.55)*.28+n1(X*.35,y*.35)*.12,g=n3(X*.62+2.2,y*.62+2.8)*.6+n2(X*.55+1.5,y*.55+1.8)*.32,d=1-sqrt(x*x+y*y)/43+(h-.5)*.95;return d<0?0:[...mx([170,146,192],[255,238,214],sm(0,.85,.6-(x*.5+y*.75)/58+(g-h*.92)*1.5)),sm(0,.34,d)*.97]})());return L}),CU=[[[-104,52,26],[-40,66,50],[34,78,70],[100,64,34]],[[-96,60,46],[-34,78,66],[52,66,38],[122,40,22]]],cum=v=>vec(420,104,2,function*(){const R=rs(v+8);G.translate(210,0);
 for(let r=0;r<7;r++){const q=1-r/6;for(const [X,w,h] of CU[v-1])for(let i=0;i<w/4;i++){const u=(R()*2-1)*sqrt(1-q*q*.94),s=(5+R()*6)*(1.2-q*.5)*(w+40)/90;G.globalAlpha=.75+R()*.25;G.drawImage(M.e[R()*5|0],X+u*w-s*1.6,82-q*h+R()*6-s*1.4,s*3.2,s*2.6)}yield 1}G.globalAlpha=1;CO('source-atop');FL(lg(0,14,0,92,'#fff0','#ffb09a44','#f08a80a0'),-210,0,420,104);CO('destination-out');FL(lg(0,80,0,102,'#0000','#000a','#000'),-210,80,420,24)});
// -1·-2 누운 새벽 구름, 1·2 뭉게구름, 3 새털구름
const cloud=v=>v>0&&v<3?pf()&&im('a'+v,420,104,cum(v)):im('a'+v,420,96,pxl(420,96,1.2,(x,y)=>{y-=48;if(v>2){const u=y*.3-x*.95,w=y*.95+x*.3+u*u*.0012+(n4(u*.5,y*.5)-.5)*26;return[255,247,238,sm(.5,.95,n3(u*.12+90,w*1.15)*.7+n2(u*.07+40,w*.9)*.45)*sm(.3,.62,n4(u*.5,w*1.3+300))*sm(1,.6,(x/208)**2+(y/47)**2)*.9]}
 const e=(x/206)**2+(y/47)**2,f=(x,y)=>n4(x*.2-v*90,y*2.4+90)*.5+n3(x*.2-v*90,y*2.4)*.33+n2(x*.28,y*3.4)*.17;if(e>1)return 0;const d=f(x,y);return[...mx([150,92,128],[255,150,92],cl(.42+(d-f(x-5,y+4))*4.6)),sm(0,.2,d-.36-e*.22)*sm(1,.72,e)*.95]}));
// 바위: f(x,y) → [든 깊이, 두께]
const pl=(P,x)=>{let i=1;while(i<P.length-1&&P[i][0]<x)i++;const [a,b]=P[i-1],[c,d]=P[i];return b+(d-b)*cl((x-a)/(c-a))};
const crag=function*(X,Y,g,f){for(let j=Y;j<1;j+=6){each(-X,j,X,min(j+6,1),(x,y,o)=>{const q=n3(x*.9+50,y*.9),r=n2(x*1.7,y*.5+30),a=fac(x+q*7+r*2,y+q*9,15*g,40*g),c1=fe,L=(y+n4(x*1.5,y*.6)*26)/(17*g),h=L-floor(L),[d,z0]=f(x+(a-.4)*9*g+(r-.5)*2.4,y+(q-.5)*5+(a-.4)*6*g);if(!(d>0))return;
 const z=40+z0+a*17*g+fac(x+90+r*3,y+r*3,6*g,9*g)*4*g+r*2+n1(x,y)*.7+(h<.16?-h*14:h*2.6-2.6)*g*sm(.45,.7,n4(x+90,y*1.4));if(z<Z[o])return Q[o]=max(Q[o],min(1,d*2.2));
 const w=sm(-15,-3,y+q*9),k=(1-.5*sm(.06,.01,c1)*sm(.4,.6,n4(x*2,y*2)))*(.8+.36*n1(x*1.2,y*1.2))*(.86+.24*r)*(1-.56*w);set(o,z,(188+34*q)*k,(160+26*q)*k,(150+14*q)*k+10*w,min(1,d*2.2))});yield}};
// 꼭대기 줄 T 로 두른 바위
const top=T=>(x,y)=>{const t=y+pl(T,x);return[t,min(12,max(0,t))*.7+fac(x*1.1,y*.8+40,13,34)*13]};
// 물그림자, 물거품
const foot=(c,ox,oy,h,L=18)=>{const k=c.k,g=c.g,t=cv(c.width/k,L,k),q=t.g,R=rs(ox);for(let j=0;j<t.height;j++){const d=j/k;q.globalAlpha=.62*(1-d/L)**1.3;q.drawImage(c,0,max(0,(oy-2-d*1.7)*k|0),c.width,1,sin(d*1.9)*d*.35*k,j,c.width,1)}G=g;g.setTransform(k,0,0,k,0,0);g.drawImage(t,0,oy,c.width/k,L);
 G.translate(ox,oy);G.lineCap='round';for(let i=0;i<620;i++){const x=(R()*2-1)*h,n=n3(x*1.3,ox),y=(R()*R()*(R()<.5?-3:4))*(.4+n)+(n-.5)*3,l=.5+R()*2.4;G.globalAlpha=(.25+R()*.7)*sm(.2,.5,n+.12);sk(['#fff8f2','#ffe6da','#f2cfc9','#fff2e8'][i&3],.35+R()*.6,x-l,y,x,y-R()*.8,x+l,y+R()*.3)}G.globalAlpha=1};
// 촛대바위 [높이, 왼쪽, 오른쪽]
const CW=[[-128,2,2],[-121,-3,5],[-113,-5,4],[-106,-4,7],[-97,-8,8],[-85,-8,6],[-72,-10,9],[-58,-9,11],[-48,-13,11],[-42,-12,19],[-28,-16,20],[-12,-20,25],[4,-26,31]];
const candle=()=>im('c',124,166,function*(){const E=[1,2].map(k=>{const T=CW.map(q=>[q[0],q[k]]);return Float32Array.from({length:600},(_,i)=>pl(T,i/4-140))}),c=yield*rel(124,166,62,140,2.5,function*(){yield*crag(60,-138,.75,(x,y)=>{const i=max(0,min(599,(y+140)*4|0)),m=(E[0][i]+E[1][i])/2,h=E[1][i]-m;return[h-abs(x-m),16+sqrt(max(0,1-((x-m)/h)**2))*h*.9]});
 yield*crag(60,-74,.7,top([[-59,-9],[-52,10],[-47,8],[-43,24],[-38,20],[-33,50],[-29,62],[-25,44],[-20,30],[-14,16],[-4,9],[8,14],[16,12],[22,30],[27,26],[32,46],[36,50],[41,30],[46,20],[52,14],[59,-9]]))},.26)();foot(c,62,140,60);return c});
// 소나무: 줄기 [x,y,굵기 …], 솔잎 뭉치
const pine=(TR,L,R)=>{for(const T of TR)for(const [c,o,m] of [['#2a1b1f',0,1.15],['#61403a',-.1,.8],['#c98058',-.32,.24]])for(let i=0;i<T.length-3;i+=3)for(let t=0;t<1;t+=.1){const a=i?i-3:0,b=i+6<T.length?i+6:i+3,f=(k,t)=>{const p=T[a+k],q=T[i+k],r=T[i+3+k],s=T[b+k];return .5*(2*q+(r-p)*t+(2*p-5*q+4*r-s)*t*t+(3*q-p-3*r+s)*t*t*t)},w=f(2,t),x=f(0,t+.12)+o*w,y=f(1,t+.12)+o*w*.4;sk(c,w*m,f(0,t)+o*w,f(1,t)+o*w*.4,x,y,x,y)}
 for(const [X,Y,w,h] of L)for(let r=0,n=w*h*.8|0;r<n;r++){const v=1-r/n*1.6,u=(R()*2-1)*(v>0?sqrt(max(.1,1-v*v*.9)):1+v*1.2),x=X+u*w,y=Y-v*h+R()*2,k=cl(.32+v*.36-u*.24+R()*.24),q=k*k;G.strokeStyle=`rgb(${14-88*k+288*q|0},${34+32*k+112*q|0},${38+14*k+52*q|0})`;G.lineWidth=.42;G.beginPath();for(let i=0;i<8;i++){const a=i*.385-2.92+u*.9,l=(2.5+R()*1.7)*(v>.55||abs(u)>.62?1.4:1);G.moveTo(x,y);QT(x+cos(a)*l*.5,y+sin(a)*l*.6,x+cos(a)*l,y+sin(a)*l*.84)}G.stroke()}};
// 솔숲
const CT=[[-90,-9],[-84,12],[-78,10],[-72,24],[-66,46],[-56,54],[-50,76],[-34,84],[-8,88],[18,97],[42,92],[54,76],[62,48],[74,34],[80,14],[90,-9]];
const cliff=()=>im('k',210,220,function*(){const c=yield*rel(210,220,114,190,2.1,function*(){yield*crag(94,-110,1.1,(x,y)=>{const t=y+pl(CT,x);return[t,fac(x+n3(x,y)*6,y*.8+n3(y,x)*8,30,70)*26+min(16,max(0,t))*.8]});yield*crag(96,-50,.8,top([[-95,-9],[-88,10],[-80,8],[-73,30],[-66,24],[-58,14],[-44,20],[-36,34],[-28,18],[-12,10],[2,24],[10,20],[24,8],[38,16],[46,30],[54,22],[66,12],[74,26],[82,10],[93,-9]]))},.26)();foot(c,114,190,94);const R=rs(5);
 pine([[-43,-81,5.8,-53,-108,4.6,-61,-138,3.6,-70,-166,1.5],[-61,-132,2.6,-76,-141,2,-95,-142,.9],[-63,-142,2.2,-53,-150,1.6,-40,-151,.8]],[[-71,-169,15,11],[-85,-163,11,8],[-57,-165,13,9],[-69,-157,11,7],[-43,-157,12,8],[-33,-152,8,6],[-93,-147,12,9],[-79,-146,9,6]],R);yield;
 pine([[20,-98,5.2,25,-122,4.2,21,-155,1.6],[25,-128,2.4,38,-137,1.7,51,-136,.7],[24,-136,2,12,-142,1.4,0,-140,.7],[47,-89,3.2,55,-104,2.5,54,-120,1],[2,-91,2.2,1,-99,1.7,3,-110,.8]],[[20,-160,15,11],[7,-154,11,8],[34,-154,13,9],[21,-146,10,7],[52,-141,11,7],[41,-138,7,5],[-2,-144,10,7],[55,-124,10,7],[46,-118,8,6],[65,-117,10,6],[3,-113,7,6],[-4,-107,7,5],[9,-106,7,5]],R);
 for(let i=0;i<240;i++){const x=-52+R()*108,y=-pl(CT,x)+2+R()*3,l=(R()-.6)*3;sk(['#c99a62','#8a6a48','#e2b87c','#6d7048'][i&3],.45,x,y,x+l*.2,y-2.6,x+l,y-3-R()*2.4)}return c});
// 모래. SH 물가, FT 발자국
const SH=x=>-14+(n4(x*1.3,500)-.5)*8-5*sm(150,340,abs(x)),FT=[];for(let i=0;i<13;i++)FT.push([-168-i*13-(i&1)*4,24+i*5.2+(i&1)*2.4]);
const sand=w=>rel(w,126,w/2,30,min(KK,2.3),function*(){const S=[],R=rs(9);for(let i=0;i<W;i++)S.push(SH((i+.5)/K-X0));for(let Y=-30;Y<96;Y+=4){each(-w/2,Y,w/2,Y+4,(x,y,o)=>{const d=y-S[o%W];if(d<0)return;const r=n4(x*.9,y*2.4+80),t=sm(13,27,d+(r-.5)*16),e=R(),p=sin(118*log(y+46)+n3(x*.42,y*.5)*8+r*4)*sm(.6,.4,r),k=(.9+.16*e)*(e>.985?1.3:1)*(.92+.14*r),m=t<1?(1-t)*sm(.3,.75,n3(x*.1+90,y*1.5))*(.4+.6*sm(24,2,d)):0;let z=(r*3.4+p*(y+46)*.0036)*(.1+.9*t)+e*.05;
  if(x<-155)for(const [X,Y] of FT){const u=(x-X-(y-Y)*.3)/3,v=(y-Y)/2,f=u*u+v*v;if(f<3)z+=f<1?-2.6*(1-f):.32*(3-f)}
 set(o,20+z,li(m,li(t,132,240),262)*k,li(m,li(t,118,206),206)*k,li(m,li(t,132,176),176)*k,min(1,d*.13))});yield}},.42);
// 물결 거품
const FW=520,foam=v=>im('h'+v,FW,34,pxl(FW,34,2.3,(x,y)=>{const d=23+(n4(x*.9,v*70)-.5)*13+(n3(x*.9,v*50)-.5)*5+(n2(x,v*9)-.5)*1.6-y,t=cl(d*1.8+.5),l=sm(.075,.02,abs(n3(x*1.7+n2(x,y)*3,y*3.4+v*50)-.5))*sm(13,2,d)*.55,b=sm(3,.6,d)*(.7+.3*n1(x*1.4,y*1.4));return[...mx([92,52,66],[255,li(b,232,250),li(b,226,243)],t),li(t,.34*(1+d/2.4),max(b*.96,l,sm(20,0,d)*.22))*cl((FW/2-abs(x))/70)]}));
const gnd=(id,w,h,f)=>im(id,w,h,function*(){const c=yield*f(),g=c.g;g.globalCompositeOperation='destination-over';g.shadowColor='#3a2030b0';g.shadowBlur=14;g.shadowOffsetX=g.shadowOffsetY=6;g.drawImage(c,0,0);return c});
// 갯바위: 앞면, 따개비, 파래
const base=()=>gnd('t',300,86,rel(300,86,152,22,2.4,function*(){for(let Y=-22;Y<64;Y+=5){each(-150,Y,148,Y+5,(x,y,o)=>{const q=n3(x*.7,y*.8),ft=5+(n3(x*.5,40)-.5)*9,bk=y+15+(n3(x,9)-.5)*3,dn=36+(n4(x,70)-.5)*14-y,f=y-ft,a=fac(x+q*7,y*1.2,30,15),c1=fe,ed=(x<0?129:133)+(n3(x*.3+9,y*1.4)-.5)*20+(q-.5)*6-(y<4?(4-y)*.7:0)-abs(x),e=min(ed,bk,dn);if(e<0)return;
 const l=f/9.5+n4(x*1.2,y)*1.1,h=l-floor(l),b=fac(x+50,y*1.2,7,5),g=n1(x*1.3,y*1.3),w=sm(8,26,f+q*8),m=sm(.5,.62,n3(x*1.3,y*1.9+200))*w*.85,p=n1(x*1.9,y*1.9)>.84&&n3(x*1.2,y+60)>.56&&f>1&&w<.8?1:0,k=(1-.4*sm(.05,.01,c1))*(.84+.26*g)*(1-.42*w);
 set(o,(f<0?26+f*.5+b*1.4:26-f*.3+(f>3?3.4*sm(0,.3,h)-3*h:0)+a*7+b*3.4)+g*.5+p*1.6+m*g*1.6-max(0,5-ed)*.8,p?238:li(m,186*k,92),p?222:li(m,160*k,116),p?210:li(m,156*k,58),min(1,e*1.6))});yield}},.32));
// 털: f(t) → [x,y,방향]
const hair=(R,n,f,a,b,L=1)=>{for(let i=0;i<n;i++){const [x,y,q]=f(R()),l=(1+R()*1.2)*L;sk(R()<.5?a:b,.3,x,y,x+cos(q)*l*.6-.2,y+sin(q)*l*.4,x+cos(q)*l,y+sin(q)*l)}};
const rim=(d,w=1,c='#ffc58c')=>{G.save();const p=new Path2D(d);G.clip(p);G.strokeStyle=lg(-9,0,2,0,c,c,c+'00');G.lineWidth=w*2;G.stroke(p);G.restore()};
// 식구: 해를 가리키는 아빠, 엄마, 얼레 든 아이
const who=(x,s,a,b,f)=>{G.save();G.translate(x,0);G.scale(s,s);G.save();G.transform(1,0,1.6,.23,3,1.6);ra(0,0,15,'#3a2540aa','#3a254077','#3a254000');G.restore();for(const q of [-3.6,3.7]){D(a,`M${q-2.7} -14 L${q-2.3} -2.4 L${q+2.3} -2.4 L${q+2.7} -14Z`);D(b,`M${q-2.8} -3.4 Q${q-3.4} -.6 ${q-2.8} 0 L${q+2.8} 0 Q${q+3.4} -1.6 ${q+2.6} -3.4Z`)}f();G.restore()};
const CB='M-7.2 -33 C-9.6 -31.6 -10.6 -27 -10.8 -21 C-11.2 -15 -11 -11 -10.4 -8.4 C-6 -7 6 -7 10.4 -8.4 C11 -11 11.2 -15 10.8 -21 C10.6 -27 9.6 -31.6 7.2 -33 C4 -34.8 -4 -34.8 -7.2 -33Z';
const coat=(a,b,e)=>{D(lg(-11,0,11,0,a,b,e),CB);G.save();G.clip(new Path2D(CB));for(let y=-29.5;y<-9;y+=3.4){sk(e,.7,-12,y,0,y+2.6,12,y-.4);sk('#ffffff30',.55,-12,y+.8,0,y+3.4,12,y+.4)}G.restore();rim(CB,.85,a=='#ffe07a'?'#fff0b8':void 0)};
const cap=(a,b,e,g)=>{const d='M-5.4 -37.8 C-6.2 -44.6 -3.4 -47.4 0 -47.4 C3.4 -47.4 6 -44.6 5.4 -37.8Z';D(lg(-5,0,5,0,a,b,e),d);for(let i=-4;i<5;i+=1.3)sk(e,.35,i,-38.2,i*1.05,-42,i*.5,-46.6);D(g,'M-5.7 -40.8 C-3 -39.6 3 -39.6 5.7 -40.8 L5.7 -37.6 C3 -36.4 -3 -36.4 -5.7 -37.6Z');rim(d)};
const fam=()=>im('f',78,62,vec(78,62,5,()=>{const R=rs(21);G.translate(40,55);
 who(-15,1,'#262b41','#43342f',()=>{sk('#2c3f6e',5.6,-7,-30,-13,-31.6,-15.4,-36.6);sk('#e8a47a',.8,-7.4,-31.6,-13.4,-33.2,-16.4,-37.4);D('#f0b28c','M-17 -36.6 C-18.6 -37.4 -19.2 -39 -18.6 -40 L-21.4 -43 L-20.4 -43.8 L-17 -41.2 C-15.4 -40.8 -14 -39 -14.2 -37.8Z','#8a4a3a',.3);D('#e8b090','M-4.9 -39.6 a1.2 1.5 0 1 0 .01 0Z M4.7 -39.6 a1.2 1.5 0 1 0 .01 0Z');coat('#4a6096','#2f4272','#1d2a50');D(lg(6,0,13,0,'#33477a','#1b264a'),'M7 -32.4 C10.8 -31 12.8 -26 13 -20.4 C13 -17 12 -15 10.4 -15.2 C8.8 -15.6 8.8 -19 8.2 -22Z','#18213f',.35);cap('#6b7489','#474e63','#2f3448','#5d667c');D('#b98f74','M-6 -34.4 C-5 -37 5 -37 6 -34.4 C3 -32.6 -3 -32.6 -6 -34.4Z');hair(R,260,t=>{const a=t*3.3-.1,q=.5+R()*.6;return[-cos(a)*6.4*q,-34-sin(a)*2.6*q,a+2.7+R()]},'#e6c6a6','#a87f66')});
 who(6,.92,'#372a34','#271e26',()=>{D(lg(-13,0,13,0,'#ffe9d6','#cdb1b0','#a98f9b'),'M-7 -32 C-11 -30.6 -13.2 -26 -13.4 -22 C-13.4 -19 -11 -18 -8.6 -19.6 L8.6 -19.6 C11 -18 13.2 -19 13.2 -22 C13 -26 11 -30.6 7 -32Z');coat('#fff0df','#e4cdc8','#9d8597');
  D(lg(-7,0,7,0,'#d8564a','#b02f3a','#7a1f30'),'M-6.6 -35.4 C-4 -37 4 -37 6.6 -35.4 C7.4 -33 6.6 -31.4 5 -31 C2 -30 -3 -30 -5.4 -31 C-7 -31.6 -7.4 -33.4 -6.6 -35.4Z M2.4 -31.6 L6.2 -31.8 L7 -20.6 L3 -20Z');const h='M-5.6 -38 C-6.4 -44.4 -3.4 -47 0 -47 C3.4 -47 6.4 -44.4 5.6 -38 C6 -35 5.2 -32 4 -30.4 C1.6 -29 -2.4 -29 -4.4 -30.6 C-5.6 -32.4 -6 -35 -5.6 -38Z';D(lg(-6,0,6,0,'#8a5540','#4a2c2a','#2e1b20'),h);for(let i=-4;i<5;i+=1.1)sk(i<0?'#b0745470':'#1c101670',.4,i*.4,-46.6,i*1.3,-40,i*.95,-30.4);rim(h);D(0,'M-5.6 -41 C-5.4 -48.4 5.4 -48.4 5.6 -41','#f6efe8',.9);D('#fffaf2','M-6.2 -42.6 a1.9 2.3 0 1 0 .01 0Z');D('#d8c6cc','M6.2 -42.6 a1.9 2.3 0 1 0 .01 0Z')});
 who(25,.62,'#305084','#c23c3a',()=>{sk('#e09a1e',6,6,-30,11,-31,13,-36.4);sk('#f6bc3c',6,-7,-29,-9,-35,-1,-38);G.save();G.scale(1.06,.94);coat('#ffe07a','#f5b52e','#b9701a');G.restore();G.save();G.scale(1.3,1.08);G.translate(0,3);cap('#ff7a5c','#d93a38','#8f2030','#fbeee4');G.restore();hair(R,90,t=>[0,-49.6,t*6.3],'#fffaf0','#d9bfc4',1.9);D('#c98a4c','M9.4 -40 L18.6 -43.4 L20.4 -38.2 L11.2 -34.8Z','#6d3f22',.7);D(0,'M10 -38.2 L19.2 -41.6 M10.6 -36.6 L19.8 -40','#fff1d8',1);D(0,'M14 -33.6 L16.6 -45.4','#7a4826',1.5)})}));
// 흰둥이와 꼬리
const dog=()=>im('o',36,38,vec(36,38,6,()=>{const R=rs(4),h='M-12.6 -18.9 C-11 -19.6 -9.7 -20 -8.9 -21.2 C-8.2 -23.2 -6.8 -24.6 -4.9 -25.1 L-4.2 -30.2 C-2.4 -29 -.6 -26.6 .3 -24.2 C2.4 -22.6 3.4 -19.6 3.2 -16.4 C3 -13.8 1.6 -12 -.8 -11.6 C-3.4 -11.4 -5.4 -12.8 -6.8 -14.6 C-8.6 -15.4 -10.6 -15.6 -12.2 -16 C-13.3 -16.4 -13.6 -18.3 -12.6 -18.9Z';G.translate(17,33);G.save();G.scale(1,.2);ra(5,3,14,'#3a2540aa','#3a254077','#3a254000');G.restore();D('#cdb7ba','M-7.6 -22.6 C-7.8 -25.4 -7.4 -28 -6.8 -29.6 C-5.2 -28.4 -4 -26.6 -3.4 -24.4Z');
 D(lg(-7,0,11,0,'#fffaf0','#efdcd2','#b7a0b0'),'M-5.8 -.2 C-6.4 -4 -7.2 -8 -6.2 -12 C-5 -16 -2 -18.4 1.6 -17.6 C5.6 -16 8.6 -11.4 10 -6.4 C11 -3.4 10.6 -.8 9.2 0Z');sk('#b39aa6',.45,3.6,-1.4,2.4,-9,8,-9);D('#d8c4c4','M-4 -10 C-3.8 -6 -3.4 -2 -4.4 -.4 L-.4 -.2 C0 -3 .6 -6 .8 -9Z');D(lg(-7.6,0,-2,0,'#fffdf6','#e2cfca'),'M-6.4 -10 C-6.8 -5 -6.6 -2 -7.8 -.5 C-7.6 .3 -4 .3 -3.4 -.1 C-3.2 -3 -2.2 -6 -1.6 -10Z');D('#f6e8de','M2 0 C1.8 -1.8 4 -2.6 6.6 -2.2 C8.2 -1.8 9 -.8 8.8 0Z','#b39aa6',.3);hair(R,150,t=>[1.4+t*8.6-R(),-17.4+t*13-sin(t*3.1)*3+R(),.5+t*.7+R()*.4],'#fff7ee','#cdb8c0');
 D(lg(-13,0,4,0,'#fffdf6','#f6e6da','#cbb5bb'),h);D('#e6a598','M-3.9 -28.4 C-2.8 -27.4 -1.6 -25.8 -1 -24.2 L-3.8 -24.8Z');hair(R,90,t=>[-6.4+t*9,-14.4+sin(t*3.1)*3-R()*2,1.2+R()*.7],'#fff','#d6c0c0');hair(R,80,t=>[3.2-t*2.6-R(),-14.6-t*8,.9+R()*.5],'#fff7ee','#c9b2ba');
 D('#241a1e','M-8 -20.7 C-7.4 -21.6 -6.2 -21.4 -5.9 -20.4 C-6.4 -19.7 -7.4 -19.8 -8 -20.7Z');D('#fff','M-7.2 -20.7 a.26 .26 0 1 0 .01 0Z');D('#201619','M-12.9 -19.1 C-14 -19 -14.1 -17.6 -13 -17.2 C-12.1 -17.2 -11.8 -18.8 -12.9 -19.1Z');sk('#8a6a6a',.35,-12.6,-16.7,-10.6,-15.9,-8.4,-17);sk('#d23c38',1.3,-6.4,-12.6,-2.4,-9.6,2.6,-13);D('#ffd24a','M-4.4 -10.8 a1 1 0 1 0 .01 0Z','#a8741a',.3);rim(h,.6,'#ffe2b4')})),tail=()=>im('l',18,18,vec(18,18,6,()=>{const R=rs(8);G.translate(4,14);D(0,'M0 0 C4 -.4 7.4 -3.4 6.6 -7.4 C5.8 -10.4 2.2 -10.2 2 -7.6','#ead9d6',3.4);hair(R,130,t=>[1+sin(t*2.4)*7.4,-t*10+R()*.8,R()*1.6-.6],'#fffaf2','#d6c2c6')}));
// 돌탑 [x,y,반너비,반높이,색]
const cairn=()=>gnd('n',40,46,rel(40,46,17,41,4,function*(){const T=[[201,182,172],[165,154,166],[226,207,192],[141,135,146]];for(const [X,Y,w,h,c] of [[0,-3,12,5,1],[-1,-10.6,9.6,4,2],[1.2,-16.8,7.6,3.4,0],[-.4,-22,6,2.8,3],[.8,-26.6,4.4,2.4,1],[0,-30.4,3,2,2],[13,-2,5,3.4,0],[-13,-1.4,4,2.6,3]])each(X-w-1,Y-h-1,X+w+1,Y+h+1,(x,y,o)=>{const u=(x-X)/w+(n2(x*.8+X,y)-.5)*.3,v=(y-Y-u*(c-1.5)*.5)/h+(n2(y,x+Y*9)-.5)*.3,q=1-abs(u)**2.6-abs(v)**2.3,z=9+sqrt(max(0,q))*h*1.1+n1(x*1.6,y*1.6)*.5,k=.84+.3*n1(x*2,y*2);if(q>0&&z>Z[o])set(o,z,T[c][0]*k,T[c][1]*k,T[c][2]*k,min(1,q*5))})},.34));
// 갈매기 8장
const gull=i=>im('g'+i,56,25,vec(56,25,4,()=>{const a=i*.785,p=cos(a),q=max(0,sin(a));G.translate(28,10.5);
 for(const d of [1,-1]){const X=x=>x*d*(d>0?.92:1),b=-4.4*p-3,y=2.6-9.4*p-q*2,x=26-q*6-max(0,-p)*3,g=G.createLinearGradient(0,0,X(x),y);(d>0?['f4eef0','8c90a8','6d7290']:['f4eef0','b9b4c2','97949f']).concat('23222f','191824').forEach((c,i)=>g.addColorStop([0,.3,.72,.8,1][i],'#'+c));G.fillStyle=g;PB(X(1),-1.6);QT(X(5.6),b-1.4,X(11),b);QT(X(18),b-(b-y)*.2-1.4,X(x),y);QT(X(19),b+(y-b)*.42+2.4,X(12),b+4.6);QT(X(6),b*.4+4,X(1),2.4);G.fill();G.strokeStyle=d>0?'#e8e0ea88':'#ffe2bdaa';G.lineWidth=.45;PB(X(2),-1.7);QT(X(5.6),b-1.4,X(11),b);QT(X(16),b-(b-y)*.12-1.2,X(x*.74),y+(b-y)*.24);G.stroke()}
 D('#d9d0da','M2 1.6 C5 2 8.4 3.4 9.6 5 C7.6 5.8 3.4 5 .6 3.6Z');D('#2a2836','M7.6 3.2 L9.8 5 L7.8 5.2Z');D(lg(-6,-2,5,4,'#fffaf2','#f3e9ea','#a99fb4'),'M-7.4 -1.6 C-6.6 -3.6 -4 -3.8 -2.4 -2.6 C1 -2.4 4 -.4 5 2.4 C3.6 4.6 -.6 4.8 -3 2.8 C-4.6 1.6 -7 1 -7.4 -1.6Z');D('#f4b52e','M-7 -2 L-10.6 -.6 L-7 -.3Z');D('#c8322c','M-9.4 -1.1 L-10.6 -.6 L-9.4 -.5Z');D('#1a1720','M-5.4 -2.2 a.55 .55 0 1 0 .01 0Z')}));
// 집어등 고깃배. 물 선은 y 0
const boat=()=>im('v',84,74,function*(){const c=yield*vec(84,74,4.5,()=>{const R=rs(3),h='M-37 -13.4 C-32 -9.4 -24 -7 -10 -6.6 L27 -7.2 L34 -10.4';G.translate(42,54);D(0,'M-17 -6 L-17 -38 M23 -7 L23 -33 M-17 -37 L23 -32 M-17 -37 L-34 -11 L-34 -28 M23 -32 L33 -8 L33 -29 M-17 -24 L-27 -20','#4a3a48',.7);
 D(lg(0,-13,0,3,'#fff6ee','#e9d6d4','#b99aa6'),h+' L32.6 3 L-27 3 C-31.6 -1 -35 -7 -37 -13.4Z');D(lg(0,-7,0,3,'#3d74b8','#234a86','#18305e'),'M-35.4 -9.4 C-30 -5.6 -22 -3.4 -10 -3.2 L33.4 -4 L32.6 3 L-27 3 C-31 -.6 -33.6 -4.4 -35.4 -9.4Z');D('#c23a34','M-30.6 -.4 L32.9 -.4 L32.6 3 L-27 3Z');D(0,h,'#fffdf8',.9);for(const x of [-14,-3,8,19])D('#5b7cae',`M${x} -4.6 a1.4 1.4 0 1 0 .01 0Z`,'#26222c',1.2);
 D(lg(2,0,22,0,'#fff8f0','#ecdcdc','#a78f9f'),'M3 -7 L4.4 -22 L20 -22 L22 -7Z');D('#2b6f8a','M2.4 -21.6 L21.8 -21.6 L20.4 -24.6 L4.4 -24.6Z','#1d4d62',.3);D(lg(5,-20,18,-14,'#ffcf94','#5b7fa0','#29425e'),'M5.6 -19.6 L10.6 -19.6 L10.6 -14.6 L5.2 -14.6Z M11.8 -19.6 L18.6 -19.6 L19 -14.6 L11.8 -14.6Z','#4c4a5c',.35);D('#8a7484','M7 -12.8 L11 -12.8 L11 -7 L6.6 -7Z');D('#b5472f','M17.6 -24.6 L17.8 -29 L20 -29 L20 -24.6Z');
 D('#f08a2c','M-26 -8.4 C-26.4 -12 -25.6 -14.4 -23.8 -14.6 C-21.8 -14.6 -21.2 -12 -21.6 -8Z','#9c4a1a',.3);D(0,'M-22.6 -13 L-18.6 -16.6','#f08a2c',1.5);D('#e2a982','M-23.8 -17.8 a1.7 1.7 0 1 0 .01 0Z');D('#3a5f94','M-25.8 -16.2 C-25.6 -18.8 -22 -18.8 -21.8 -16.6 L-20.8 -16.2Z');D('#5d8a63','M-12 -7 C-11 -10.6 -4 -10.8 -2 -7Z');hair(R,40,t=>[-11+t*8,-7.4-R()*2,R()*6],'#a8c79a','#3f6a48');
 D('#d8382f','M-34 -29 q5.6 1.2 11 3.6 q-6 .4 -11 3Z');D('#f3b62c','M33 -30 q5 1.2 8.4 3.4 q-4 .4 -8.4 2.8Z');for(let i=0;i<10;i++){const x=-14+i*4.1,y=-36.6+i*.5+sin(i/2.87)*2.4;sk('#4a3a48',.5,x,y-1.8,x,y,x,y);ra(x,y+.6,5.4,'#fff3c4cc','#ffd88a44','#ffc96a00');D('#fffef4',`M${x} ${y-.9} a1.25 1.6 0 1 0 .01 0Z`)}})();foot(c,42,55,36,14);return c});
// 가오리연. v 색
const KC=['#fff3da #d8382f #2f6fb8 #f3b62c','#ffd24a #2f6fb8 #d8382f #fff3da','#f7e9ff #8a4fb0 #f3b62c #3c9a68'].map(s=>s.split(' '));
const kite=v=>im('i'+v,48,46,vec(48,46,4,()=>{G.translate(24,20);const [a,b,c,d]=KC[v],K='M0 -17 Q9 -8.4 18 .6 Q9 9 0 17.6 Q-9 9 -18 .6 Q-9 -8.4 0 -17Z';for(const s of [-1,1])for(let i=0;i<3;i++)D([b,d,c][i],`M${s*(17.6+i*1.4)} ${.6+i*4} q${s*1.6} 2 ${s*.4} 4.4 l${-s*2.4} -.4 q${s*1.4} -2 ${s*.2} -4Z`);D(a,K);G.save();G.clip(new Path2D(K));
 D(d,'M-20 -9 L-20 -7 Q0 -1.4 20 -7 L20 -9Z');D(b,'M-20 -9 Q0 -3.4 20 -9 L20 -20 L-20 -20Z');D(c,'M-20 -4 L-10.6 1 L-20 7Z M20 -4 L10.6 1 L20 7Z M0 7.6 L6 13 L0 19 L-6 13Z'+(v?'':'M0 -11.4 a3 3 0 1 0 .01 0Z'));FL(lg(-18,-8,18,8,'#fff2b466','#fff0','#3a1a4a55'),-20,-20,40,40);G.restore();D(0,'M0 -17 L0 17.6 M-18 .6 Q0 -13 18 .6','#7a4a2c99',.8);D(0,K,'#6a3a2a',.55)}));
// 연을 띄운다. hx,hy 실을 쥔 손
const fly=(v,X,Y,k,hx,hy)=>{const {cx:c,S0:s,T,H}=A,z=k*s,m=kite(v);if(!m||Y<-90*z||Y>H+40*z)return;const L=(w,g,...q)=>{c.strokeStyle=g;c.lineWidth=w;c.beginPath();c.moveTo(q[0],q[1]);c.quadraticCurveTo(q[2],q[3],q[4],q[5]);c.stroke()};X+=sin(T*.6+v*2)*7*s;Y+=sin(T*.9+v)*4*s;const r=sin(T*.8+v*2)*.14-.12;let x=X+cos(r+1.57)*17*z,y=Y+sin(r+1.57)*17*z;c.lineCap='round';L(.5*s,'#fff4dca0',X,Y,X*.4+hx*.6,hy*.62+Y*.38,hx,hy);for(let i=0;i<14;i++){const b=1.57-r*.5+sin(T*3.1-i*.55+v)*(.16+i*.035),p=x+cos(b)*4.6*z,q=y+sin(b)*4.6*z;L((2.7-i*.09)*z,KC[v][i>>1&3],x,y,x,y,p,q);x=p;y=q}c.lineCap='butt';put(m,X,Y,.5,20/46,r,k)};
// 오리온, 시리우스, 황소자리와 좀생이별 [x,y,크기,붉은 별]
const SK=[[-4.8,-7.4,2.6,1],[2.7,-6.4,2],[1,.3,1.8],[0,1.2,1.8],[-1.2,1.9,1.8],[-3,9.7,1.9],[5.4,8.2,2.6],[.1,-9.9,1.3],[-17.3,14.7,3.2],[14,-14.5,2.3,1]];for(let i=0;i<7;i++)SK.push([22+cos(i*2.4)*i*.22,-17+sin(i*2.4)*i*.2,1]);
const star=()=>im('y',300,220,vec(300,220,2,()=>{G.translate(140,112);G.scale(5.6,5.6);D(0,'M'+[7,0,4,5,6,2,1,7].map(i=>SK[i][0]+' '+SK[i][1]).join('L')+'M1 .3L-1.2 1.9','#cfe0ff55',.12);ra(.2,5.2,1.6,'#ffc8e088','#ffb0d800');for(const [x,y,r,o] of SK){ra(x,y,r*.75,o?'#ffd9b8':'#fff',o?'#ffb98255':'#b8d0ff55',o?'#ffb98200':'#b8d0ff00');D('#fff',`M${x} ${y-r*.12} a${r*.12} ${r*.12} 0 1 0 .01 0Z`)}}));
// 갈매기 [x 몫, 높이, 크기, 때, 시차], 구름 [갈래, x, 높이, 시차]
const GP=[[-.86,196,.62,0,.34],[-.5,232,.42,2,.34],[.5,214,.8,4,.4],[.86,268,.5,1,.36],[-.15,480,.9,3,.5],[.3,520,.7,5,.5],[.5,600,.55,6,.5]],CP=[[-1,-190,166,.3],[-2,150,186,.3],[1,-130,560,.5],[2,214,690,.5],[3,-40,850,.5]];
let LT,SZ;
return{hue:190,air:[[0,'#2b56a4','#f4bfa8'],[8,'#3b79c8','#ffd9b8'],[18,'#2c70cc','#cfe4f4'],[30,'#2560ba','#9cc6ec'],[44,'#17398a','#5d8fd2'],[62,'#0a1747','#2c4a90'],[90,'#050824','#1a2860']],pln:['#eef8ff','#86b6ea','#2a4a8e','#ffd9a8'],scn:{gd:['#0000','#0000'],star:1,
sky(alt){const {cx:c,S0:s,T}=A,q=cl((alt-32)/9),n=hw()>250;big('s',sea);pil(0);big('b',sand);base();cliff();candle();bt=SZ===s?0:99;SZ=s;if(T!==LT){LT=T;const n=now();WT=n-WN;WN=n;work(6)}if(q){AL(q);put(star(),XX(n?-205:0),((n?125:185)+alt*.5)*s,140/300,112/220);AL(1)}},
land(){const {cx:c,W,H,S0:s,T}=A,e=hw(),hz=YY(.3,100),X=XX(SX()),r=up(),Y=hz-r*s,q=sm(50,180,r),k=1-.3*q,m=BG.s,a=fade(m),f=cl((31-A.camY/34)/7);
 band('g',GL,hz-215*s);
 if(f){const u=disc(0),z=hz-5*s,b=Y+40*s*k;c.save();c.beginPath();c.rect(0,0,W,hz+1);c.clip();AL(f);put(glow(),X,Y);AL(f*(1-q**3));put(u,X,Y,.5,.5,0,k);
  // 오메가 해
  if(u&&b<hz&&b>z-13*s){c.save();c.beginPath();c.rect(0,z,W,5*s);c.clip();put(u,X,2*z-Y,.5,.5,3.1416,1.0001,-1);c.restore()}
  AL(min(1,q*2));if(q)put(disc(1),X,Y,.5,.5,0,k*1.1*f);c.restore()}
 for(const [v,x,h,p] of CP){const y=YY(p,h);if(bt<99&&y>-60*s&&y<H+60*s)put(cloud(v),XX(x+sin(T*.03+h)*24),y)}
 if(hz<H){if(a<1){c.fillStyle=A.lg(c,0,hz,0,hz+170*s,'#8b7494','#4d5f86','#24446f');c.fillRect(0,hz,W,H)}if(a){AL(a);band('s',m,hz,a<1?0:'#24446f',BG.b?min(H,H+A.camY*A.S-4*s):H)}
 for(let v=0;v<(M.t?3:1)&&bt<99;v++){AL(M.p1?(.35+.65*max(0,sin(T*1.5+v*2.094)))*(1-q*.4):1);put(pil(v),X,hz,.5,0)}AL(1);
 put(boat(),XX(e+45-(T*2.2+e+45+(e>250?152:126))%(e*2+90)),YY(.31,82)+sin(T*1.3)*1.1*s,.5,55/74,sin(T*1.1+1)*.022,.72);
 put(cliff(),XX(min(e+50,290)),YY(.38,58),114/210,190/220);put(candle(),XX(min(e-28,190)),YY(.42,40),.5,140/166)}
 GP.forEach(([x,h,k,p,q],i)=>{const t=T*(.24+i*.03)+p,Y=YY(q,h)+sin(t*1.7)*9*s,f=T*1.5+p,w=sin(f*.62);if(Y>-30*s&&Y<H+30*s)put(gull(w>.1?(f*8|0)%8:w>-.2?0:1),XX(x*e+sin(t)*34),Y,.5,.42,sin(t+1.2)*.16,k,cos(t)>0?-1:1)})},
front(){const {W,H,S0:s,cx:c,T}=A,gy=H+A.camY*A.S,m=BG.b,a=fade(m),e=hw(),x=max(XX(-156),40*s),u=H/s-85;
 if(gy<H+100*s){if(a<1){c.fillStyle='#b48e88';c.fillRect(0,gy-10*s,W,H)}if(a){AL(a);band('b',m,gy-30*s,a<1?0:'#a27a78')}
 for(let v=0;v<2&&bt<99;v++){const h=foam(v),p=T*.42+v*3.3,q=sin(p),L=(FW-70)*s;AL(v?.5+.5*q:.8+.2*q);for(let X=((v*190+sin(p*.5)*6)*s%L+L)%L-L*2+W/2;X<W;X+=L)put(h,X,gy-(31-q*(q>0?8:3))*s,0,0)}AL(1);
 put(base(),W/2,gy,152/300,22/86)}
 fly(1,XX(e*.8),YY(.5,u>500?512:430),.74,XX(e+40),gy);fly(2,XX(-e*.7),YY(.5,min(452,u*.76)),.86,XX(-40),gy-30*s);fly(0,XX(min(e*.5,150)),YY(.5,u>400?u*.5:u*.77),1.1,x+23*s,gy-2*s);
 if(gy<H+90*s){put(fam(),x,gy+26*s,.5,55/62);const X=XX(min(e-28,176)),Y=gy+30*s;put(cairn(),XX(min(e+14,212)),gy+16*s,17/40,41/46);put(tail(),X+9*s,Y-3*s,4/18,14/18,sin(T*9)*.16*(sin(T*.7)>-.2));put(dog(),X,Y,17/36,33/38)}
 if(!J[0]){for(let v=1;v<4;v++)cloud(v);disc(1);star()}}}}}
