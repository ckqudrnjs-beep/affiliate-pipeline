/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 게이머 면허증 테두리 '단풍 책갈피'(2027-10-04): 누렇게 바랜 헌책 종이 테 안에 갈색 책 천, 코팅한 단풍잎 책갈피와 술 달린 끈
(window.NRS=window.NRS||{})['pixelcard-fr-maple']=A=>{
const {sr}=A,T=6.28319,{sin,cos,pow,round,max,min,abs,hypot}=Math;
let S=1;const R=(a=1,b=0)=>b+(a-b)*sr(S++),J=k=>(R()-.5)*2*k; // 늘 같은 난수
const cv=(w,h,k)=>{const c=document.createElement('canvas'),g=c.getContext('2d');c.width=w*k;c.height=h*k;g.scale(k,k);return[c,g]};
const stops=(k,q)=>{q.forEach((c,i)=>k.addColorStop(i/(q.length-1),c));return k};
const rg=(g,r,q,x=0,y=0)=>stops(g.createRadialGradient(x,y,0,x,y,r),q),lg=(g,x,y,X,Y,q)=>stops(g.createLinearGradient(x,y,X,Y),q);
const at=(g,x,y,a,f)=>{g.save();g.translate(x,y);g.rotate(a);f();g.restore()};
const oval=(g,x,y,a,b,c,t=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,t,0,T);g.fill()};
const pen=(g,c,w,p)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';p?g.stroke(p):g.stroke()};
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const loop=P=>{const n=P.length,g=new Path2D;g.moveTo(...mid(P[n-1],P[0]));P.forEach((p,i)=>g.quadraticCurveTo(...p,...mid(p,P[(i+1)%n])));g.closePath();return g};
const line=(g,P,c,w)=>{const n=P.length;g.beginPath();g.moveTo(...P[0]);for(let i=1;i<n-1;i++)g.quadraticCurveTo(...P[i],...mid(P[i],P[i+1]));g.lineTo(...P[n-1]);pen(g,c,w)};
const poly=P=>{const p=new Path2D;P.forEach(q=>p.lineTo(...q));p.closePath();return p};
const box=(x,y,w,h,r,p=new Path2D)=>{p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);p.closePath();return p};
/* 단풍잎: 일곱 갈래, 갈래마다 톱니와 잎맥. 잎자루는 아래(+y) */
const maple=(g,x,y,r,a,c)=>at(g,x,y,a,()=>{const N=[[-2.2,.4],[-1.42,.76],[-.68,.95],[0,1.04],[.68,.93],[1.4,.74],[2.18,.38]].map(([b,l])=>[b+J(.05),l*r*R(1.04,.96),J(.05)]),
 q=([b,l,k],t,s)=>{const d=l*(.3+.7*t)*(l<r*.5?1:1),z=b+k*t*t;return[sin(z)*d+cos(z)*s,-cos(z)*d+sin(z)*s]},W=(l,t)=>l*(.118+.35*t)*pow(1-t,1.05),P=[],H=[];
 N.forEach(m=>{const l=m[1],n=l<r*.5?4:8,E=[];for(const s of [-1,1]){const e=[];for(let j=0;j<n;j++){const t=j/n;e.push(q(m,t+.02,s*W(l,t)),q(m,t+.72/n,s*(W(l,t+.62/n)+l*.022)))}s<0?E.push(...e):E.push(q(m,1.02,0),...e.reverse())}P.push(...E);H.push([m,E.slice(n*2)])});
 const p=poly(P);line(g,[[0,-r*.04],[r*.03,r*.4],[-r*.06,r*.86]],c[3],r*.036);oval(g,-r*.06,r*.86,r*.032,r*.026,c[3]);
 g.fillStyle=rg(g,r*1.02,c,0,-r*.02);g.fill(p);g.save();g.clip(p);
 for(let i=0;i<9;i++){const b=R(T),d=R(r*.85),z=r*R(.34,.12);at(g,cos(b)*d,sin(b)*d-r*.1,0,()=>{g.fillStyle=rg(g,z,[['#ffcf4a70','#ffcf4a00'],['#8c101470','#8c101400'],['#ff7a2a66','#ff7a2a00']][i%3]);g.fillRect(-z,-z,z*2,z*2)})}
 for(const [m,E] of H){g.fillStyle='#5c080c3d';g.fill(poly([[0,0],...E]))} // 잎맥 한쪽은 그늘
 for(const m of N){const l=m[1],n=l<r*.5?3:7;for(let j=0;j<n;j++)for(const s of [-1,1]){const t=.04+j/n*.86+J(.02);line(g,[q(m,t,0),q(m,t+.07,s*W(l,t)*.55),q(m,t+.17,s*W(l,t+.1)*1.02)],'#6e0c1080',r*.009)}line(g,[[0,0],q(m,.3,J(r*.01)),q(m,.97,0)],'#6a0c10c0',r*.022);line(g,[[-r*.004,-r*.006],q(m,.3,-r*.006),q(m,.9,-r*.003)],'#ffb06a90',r*.009)}
 for(let i=0;i<14;i++)oval(g,J(r*.8),J(r*.7)-r*.1,r*R(.014,.005),r*R(.012,.005),'#4a0c0890');g.restore();pen(g,'#7a1410a0',r*.012,p)});
