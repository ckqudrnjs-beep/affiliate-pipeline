/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 하늘 탑 배경 '단풍 산'(2027-11-01): 화강암 봉우리와 단풍 숲, 구름바다, 억새, 기러기
(window.NRS=window.NRS||{})['tower-h-maple']=A=>{
const {putP,rs}=A,{sin,cos,min,max,abs,sqrt,ceil,exp,round}=Math,now=()=>performance.now(),SA='source-atop',SO='source-over',DO='destination-out';
let G;
const P=s=>s.split(' ').map(q=>q.match(/../g).map(h=>parseInt(h,16))),cl=v=>v<0?0:v>1?1:v,mx=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},li=(t,a,b)=>a+(b-a)*t;
const lg=(...a)=>A.lg(G,...a),FL=(s,...a)=>{G.fillStyle=s;G.fillRect(...a)},FA=n=>new Float32Array(n),D=(f,d,s,w=.4)=>{const p=new Path2D(d);if(f){G.fillStyle=f;G.fill(p)}if(s){G.strokeStyle=s;G.lineWidth=w;G.stroke(p)}};
const ra=(x,y,r,...c)=>{const l=G.createRadialGradient(x,y,0,x,y,r);c.forEach((v,i)=>l.addColorStop(i/(c.length-1),v));FL(l,x-r,y-r,r*2,r*2)};
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=ceil(w);c.height=ceil(h);c.g=c.getContext('2d');c.g.imageSmoothingQuality='high';return c};
const QT=(...a)=>G.quadraticCurveTo(...a),PB=(x,y)=>{G.beginPath();G.moveTo(x,y)},CO=v=>{G.globalCompositeOperation=v},RG=(a,k=1)=>`rgb(${a.map(v=>v*k|0)})`;
const nz=(c,s)=>{const R=rs(s),T=FA(10140);for(let i=0;i<10140;i++)T[i]=i<9973?R():T[i-9973];return(x,y=0)=>{const X=(x*.8+y*.6+1800)/c,Y=(y*.8-x*.6+1800)/c,i=X|0,j=Y|0,k=(i+j*157)%9973,p=T[k],q=T[k+157];let u=X-i,v=Y-j;u*=u*(3-2*u);v*=v*(3-2*v);const a=p+(T[k+1]-p)*u;return a+(q+(T[k+158]-q)*u-a)*v}};
const iw=innerWidth,ih=innerHeight,KK=max(1.6,min(2.7,min(iw/360,ih/(iw>ih*1.2?400:560))*devicePixelRatio));
const n1=nz(1.3,1),n2=nz(4,2),n3=nz(11,3),n4=nz(34,4);
const HT=Float32Array.from({length:4096},rs(77));let fd,fy;
const fac=(x,y)=>{x=x/17+300;y=y/12+300;const i=x|0,j=y|0;let d=9;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const h=(i+u)*131+(j+v)*57,X=x-i-u-HT[h&4095],Y=y-j-v-HT[h+911&4095],q=X*X+Y*Y;if(q<d){d=q;fy=Y+X*.5}}fd=sqrt(d)};
// M 은 짬짬이 굽는다. yield 1 무거운 걸음
const M={},J=[];let run=0,FT=0,FN=0;
const work=ms=>{const t=now();while(J[0]&&now()-t<ms){const r=J[0][1].next();if(r.done)M[J.shift()[0]]=r.value;else if(r.value&&now()-t>ms/2)break}},tick=()=>{const i=A.phase==='idle';work(max(i?28:14,min(45,FT/(i?2:4))));J[0]?setTimeout(tick):run=0};
const hi=()=>A.camY>600,mst=(id,f)=>{if(M[id]===undefined){M[id]=0;J.splice(hi()?1:99,0,[id,f()]);if(!run)run=setTimeout(tick)}return M[id]};
// 옮기기 한 장에 6ms
const BK={};let bt=0;
const ok=k=>{const q=A.S0*A.dpr+'|'+A.W;return BK[k]===q||bt<6&&(bt+=2,BK[k]=q)},tm=f=>{const t=now(),r=f();bt+=now()-t;return r};
const im=(id,w,h,f,z='')=>{const m=mst(id,f);if(!m)return;const p=ok(id+z)&&tm(()=>A.pic('mp'+id+z,w,h,g=>{g.imageSmoothingQuality='high';g.drawImage(m,0,0,w,h)}))||m;p.u=w;if(w>90)p.m=m;return p};
const vec=(w,h,k,f)=>function*(){const c=cv(w*k,h*k);G=c.g;G.scale(k,k);G.lineCap=G.lineJoin='round';const r=f();if(r)for(const v of r){if(v)fl(c);yield v}c.k=k;fl(c);return c};
// 붓질 확정
const fl=c=>cv(1,1).g.drawImage(c,0,0,1,1);
const px=m=>m&&m.k?m.u*A.S0/m.width:A.S0/max(1,min(4,A.S0*A.dpr)),put=(m,X,Y,ax=.5,ay=.5,r=0,k=1,f=1)=>{if(!m)return;const c=A.cx,z=px(m)*k,w=m.width*z,h=m.height*z;if(X+w<0||X-w>A.W||Y+h<0||Y-h>A.H)return;c.save();if(m.m)c.globalAlpha*=fade(m.m);if(!r&&k===1&&f===1&&!m.k)putP(m,X-w*ax,Y-h*ay);else{c.translate(X,Y);c.rotate(r);c.scale(f,1);c.drawImage(m,-w*ax,-h*ay,w,h)}c.restore()};
// 바람에 눕히기
const bend=(m,X,Y,n)=>{if(!m)return;const {cx:c,dpr:d}=A,e=px(m),h=m.height,x=round((X-m.width*e*.42)*d),y=round((Y-h*e)*d)/d,k=abs(n)|0;for(let i=k,a=0;i>=0;i--){const b=i?h*(1-((i-.5)/k)**.6)|0:h;if(b>a){c.drawImage(m,0,a,m.width,b-a,(x+(n<0?-i:i))/d,y+a*e,m.width*e,(b-a)*e);a=b}}};
// 능선
const rg=(L,s,b,a=1)=>{const T=FA(2100);for(let i=0;i<2100;i++){const x=i/2-525;let m=b**4;for(const [p,h,w] of L)m+=(h*exp(-(abs((x-p)/w)**1.6)*.8))**4;T[i]=m**.25+((n4(x*.9,s*50)-.5)*30+(n3(x*.8,s*50+9)-.5)*13+(n2(x,s*30)-.5)*4)*a}return x=>{x=max(0,min(2098,x*2+1050));const i=x|0;return T[i]+(T[i+1]-T[i])*(x-i)}};
const gnd=(w,f,y)=>{PB(-w/2,y);for(let x=-w/2;x<w/2+4;x+=4)G.lineTo(x,f(x));G.lineTo(w/2,y);G.fill()},yp=(par,y)=>A.H+A.camY*A.S*par-y*A.S0;
// 창 너비
let WD=0;const BG={};
const wid=()=>{const w=innerWidth,h=innerHeight,q=max(A.W/A.S0,360,w/h*(w>h*1.2?400:560))+10;return WD=max(WD,[440,560,740,900,1200].find(v=>v>=q)||1600)};
const big=(id,f)=>{const w=wid(),n=mst(id+w,()=>f(w)()),o=BG[id];if(n&&n!==o){if(o)delete M[id+o.w],n.t=o.t;n.w=w;BG[id]=n}return BG[id]},fade=m=>m?cl((now()-(m.t||(m.t=now())))/300):0;
const F1=rg([[-470,150,80],[-338,150,86],[-235,106,50],[-128,136,56],[-10,160,80],[150,142,70],[285,150,86],[440,158,80]],1,96),F2=rg([[-440,122,80],[-330,84,60],[-216,120,70],[-110,70,60],[20,80,90],[150,104,64],[262,76,50],[366,124,76],[470,90,60]],2,50),F3=rg([[-320,102,56],[-190,112,46],[0,84,80],[150,104,40],[262,114,52],[390,104,60]],3,74,.5);
// LM 아래는 안 그린다
let LM=0;
const band=(id,m,par,up,off,fill)=>{const {cx:c,W,H,S0:s,dpr:d}=A,rd=v=>round(v*d)/d,hu=m.h||m.height/m.k,y=rd(yp(par,off+up)),L=min(H,LM);if(y>L)return;let q=m,e=s/m.k;if(m.f||ok('b'+id)){q=tm(()=>A.wide('mp'+id+m.w,hu,m.f||((g,wu)=>{g.imageSmoothingQuality='medium';g.drawImage(m,(wu-m.w)/2,0,m.w,hu)})));e=px()}
 const n=min(q.height,ceil((L-y)/e));c.drawImage(q,0,0,q.width,n,rd((W-q.width*e)/2),y,q.width*e,n*e);const b=y+q.height*e-1;if(b<L){c.fillStyle=fill;c.fillRect(0,b,W,L-b)}};
