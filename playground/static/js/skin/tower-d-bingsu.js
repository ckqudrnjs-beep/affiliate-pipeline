/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 하늘 탑 블록 '빙수 탑'(2027-07-26): 층마다 간 얼음과 고명. 딱 맞은 층은 시럽이 흘러내린다
(window.NRS=window.NRS||{})['tower-d-bingsu']=A=>{
const {BW,BH,DX,DH,OV,pic,rs,pxr}=A,{PI,cos,sin,abs,max,min,round,ceil}=Math,P=s=>s.split(' ').map(q=>q.match(/.../g).map(h=>'#'+h));
let G;
const lg=(...a)=>A.lg(G,...a),O=(...a)=>A.oval(G,...a),box=(x,y,w,h,f)=>{G.fillStyle=f;G.fillRect(x,y,w,h)},
rg=(x,y,r0,r,c)=>{const l=G.createRadialGradient(x,y,r0,x,y,r);c.forEach((v,i)=>l.addColorStop(i/(c.length-1),v));return l},
D=(f,d,s,w=.25)=>{const p=new Path2D(d);if(f){G.fillStyle=f;G.fill(p)}if(s){G.strokeStyle=s;G.lineWidth=w;G.stroke(p)}return p},
at=(x,y,r,a,b,f)=>{G.save();G.translate(x,y);G.rotate(r);G.scale(a,b);f();G.restore()},
// 고명은 크게 한 번 그려(sp) 찍는다(put)
on=(g,f)=>{const o=G;G=g;g.lineCap=g.lineJoin='round';g.imageSmoothingQuality='high';f();G=o},cv=(w,h)=>{const c=document.createElement('canvas');c.width=ceil(w);c.height=ceil(h);c.g=c.getContext('2d');return c},
M={},sp=(i,w,h,f,q=5)=>{const c=M[i]||=cv(q*w,q*h);if(!c.a){c.a=w;c.b=h;on(c.g,()=>{if(q>4){G.scale(q,q);G.translate(w/2,h/2)}f()})}return c},
// 큰 그림 J=[이름,폭,높이,그리기]: 놀 때 배율로 한 장면에 한 조각(yield)씩 미리 구워 둔다
RC={},rd=J=>RC[J[0]]?.o,{width:sw,height:sh}=screen,Q=min(4,(sw>sh*1.2?sh/400:min(sw/360,sh/560))*min(2,devicePixelRatio)),mk=([i,w,h,f],one)=>{const c=RC[i]||=cv(w*Q,h*Q);if(!c.j){c.j=f();c.g.scale(c.width/w,c.height/h)}
 while(!c.o){on(c.g,()=>c.o=c.j.next().done);if(one)break}return c},
 cp=(J,n)=>pic(J[0],J[1],J[2],(g,w,h)=>on(g,()=>n?[...J[3]()]:g.drawImage(mk(J),0,0,w,h))),
put=(c,x,y,k=1,r=0,f=1)=>at(x,y,r,k*f,k,()=>G.drawImage(c,-c.a/2,-c.b/2,c.a,c.b)),
// 간 얼음의 밝기 IT: 잡음 언덕에 얼음 조각을 뿌려 왼쪽 위에서 비춘다. 층마다 다른 자리를 떼어 흰 얼음에 색(IC)이 스민다
nz=(c,d,s)=>{const R=rs(s),T=Float32Array.from({length:9973},R);return(x,y=0)=>{x/=c;y/=d;const i=x|0,j=y|0,u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),k=i+j*157,q=k=>T[k%9973];return(q(k)*(1-a)+q(k+1)*a)*(1-b)+(q(k+157)*(1-a)+q(k+158)*a)*b}},
n1=nz(34,20,1),n2=nz(9,7,2),n4=nz(3.6,3.2,4),n5=nz(26,9,5),n6=nz(21,9,8),n7=nz(6,9,9),
IC=P('9cecefdefefffff eb5fd7fe9feafff 7a4ac7ce9eebfff d68e9bfbcfdefff c98dbaecbfedfff ba6dc9ec9fedfff 5bd8cebdfdeffff').map(c=>c.map(c=>[1,2,3].map(i=>parseInt(c[i],16)*17))),SM=[.88,.6,.46,0,.32,.45];
let IT;const FW=1272,FH=132,JI=['ice',1,1,function*(){const n=FW*FH,h=new Float32Array(n),t=new Uint8ClampedArray(n),R=rs(3);
 for(let i=0;i<n;i++){if(i%3e4<1)yield;const x=i%FW,y=i/FW|0;h[i]=.5*n1(x,y)+.24*n2(x,y)+.2*n4(x,y)}
 for(let k=16e3;k-->0;){if(k%3e3<1)yield;const X=R()*FW,Y=R()*FH,s=1+R()**4*5,a=R()*6.3,p=cos(a),q=sin(a),e=.08+R()*.22+R()**9;for(let y=Y-s|0;y<Y+s;y++)for(let x=X-s|0;x<X+s;x++){const u=(x-X)*p+(y-Y)*q;if(abs(u)+abs((y-Y)*p-(x-X)*q)*1.5<s){const i=y*FW+x;h[i]+=e*(1+u/s);if(k%14<1)t[i]=200}}}
 for(let i=0;i<n;i++){if(i%3e4<1)yield;const x=i%FW,y=i/FW|0,e=(h[i+FW+1]||0)-h[i];t[i]+=145+e*(e>0?293:127)+n1(x,y)*102+R()*15-max(0,y-80)*1.5}
 IT=t}],raw=v=>sp('r'+v,BW,44,()=>{IT||mk(JI);const m=G.createImageData(630,FH),d=m.data,F=IC[v+1],o=v*5%7*107;
 for(let y=0,i=0;y<FH;y++)for(let x=0;x<630;x++,i++){const t=IT[y*FW+x+o]/64,k=t|0,f=t-k,a=IC[0][k],b=IC[0][k+1],A=F[k],B=F[k+1],q=SM[v]+(1-SM[v])*max(0,1-y/(12+95*n5(x+v*640,y)));for(let c=0;c<3;c++)d[i*4+c]=(a[c]+(b[c]-a[c])*f)*(1-q)+(A[c]+(B[c]-A[c])*f)*q;d[i*4+3]=255}
 G.putImageData(m,0,0)},3);
