/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 하늘 탑 블록 '꽃집 탑'(2027-04-05)
(window.NRS=window.NRS||{})['tower-d-flower']=A=>{
const {BW,BH,DX,DH,OV,pic,rs,pxr}=A,{PI,cos,sin,abs,max,min,round,ceil}=Math,P=s=>s.split(' ').map(q=>q.match(/.../g).map(h=>'#'+h)),SH='#1116';
let G;
const lg=(...a)=>A.lg(G,...a),O=(...a)=>A.oval(G,...a),box=(x,y,w,h,f)=>{G.fillStyle=f;G.fillRect(x,y,w,h)},
rg=(x,y,r0,r,c)=>{const l=G.createRadialGradient(x,y,r0,x,y,r);c.forEach((v,i)=>l.addColorStop(i/(c.length-1),v));return l},
D=(f,d,s,w=.25)=>{const p=new Path2D(d);if(f){G.fillStyle=f;G.fill(p)}if(s){G.strokeStyle=s;G.lineWidth=w;G.stroke(p)}return p},
at=(x,y,r,a,b,f)=>{G.save();G.translate(x,y);G.rotate(r);G.scale(a,b);f();G.restore()},two=f=>{f(1);G.scale(-1,1);f(0);G.scale(-1,1)},
on=(g,f)=>{const o=G;G=g;g.lineCap=g.lineJoin='round';g.imageSmoothingQuality='high';f();G=o},cv=(w,h)=>{const c=document.createElement('canvas');c.width=ceil(w);c.height=ceil(h);c.g=c.getContext('2d');return c},
M={},sp=(i,w,h,f)=>{const c=M[i]||=cv(5*w,5*h);if(!c.a){c.a=w;c.b=h;on(c.g,()=>{G.scale(5,5);G.translate(w/2,h/2);f()})}return c},
// 큰 그림 [이름,폭,높이,그리기]은 놀 때 배율로 한 장면에 한 조각(yield)씩 굽는다
RC={},rd=J=>RC[J[0]]?.o,{width:sw,height:sh}=screen,Q=min(4,(sw>sh*1.2?sh/400:min(sw/360,sh/560))*min(2,devicePixelRatio)),mk=([i,w,h,f],one)=>{const c=RC[i]||=cv(w*Q,h*Q);if(!c.j){c.j=f();c.g.scale(c.width/w,c.height/h)}
 while(!c.o){on(c.g,()=>c.o=c.j.next().done);if(one)break}return c},cp=(J,n)=>pic(J[0],J[1],J[2],(g,w,h)=>on(g,()=>n?[...J[3]()]:g.drawImage(mk(J),0,0,w,h))),
put=(c,x,y,k=1,r=0,f=1)=>at(x,y,r,k*f,k,()=>G.drawImage(c,-c.a/2,-c.b/2,c.a,c.b)),
TU=P('fcbe45c23712 feafc3e91950 feeface69925 fffeefcbd879 ecfa7d74b417 fdbf94e62830'),
tu=c=>sp('tu'+c,13,15,()=>{const [a,b,d,e]=TU[c];
 D(e,'M-3.7 1C-4-3-2.9-5.2-1.8-6.4-.4-5 .3-2.6.2 1ZM3.8 1C4-3 3.1-5 2.3-6.1.9-4.8 0-2.6 0 1Z');two(i=>D(i?lg(-5.6,-4,-.6,5,a,b,d):lg(-5,-4,-1,5,b,d,e),'M0 6C-4.8 5.6-6.1 1.6-5.3-1.6-5-3.4-4.8-4.6-5.2-5.8-2.9-4.7-1.2-1.8-.7 2-.5 4-.2 5 0 6Z',e));
 D(lg(-3,-4,2.6,4.6,a,b,b,d),'M0 6C-3.6 4.8-4.2.2-2.7-2.6-2-4-.9-5 .1-5.6 1.1-4.9 2.3-3.8 2.9-2.3 4.2.4 3.4 4.8 0 6Z',e,.28);G.globalAlpha=.3;D(0,'M-.4 5Q-1.8.6-.6-4M.3 5Q1.2.6.8-4M.6 5Q2.2.6 1.6-3',d);O(-2.1,0,.6,2.3,'#fff',.16)}),
RO=P('f99d34a13502 feefabd68935 ffefeceb8a64 fcbf76d43721 ffffdeeaba68'),
rose=(c,v)=>sp('ro'+c+v,14,14,()=>{const C=RO[c],R=rs(c*7+v),F=[...C].reverse(),end=(d,f)=>D(f,d+'Z',C[3]+'7',.22);
 if(v>1)[9,8,7,5,4].forEach((n,k)=>{const r=6.4-k*1.15;for(let j=0;j<n;j++){const a=(j*3%n)*6.283/n+k*.7+R()*.4,q0=r*(.93+R()*.12);let d='M0 0';for(let i=-5;i<6;i++){const t=a+i*(.72/n+.03),q=q0*(i&1?1.03:.88)*(1-.006*i*i)+(R()-.5)*.4;d+=`L${sin(t)*q} ${-cos(t)*q*.94-k*.14}`}end(d,rg(0,0,r*.25,r*1.05,F))}});
 else for(let k=0;k<7;k++){const r=6.3-k*.86,X=k*(v?.05:-.05),Y=.3-k*.17,n=k<2?5:3;let d='';for(let i=0;i<48;i++){const t=i*.1309,q=r*(1-.17*abs(cos(t*n/2+k*2.4+v))**9);d+=`${d?'L':'M'}${X+cos(t)*q} ${Y+sin(t)*q*.94}`}end(d,rg(X-r*.12,Y-r*.14,r*.3,r*1.02,F))}
 G.globalCompositeOperation='source-atop';box(-7,-7,14,14,lg(-5,-6,5,6,'#fff4','#fff0','#4025'))}),carn=(c,v)=>rose(c,v+2),
HY=P('eefbcf7ae46c238 fefdbfa7e74b427 feefbde8ab48725 ffeeecbd87a5463'),
flr=(c,k)=>sp('hf'+c+k,6.4,6.4,()=>{const C=HY[c];for(let j=4;j-->0;G.rotate(PI/2))D(lg(0,0,0,-3,C[k+1],C[k]),'M0 .2C-1.9-.6-1.7-2.9 0-2.9S1.9-.6 0 .2Z',C[min(4,k+2)],.16);O(0,0,.46,.46,k<2?'#ffd':C[4])}),
hyd=c=>sp('hy'+c,27,23,()=>{const R=rs(c+3);O(0,0,10.4,8.4,HY[c][4]);for(let i=54;i-->0;){const q=((i+.5)/54)**.5,a=i*2.4,x=cos(a)*q*11,y=sin(a)*q*9;put(flr(c,max(0,min(3,round(.7+x*.055+y*.09+q*.5+R()*.6)))),x,y,(.92-.26*q)*(.9+R()*.25),R()*1.5)}}),
FR=P('ffcfd4ea1a61 fffedfb8e649'),
free=c=>sp('fr'+c,24,22,()=>{const [a,b,d,e]=FR[c],L=(...q)=>lg(0,-6.6,0,0,...q);D(0,'M-8 10.5C-7 4-5 1.6 0 1.4S7 0 10-3','#584',.9);
 [[10,-3,.42,1],[8.4,-1.2,.62,.8],[6,.4,.8,.5],[2.6,1.2,1,.24],[-1.4,1.6,1.12,-.06],[-5,3.2,1.2,-.42]].forEach(([x,y,s,r],i)=>at(x,y,r,s,s,()=>{
  if(i>2){D(d,'M-1.6-4C-2.4-7-.4-8.2.2-6 .6-8.2 2.6-7 1.6-4Z',e);two(i=>D(L(i?a:b,b,d),'M0 0C-1-2.2-1.5-3.2-3.2-4.6-4.2-6.4-1.4-7.6-.4-5.2Z',e))}D(i>2?L(a,b,d):L(a,b,'#7a4'),'M0 0C-1.2-1.8-2.4-4.4-1.5-5.8-.8-6.9.8-6.9 1.5-5.8 2.4-4.4 1.2-1.8 0 0Z',e)}))}),
gyp=v=>sp('gy'+v,32,22,()=>{const R=rs(v+61),E=[];for(let i=46;i-->0;){const a=(R()-.5)*2.7,l=5+R()*9.6,x=sin(a)*l*1.05,y=9.5-cos(a)*l*1.24;D(0,`M0 10.4Q${x*.25} ${y*.5+4} ${x} ${y}`,'#7a7d',.3);for(let k=6;k-->0;)E.push([x+(R()-.5)*4.6,y+(R()-.5)*4,.4+R()*.5])}for(const [x,y,s] of E.sort((a,b)=>a[2]-b[2])){O(x+.2,y+.36,s*1.1,s,'#6698');O(x,y,s,s*.92,s<.7?'#eef':'#fff');}}),
PA=P('85d429fd4315 fc4e91fc4625 fefcae528315'),
pan=c=>sp('pa'+c,11,11,()=>{if(c>2){G.rotate(c);for(let k=13;k-->0;G.rotate(.4833))D(lg(0,-1,0,-4.2,'#dde','#fff'),'M0 0C-.95-1.4-.9-4.1 0-4.1S.95-1.4 0 0Z','#6797',.14);O(0,.15,1.45,1.35,'#b70');O(0,0,1.35,1.2,'#fc3');return}
 const [a,b,d,e]=PA[c];for(const [t,r,l,...f] of[[-.42,1,1.04,b,b,a],[.42,1,1.04,b,a],[-1.72,.86,.92,e,a,a],[1.72,.86,.92,e,a,b],[PI,1.16,1,e,d,a]])at(0,0,t,r,l,()=>D(lg(0,0,0,-4.7,...f),'M0 .4C-3.1-.9-2.9-4.7 0-4.7S3.1-.9 0 .4Z','#2148',.18));O(0,.3,.8,.7,'#fe9')}),
LE=P('ad8595264 696364143 cd98b5473 ad95a6364'),
leaf=c=>sp('le'+c,14,8,()=>{D(lg(-2,-3.4,2,3.4,...LE[c]),'M-6.4.6C-3.6-3.6 1.6-4.2 6.5 0 2.4 3.4-3.2 3.6-6.4.6Z',LE[c][2]);G.globalAlpha=c&1?.25:.6;D(0,'M-6 .5Q0-.6 6 0M-2-2-3.4 0-2 1.9M.5-2-1 0 .4 1.9M3-2 1.4 0 2.8 1.7','#efc')}),
fan=(x,y,n,s,a,k=0)=>{for(let i=0;i<n;i++){const q=i-(n-1)/2;put(leaf(i&1?0:k),x+q*s,y+abs(q)*.8,.86,-PI/2+q*a)}},
bl=(x,y,h,b,w)=>D(lg(x-w,0,x+w,0,...LE[3]),`M${x-w*.5} ${y}Q${x-w*.7+b*.15} ${y-h*.6} ${x+b} ${y-h} ${x+w*.9+b*.4} ${y-h*.45} ${x+w*.5} ${y}Z`,'#1328',.22),
stem=(f,x,y,X,s,r)=>{D(0,`M${x} ${y+4}L${X} 22`,'#7b5',1);put(f,x,y,s,r)},
TI=P('89aeefbbc778456 7badfeadc598376 d9afeefccc89956 dcbfffeedbb9876 c64ea7d85b53842'),
tub=(x,w,h,c,y=30.6)=>{const C=TI[c],a=w/2,b=a*.72,t=h*.34,Y=y-h,F=lg(x-a,0,x+a,0,...C,C[3]);O(x+1,y+.2,b*1.2,1.1,SH);D(F,`M${x-a*.94} ${Y}L${x-b} ${y-.6}Q${x} ${y+1} ${x+b} ${y-.6}L${x+a*.94} ${Y}Z`,'#2128',.3);
 if(c>3){box(x-a*.9,Y+t,w*.9,1.2,'#5116');box(x-a,Y,w,t,F);box(x-a,Y,w,.5,'#feca')}else for(const [d,q,f,e] of[[a*.86,h*.36,'#fffa',.4],[a,0,C[4],1.4],[a,0,C[1],.8]])D(0,`M${x-d} ${Y+q}Q${x} ${Y+q+1.6} ${x+d} ${Y+q}`,f,e)},
gr=(R,x,y,w,h,n)=>{for(;n-->0;)D(0,`M${x+R()*w*.8} ${y+h*(.15+R()*.7)}c5-.6 9 .6 ${12+R()*12} 0`,'#7418',.27)},
wood=(x,y,w,h)=>box(x,y,w,h,lg(0,y,0,y+h,'#fda','#da6','#a74','#742')),bar=(x,y,h)=>box(x,y,3.2,h,lg(x,0,x+3.2,0,'#fda','#c95','#963','#642')),
RB=P('fdef8bd47825 ffefd9ea4961 efe8db4a8265'),BX=[53,104,70,112,114,96,84,84],
knot=(x,y,s,[a,b,d,e])=>at(x,y,0,s,s,()=>{two(()=>{D(lg(0,0,7,9,d,b,d),'M0-1C2.4 1.5 4 4.4 5.6 9 6.8 7.8 8 7.6 9.2 7.8 7.4 4 4.4.6.8-2Z',e,.3);D(lg(2,-7,10,3,a,b,d,e),'M0-1.4C3-6.6 8.6-9 11.6-7.6 13.8-6 13.4-.4 11 1.4 8 2.8 3 1.2 0-1.4Z',e,.3);D(e,'M3.6-2.2C6-4 8-5.4 9.2-4.4 9.8-3 9.4-1.4 8-1.2 6.4-1 5-1.6 3.6-2.2Z')});D(lg(0,-4,0,2,a,b,d),'M-2.1-2.6C-1.4-4 1.4-4 2.1-2.6 2.6-1 2.2.6 1.5 1.2.5 1.8-.6 1.8-1.5 1.2-2.3.6-2.6-1-2.1-2.6Z',e,.3)}),
rib=(q,C)=>{const [a,b,d,e]=C;for(let x=q-156;x<BW;x+=52){const S=`M${x} 29.8c12 6.7 40 6.7 52 0v3.8c-12 7.4-40 7.4-52 0Z`;at(.8,1.2,0,1,1,()=>D('#2115',S));D(lg(x,0,x+52,0,d,b,a,b,b,a,b,d),S,e);D(0,`M${x+1} 31.4c12 6.6 38 6.6 50 0`,d,.4)}knot(q,31.4,1,C)},
L={
 *0(R){let x=4;const y=19.2;for(const [w,...cs] of[[64,0,0,1],[58,1,1,3],[76,2,3,2]]){const n=round(w/6.4);for(let r=0;r<3;r++)for(let i=0;i<n;i++){const X=x+3+(i+.5+(R()-.5)*.6)*(w-6)/n;if(r)bl(X+2,21,13+R()*5,(R()-.5)*7,2.6);if(r>1||(i+r)%3<2)stem(tu(cs[(i*2+r)%3]),X,4+r*4.2+(R()-.5)*2.6,X,.86+R()*.14,(R()-.5)*.3)}
  O(x+w/2,30.8,w*.52,1,SH);box(x,y,w,11.4,'#421');for(const k of[y,y+5.9]){wood(x,k,w,5.4);gr(R,x,k,w-14,5,5)}bar(x,y-.7,12.1);bar(x+w-3.2,y-.7,12.1);x+=w+2.4;yield}},
 *1(R){let i=0;for(const [x,c,w] of[[15,0,0],[39,2,1],[63,1,2],[88,0,3],[112,4,0],[137,3,1],[162,2,0],[187,1,3],[207,0,2]]){const [a,b,d]=P('ec9c96963 feefccc89 eeebdb7a8 fffedea9c')[w];at(x,31,(i&1?1:-1)*(.08+R()*.1),1,1,()=>{fan(0,-21,5,4.4,.42);
   D(lg(-12,0,12,0,b,a,b,d),'M-12.4-19Q-8-23-4-21 0-20 4-21 8-23 12.6-19.4 8.6-12 1 1.6H-1Q-8.6-12-12.4-19Z',d);for(const [a,b,s] of[[-7.6,-20.4,.74],[7.4,-20.8,.74],[0,-23.6,.8],[-3.9,-17.6,.86],[4.4,-17.8,.86]])put(rose(c,a>0?1:0),a,b,s,a*.1);
   D(lg(-10,0,8,0,a,b,b),'M-12.4-19C-9-15.4-4-13 1.6-12.6 1.2-8 0-3-1 1.6-3 0-8.6-12-12.4-19Z',d);D(lg(-2,0,12,0,a,b,d),'M12.6-19.4C9-15.2 5-12.6-1.4-11.8-1-7 .4-2 1 1.6 3 0 8.6-12 12.6-19.4Z',d);knot(0,-5,.48,RB[(i++*2+1)%3])});yield}},
 *2(R){for(const [x,h,c,k,q] of[[15,13,1,0,4],[41,11,3,1,0],[66,12.6,0,2,0],[119,12.4,2,0,5],[144,11,1,1,1],[169,13,0,2,1],[195,12,3,0,3]]){if(k!==1)for(let i=-2;i<3;i++)bl(x+i*2.4,21,14+R()*5,i*4.6,k?1.7:2.6);
   if(k===1){put(gyp(q),x,11);fan(x,18,2,16,.1)}else if(k)for(const [a,b,s,f] of[[-4.6,10,.86,-1],[5,9.4,.86,1],[-1,13.6,.94,-1],[6.4,14.6,.8,1]])put(free(q),x+a,b,s,0,f);else for(const [a,b] of[[-7,7],[7,6.4],[0,4.6],[-3.8,11.6],[4,12],[10,12.6],[-10,12.8]])stem(tu(q),x+a,b,x+a*.5,.86+R()*.1,a*.035+(R()-.5)*.14);tub(x,24,h,c);yield}
  const C=TI[1],K='M100 26C111 24 110 13 98 15.6';D(0,K,C[4],2);D(0,K,C[2],1.2);D(lg(78,14,88,28,C[1],C[2],C[3]),'M88 28C84 25 81.4 21 79 15.4L81 14.4C83 18 85 21 88 22.4Z',C[4]);O(79.4,14.4,2.6,1.3,C[4],-.5);O(79.1,14,2.2,.95,C[1],-.5);tub(94,16,14.6,1)},
 *3(R){for(const [x,c,s] of[[16,0,1],[43,2,.94],[71,3,1.06],[100,0,.96],[128,2,.94],[156,1,1.04],[186,0,1]]){fan(x,20,8,3.6,.42,1);tub(x,17,10,4);put(leaf(0),x-8,20.4,.95,PI-.35);put(leaf(0),x+8,20.4,.95,.35);put(hyd(c),x,10.4+(1-s)*9,s,(R()-.5)*.3);yield}},
 *4(R){box(0,0,BW,BH,lg(0,12,0,30,'#643','#b86'));for(const k of[0,2,3,4]){const x=6+k*42;box(x-1.4,13,37.8,18,'#fed');box(x,14,35,15.6,lg(0,14,0,30,'#fec','#fd9','#ea6'));for(let i=0;i<3;i++){const X=x+6.4+i*11,q=(i+k)%3;fan(X,24,3,2.4,.7);for(const a of[-2.6,2.6,0])put(q?rose((k+i)%5,i%2*2):tu((k+i)%6),X+a,a?21.6:19.6,.46,a*.06);tub(X,6,4.6,[3,0,1][q],29.8)}yield}
  box(0,12,BW,6,lg(0,12,0,18,'#2119','#2110'));for(let i=20;i-->0;)D(i&1?lg(0,0,0,18,'#ffe','#fed','#dba'):lg(0,0,0,18,'#7b9','#497','#375'),`M${i*10.5} 0h10.5v12.6a5.25 5.25 0 0 1-10.5 0Z`,'#2435');box(0,9.4,BW,.7,'#2224');
  D(0,'M54 10v8M78 10v8','#431',.8);box(47.6,16.6,37,13.4,'#421');box(48.4,17.2,35.4,12,lg(0,17,0,29,'#a74','#742'));gr(R,48,17,24,12,6);G.font='900 10px sans-serif';G.textAlign='center';G.fillStyle='#fec';G.fillText('꽃집',66,26.7)},
 *5(R){for(const [x,w,c] of[[22,36,3],[61,32,0],[99,36,1],[138,34,3],[177,38,0],[213,30,1]]){const a=w/2,E=`M${x-a} 19.6Q${x} 21.6 ${x+a} 19.6`;for(const f of[0,1])put(gyp(f),x+a*(f-.5),10,.8);fan(x,18,7,w*.14,.4);[[-.36,8],[.36,8.4],[-.12,5.6],[.13,6],[-.25,13.4],[.02,12.4],[.27,13.6]].forEach(([a,b],k)=>put(carn(k===2||k===6?4:c,k&1),x+a*w,b,.9+R()*.12,R()*6));
   O(x+1,30.9,a*.92,1.1,SH);G.save();G.clip(D('#742',E+`L${x+a*.86} 29Q${x} 33 ${x-a*.86} 29Z`));for(let r=0;r<4;r++)for(let q=-9;q<10;q++){const X=x+q*2.5+(r&1)*1.25;put(sp('wv',4,3,()=>O(0,0,1.55,1.05,lg(-1.5,-1.2,1,1.2,'#fda','#d95','#852'))),X,22.2+r*2.7)}box(x-a,19,w,13,lg(x-a,0,x+a,0,'#fec2','#fec0','#4108'));G.restore();D(0,E,'#852',2.4);G.setLineDash([.4,2.1]);D(0,E,'#eb8',1.2);G.setLineDash([]);yield}},
 *6(R,v){for(const [x,c] of[[12,0],[30,2],...v>6?[[48,3],[65,0]]:[],[82,1],[100,3],[118,0],[136,2],[154,1],[172,4],[190,0],[208,1]]){fan(x,19,5,4,.6,1);const n=c>2?7:5;for(let i=0;i<n;i++){const q=i/n*6.3+x,k=i?1:0;put(pan(c),x+cos(q)*6.4*k,12+sin(q)*4.6*k,.94,(R()-.5)*.5)}tub(x,15,9.4,4);yield}
  v<7&&at(56,30.4,0,1,1,()=>{const K='#632',Q='#e95',E='#544',t='M14.4-3C12 .6 3 .4-4-1.6';O(1,.4,16,1.3,SH);G.save();G.clip(D(lg(-8,-15,10,0,'#ffe','#fec','#ca7'),'M-13 0C-17-10-9-15.6 1-15.4 11-15.4 17-9.6 15.6-3 15-.4 13 .2 9 .2Z',K,.8));D(Q,'M0-16C2-10 7-7 17-6V-17ZM11 1C10-3 13-5 18-5V1Z');D(E,'M-7-16C-5-11-1-10 2-12L3-17Z');G.restore();D(0,t,K,4);D(0,t,Q,3.2);
   D(lg(-16,-13,-5,0,'#ffe','#fed','#eca'),'M-16.6-9.4-16.4-13.8-12.6-11.8Q-10.6-12.3-8.4-11.8L-5-14.4-4.4-9.8C-3-6.4-4.4-1.4-10.4-1.2-16.8-1.2-18.4-6-16.6-9.4Z',K,.4);D(Q,'M-16.4-9.6-16.2-13.4-12.8-11.6C-13.4-9.8-14.6-9-16.4-9.6Z');D(E,'M-8.4-11.7-5.2-14-4.7-9.6C-6.6-9-8-10-8.4-11.7Z');D(0,'M-14.8-6.6q1.3 1.3 2.6 0M-8.8-6.6q1.3 1.3 2.6 0M-10.5-4.4q-.9 1-1.8.3M-10.5-4.4q.9 1 1.8.3',K,.45);O(-10.5,-4.9,.7,.5,'#e78')})}},
bush=()=>sp('bg',BW,BH,()=>{const R=rs(8);G.translate(-BW/2,-BH/2);box(0,0,BW,BH,lg(0,0,0,BH,'#233','#253','#432'));for(let i=80;i-->0;)put(leaf(1),R()*BW,3+R()*18,.8+R()*.5,-PI/2+(R()-.5)*2.4)}),
// 윗면 [간격,크기,여유,꽃,색]
T=[[8.4,1,4,tu,0,1,2,0,3],[9.4,.92,5,rose,0,2,4,1,3],[8.4,1,5,tu,4,3,5],[17,.74,9,hyd,0,1,2],[7.4,1,3,pan,3,4],[9.4,.92,5,carn,3,0,1,4],[8.2,1,4,pan,0,1,2,3]],
JT=(v,w=BW)=>['flwT'+v+'.'+w,w+DX+10,34,function*(){const R=rs(v*9+w/15),[s,z,m,F,...C]=T[min(v,6)],q=min(1,.4+w/30),n=max(1,round((w-m)/s)),e=min(m,w/2);let r=0;G.translate(5,28);for(const t of[.94,.62,.32,.03]){for(let i=n*1.6;i>0;i--)put(leaf(i%3>1?1:0),4+R()*max(0,w-8)+DX*t,-DH*t-1-R()*4*q,.8*q,-PI/2+(R()-.5)*1.8);for(let i=0;i<n;i++)put(F(C[(i+r*2)%C.length],i&1),e+(n>1?i/(n-1):.5)*(w-e*2)+(i%(n-1)?(R()-.5)*s*.4:0)+DX*t,-DH*t-(4.2+R()*2.6)*q,z*q*(.86+R()*.18),(R()-.5)*.4);r++;yield}}],
PT=['M.1 1.1C-.7.8-1.2-.1-.9-.7-.5-1.2.6-1.2.95-.6 1.2.1.7.8.1 1.1Z','M.1 1.1C-.1.4-.3-.2-.8-.8-.3-1.2.6-1.1.95-.6 1.2.1.7.8.1 1.1Z'].map(d=>new Path2D(d)),PC=[RO[3],TU[0],RO[1],TU[3],TU[1],RO[4]],
I=(m,s,n,x,y,w,h)=>{const d=A.dpr;if(abs(n/d-w)+abs(m.height/d-h)<1.2){x=pxr(x);y=pxr(y);w=n/d;h=m.height/d}A.cx.drawImage(m,s,0,n,m.height,x,y,w,h)},
JF=(v,p)=>['flower'+v+(p?'p':''),BW,BH+OV,function*(){const R=rs(v+5),x=v*53%110+24,z=!v;put(bush(),BW/2,BH/2,1,0,v&1?-1:1);yield*L[min(v,6)](R,v);box(0,0,BW,6,lg(0,0,0,6,'#1026','#1020'));wood(0,30.2,BW,3.8);gr(R,0,30.6,BW,3,16);
  D(0,`M${x} 31.6q14-2 24 .4 9 ${z?'1.4 13-1':'2 8 8'}`,'#474',.6);for(let i=0;i<13;i++)put(leaf(i%3?0:2),x+min(i*2.9,z?99:31+(i&1)),31.4+(z||i<9?0:(i-8)*2)+(i&1?z?.6:1.5:-1),.34+R()*.16,(i&1?1:-1)*(.5+R()));if(p)rib(BX[v],RB[v%3]);bar(0,0,BH)}],F=(v,p)=>cp(JF(v,p)),
side=(v,p)=>pic('flwS'+v+!!p,DX+3.2,BH+DH+.6,g=>on(g,()=>{const m=F(v,p),k=m.width/BW;g.save();g.transform(1,-DH/DX,0,1,3.2,DH);g.drawImage(m,105*k,0,25*k,BH*k,0,0,DX,BH+.6);box(0,0,DX,BH+1,'#1025');box(DX-2.2,0,2.2,BH+1,'#742');g.restore();bar(0,DH,BH+1)})),
TD=[JF(0),JT(0)];for(const v of[1,2,3,4,5,7,0,6])TD.push(JF(v),JT(v),JF(v,1));
let lean=0,qn=0,pb=0,np=0;const up=new WeakMap();
const K={n:7,bitG:.34,
 draw(b,X,Y,w,h,mov){np=0;const {cx:c,S,T}=A,a=b.f%14,v=a==6?7:a%7,wait=A.phase=='idle',no=(wait||T<2)&&!rd(JT(1));for(let i=no?2:1;i--&&mov&&TD[0]&&(wait||no||T>.6&&++qn&1);)mk(TD[0],1).o&&TD.shift();
  if(no){A.faces(X,Y,w,h,'#7a6','#364');c.fillStyle='#585';return c.fillRect(X,Y,w,h)}
  const u=h/BH,B=b.w,k=B<60?max(1,round(B)):round(B/15)*15,W=k+DX+10,q=w/k/S,f=F(v,b.p),e=side(v,b.p);
  I(f,0,round(B*f.width/BW),X,Y,w,u*(BH+OV));A.faces(X,Y+1,w,h-1,'#374','#742',1);I(e,0,e.width,X+w-3.2*S,Y-DH*S,(DX+3.2)*S,h+(DH+.6)*S);
  if(mov)pb=0;else if(!b.vx){if(pb&&pb.f===b.f-1)up.set(pb,b);pb=b}
  const n=!mov&&up.get(b);let l=0,r=W;if(n){const z=k/B,t=(B-n.w)/2,i=(n.x-b.x+t)*z,j=(b.x-n.x+t)*z;if(j>.5)l=max(0,W-j-31);else r=i>.5?min(W,i+29):0}
  if(r){const m=cp(JT(v,k),k<BW),j=m.width/W;l=round(l*j);r=round(r*j)-l;if(mov)lean+=(b.dir*.16+sin(T*5)*.05-lean)*.12;
   if(!mov&&abs(q-1)<.002)I(m,l,r,X+(l/j-5)*S,Y-28*u,r/j*S,34*u);else{c.save();c.transform(q*S,0,(q-1)*DX/DH*S+(mov?lean*u:0),u,X,Y);c.drawImage(m,l,0,r,m.height,l/j-5,-28,r/j,34);c.restore()}}},
 bit(c,s,p){if(++np>26)return;const [b,a,d]=PC[p.i%6];c.scale(s*1.25,s*(.6+.7*abs(cos(p.t*5+p.i))));c.fillStyle=d;c.fill(PT[0]);c.fillStyle=p.i%3?a:b;c.fill(PT[1])}};
return K}