/* 은행잎: 부채꼴, 물결 끝, 가운데 갈라짐, 나란한 맥 */
const ginkgo=(g,x,y,r,a,c)=>at(g,x,y,a,()=>{const n=26,e=i=>{const t=i/n,b=(t-.5)*2.5,k=1+.035*sin(i*1.9)+.025*sin(i*3.7)-(abs(t-.5)<.045?.3:0)-pow(abs(t-.5)*2,4)*.12;return[sin(b)*r*k,-cos(b)*r*k*.86]},P=[[0,r*.1],[-r*.13,-r*.05],[-r*.5,-r*.2]];for(let i=0;i<=n;i++)P.push(e(i));P.push([r*.5,-r*.2],[r*.13,-r*.05]);const p=loop(P);
 line(g,[[0,0],[r*.03,r*.4],[-r*.08,r*.95]],c[2],r*.05);g.fillStyle=rg(g,r,c);g.fill(p);g.save();g.clip(p);for(let i=.5;i<n;i+=.62){const q=e(i),k=(i/n-.5)*.24*r;line(g,[[k*.2,0],[k+q[0]*.42,q[1]*.45],[q[0]*.99,q[1]*.99]],i%3<1.2?'#a8701c70':'#c98a2059',r*.012)}
 for(let i=0;i<5;i++)oval(g,J(r*.8),-r*R(.85,.4),r*R(.12,.04),r*R(.08,.03),'#9a5c1c2e',R(3));g.restore();pen(g,'#9a6a1c90',r*.018,p)});
/* 떡갈나무 잎: 둥근 물결 가장자리, 나란한 곁맥 */
const oak=(g,x,y,r,a,c)=>at(g,x,y,a,()=>{const n=7,W=t=>r*(.08+.42*pow(sin(3.1416*pow(t,1.35)),.8)),X=t=>[r*1.7*t,sin(t*2.6)*r*.09],P=[];for(const s of [-1,1]){const e=[];for(let i=0;i<n;i++){const t=(i+.3)/n;e.push([X(t)[0],X(t)[1]+s*W(t)*1.2],[X(t+.45/n)[0],X(t+.45/n)[1]+s*W(t+.45/n)*.6])}s<0?P.push([0,0],...e,[r*1.76,sin(2.6)*r*.09]):P.push(...e.reverse())}const p=loop(P);
 line(g,[[r*.1,0],[-r*.12,r*.02],[-r*.34,r*.1]],c[1],r*.07);g.fillStyle=lg(g,0,-r*.5,r*.4,r*.5,c);g.fill(p);g.save();g.clip(p);for(let i=0;i<n;i++)for(const s of [-1,1]){const t=(i+.02)/n;line(g,[X(t),[X(t+.06)[0],X(t+.06)[1]+s*W(t)*.5],[X(t+.13)[0],X(t+.13)[1]+s*W(t+.08)*1.05]],'#4e280e80',r*.02)}line(g,[0,.3,.6,1].map(X),'#4e280eb0',r*.036);for(let i=0;i<7;i++)oval(g,R(r*1.6),J(r*.4),r*R(.07,.02),r*R(.05,.02),'#3a1c0a59',R(3));g.restore();pen(g,'#4a260ea0',r*.02,p)});