const chip=(R,x,y,s)=>{for(const f of['#7bd3','#fff']){const p=()=>(R()-.5)*s;D(f,`M${x-s+p()} ${y+p()}L${x+p()} ${y-s*.6+p()} ${x+s+p()} ${y+p()} ${x+p()} ${y+s*.6+p()}`);x-=.12;y-=.22}},
ice=(v,R)=>{let d=`M0 0H${BW}V35`,X=BW,Y=35;const E=[];for(let x=BW;x>-3;x-=1.3+R()*2.4){const y=34+3*n7(x*2.4+v*80)+R()*1.9;d+=`Q${X} ${Y} ${(x+X)/2} ${(y+Y)/2}`;E.push([X=x,Y=y])}
 G.save();G.clip(D('#fff',d+'H0Z'));G.drawImage(raw(v%6),0,0,BW,44);G.restore();
 for(let i=300;i-->0;)chip(R,R()*BW,R()*36,.14+R()*R()*.62);for(const [x,y] of E)if(R()<.6)chip(R,x,y-1+R()*1.6,.3+R()*.7)},
// 떡 0~3, 망고 4, 젤리 5~8 [윗면, 왼면, 오른면, 테두리]
CU=P('fffeeedcca98 fdefabd78b56 de9ac6795573 ec8fedb84952 fe8fb3f92e81 f9ae35b13801 cf96c4383261 ffafd4d92b70 adf4ad27b148'),
cube=k=>sp('c'+k,14,15,()=>{const [a,b,c,e]=CU[k],R=rs(k+2),S='M0-5.2 4.6-2.6V2.9L0 5.6-4.6 2.9V-2.6Z';at(.8,1.3,0,1,1,()=>D('#1244',S,'#1244',2));D(e,S,e,k==4?1.1:1.5);
 D(lg(-3,-5,3,0,'#fff',a,a),'M0-5.2 4.6-2.6 0 .1-4.6-2.6Z',a,1);D(lg(-4,-2,0,6,b,b,c),'M-4.6-2.6 0 .1V5.6L-4.6 2.9Z',b,1);D(lg(1,-2,4,5,c,c,e),'M4.6-2.6 0 .1V5.6L4.6 2.9Z',c,1);
 D(0,'M-4.4-2.3 0 .3 4.4-2.3M0 .3V5','#fff6',.5);
 if(k<3)O(-.8,-3.3,2.4,1.1,'#fffc');
 else if(k<4)for(let i=90;i-->0;)O((R()-.5)*10,(R()-.5)*11.4,.24,.2,i%3?'#a637':'#fffa');
 else{D(0,'M-3.9-2.7-.4-4.7M-4.4-1.2V1.2','#fffd',.7);D(k>4?'#fff5':'#fd66','M3.9-.6V2.6L.8 4.4Z');if(k<5)D(0,'M-3.6 0q1.4 1 2.6 2.6M-3.4 1.6q1 .6 1.8 1.6','#fff6',.35)}}),