// 굽기 전의 옅은 산 그늘
const shade=(par,up,off,fill,f,a)=>{const {cx:c,W,H,S0:s}=A,w=W/2/s;c.save();c.translate(W/2,yp(par,off));c.scale(s,s);A.hill(c,w,f,A.lg(c,0,-up,0,14,a,fill));c.fillRect(-w,13,w*2,H);c.restore()};
const strip=(id,par,up,off,fill,f,c,fn)=>{const m=big(id,fn),a=fade(m);if(a<1&&c)shade(par,up,off,fill,f,c);if(a){A.cx.globalAlpha=a;band(id,m,par,up,off,a<1?'#0000':fill);A.cx.globalAlpha=1}};
// Z 높이, C 색, Q 덮임. 빛은 왼쪽 아침 해
let W,H,K,X0,Y0,Z,C,Q;
const each=(x0,y0,x1,y1,f)=>{for(let j=max(1,(y0+Y0)*K|0),J=min(H-1,(y1+Y0)*K);j<J;j++)for(let i=max(1,(x0+X0)*K|0),I=min(W-1,(x1+X0)*K);i<I;i++)f((i+.5)/K-X0,(j+.5)/K-Y0,j*W+i)};
const set=(o,z,r,g,b)=>{Z[o]=z;o*=3;C[o]=r;C[o+1]=g;C[o+2]=b};
const rel=(w,h,ox,oy,k,f,s=.36)=>function*(){K=k;W=ceil(w*k);H=ceil(h*k);X0=ox;Y0=oy;const n=W*H,r=3;Z=FA(n);C=FA(n*3);Q=FA(n);yield*f();const B=FA(n),b=FA(n);
 for(let o=r+1,a=0;o<n-r;o++)B[o]=a+=(Z[o+r]-Z[o-r-1])/7;yield;for(let o=0;o<n;o++)b[o]=o<W*4?0:b[o-W]+((o<n-W*r?B[o+W*r]:0)-B[o-W*4])/7;yield;
 const c=cv(W,H),x=c.g,m=x.createImageData(W,H),d=m.data;
 for(let y=1;y<H-1;y++){for(let o=y*W,e=o+W;o<e;o++)if(Q[o]>0){const i=o*4,j=o*3,gx=(Z[o+1]-Z[o-1])*K*.5,gy=(Z[o+W]-Z[o-W])*K*.5,t=max(0,(gx*.66+gy*.44+.6)/sqrt(gx*gx+gy*gy+1))-min(.4,max(0,b[o]-Z[o])*.16);let r=C[j]*(s+(1.2-s)*t),g=C[j+1]*(s+(1.1-s)*t),u=C[j+2]*(s+.14+(.86-s)*t)+10*(1-t);d[i]=r;d[i+1]=g;d[i+2]=u;d[i+3]=min(1,Q[o])*255}if(y%14<1)yield}
 x.putImageData(m,0,0);c.k=k;return c};
// 화강암 결. gz 높이, gk 밝기
let gz,gk;
const tn=(x,y)=>{x+=y*.35+400;y+=400;const i=x|0,j=y|0,u=x-i,v=y-j,k=i+j*61,a=HT[k&4095],c=HT[k+62&4095],b=u>v?HT[k+1&4095]:HT[k+61&4095];return u>v?a+(b-a)*u+(c-b)*v:a+(b-a)*v+(c-b)*u};
const gran=(x,y,s)=>{x/=s;y/=s;const X=x+(n4(x,y)-.5)*11+(n2(x*.6,y*.6)-.5)*1.4,a=abs(tn(X/10+31,(y+X*.4)/42)-.5)*2,c=sm(.2,0,a),q=n4(x*1.7+90,y*.9),t=n2(x*1.7,y*.08);
 gz=(a*8+tn(X/13,y/36)*10+tn(X/5+7,y/15)*3.6+tn(x/2.2,y/5)*.8+n1(x,y*.8)*.12)*s;gk=(1-.36*c)*(.95+.08*n1(x*1.3,y))*(1-.17*sm(.55,.8,t)*sm(.3,.7,q))};
// 봉우리 [x, 꼭대기, 반너비, 앞뒤]
const RB=86,RK=[[[-412,176,20,1],[-386,196,17,2],[-354,214,21,3],[-326,190,15,1],[-303,198,14,2],[-279,166,17,4]],[[-148,166,14,2],[-127,200,16,3],[-106,180,14,1],[-90,148,10,2]],[[238,152,15,1],[258,184,17,2],[287,224,23,3],[312,196,15,1],[336,204,19,2],[360,164,16,4]],[[432,172,17,2],[458,198,20,3]]];
const top=(L,x)=>{let m=RB-4;for(const [c,t,w] of L){const u=abs(x-c)/w/1.25;if(u<1)m=max(m,RB+(t-RB)*(1-u**3.2)**.5)}return m-tn(x/8,m/50)*13*sm(RB,RB+30,m)-tn(x/2.7,3)*4};
const crag=(L,d)=>function*(){
 for(const [cx,t,w,f] of L){const h=t-RB;for(let Y=-t;Y<-RB;Y+=9){each(cx-w*1.6,Y,cx+w*1.6,Y+9,(x,y,o)=>{const v=(-y-RB)/h,q=w*(max(0,1-v**4)**.5*(1.4-.25*v)+.06),u=(x-cx)/q,z=1-u*u;if(z<=0||9-y<F1(x+d))return;gran(x,y,1);const e=sqrt(z)*q*.8+f*3+gz;if(e>Z[o]){const m=n4(x*2,y*1.4+50);set(o,e,(238+16*m)*gk,(218+14*m)*gk,(204+8*m)*gk);Q[o]=1}});yield}}};