/* 꼰 끈과 술 */
const cord=(g,P,w)=>{line(g,P,'#123f38',w+1);line(g,P,'#2f8f7c',w);g.setLineDash([w*.7,w*.8]);line(g,P,'#8fe0c8',w*.45);g.setLineDash([])};
const tassel=(g,x,y,l,a)=>at(g,x,y,a,()=>{const w=l*.13;for(let i=0;i<34;i++){const s=(i*.618%1-.5)*2,d=l*R(1,.9);line(g,[[s*w*.5,l*.2],[s*w*1.25+J(.6),l*.42],[s*w*1.15+J(1.4),d]],['#1f6c5d','#2f8f7c','#4fb39c','#267a69','#7fd6bf'][i%5],l*.02)}
 oval(g,0,l*.13,w*.72,l*.1,rg(g,w*1.2,['#a4ecd8','#3c9f8a','#174a41'],-w*.3,l*.09));for(let i=0;i<3;i++)line(g,[[-w*.56,l*(.2+i*.025)],[0,l*(.212+i*.025)],[w*.56,l*(.2+i*.025)]],i%2?'#fff0b0':'#d9a83c',l*.02);oval(g,0,l*.01,w*.36,w*.34,rg(g,w*.5,['#8fe0c8','#2f8f7c','#17564b'],-w*.1,-w*.1))});
const bead=(g,x,y,r)=>oval(g,x,y,r,r*.86,rg(g,r*1.5,['#b4f2de','#3c9f8a','#15473d'],x-r*.35,y-r*.4));
/* 코팅한 책갈피: 비닐 두 장 사이에 눌린 잎들(L)과 속지(k), 위쪽에 구멍 */
const mark=(g,x,y,w,h,a,L,k)=>at(g,x,y,a,()=>{const p=box(-w/2,-h/2,w,h,w*.1),H=-h/2+w*.15,z=min(3.6,w*.05);p.moveTo(z,H);p.arc(0,H,z,0,T);g.fillStyle=lg(g,-w/2,-h/2,w/2,h/2,['#ffffff3c','#ffffff16','#ffffff2a']);g.fill(p,'evenodd');
 if(k){const m=min(6,w*.075),q=box(-w/2+m,-h/2+w*.3,w-m*2,h-w*.3-m,3);g.fillStyle=lg(g,-w/2,-h/2,w/2,h/2,k);g.fill(q);g.save();g.clip(q);for(let i=0;i<w*h/250;i++){const X=J(w/2),Y=J(h/2),b=R(T),l=R(16,5);line(g,[[X,Y],[X+cos(b)*l*.5+J(3),Y+sin(b)*l*.5+J(3)],[X+cos(b)*l,Y+sin(b)*l]],i%3?'#fffdf0b0':'#b48a5080',.7)}g.restore();pen(g,'#8a643466',.6,q)}
 L.forEach(([f,...q])=>f(g,...q));g.save();g.clip(p,'evenodd');for(const [u,v,c] of [[-.2,.1,'#ffffff30'],[.18,.25,'#ffffff1c'],[.62,.9,'#ffffff16']]){g.fillStyle=c;g.fill(poly([[w*u,-h],[w*v,-h],[w*(v-.8),h],[w*(u-.8),h]]))}g.restore();
 pen(g,'#ffffff30',w*.03,box(-w*.48,-h/2+w*.02,w*.96,h-w*.04,w*.09));pen(g,lg(g,-w/2,-h/2,w/2,h/2,['#fffffff0','#ffffff58','#ffffffb8']),.9,p);
 for(const [c,l,u,v] of [['#8a6420',z*.9,0,T],['#e2bd62',z*.62,0,T],['#fff6cc',z*.3,3.2,4.9]]){g.beginPath();g.arc(0,H,z*1.25,u,v);pen(g,c,l)}});