ball=k=>sp('o'+k,12,18,()=>{O(.9,1.6,4.6,4.3,'#1244');if(k){D(0,'M.2-3.4Q.6-6.6 3-8.4','#573',.9);O(0,0,4.6,4.4,rg(-1.4,-1.6,.4,6.4,['#f99','#e13','#a02','#501']));O(-1.6,-1.7,1.3,.9,'#fffc',-.6);O(1.6,2.2,1.6,.7,'#f886',-.5)}else{O(0,0,4.6,4.3,rg(-1.3,-1.5,.5,6,['#fff','#fefcf8','#e6ddd2','#a98']));O(-1.4,-1.7,1.3,.8,'#fff',-.5)}}),
// 딸기(1 은 단면)
berry=h=>sp('b'+h,16,18,()=>{const S='M0 6.8C-3.6 5.8-6.8.6-5.7-3-4.9-5.6-2-6 0-4.9 2-6 4.9-5.6 5.7-3 6.8.6 3.6 5.8 0 6.8Z',R=rs(4);at(.8,1.2,0,1,1,()=>D('#1244',S));
 if(h){D(rg(-1,-1,1,7.4,['#f67','#e23','#b12']),S,'#912',.4);at(0,-.1,0,.8,.8,()=>D(rg(0,-.8,.4,6.6,['#fff','#fed','#fbb','#f67','#e34']),S));for(let i=22;i-->0;){const a=i*.2856;D(0,`M${sin(a)*1.5} ${-cos(a)*2-.4}L${sin(a)*4} ${-cos(a)*4.3}`,'#fff7',.3)}O(0,-.6,.9,2.1,'#fcb');O(0,-.6,.45,1.5,'#fff');for(let i=16;i-->0;){const a=i*.393+.2;O(sin(a)*5,-cos(a)*5+.4,.24,.36,'#fe9',a)}}
 else{D(rg(-1.8,-2.2,.5,8.6,['#f98','#e23','#b12','#701']),S,'#701',.4);for(let y=-2.6,j=0;y<5.6;y+=1.9,j++)for(let x=-4.6+(j&1)*1.15;x<5;x+=2.3)if(abs(x)<5.4-max(0,y)*.85){O(x,y+.12,.5,.62,'#8018');O(x,y,.28,.42,'#fe9')}O(-2.5,-2.2,.9,1.7,'#fff8',.5);for(let i=5;i-->0;)at(0,-4.7,(i-2)*.62,1,1,()=>D(lg(0,0,0,-3.4,'#483','#8c5'),'M-.9.6C-1.6-1.6-.6-2.8 0-3.6.6-2.8 1.6-1.6.9.6Z','#352',.2))}}),