// 나무: 0~4 단풍, 5 소나무
const tr=(v,x,q,y)=>G.drawImage(M['t'+v],x-32*q,y-66*q,64*q,72*q);
const TP=[P('b3231c d23a22 e85c2c 8f1a1c'),P('d9661f ee8a2a f6a940 b84e1c'),P('e0a02c f2c044 f8d566 c08424'),P('8f1c26 b52a2c cf4434 6c141f'),P('9a9a3c c0a83e d98e34 6f7c36'),P('2f5a3a 3f7044 54864c 234634')];
const tree=v=>mst('t'+v,rel(64,72,32,66,2.6,function*(){const R=rs(v*7+5),pn=v>4,L=[];
 for(let y=0;y<44;y++){const w=(pn?1.5:1.9)-y*.024,x=sin(y*.09+v)*2.2;each(x-w,-y-1,x+w,-y+1,(X,Y,o)=>{const u=(X-x)/w,t=1-u*u;if(t>0&&t>Z[o]*.2){set(o,1+t*w,pn?150:104,pn?92:74,pn?66:60);Q[o]=1}})}
 for(let i=0;i<(pn?8:11);i++){const t=(i+.5)/(pn?8:11),a=i*2.4+v;L.push(pn?[cos(a)*2.4,-17-t*38,14.5-t*11,5.4-t*1.6]:[cos(a)*(15-t*5)*(.6+R()*.5),-22-t*29+sin(a)*3,9.6-t*2+R()*2])}
 L.sort((a,b)=>a[1]-b[1]);let i=0;for(const [x,y,r,h=r] of L){i++;for(let n=r*h*1.3|0;n-->0;){const a=R()*6.3,q=sqrt(R())*.98,u=cos(a)*q,w=sin(a)*q,z=sqrt(1-q*q),l=cl(.46-u*.42-w*.44+z*.1)+(R()-.5)*.16,c=TP[v][R()*4|0],k=.36+.94*l,X=x+u*r,Y=y+w*h,s=.9+R()*1.1,e=6+i*1.2+z*r*.7;each(X-s,Y-s,X+s,Y+s,(x,y,o)=>{const t=1-((x-X)**2+(y-Y)**2)/s/s+(n1(x*2.6,y*2.6)-.5)*.9;if(t<=0)return;const g=e+t*s*.9;if(g>Z[o])set(o,g,c[0]*k,c[1]*k,c[2]*k);Q[o]=max(Q[o],min(1,t*4))})}yield}}));
// 먼 나무: 네 밝기
const mini=()=>mst('q',function*(){const L=[];for(let l=0;l<4;l++){for(let v=0;v<6;v++){const c=cv(48,54);G=c.g;v<5?G.drawImage(M['t'+v],0,0,48,54):(()=>{for(let i=0;i<7;i++){const y=6+i*6.4,r=4+i*2.3;for(let j=0;j<9;j++){const u=(j/8-.5)*2;G.fillStyle=RG([44,74,52],1.25-u*.35-.3*(i%2)+l*.05);G.beginPath();G.ellipse(24+u*r+(i%3-1),y+abs(u)*4,4.2,3.2,u*.7,0,7);G.fill()}}})();CO(SA);FL(['#33204ab0','#4c2f4a70','#6a3a3a18','#ffdc9a30'][l],0,0,48,54);L.push(c)}yield}return L});
const sp=(l,v,x,y,q,a=1)=>G.drawImage(M.q[l*6+v],x-32*q*a,y-66*q,64*q*a,72*q);
// 숲: 뒤에서 앞으로
const woods=function*(w,f,y0,y1,q,s){const R=rs(s);G.fillStyle='#5a3038';gnd(w,x=>q*22-f(x),y1);let n=0;
 for(let y=-y0;y<y1+20*q;y+=q*17){for(let x=-w/2-20*q;x<w/2+20*q;x+=q*(27+R()*20)){const Y=y+R()*q*14,d=Y+f(x);if(d<q*20)continue;
  const g=(f(x+11)-f(x-11))/22,e=g/(.55+abs(g)),u=x+d*e*.8,l=.5+e*.3+(n3(u*.62,d*.2+s*40)-.5)*1.5+(n2(u*.6,d*.22)-.5)*.5-min(.2,d*.0016),v=n4(x*1.1+s*70,Y*1.8)*.62+n3(x*.8,Y*.9+s*30)*.4+(R()-.5)*.24,pn=n3(x*.7+300,Y*.6+s*9)+(d<q*60?.16:0)+R()*.2>.86;
  sp(max(0,min(3,l*4+(R()-.5)*.8|0)),pn?5:[0,3,1,1,2,4,1][max(0,min(6,v*7|0))],x,Y,q*(.8+R()*.5),.85+R()*.4)}yield ++n%6?0:1}};
// 안개
const haze=(w,y0,y1,a,b)=>{CO(SA);FL(lg(-w/2,0,w/2,0,'#ffdcb8'+a,'#f6d4c4'+a,'#d8c4de'+a),-w/2,-y0,w,y0+y1+30);FL(lg(0,-y0,0,y1,'#ffe6d400','#fbe0d4'+b,'#f3dcdaf4'),-w/2,-y0,w,y0+y1+30);CO(SO)};
const FAR=w=>vec(w,188,KK,function*(){G.translate(w/2,228);const g=G,R=rs(9);
 for(const [n,l] of RK.entries()){const d=[62,15,-46,0][n],L=l.filter(q=>abs(q[0]+d)<w*.75-150);if(!L[0])continue;const x0=L[0][0]-26,x1=L[L.length-1][0]+26;const c=yield*rel(x1-x0,144,-x0,228,KK,crag(L,d),.44)();pen(c,-x0,228);CO('destination-in');PB(x0,-RB);for(let x=x0;x<x1;x+=.4)G.lineTo(x,-top(L,x));G.lineTo(x1,-RB);G.fill();G=g;G.translate(d,0);G.drawImage(c,x0,-228,c.width/KK,c.height/KK);
  for(let i=0;i<L.length*4;i++){const x=x0+R()*(x1-x0),v=R()<.45?.9:R()*.75;for(let j=0;j<4;j++){const X=x+R()*7;sp(1+R()*2|0,5,X,3-RB-(top(L,X)-RB)*v+j*.8,.05+R()*.045)}}G.translate(-d,0);yield}
 yield*woods(w,F1,170,-66,.145,3);haze(w,230,-60,'4a','90')}),far=()=>strip('f',.3,228,34,'#f0d8d6',F1,'#e0bfba',FAR);
const mid=()=>strip('m',.36,140,34,'#ecd2cc',F2,'#d0a294',w=>vec(w,118,KK,function*(){G.translate(w/2,140);yield*woods(w,F2,140,-22,.2,5);haze(w,142,-20,'2c','48')}));
const near=()=>strip('n',.43,166,-40,'#b48a5c',0,0,w=>vec(w,180,KK,function*(){const R=rs(4);G.translate(w/2,166);G.fillStyle=lg(0,-90,0,14,'#6f3420','#9a5a34');gnd(w,x=>-F3(x),14);
  for(let r=0;r<11;r++){const k=.6+r*.075;for(let x=-w/2-20;x<w/2+20;x+=k*(15+R()*17)){const v=n3(x*.7,r*30)*7.4-.7+R()*1.6|0;tr(R()<.13?5:+'010301201'[v+1],x,k*(.8+R()*.4),-F3(x)+4+r*8.6+R()*5)}yield 1}
  CO(SA);FL(lg(0,-100,0,14,'#ffdcc400','#f6d6ca44','#f6d6ca77'),-w/2,-110,w,130)}));