/* 무늬 한 칸(되풀이): 책 천과 헌 종이 */
const tile=(n,f)=>{const [c,g]=cv(n,n,1),I=g.createImageData(n,n);for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4)f(I.data,i,x,y);g.putImageData(I,0,0);return c};
let TC,TP;const tiles=()=>{if(TC)return;let k=7;const N=()=>(k=k*16807%2147483647)/2147483647-.5,th=[...Array(128)].map(N);
 TC=tile(192,(D,i,x,y)=>{const a=x/3|0,b=y/3|0,o=a+b&1,u=x%3-1,v=y%3-1,e=(o?th[a]:th[b+64])*.9-(o?u*u:v*v)*.42-(o?v*v:u*u)*.1+.24+N()*.35;D[i]=D[i+1]=D[i+2]=e>0?255:0;D[i+3]=abs(e)*(e>0?24:66)});
 TP=tile(256,(D,i)=>{const e=N()*12;D[i]=240+e;D[i+1]=222+e;D[i+2]=182+e;D[i+3]=255});const g=TP.getContext('2d');for(let i=0;i<70;i++){const x=R(256),y=R(256),b=R(T),l=R(12,3);for(const X of [0,-256])for(const Y of [0,-256])line(g,[[x+X,y+Y],[x+X+cos(b)*l*.5+J(2),y+Y+sin(b)*l*.5+J(2)],[x+X+cos(b)*l,y+Y+sin(b)*l]],i%2?'#9a6c3a1c':'#fffae638',.8)}};