bean=k=>sp('e'+k,7,6,()=>{G.rotate(k*1.05);O(.4,.7,2.3,1.6,'#1016');D(lg(-1.6,-1.7,1.5,1.7,'#c65','#823','#311'),'M-2.2.2C-2.3-1.5-.9-1.8.2-1.7 1.7-1.7 2.4-.7 2.2.4 2 1.7.7 1.6 0 1.5-1 1.8-2.1 1.4-2.2.2Z','#201',.2);O(-.7,-.75,.8,.34,'#fdcb',-.4)}),
nut=()=>sp('n',9,6,()=>{O(.5,.8,3.5,1.9,'#1244');O(0,0,3.6,2,'#a73');O(-.1,-.15,3.2,1.65,lg(-2,-2,2,2,'#fff','#fec','#eb8'));D(0,'M-2.2.1Q0-.7 2.2 0','#c96',.25)}),
// 아이스크림
SC=P('ffdfd9c84 dfabd7684 fdefabc56 ffdfd9c84 feceb8a63 effaef59c'),
scoop=v=>sp('s'+v,24,22,()=>{const [a,b,c]=SC[v],R=rs(v+4);O(1,6,9.6,4,'#1245');let d='';for(let i=0;i<=26;i++){const t=i*.2417,q=i%2?.94:1.04;d+=(d?'L':'M')+cos(t)*9.4*q+' '+(5+sin(t)*3.2*q)}D(lg(-8,0,8,8,a,b,c),d+'Z',c,.3);
 O(0,-.6,7.9,7.7,rg(-2.6,-3.6,.8,11.6,['#fff',a,b,c]));for(let i=46;i-->0;){const t=R()*6.3,q=R()*7,x=cos(t)*q,y=sin(t)*q-.6,l=1+R()*2.4;D(0,`M${x-l} ${y+R()}Q${x} ${y-1.2} ${x+l} ${y+R()}`,i%2?c+'7':'#fff9',.3+R()*.3)}}),
mint=()=>sp('m',14,10,()=>{for(const r of[.5,-2.5,-1.1])at(0,2,r,1,1,()=>{D(lg(0,-2,6,2,'#4a5','#9d6'),'M0 0C1.6-2.8 4.6-2.8 6.4-.6 4.8 1.8 1.8 2 0 0Z','#264',.25);D(0,'M.6-.1Q3-.9 5.6-.6M2-.5l.8-1M3.4-.8l.7-.8M2.2-.3l1 1M3.6-.6l.8.9','#dfb8',.22)})}),
// 고명 [간격, 놓기]
beans=(R,x,y)=>{for(let n=4;n-->0;)put(bean(R()*3|0),x+(R()-.5)*5,y+(R()-.5)*5,.95+R()*.3)},
RW=[
 [8.6,(R,x,y,i)=>{put(cube(4),x,y,.86+R()*.36,(R()-.5)*1.3);if(i%7===3)put(mint(),x+4,y-1,1.05,R()-.5)}],
 [3.4,(R,x,y,i)=>{beans(R,x,y);if(i%11>8)put(ball(0),x+1,y-1.4,1+R()*.14)}],
 [10.8,(R,x,y,i)=>put(berry(i%4===1?0:1),x,y,.95+R()*.2,(R()-.5)*1.5)],
 [3,(R,x,y,i)=>{beans(R,x,y);if(i%9===5)put(cube(i/9%3|0),x+1,y-1,1+R()*.12,(R()-.5)*.9)}],
 [6.4,(R,x,y,i)=>i%3?put(nut(),x,y+R()*3-1,1+R()*.3,(R()-.5)*2.4):put(cube(3),x,y,1.08+R()*.16,(R()-.5)*.7)],
 [9.2,(R,x,y,i)=>i%8===4?put(ball(1),x,y-1,1.1,(R()-.5)*.5):put(cube(5+(i*3+(R()*2|0))%4),x,y,.86+R()*.26,(R()-.5)*1.1)]],