// 구름 덩이
const pf=()=>mst('e',function*(){const L=[];for(let v=0;v<5;v++)L.push(yield*pxl(120,120,(x,y)=>{const r=sqrt(x*x+y*y)/47,X=x+v*170,h=n3(X*.62,y*.62)*.6+n2(X*.55,y*.55)*.28+n1(X*.35,y*.35)*.12,g=n3(X*.62+2.2,y*.62+2.8)*.6+n2(X*.55+1.5,y*.55+1.8)*.32,d=1-r+(h-.5)*.95;if(d<=0)return[0,0,0,0];const l=cl(.6-(x*.5+y*.75)/62+(g-h*.92)*1.5);return[...mx([214,196,222],[255,250,242],sm(0,.85,l)),sm(0,.34,d)*.97]})());return L});
// 구름바다
const SW=560,bank=v=>vec(SW,96,2.2,function*(){const R=rs(v*31+7);G.translate(SW/2,0);
 for(let r=0;r<6;r++){for(let x=-SW/2+24;x<SW/2-24;x+=9+R()*13){const e=min(1,(SW/2-abs(x))/120),t=n4(x*.9,v*90+9),s=(10+R()*R()*16)*(.6+r*.1)*(.45+.55*e);if(R()>.36+t+e*.3)continue;G.globalAlpha=.75+R()*.25;G.drawImage(M.e[R()*5|0],x-s*1.6,32+(t-.5)*44+r*9+R()*8+(1-e)*24-s*1.2,s*3.2,s*2.4)}yield}
 G.globalAlpha=1;CO(DO);FL(lg(0,46,0,96,'#0000','#000a','#000'),-SW/2,46,SW,60);for(const k of [-1,1]){FL(lg(k*SW/2,0,k*(SW/2-120),0,'#000','#0007','#0000'),k>0?SW/2-120:-SW/2,0,120,96)}CO(SO)}),sea=(v,q)=>(BG.n||hi())&&im('s'+v,SW*q,96*q,bank(v),q);
// 구름 띠. 폰은 높이
const drift=(q,par,y,sp,al,k)=>{const {cx:c,W,H,S0:s,T}=A,Y=yp(par,34+y)-(par>.5&&max(0,H-560*s)*.33),L=(SW-120)*q*s;if(Y>H||Y+96*q*s<0||bt>98||!pf())return;c.globalAlpha=al;const o=((T*sp+k)*s%(L*3)+L*3)%(L*3);for(let i=-3;i<9;i++){const X=o+W/2+(i-1.6)*L;if(X<W&&X+SW*q*s>0)put(sea((i+3)%3,q),X,Y,0,0)}c.globalAlpha=1};
// 풀밭
const F4=x=>{const u=abs(x);return 4+30*sm(108,330,u)+(n4(x,900)-.5)*9*sm(90,150,u)};
const grass=w=>vec(w,206,KK,function*(){const R=rs(12);G.translate(w/2,102);for(const [x,y,q,v,f] of RD)if(q<1&&abs(x)<w/2+40){G.save();G.translate(x,-y+12);G.scale(q*f,q);G.drawImage(M['r'+v],-40,-103,96,104);G.restore()}yield;G.fillStyle=lg(0,-40,0,104,'#b98a4c','#8d6a38','#54492b');gnd(w,x=>3-F4(x)-n1(x,5)*6,104);yield;tuft(rs(3),-w/2,w/2,1.1,x=>1-F4(x),13);yield;
 for(let r=-2;r<27;r++){const q=r/27;for(let x=-w/2-6;x<w/2+6;x+=2.1+R()*2.6){const y=-F4(x)*(1-q*.4)+6+r*3.9+R()*3,h=(9+R()*9)*(.8+q*.5),l=(R()-.25)*h*.75,c=n3(x*.8,y*1.4)+R()*.4-.2,k=(.5+.5*R()+.16*(1-q))*(.78+.5*cl(.5-x/420)),a=c<.4?[132,142,70]:c<.55?[190,160,84]:c<.72?[206,150,78]:[168,96,52];G.strokeStyle=RG(a,k);G.lineWidth=.5+R()*.55;PB(x,y);QT(x+l*.15,y-h*.7,x+l,y-h);G.stroke()}yield}
 CO(SA);FL(lg(0,-52,0,104,'#ffdb8a00','#ffd98a4a','#ffcf7a14','#5a2c2033','#4a281c66','#3a201caa'),-w/2,-52,w,156);FL(lg(-190,0,190,0,'#ffcf9058','#ffc89000','#3a2a5a2c'),-w/2,-90,w,200);CO(SO);
 for(let i=0;i<34;i++){const x=(R()-.5)*w,y=24+R()*56;lfd(x,y,3.4+R()*1.6,R()*6,R()*4|0,.55+R()*.4)}yield;
 for(let n=0;n<13;n++){const X=n*68-408+R()*44,Y=abs(X)<148?56+R()*24:26+R()*40,v=R()*2|0;for(let i=0;i<8;i++)daisy(X+(R()-.5)*34,Y+i*2.3-9,2.8+R()*1.6,v,R)}});