const RED=['#ffb23e','#f26a22','#d8321c','#b01c18'],GOLD=['#e9d25a','#f6c52c','#e8a41e'],BROWN=['#d99a4e','#b06e30','#7c4419'],ORG=['#ffd45a','#f9a02a','#ea6a1c','#b8421a'];
// 책 속 글: 한 줄이 초상화 옆 여백에 들어가는 짧은 시(왼쪽 22줄, 오른쪽 22줄)
const TXT='가을이 깊어/오래된 책방/앞마당에도/단풍이 쌓였다.//가장 붉은 잎/하나를 골라/읽던 책 사이/가만히 끼웠다.//책장을 덮자/바람 소리가/조금 멀어지고/마른 잎 냄새가/종이에 스몄다.//창가에서는/은행잎 하나가/천천히 돌다/내려앉았다.///겨울이 와서/눈이 쌓여도/이 쪽을 펴면/그날의 햇살이/그대로 있다.//함께 걷던 길/웃던 얼굴들/손등에 앉던/노란 그림자.//잎은 말라도/빛은 남아서/다음 가을까지/이 자리를/지키고 있다.//그러니 부디/여기서부터/다시 읽을 것.'.split('/');
const art=(g,w,h)=>{S=5;tiles();const wide=w>h,sq=w===h,[p,b]=cv(w,h,.25);
 const spot=(x,y,r,c,k,X=1,Y=1)=>at(b,x,y,0,()=>{b.scale(X,Y);b.fillStyle=rg(b,r,[k,k*.7,k*.24,0].map(z=>`rgba(${c},${z})`));b.fillRect(-r,-r,r*2,r*2)});
 const raw=(t,f)=>{g.save();g.fillStyle=g.createPattern(t,'repeat');g.scale(.5,.5);f();g.restore()};
 const put=(L,a,x,y)=>{const s=S,F=g=>L.forEach(([f,...q])=>f(g,...q));b.clearRect(0,0,w,h);F(b);b.setTransform(1,0,0,1,0,0);b.globalCompositeOperation='source-in';b.fillStyle='#120804';b.fillRect(0,0,w,h);b.globalCompositeOperation='source-over';b.setTransform(.25,0,0,.25,0,0);g.globalAlpha=a;g.drawImage(p,x,y,w,h);g.globalAlpha=1;S=s;F(g)};
 const say=(t,x,y,z,al='left',c='#4a2c14b8')=>{g.font=z+'px "Nanum Myeongjo",AppleMyungjo,Batang,serif';g.textAlign=al;g.fillStyle=c;g.fillText(t,x,y,sq?74:w)};
 // 헌 종이: 가장자리가 누렇게 바래고 얼룩이 앉았다
 raw(TP,()=>g.fillRect(0,0,w*2,h*2));
 b.fillStyle='#fff';b.fillRect(0,0,w,h);for(let i=0;i<8;i++)pen(b,'#c08a4a16',3+i*(wide?3:8),box(0,0,w,h,2));for(let i=0;i<46;i++){const z=R();spot(z<.5?R(w):i%2?R(40):w-R(40),z<.5?(i%2?R(40):h-R(40)):R(h),i%5?R(5,1.4):R(40,18),'158,98,44',i%5?R(.6,.25):.2)}
 g.globalCompositeOperation='multiply';g.drawImage(p,0,0,w,h);g.globalCompositeOperation='source-over';
 // 오른쪽과 아래로 보이는 책장 겹
 for(let i=0;i<5;i++){const o=.8+i*1.45,k=7-o;for(const [c,z,e] of [['#7a5024b0',.55,0],['#fff0c880',.6,.7]]){line(g,[[w-o-e,k],[w-o-e+J(.4),h*R(.4,.2)],[w-o-e+J(.4),h*R(.8,.6)],[w-o-e,h-o]],c,z);line(g,[[w-o,h-o-e],[w*R(.8,.6),h-o-e+J(.4)],[w*R(.4,.2),h-o-e+J(.4)],[k,h-o-e]],c,z)}}
 if(sq)TXT.forEach((t,i)=>say(t,i<22?30:539,97+i%22*17,11.5));
 if(wide){const q=(a,b)=>TXT.slice(a,b).filter(t=>t).join(' ');say(q(0,9),w/2,13.5,10,'center');say(q(22,32),w/2-40,h-8.6,10,'center');say('104',w-112,h-8.6,10)}else{say('104',w/2,h-11,12,'center');say('단풍 책갈피',w/2,sq?15:25,12,'center')}
 if(wide){const x=19,y=19,X=w-38,Y=h-38;
  b.fillStyle=lg(b,0,0,w,h,['#5a2426','#42191d','#2c1115','#35151a','#4c1d20']);b.fillRect(0,0,w,h);for(let i=0;i<26;i++)spot(R(w),R(h),R(120,40),i%2?'20,6,10':'130,56,46',.2,1.6,.7);
  for(let i=0;i<5;i++){b.fillStyle='#10040630';b.fillRect(x,y,X,3+i*3);b.fillRect(x,y,3+i*3,Y)}
  g.drawImage(p,x/4,y/4,X/4,Y/4,x,y,X,Y);raw(TC,()=>g.fillRect(x*2,y*2,X*2,Y*2));
  g.fillStyle='#9a6e3c';g.fill(poly([[x-1.4,y-1.4],[x+X+1.4,y-1.4],[x+X,y],[x,y],[x,y+Y],[x-1.4,y+Y+1.4]]));g.fillStyle='#fdf0cc';g.fill(poly([[x+X+1.4,y+Y+1.4],[x+X+1.4,y-1.4],[x+X,y],[x+X,y+Y],[x,y+Y],[x-1.4,y+Y+1.4]]));
  pen(g,lg(g,0,0,w,h,['#f8dc8c','#a8742c','#e8be62','#8c5c20','#f0cc78','#b07c30','#ffe6a0']),1.2,box(20.6,20.6,w-41.2,h-41.2,2));
  put([[cord,[[779,149],[786,159],[789,186]],2],[mark,708,140,87,170,1.69,[[maple,5,12,46,-1.1,RED],[ginkgo,-18,59,16,-2.2,GOLD]],['#fdf3da','#f3e2ba','#e6cf9e']],[cord,[[779,149],[791,142],[796,161],[790,188]],2],[cord,[[790,186],[784,214],[789,260],[781,306],[783,346]],2.6],[bead,790,188,3],[tassel,783,344,86,.04],[ginkgo,25,461,22,-.5,GOLD],[ginkgo,54,488,13,1.1,GOLD],[oak,744,489,19,-.3,BROWN],[maple,520,468,25,.62,ORG]],.6,1.6,2.8);
 }else if(sq)put([[cord,[[571,330],[566,344],[570,358]],2.2],[mark,578,212,88,262,3.2,[[maple,2,30,44,3.1,RED],[ginkgo,-10,-54,24,2.6,GOLD],[maple,16,96,19,3.6,ORG]]],[cord,[[571,330],[578,344],[570,358]],2.2],[cord,[[570,356],[566,370],[573,380],[571,392]],3],[bead,570,358,3.4],[tassel,571,388,88,.03],[ginkgo,64,408,42,-.35,GOLD],[ginkgo,94,470,24,.9,GOLD],[maple,64,214,40,-.5,ORG],[oak,250,626,24,-.1,BROWN],[maple,600,622,17,.7,RED]],.55,1.8,3);
 else put([[cord,[[578,316],[574,328],[578,340]],1.8],[mark,577.6,212,40,220,3.13,[[maple,0,4,26,3.1,RED],[ginkgo,0,-55,20,2.8,GOLD],[maple,0,74,18,3.5,ORG]],['#2f6152','#1f4639','#2a5648']],[cord,[[578,316],[583,328],[578,340]],1.8],[cord,[[578,338],[573,356],[582,386],[577,420]],2.6],[bead,578,340,2.8],[tassel,577,416,78,.02],[maple,17,258,14,-1.2,ORG],[ginkgo,25,216,22,-.4,GOLD],[oak,27,476,19,-1.75,BROWN],[ginkgo,16,496,12,2.3,GOLD],[maple,22,640,21,.3,ORG],[maple,25,772,25,-.5,RED],[ginkgo,32,810,27,.55,GOLD],[ginkgo,80,843,17,1.2,GOLD],[oak,120,846,16,.12,BROWN],[maple,574,664,15,2.4,ORG],[ginkgo,579,626,20,.5,GOLD],[maple,566,838,20,-.4,RED]],.55,1.6,2.8);
 const k=wide?25:sq?46:37,F=poly([[k,0],[k*.96,k*.5],[k,k],[k*.5,k*.96],[0,k]]);g.save();g.shadowColor='#1c0a02a0';g.shadowBlur=7;g.shadowOffsetX=g.shadowOffsetY=3;g.fillStyle=lg(g,k/2,k/2,k,k,['#b98a4e','#f3dcaa','#ecd09a','#d3a868']);g.fill(F);g.restore();line(g,[[k,0],[k/2,k/2],[0,k]],'#7a5024a0',.8);
 const wear=(l,v)=>Array.from({length:l/4|0},(_,i)=>{const e=[l-i*4,.5+.4*sin(i*.21)+abs(J(.7))+(R()<.02?1.6:0)];return v?e.reverse():e}); // 닳은 가장자리
 g.globalCompositeOperation='destination-out';g.fillStyle='#000';for(const P of [[[0,0],[k,0],[0,k]],[[w-7.5,0],[w,0],[w,7.5]],[[0,h-7.5],[0,h],[7.5,h]],[[0,-9],[w,-9],...wear(w,0)],[[-9,0],[-9,h],...wear(h,1)]])g.fill(poly(P));g.globalCompositeOperation='source-over'};
return{c1:'#ff9a4a',c2:'#ffd27a',bg1:'#4a1d20',bg2:'#260f13',nw:304,art}};