row=(v,R,a,b,y,lo,z=1)=>{let i=R()*30|0;const [s,f]=RW[v%6];for(let x=a+R()*min(s*z,b-a)*.6;x<b;x+=s*z*(.82+R()*.36)){const Y=y(x)+(R()-.5)*2.6*z;if(!lo||Y<lo(x))at(x,Y,0,z,z,()=>f(R,0,0,i++))}},
low=(v,x)=>4+22*n6(x*3+v*777)**1.6+4*n7(x*3+v*99),
// 시럽
SY=P('fd7fa1c60 9b4573231 f78d13801 fffffedcb a57731420 bef4ad05a'),
syrup=(v,p)=>{const R=rs(v+31),[a,b,c]=SY[v%6],Y=x=>[-5,-2.5,0,2.5,5].reduce((s,q)=>s+low(v,max(0,x+q))/5,(p?3:1.4)+2*n7(max(0,x)*4+500));let h='',x=-3,X0=x,Y0=Y(x),d='M-3 0V'+Y0;const to=(x,y)=>{d+=`Q${X0} ${Y0} ${(X0+x)/2} ${(Y0+y)/2}`;X0=x;Y0=y};
 while(x<BW+4){const s=(p?7:18)+R()*(p?22:44),X=x+s,w=1.5+R()*1.7,y=Y(X),l=min((p?6:3)+R()*(p?18:6),39.4-w*1.2-y),e=y+l,z=X+w*2.4,g=s=>[[1.2,y+.3],[1,y+2],[.8,y+l*.5],[.7,y+l*.7],[1.1,e-w],[1.1,e],[1.1,e+w*1.5]].map(q=>X+s*w*q[0]+' '+q[1]);for(let u=x+3;u<X-w*2.4;u+=3)to(u,Y(u));
  d+=`Q${X0} ${Y0} ${X-w*2.4} ${Y(X-w*2.4)}C${g(-1)},${g(1).reverse()},${z} ${Y0=Y(z)}`;X0=z;
  h+=`M${X-w*.45} ${y+1}Q${X-w*.5} ${y+l*.6} ${X-w*.6} ${e}`;x=z}
 d+='V0Z';for(const w of[10,7,4.4,2.4])D(0,d,b+'1',w);at(.7,.9,0,1,1,()=>D('#1244',d));D(lg(0,4,0,34,a,b,b,c),d,c+'9',.35);D(0,h,'#fffb',.55)},
JF=(v,p)=>['bingsu'+v+(p?'p':''),BW,BH+OV,function*(){const R=rs(v+5),lo=x=>low(v,x);raw(v%6);yield;ice(v,R);yield;syrup(v,p);
  for(let y=2;y<30;y+=RW[v%6][0]>5?6.4:4){if(y%8>5)yield;row(v,R,4,206,()=>y,lo)}yield;
  for(let i=260;i-->0;){const x=R()*BW;chip(R,x,low(v,x)+R()*4,.2+R()*.5)}
  box(0,0,BW,7,lg(0,0,0,7,'#1233','#1230'))}],F=(v,p)=>cp(JF(v,p)),
I=(m,s,n,x,y,w,h)=>{const d=A.dpr;if(abs(n/d-w)+abs(m.height/d-h)<1.2){x=pxr(x);y=pxr(y);w=n/d;h=m.height/d}A.cx.drawImage(m,s,0,n,m.height,x,y,w,h)},
SD=P('ca89b8b9aabcba99bc')[0],side=(v,p)=>pic('bgsS'+v+!!p,DX+1,BH+DH+4,g=>on(g,()=>{const m=F(v,p),k=m.width/BW;g.transform(1,-DH/DX,0,1,1,DH);const q=()=>g.drawImage(m,103.5*k,0,26.5*k,m.height,-1,0,DX+1,BH+OV);q();g.globalCompositeOperation='multiply';box(-1,-9,DX+1,60,SD[v%6]);g.globalCompositeOperation='destination-in';q();})),
// 윗면(폭 w: 60 아래는 1단위, 위는 15단위)
JT=(v,w=BW)=>['bgsT'+v+'.'+w,w+DX+10,62,function*(){const R=rs(v*9+w/15),m=v%6,H=min(1,w/80),Z=min(1,.34+w/40),E=min(5,w*.24),u=x=>-8*H*sin(PI*max(0,min(1,x/w))),[a,b,c]=SY[m];G.translate(5,44);
 let d='M0 1';for(let x=1;x<=w;x+=3)d+=`L${x} ${(1.6+2.6*n7(x*3)+R())*Z}`;d+=`L${w+DX} ${-DH+1}`;for(let x=w;x>=0;x-=3)d+=`L${x+DX} ${-DH+u(x)-(2+2*n7(x*3+90)+R())*H}`;
 G.save();G.clip(D('#fff',d+'Z'));G.drawImage(raw(m),0,30,630,102,-2,-DH-12,BW+DX+4,38);box(0,-30,w+DX,40,lg(0,-22,0,6,'#fff7','#fff0'));for(let i=w;i-->0;)chip(R,R()*(w+DX),4-R()*26,.2+R()*.6);G.restore();yield;
 const pour=(o,f,l)=>{let q='';for(let x=6,i=0;x<w-4;x+=5.2,i++){const t=i%2?.12:.86;q+=(i?`Q${x-1+DX*(1-t)} ${-DH*(1-t)+u(x)-2} `:'M')+`${x+DX*t} ${-DH*t+u(x)-1.4+o}`}D(0,q,f,l)};
 let i=0;for(const t of[.92,.62,.34,.1,0]){if(i==2){yield;pour(.8,c+'9',1.9);pour(0,b,1.7);pour(-.35,a,.6)}row(v,R,E+DX*t,w-E*.8+DX*t,x=>t?-DH*t+u(x-DX*t)*(1-abs(t-.5))-(i>2?0:2.2)*Z:(7*n7(x*4+v*50)-.4)*Z,x=>w<60||n6(x*4+i*200+v*99)>[.36,.36,.36,.56,.16][i]?99:-99,Z);i++}
 if(w>70){const x=w/2+DX/2,y=-DH/2-15;put(scoop(m),x,y+3,1.28);const [q,o,k,e]=[[mint(),-7,1.2,0],[ball(0),-9,.95,0],[berry(0),-10,1.05,.25],[ball(1),-8,1.15,0],[cube(3),-9,1.05,.2],[ball(1),-8,1.15,0]][m];put(q,x+1,y+o,k,e)}}],topIm=(v,w)=>cp(JT(v,w),w<BW),