// 구절초
const daisy=(x,y,r,v,R)=>{G.strokeStyle='#5d6a35';G.lineWidth=.7;PB(x+R()*2-1,y+r*3);QT(x+1,y+r,x,y);G.stroke();G.save();G.translate(x,y);G.scale(1,.78);G.rotate(R());for(let i=0;i<13;i++){const a=i*.483;G.fillStyle=(v?['#b9a2e8','#d3c3f6']:['#ffe9e4','#fff'])[i&1];G.beginPath();G.ellipse(cos(a)*r*.6,sin(a)*r*.6,r*.46,r*.17,a,0,7);G.fill()}for(const [c,q] of [['#d98e1e',.3],['#ffd24a',.24]]){G.fillStyle=c;G.beginPath();G.arc(q-.3,q-.3,r*q,0,7);G.fill()}G.restore()};
const tuft=(R,x0,x1,st,f,h)=>{for(let x=x0;x<x1;x+=st*(.6+R()*.8)){const a=[[176,148,78],[126,134,64],[190,132,64],[150,92,48]][R()*4|0],k=.62+R()*.5,l=(R()-.3)*h*.8,q=h*(.6+R()*.6);G.strokeStyle=RG(a,k);G.lineWidth=.5+R()*.5;const y=f(x)+R()*4;PB(x,y);QT(x+l*.15,y-q*.7,x+l,y-q);G.stroke()}};
// 바위 빛깔: m 이끼, e 얼룩, k 밝기
const stone=(o,z,m,e,k)=>set(o,z,li(m,(214+22*e)*k,126),li(m,(200+20*e)*k,132),li(m,(190+14*e)*k,66));
const pen=(c,x,y)=>{G=c.g;G.scale(c.k,c.k);G.translate(x,y);G.lineCap='round'};
// 양떼구름, 새털구름
const pxl=(w,h,f,g)=>function*(){const c=cv(w,h),x=c.g,m=x.createImageData(w,h),d=m.data;for(let j=0;j<h;j++){for(let i=0;i<w;i++){const v=f(i-w/2,j-h/2);if(v[3]>0){const o=(j*w+i)*4;d[o]=v[0];d[o+1]=v[1];d[o+2]=v[2];d[o+3]=min(1,v[3])*255}}if(j%8<1)yield}x.putImageData(m,0,0);c.k=1;if(g){G=x;G.translate(w/2,h/2);g()}return c};
// 너럭바위
const slab=()=>function*(){const c=yield*rel(300,90,152,24,KK,function*(){const L=[];for(let i=0;i<W;i++){const x=(i+.5)/K-X0;L.push([6+(n3(x*.55,40)-.5)*8+(tn(x/13,3)-.5)*5,17+(n3(x,9)-.5)*3,45+(n4(x,70)-.5)*16])}
 for(let Y=-24;Y<64;Y+=5){each(-152,Y,148,Y+5,(x,y,o)=>{const [ft,b0,d0]=L[o%W],bk=y+b0,dn=d0-y;if(bk<0||dn<0)return;const q=tn(x/9,y/12),ed=(x<0?145:141)-(y<4?(4-y)*.9:(y-4)*.24)-q*12-abs(x);if(ed<0)return;const f=y-ft,g=n1(x*1.3,y*1.3),m=sm(.5,.72,n3(x*1.2,y*1.3+200)*.8+n2(x,y)*.2)*sm(.5,.62,n4(x*1.5,y+77))*cl(1-f/16)*.8,t=sm(-6,9,f);gran(x,y*1.1+30,1.45);
  stone(o,24+min(f,0)*.8-max(f,0)**2*.012+gz*(.1+.52*t)+n2(x,y*1.6)*2*(1-t)+m*(.7+g)-max(0,5-ed)*.9,m,n4(x*1.6,y*2+20),(1-(1-gk)*(.3+.7*t))*(.94+.1*g));Q[o]=min(1,min(ed,bk,dn)*1.6)});yield}},.44)();pen(c,152,24);const R=rs(6);for(let i=0;i<4;i++)tuft(R,-143,141,1.7,x=>46+(n4(x,70)-.5)*16+i*3,15);for(const [x,y,v] of [[-104,-9,0],[121,-6,2],[108,3,1],[-128,2,2],[60,30,0],[-52,38,1]])lfd(x,y,4,x,v,.7);G.scale(1,.3);ra(-137,3,13,'#2a1c26bb','#2a1c2600');return c};
const bl=(x,y,l,h,w,c)=>{G.fillStyle=c;PB(x-w,y);QT(x+l*.1-w,y-h*1.1,x+l,y-h*.8);QT(x+l*.1+w*1.5,y-h*1.1+w*1.7,x+w,y);G.fill()};
// 억새
const reed=(v,q=1,z='')=>im('r'+v,96*q,104*q,vec(96,104,3,function*(){const R=rs(v*17+3),L=[];G.translate(40,103);
 for(let i=0;i<26;i++)bl((R()-.5)*18,0,(R()-.36)*50,24+R()*36,.62-R()*.25,['#7f8446','#b08e4c','#9c7038','#cdb16c'][i%4]);
 for(let i=0,n=6+v%3;i<n;i++)L.push([(i/(n-1)-.5)*17+R()*4,54+R()*26-abs(i-n*.45)*3,5+R()*13+(i/(n-1)-.4)*16]);L.sort((a,b)=>b[1]-a[1]);
 for(const [x,h,l] of L){const X=x+l*.62,Y=-h,a=-1.12+l*.026,n=21+R()*6,c=.03+R()*.014,B=[];G.strokeStyle='#c2a566';G.lineWidth=.8;PB(x*.5,0);QT(x*.7+l*.15,-h*.62,X,Y);G.stroke();for(let t=0,x=X,y=Y,A=a;t<n;t++){B.push([x,y,A]);x+=cos(A)*1.02;y+=sin(A)*1.02;A+=c}
  for(let p=0;p<3;p++)for(let t=0;t<n;t+=.45){const [x,y,q]=B[t|0],l=(8.5+R()*4.5)*(1-t/n*.62)*(t<3?.55+t*.15:1),b=q+(R()<.36?-1:1)*(.34+R()*.42),X=x+cos(b)*l,Y=y+sin(b)*l;G.strokeStyle=[['#b98f7a','#c9a48c'],['#e6cdb4','#efdcc6'],['#fff6e6','#ffe9cf']][p][R()*2|0];G.globalAlpha=.76;G.lineWidth=[.95,.64,.38][p];PB(x,y);QT(x+cos(b)*l*.6,y+sin(b)*l*.66,X,Y+(.5+R()*.5)*l*.34);G.stroke()}G.globalAlpha=1;yield}CO(SA);FL(lg(-20,-90,40,-30,'#ffe39a66','#ffdcae22','#b0808055'),-40,-103,96,75);CO(SO);CO(DO);FL(lg(0,-16,0,-3,'#0000','#000'),-40,-16,96,17);CO(SO);tuft(R,-19,20,.8,x=>-10-R()*7+x*x*.02,17);CO(SA);FL('#ffd98a22',-40,-34,96,40)}),z);