puff=()=>sp('p',44,20,()=>at(0,0,0,1,.42,()=>O(0,0,21,21,rg(0,0,0,21,['#fff8','#fff4','#fff0'])))),
// 맨 아래층: 쟁반, 놋그릇, 숟가락
JB=['bgsB',264,88,function*(){raw(0);yield;const R=rs(8),e=(y,r,q,s=0)=>`M${113-r} ${y}A${r} ${q} 0 0 ${s} ${113+r} ${y}`,au=(x,X)=>lg(x,0,X,0,...P('852c93eb5ffdeb5b83a72b83da4fe9da4a72741420')[0]),n='#3a2008';G.translate(20,50);
 D(lg(0,18,0,30,'#6d4022','#a56c3e'),'M1 30 18 18H226L209 30Z',n,.7);for(let i=9;i-->0;)D(0,`M${4+i*1.4} ${29-i*1.2}q${60+R()*90} ${R()*2-1} ${170+R()*32} 0`,'#4a281488',.35);
 D(lg(0,30,0,34,'#d29a62','#84522d'),'M1 30H209V34H1Z',n,.5);D('#5a341c','M209 30 226 18V22L209 34Z',n,.5);O(119,26,84,4.4,'#1c0c0488');
 O(113,-3,126,12.5,'#7d5314');D(0,e(-3.4,125.4,12.2,1),au(-13,239),2.4);
 G.save();G.clip(D('#fff',e(-3,123,11)+e(-3,123,11,1)));G.drawImage(raw(0),0,0,630,132,-12,-18,250,40);G.restore();yield;G.save();G.translate(-5,-44);yield*JT(0)[3]();G.restore();yield;
 row(0,R,1,225,x=>11*Math.sqrt(1-((x-113)/123)**2)-7);
 D(au(70,156),'M70 23V27.6A43 3.4 0 0 0 156 27.6V23Z',n,.7);const B='M-13-3C-9 13 22 25 69 26H157C204 25 235 13 239-3A126 12.5 0 0 1-13-3Z';D(au(-13,239),B,n,.8);
 G.save();G.clip(D(lg(0,4,0,27,'#fff0','#3a1c0499'),B));for(let y=1;y<24;y+=.9)D(0,e(y,129-y*y*.085,12.5-y*.2),R()<.5?'#fff3':'#5203',.3+R()*.3);for(const y of[3,5])D(0,e(y,122,12.5),'#6419',.6);G.restore();
 D(0,e(-3,126,12.5),n,5.6);D(0,e(-3,126,12.5),'#b98228',4.4);D(0,e(-3.7,126,12.4),au(-13,239),2);
 const S='M152 28.3Q178 26.6 188 27C193 24.2 207 24.2 208 27.2 207 30.2 193 30.2 188 28Q178 28.4 152 29.3Z';at(.5,1,0,1,1,()=>D('#1c0c0455',S));D(au(150,209),S,n,.5);O(198.6,27.2,7,1.7,'#7d5314aa')}],