// 바위틈 소나무
const pine=function*(){const c=yield*rel(176,272,88,262,KK,function*(){
 for(const [X,Y,w,h,b] of [[20,-13,34,29,7],[54,-4,20,14,11],[-58,-4,20,14,13],[-24,-14,38,27,9]])for(let t=Y-h-4;t<10;t+=9){each(X-w-4,t,X+w+4,t+9,(x,y,o)=>{const u=(x-X+(tn(x/7,y/9)-.5)*8)/w,v=(y-Y+(tn(y/8,x/7+9)-.5)*6)/h,q=1-abs(u)**2.7-(v<0?abs(v)**2.4:0);if(q<=0)return;gran(x+X,y*1.2,1.2);const m=sm(.52,.68,n3(x*1.3,y*1.3+99)-v*.2)*cl(.4-v)*.85,z=b+sqrt(q)*w*.42+gz*.5+m*(1.2+n1(x*1.5,y*1.5));if(z<Z[o])return;stone(o,z,m,n4(x*1.6,y*2+20),gk*(.9+.18*n1(x*1.2,y*1.2)));Q[o]=min(1,q*9)});yield}
 // [x,y,굵기 …]
 for(const T of [[-3,-15,9.6,1,-34,7,4,-62,5.7,8,-110,5,5,-160,4.3,-5,-202,3.2,-15,-232,1.6],[3,-172,3.1,-12,-183,2.6,-34,-184,2.1,-54,-182,1.5,-74,-187,.7],[-1,-190,2.6,12,-201,1.9,30,-203,1],[-10,-214,2,-26,-222,1.5,-44,-223,.8],[-8,-210,2.1,4,-218,1.5,18,-217,.8],[8,-122,1.8,15,-128,1.1,18,-129,.7]])for(let i=0;i<T.length-3;i+=3){for(let t=-.02,lx,ly;t<1;t+=.02){const c=k=>{const b=T[i+k],d=T[i+3+k],a=T[i+k-3]??b,e=T[i+6+k]??d;return b+((d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t*t*t)/2},X=c(0),Y=c(1),r=c(2),dx=X-lx,dy=Y-ly,l=sqrt(dx*dx+dy*dy)*r;lx=X;ly=Y;each(X-r,Y-r,X+r,Y+r,(x,y,o)=>{x-=X;y-=Y;const u=(x*dy-y*dx)/l,q=1-u*u,z=17+sqrt(q)*r;if(!(q>0&&z>=Z[o]&&abs(x*dx+y*dy)*r<l*1.3))return;y+=Y;const h=cl((-y-44)/70),a=abs(n2(u*r*1.7+40,y*.42)-.5)*2,k=(1-(.5-.3*h)*sm(.2,.03,a))*(.88+.2*n1(u*r*1.6,y*.6));set(o,z+a*1.1*(1-h*.5),(150+62*h)*k,(104+12*h)*k,(82-12*h)*k);Q[o]=max(Q[o],min(1,q*4))})}yield}
 },.4)();pen(c,88,262);const R=rs(8);
 CO('destination-over');tr(3,-17,.74,-18);tr(0,-39,.92,-20);tr(1,31,.76,-18);tr(4,46,.6,-8);CO(SO);tr(2,-67,.66,15);
 for(const [X,Y,w,h] of [[-14,-240,19,13],[-34,-234,16,11],[9,-234,16,12],[-47,-227,12,8],[27,-227,14,10],[-25,-223,13,8],[13,-220,12,8],[43,-214,14,9],[28,-207,10,7],[-53,-195,15,11],[-70,-190,10,9],[-37,-190,10,7],[-21,-189,6,5]])
  {for(let r=0,n=w*h*.55|0;r<n;r++){const v=1-r/n*1.6,u=(R()*2-1)*(v>0?sqrt(max(.1,1-v*v*.9)):1+v*1.2),x=X+u*w,y=Y-v*h+R()*3,k=cl(.3+v*.4-u*.18+R()*.24-X*.002);G.strokeStyle=RG([22-28*k+184*k*k,46+50*k+92*k*k,36+10*k+52*k*k]);G.lineWidth=.5;G.beginPath();for(let i=0;i<9;i++){const a=i*.34-2.93+u*.9,l=(4+R()*2.8)*(v>.55||abs(u)>.62?1.4:1),p=cos(a)*l,q=sin(a)*l;G.moveTo(x,y);QT(x+p/2,y+q*.6,x+p,y+q*.86)}G.stroke()}yield}
 ra(-3,-28,11,'#2a1c2699','#2a1c2600');tuft(R,-15,9,.6,x=>-29-abs(x+3)*.6,6);return c};
// 다람쥐
const chip=()=>vec(30,30,5,()=>{G.translate(15,28);D(lg(-14,0,-2,0,'#7a4a26','#c98d50','#8a5630'),'M-4 -.6 C-13 1 -15.5 -8 -12 -15 C-9.5 -21 -3 -20.5 -3.4 -15.6 C-3.8 -12 -8 -12 -7.6 -7.6 C-7.4 -4.6 -4.6 -4.4 -3 -3Z','#5a331a',.4);D(0,'M-5 -1.6 C-11 -1.4 -12.6 -8 -10 -14 C-8.6 -17.4 -6 -18 -5 -16.6','#4a2a17',.9);D(0,'M-5.4 -3.2 C-9.6 -4 -10.2 -9 -8.2 -13.4','#f0d3a4',.6);
 D(lg(-6,0,6,0,'#a9672f','#d79a5a'),'M-4 0 C-7.2 -4 -5.6 -11.4 -1 -13.4 C3 -14.6 5.8 -10 5.6 -6 C5.6 -2.4 5 0 3 0Z');D('#fbeed8','M2 -11.6 C5.7 -9.4 6 -3 4 -.4 C1.2 -1 .4 -7.4 2 -11.6Z');for(const [x,c,w] of [[0,'#46281a',1.05],[1.3,'#f6e2bd',.8],[2.5,'#46281a',.9]])D(0,`M${-3.4+x} -1.4 C${-5.6+x} -5.4 ${-3.6+x*.8} -10.6 ${-.6+x*.5} -13`,c,w);
 D('#c98745','M-.4 -18.6 C-1.6 -21.6 1.4 -22 2 -19.4Z','#6b3d1e',.35);D(lg(0,-20,0,-11,'#c5803f','#e2ac6c'),'M-1.6 -15.4 C-1.6 -19 1.6 -20.4 4.2 -19.4 C6.4 -18.6 8.6 -16.4 9.2 -14.8 C9.4 -13.4 7.8 -12.2 5.4 -12 C1.4 -11.6 -1.6 -12.4 -1.6 -15.4Z');D('#fff3df','M3.4 -14 C5 -14.6 7.6 -14 8.8 -13.4 C8 -12.2 5.8 -12 4 -12.2 C2.6 -12.4 2.2 -13.6 3.4 -14Z');D(0,'M-.4 -15.2 Q1.2 -16.3 3.4 -16.4 M6 -15.9 Q7.4 -15.6 8.6 -14.8','#5a331c',.75);D(0,'M.2 -17.6 Q4 -19.4 7.2 -16.8','#f8e6c6',.8);D('#1b1210','M4.7 -17.3 a1.3 1.3 0 1 0 .01 0Z');D('#fff','M4.3 -17 a.46 .46 0 1 0 .01 0Z');D(0,'M7.2 -13.2 Q8 -12.7 8.8 -13.2','#8a4a2a',.35);D('#3a1f18','M9.3 -15 a.65 .55 0 1 0 .01 0Z');
 D('#b0702f','M6.4 -9.8 C6.4 -6.8 8 -6 9 -5.6 C10 -6 11.4 -7 11.2 -9.8Z');D('#6d4524','M5.9 -9.4 C5.8 -11.8 7.4 -12.2 8.8 -12.2 C10.4 -12.2 11.8 -11.6 11.6 -9.4Z');D(0,'M8.8 -12 L9 -13','#5a3518',.6);D(0,'M2.4 -9.6 Q4.6 -7.2 7.4 -8.4 M3.4 -7.4 Q5.6 -5.4 8 -6.8','#b87436',1.5);D('#e8b77c','M.6 0 Q1 -1.8 4 -1.6 Q6.4 -1.2 6.2 0Z')});
const lp=()=>{const p=new Path2D(),L=[.5,.8,.95,1,.95,.8,.5],q=(a,r)=>[sin(a)*r,-cos(a)*r];p.moveTo(0,.16);L.forEach((l,i)=>{const a=(i-3)*.7;p.lineTo(...q(a-.35,.38));p.quadraticCurveTo(...q(a-.33,l*.56),...q(a-.19,l*.7));p.lineTo(...q(a,l));p.lineTo(...q(a+.19,l*.7));p.quadraticCurveTo(...q(a+.33,l*.56),...q(a+.35,.38))});p.closePath();return p},LC=['#e2392c','#f28a2e','#f6c244','#c02a30'];
const lfd=(x,y,r,a,v,f=1)=>{G.save();G.translate(x,y);G.rotate(a);G.scale(r*f,r);G.fillStyle=LC[v&3];G.fill(lp());G.strokeStyle='#5a141c66';G.lineWidth=.05;G.beginPath();for(let i=0;i<7;i++){const a=(i-3)*.7;G.moveTo(0,0);G.lineTo(sin(a)*.6,-cos(a)*.6)}G.stroke();G.strokeStyle='#8a3a22';G.lineWidth=.08;PB(0,0);QT(.05,.4,.18,.8);G.stroke();G.restore()};
const leaf=v=>im('l'+v,20,20,vec(20,20,4,()=>{lfd(10,10,8.8,1.9,v)}));
// 쇠기러기 날갯짓 8장
const goose=i=>vec(48,46,4,()=>{const a=i*.785,p=cos(a),f=max(0,sin(a)),o=1-abs(p);G.translate(25,24);
 const wing=(x,y,s,C)=>{const wy=-(10*p+o*3.4)*s,ty=-(20*p+(p<0?2:0)+o*6)*s*(1-f*.25),tx=6+f*5+o*8,T=[x+tx,y+ty],E=[x+7.5+o*2,y+wy*.6-o*.4];const g=G.createLinearGradient(x-4,y,T[0],T[1]);g.addColorStop(0,C[0]);g.addColorStop(.5,C[1]);g.addColorStop(.74,C[2]);g.addColorStop(1,C[2]);G.fillStyle=g;PB(x-5.5,y);QT(x-7,y+wy*.6,x-3.5+o*2,y+wy);QT(x+o*4,y+(wy+ty)*.55-o*.6,...T);for(let k=1;k<7;k++){const q=k/6,bx=li(q,T[0],E[0]),by=li(q,T[1],E[1]);QT(bx+2.2,by+.4,bx,by)}QT(x+7.4,y+wy*.3,x+6,y+.8);G.fill();G.strokeStyle=C[3];G.lineWidth=.5;PB(x+6,y+wy*.3);QT(x+3,y+wy*.62,li(.4,E[0],T[0]),li(.4,E[1],T[1])+.6);G.stroke()};
 wing(3,-3,.9,['#6d5d52','#5a4c44','#37302e','#8b7a6c']);
 D(lg(10,0,19,0,'#7a6a5e','#4a3f3a','#3a312e'),'M9.6 -2.4 C13 -2.7 16 -2.4 18.9 -1.5 L17.7 -.7 L19.2 -.1 L17.6 .4 L18.4 1.1 C15.6 1.7 12.6 1.7 9.6 1.4Z');D('#f8f1e6','M8.6 .6 C11 .2 13.6 .5 15 1.3 C13.4 2.4 10.4 2.9 8 2.6Z');D(0,'M18.7 -1.4 L17.7 -.8 M19 -.1 L17.7 .3','#f3eadd',.45);
 D(lg(0,-5,0,4.6,'#7d6b5d','#a18f7f','#efe2d0'),'M-21.5 -1.7 C-20.6 -3.7 -17.8 -3.4 -16 -2 C-13 -1.2 -10 -3.2 -6 -4.1 C0 -5.5 8 -4.2 12 -1.9 L12 1.2 C8 3.8 0 4.8 -6 3.2 C-10 1.9 -13 .9 -16 1 C-18.6 1.6 -21 1.2 -21.5 -1.7Z');
 D(0,'M-4 1.4 q1.2 .8 .9 1.7 M-.5 1.8 q1.2 .8 .9 1.8 M3 1.6 q1.2 .8 .9 1.6','#4d413a',.7);D('#fff7ec','M-21.6 -1.9 Q-20.4 -3 -19.6 -1.4 Q-20 .8 -21.4 .8Z');D('#ee8f55','M-21.2 -1.6 L-25.6 .3 L-21.2 .9Z');D('#1d1716','M-19 -1.9 a.55 .55 0 1 0 .01 0Z');
 wing(-.5,-1.4,1,['#a18e7d','#7f6e61','#40383a','#cdbdab'])});
const alto=()=>im('a',400,150,pxl(400,150,(x,y)=>{const r=sqrt((x/198)**2+(y/73)**2),q=.34+r*.76,X=x*q,Y=y*q*1.3,h=n3(x,y)+n2(x,y)+n1(x,y)*.3;if(r>1)return[0,0,0,0];fac(X+(n3(X,Y)-.5)*10,Y+(n3(Y,X)-.5)*8);return[...mx([188,188,218],[255,244,232],cl(.75-fy*.8+(n3(x+3,y+4)+n2(x+2,y+3)-h)*.55)),sm(.76,.1,fd+(h-1.15)*.4)*(1-cl(fy)*.8)*sm(0,.4,1.15-r+(n4(x+60,y*1.7)-.5)*.9)*(1-r*r*.9)]}));
const hair=()=>im('h',460,136,pxl(460,136,(x,y)=>{y*=1.24;const e=1-(x/228)**2-(y/84)**2;if(e<=0)return[0,0,0,0];const u=x*.95+y*.3,v=y*.95-x*.3+u*u*.0011+(n4(u*.5,y*.5)-.5)*26,a=n3(u*.12+90,v*1.15)*.7+n2(u*.07+40,v*.9)*.45,b=n4(u*.5,v*1.3+300);return[255,246,240,sm(.5,.95,a)*sm(.34,.66,b)*sm(0,.4,e)*.85]}));
// 은하수와 가을 별자리
const SK=[[27.6,53.6],[21.8,59.8],[17.8,49.4],[10.5,48.4],[3.4,57],[45,-14.6],[63.3,-16.9],[62.9,-49.4],[43.8,-49.4],[36.5,-10],[27.4,1.5],[11.4,18.2],[71,-60.5],[80.7,-72],[88.7,-62.7]],SL=[[0,1,2,3,4],[5,6,7,8,5,9,10,11],[7,12,13,14]];
const milky=()=>im('w',320,240,pxl(320,240,(x,y)=>{const d=x*.42+y*.9+34+(n4(x,y)-.5)*30,u=x*.9-y*.42,e=cl(1.25-sqrt((x/158)**2+(y/118)**2)*1.25),b=exp(-((d/36)**2)),r=sm(.5,.72,n3(u*.6,d*1.1)*.5+n4(u,d*1.4+70)*.5)*exp(-(((d-4)/17)**2)),s=n1(x*1.7,y*1.7),a=(b*(.2+.5*n4(u*.8,d+200)+.3*n3(u,d))-r*.42)*e*.75+(s>.93?(s-.93)*7*b*e:0),q=n4(u*.8+500,d);return[li(q,150,255),li(q,176,206),li(q,255,226),a]},()=>{G.lineCap='round';const at=i=>[SK[i][0]*-1.55+66,SK[i][1]*-1.35];G.strokeStyle='#cfe0ff66';G.lineWidth=.7;for(const l of SL){G.beginPath();l.forEach((i,n)=>{const [x,y]=at(i);n?G.lineTo(x,y):G.moveTo(x,y)});G.stroke()}SK.forEach((_,i)=>{const [x,y]=at(i),r=i<5?1.7:1.5;ra(x,y,r*4,'#dfe9ffaa','#bcd0ff33','#bcd0ff00');G.fillStyle='#fff';G.beginPath();G.arc(x,y,r*.62,0,7);G.fill()});const [x,y]=at(10);G.save();G.translate(x+7,y-10);G.rotate(-.6);G.scale(1,.36);ra(0,0,8,'#fff3dccc','#e6d6ff55','#cfd8ff00');G.restore()}));
const sun=()=>im('u',210,210,vec(210,210,2,()=>{ra(105,105,105,'#ffe9b4d0','#ffdc9e74','#ffcf9c34','#ffc89a12','#ffc89a00');ra(105,105,46,'#fff4d0','#ffeebcdd','#ffe2a066','#ffdc9a00');ra(105,105,16,'#fffef8','#fffef6','#fffbe6','#fff4cc','#fff0c000')}));
const sky1=(m,x,y,par)=>{put(m,A.W/2+x*A.S0,yp(par,y))};
// 기러기 떼
const GS=[[0,0],[21,-6],[41,-13],[64,-18],[84,-26],[24,8],[45,14],[70,23],[91,29],[116,34]];
const flock=(z,w,x,y,par,sp,n)=>{const {W,H,S0:s,T}=A,Y=yp(par,y);if(Y<-60*s||Y>H+60*s)return;const L=W+300*s,X0=((x*s-T*sp*s)%L+L)%L-150*s,k=w/28;for(let i=0;i<n;i++){const [a,b]=GS[i],q=T*(1.5+(i*7%5)*.06)+i*.37,j=(q*8|0)%8;put(im('g'+j,w,w*46/48,goose(j),z),X0+(a+sin(T*.7+i*2)*1.6)*k*s,Y+(b+sin(T*.9+i*1.7)*2)*k*s)}};
const LV=Array.from({length:10},(_,i)=>{const R=rs(i*13+5);return[R(),R(),.7+R()*.7,R()*6,i]});
const leaves=alt=>{const {cx:c,W,H,S0:s,T}=A,q=cl((40-alt)/9),w=W+80*s,h=H+60*s;if(!q)return;c.globalAlpha=q;for(const [a,b,k,p,i] of LV){const m=leaf(i&3),t=T*k,r=cos(t*2.3+p*2),X=(a*w+t*22*s+sin(t*1.3+p)*14*s)%w-40*s,Y=((b*h+t*20*s+A.camY*A.S*.5+cos(t*1.7+p)*7*s)%h+h)%h-30*s;put(m,X,Y,.5,.5,sin(t*1.4+p)*.9+p,.55+k*.35,r+(r<0?-.2:.2))}c.globalAlpha=1};
// 억새 자리 [x, 높이, 크기, 갈래, 뒤집기]
const RD=[[-352,34,.9,1,1],[-326,22,1.12,0,1],[-296,34,.8,2,-1],[-266,14,1.16,1,1],[-236,26,.84,0,1],[-205,8,1.1,2,1],[-178,20,.78,1,1],[-160,4,1,0,1],[130,2,.74,0,1],[248,12,.9,1,1],[276,26,1.08,2,1],[306,14,.84,0,1],[334,30,1.12,1,1],[358,16,.94,2,1],[-388,22,1.06,2,1],[-420,30,.86,0,1],[392,26,1.02,0,1],[424,20,.9,1,1]];
// 먼 능선
const GL={h:200,f(g,w){const o=G;G=g;g.translate(w/2,240);g.fillStyle=lg(0,-240,0,0,'#ffe2c600','#ffdcb87a','#ffd6b0dd','#ffd2b2');g.fillRect(-w/2,-240,w,200);for(const [h,s,a] of [[132,7,'#cdbfe2'],[110,8,'#bba7d2']])A.hill(g,w/2,x=>h+(n4(x*.6,s*70)-.5)*44+(n3(x*.7,s*70)-.5)*12+(n2(x,s*9)-.5)*3,lg(0,-h-14,0,-42,a,'#ffd6c0'));G=o}};
let LT,SZ;return{hue:200,air:[[0,'#88c8f0','#ffe5cf'],[12,'#68ace2','#fde0cc'],[26,'#437bc8','#c2d4ec'],[42,'#1c3f8e','#6f9ad4'],[60,'#0a1647','#33508f'],[90,'#050824','#1c2760']],pln:['#ffe2b8','#e8743a','#8a2f2a','#ffd0a0'],scn:{gd:['#0000','#0000'],star:1,sky(alt){for(let v=0;v<3;v++)if(!M['r'+v])reed(v);sun();big('G',grass);mst('k',slab());for(let v=0;v<6;v++)tree(v);mini();bt=SZ===A.S0?0:99;SZ=A.S0;const {cx:c,W,H,S0:s,T}=A,hw=W/2/s;if(T!==LT){LT=T;const n=now();FT=n-FN;FN=n;work(6)}let q=cl((alt-29)/11);if(q){c.globalAlpha=q;put(milky(),W/2-(hw>250?225:16)*s,(hw>250?104:176)*s+alt*.5*s);
  const m=T%7/.8,n=T/7|0;if(m<1){const L=64*s,X=W*(.25+.6*HT[n])-m*120*s,Y=H*(.08+.24*HT[n+9])+m*46*s,l=c.createLinearGradient(X,Y,X+L,Y-L*.38);l.addColorStop(0,'#fff');l.addColorStop(1,'#cfe0ff00');c.globalAlpha=q*sin(m*3.1);c.strokeStyle=l;c.lineWidth=1.5*s;c.beginPath();c.moveTo(X,Y);c.lineTo(X+L,Y-L*.38);c.stroke()}c.globalAlpha=1}
 if(BG.n||hi()){sky1(alto(),-84,384,.42);sky1(hair(),60,650,.36)}},land(){LM=BG.G?yp(1,-3):1e9;
 band('g',GL,.2,240,34,'#ffd6c0');
 const {cx:c,W,H,S0:s,camY}=A,alt=max(0,camY/34),q=cl((32-alt)/9);if(q){c.globalAlpha=q;put(sun(),W/2-min(W/2-44*s,236*s),H-(238-alt*7)*s);c.globalAlpha=1}
 far();drift(1,.33,132,2.2,1,40);mid();mst('p',pine);flock('b',11,420,300,.24,9,9);drift(1,.39,62,-1.8,.9,260);near();drift(.86,.55,716,2.6,.9,90);drift(1.3,.62,790,-2,1,300)},
front(){LM=1e9;const {cx:c,W,H,S0:s,T}=A,hw=W/2/s,gy=yp(1,0);if(gy<H+90*s){const k=M.k,a=k&&BG.G?fade(k):0;c.globalAlpha=fade(M.p);put(im('p',176,272,pine),W/2+min(hw-26,206)*s,gy-6*s,.5,262/272);c.globalAlpha=1;
  if(a<1)shade(1,156,-90,'#3a2a1c',x=>F4(x)+90,'#8d6a38');if(a){c.globalAlpha=a;band('G',BG.G,1,192,-90,'#3a2a1c');put(im('k',300,90,slab()),W/2,gy,152/300,24/90);put(im('z',33,33,chip()),W/2-137*s,gy-(1+max(0,sin(T*2.6))*.5)*s,.5,28/30);c.globalAlpha=1}
  for(const [x,y,q,v] of RD)if(abs(x)<hw+40&&q>=1)bend(reed(v,q,x),W/2+x*s,gy-(y-34)*s,(sin(T*1.1+x*.02)*3.6+sin(T*2.3+x*.05)*1.3)*s*A.dpr)}
 flock('a',30,262,266,.3,15,7);leaves(max(0,A.camY/34));if(!J[0])milky()}}}}