// 굽는 차례: 그릇, 1층 앞·위·딱 맞은 앞, 2층…
TD=[JI,JB];for(let i=0;i<36;i++){const v=(i/3+1|0)%12;TD.push(i%3==1?JT(v):JF(v,i%3))}
let lean=0,qn=0,pb=0,np=0;const up=new WeakMap(),born=new WeakMap();
const K={n:12,bitG:.8,
 draw(b,X,Y,w,h,mov){np=0;const {cx:c,S,T}=A,v=b.f%12,j=!b.f&&!mov,wait=A.phase==='idle',no=(wait||T<2)&&!rd(JT(1));for(let i=no?2:1;i--&&mov&&TD[0]&&(wait||no||T>.6&&++qn&1);)mk(TD[0],1).o&&TD.shift();
  if(no){A.faces(X,Y,w,h,'#fff','#bad6ee');c.fillStyle='#e6f3fd';return c.fillRect(X,Y,w,h)}
  if(j){const m=cp(JB),u=h/BH;return I(m,0,m.width,X-20*S,Y-50*u,264*S,88*u)}const f=F(v,b.p),e=side(v,b.p),u=h/BH,H=u*(BH+OV),B=b.w,k=B<60?max(1,round(B)):round(B/15)*15,W=k+DX+10,q=w/k/S;
  // 찬 김
  if(mov){G=c;for(let i=0;i<5;i++){const t=(T*.42+i*.37)%1;c.globalAlpha=.75*sin(t*PI);put(puff(),X+w*(.12+.19*i)-b.dir*t*12*S,Y+h+(t*15-3)*S,S*(.8+t*.7)*min(1,w/S/90))}c.globalAlpha=1}
  I(e,0,e.width,X+w-S,Y-DH*S,(DX+1)*S,h+(DH+4)*S);
  // 딱 맞은 층은 시럽이 흘러내린다
  let t=9;if(b.p&&!mov){t=born.get(b);if(t===undefined)born.set(b,t=T);t=(T-t)*2.2}
  const o=t<1.6?F(v,0):f,z=f.width/BW;I(o,0,round(B*z),X,Y,w,H);
  if(t<1.6){c.save();c.beginPath();c.moveTo(X,Y);for(let i=0;i<=w;i+=3*S){const u=i/S;c.lineTo(X+i,Y+H*max(.12,min(1,t*(.8+.24*sin(u*.31+b.f)+.2*sin(u*.13))-.1)))}c.lineTo(X+w,Y);c.clip();I(f,0,round(B*z),X,Y,w,H);c.restore()}
  // 윗면은 위층이 안 덮은 데만 그린다
  if(mov)pb=0;else if(!b.vx){if(pb&&pb.f===b.f-1)up.set(pb,b);pb=b}
  const n=!mov&&up.get(b);let l=0,r=W;if(n){const z=k/B,t=(B-n.w)/2,i=(n.x-b.x+t)*z,j=(b.x-n.x+t)*z;if(j>.5)l=max(0,W-j-31);else r=i>.5?min(W,i+29):0}
  if(r){const m=topIm(v,k),j=m.width/W;l=round(l*j);r=round(r*j)-l;if(mov)lean+=(b.dir*.05+sin(T*5)*.012-lean)*.12;
   // 기울기는 두고 폭만 q 배
   if(!mov&&abs(q-1)<.002)I(m,l,r,X+(l/j-5)*S,Y-44*u,r/j*S,62*u);else{c.save();c.transform(q*S,0,(q-1)*DX/DH*S+(mov?lean*u:0),u,X,Y);c.drawImage(m,l,0,r,m.height,l/j-5,-44,r/j,62);c.restore()}}},
 bit(c,s,p){if(++np>26)return;const [a,b]=BC[p.i%5];c.scale(s,s*(.7+.4*abs(cos(p.t*5+p.i))));c.fillStyle=a;c.fill(PT[0]);c.fillStyle=b;c.fill(PT[1])}},
PT=['M-1 .1-.5-.8 .6-.9 1.1 0 .5.9-.6.8Z','M-1 .1-.5-.8 .6-.9 .1.1-.6.8Z'].map(d=>new Path2D(d)),BC=P('acefff c12f77 acefff f90fe7 511a54');
return K}
