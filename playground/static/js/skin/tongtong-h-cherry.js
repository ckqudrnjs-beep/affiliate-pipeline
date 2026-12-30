/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 통통 네온런 배경 '벚꽃길'(2027-03-22): 해 질 녘 강변. 겹겹 산과 강 건너 벚나무 줄, 노을 비친 강의 오리배, 강둑의 능수벚나무와 버드나무, 길가의 큰 벚나무·난간·커피 트럭·정류장. 꽃잎이 바람에 진다
(window.NRS=window.NRS||{})['tongtong-h-cherry']=A=>{
const {hash,q2,mix,lgr,hkc,softS,glo,atop,putS,tileS,fit,beat,band,bandS,foot,wideW,near,rowS,airPass,airT}=A,PI=Math.PI,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
// 짧은 붓: 타원, 네모, 이어 그은 선과 면(점이 넷·여섯이면 굽은 마디), 물건 자리로 옮긴 좌표(s 가 1, 위가 +)
const el=(g,c,x,y,a,b=a,r=0,s=0,e=7)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,s,e);g.fill()},rc=(g,c,...r)=>{g.fillStyle=c;g.fillRect(...r)},tr=(g,P)=>{g.beginPath();P.forEach((q,i)=>i?q.length>4?g.bezierCurveTo(...q):q.length>2?g.quadraticCurveTo(...q):g.lineTo(...q):g.moveTo(...q))},ln=(g,w,c,...P)=>{tr(g,P);g.strokeStyle=c;g.lineWidth=w;g.stroke()},sh=(g,c,...P)=>{tr(g,P);g.fillStyle=c;g.fill()},un=(g,x,y,s,f,k=1)=>{g.save();g.translate(x,y);g.scale(s,-s*k);f();g.restore()};
const tx=(g,c,t,x,y,z)=>{g.fillStyle=c;g.font='900 '+z+'px sans-serif';g.textAlign='center';g.fillText(t,x,y)};
// 꽃·잎 덩이의 색(그늘 → 햇빛): 0 뒤쪽 그늘 꽃, 1 보통 꽃, 2 햇빛 든 꽃, 3 새잎 난 연둣빛 나무, 4 먼 산 솔빛, 5 흰 조팝나무
const mid=(a,b)=>'#'+[1,3,5].map(i=>(parseInt(a.substr(i,2),16)+parseInt(b.substr(i,2),16)+513>>1).toString(16).slice(1)).join(''),PK=[['#664a8c','#7d589b','#8f66a6','#aa7ab2'],['#855c9f','#b179b2','#d999bf','#efbdd0'],['#ab74ae','#dc9fc0','#f4c3d2','#ffe6e0'],['#56607c','#7d9080','#a9bd86','#d6dea0'],['#4a3d74','#5a5084','#6d6893','#8783a4'],['#8f8abb','#c0b9dc','#ebe3f2','#fffafb']].map(p=>[p[0],mid(p[0],p[1]),p[1],mid(p[1],p[2]),p[2],mid(p[2],p[3]),p[3]]);
// 꽃송이(꽃잎 다섯 장)와 버들잎. 어두운 것부터 일곱 겹으로 모아 칠한다
const fl=(g,X,Y,r,b)=>{for(let j=0;j<5;j++){const e=b+j*1.2566,p=X+Math.cos(e)*r*.56,q=Y+Math.sin(e)*r*.56;g.moveTo(p+r*.45,q);g.arc(p,q,r*.45,0,7)}},lf=(g,X,Y,r,b)=>{g.moveTo(X,Y);g.ellipse(X,Y,r*.36,r*1.3,(b-3)*.16,0,7)},fs=(g,c,P,f=fl)=>{g.fillStyle=c;g.beginPath();for(const p of P)f(g,...p);g.fill()},lay=()=>{const L=PK[0].map(()=>[]);L.add=(t,...p)=>L[cl(Math.round(t),0,6)].push(p);return L},rnd=n=>()=>hash(n++);
// 꽃가지 한 덩이: 작은 꽃이 들쭉날쭉 모여 오른쪽 위(해 쪽)는 환하고 왼쪽 아래는 그늘진다. v 모양 셋. 한 번 그려 두고 찍는다
const BL=(k,v,z=1)=>hkc('chB'+k+v+z,A.T*1.24*z,A.T*.92*z,(g,w,h)=>{const L=lay(),n=k&&k<3?84:56;for(let i=0;i<n;i++){const a=i*2.4+v*1.7,q=Math.sqrt((i+.5)/n)*(.76+.24*Math.sin(a*2+v*2.1)+.12*Math.sin(a*5+v)+.3*(hash(i*7+v*31)-.5)),x=Math.cos(a)*q,y=Math.sin(a)*q;L.add(2.9+x*1.7-y*2.8+(hash(i*11+v)-.5)*4,w*(.5+x*.41),h*(.5+y*.4),w*(.032+.024*hash(i*5+v)),hash(i*3+v)*6)}
 L.forEach((P,j)=>{fs(g,PK[k][j],P);if(k&&k<3&&j>3)for(const [X,Y,r] of P)if(r>w*.043)el(g,j>5&&k>1?'#ee9db6':'#c97aa8',X,Y,r*.17)})});
// 낱꽃 한 송이(빛 일곱에 돌린 것 둘씩). 굵은 가지에 하나둘 앉힌다
const ON=(t,z)=>hkc('chF'+t+z,A.T*.13*z,A.T*.13*z,(g,w)=>{fs(g,PK[1][t>>1],[[w/2,w/2,w*.48,t]]);if(t>7)el(g,'#c97aa8',w/2,w/2,w*.08)});
// 늘어진 가지 한 다발: 어깨에서 넘어와 길이가 제각각인 가지로 떨어진다. 위는 꽃이 두툼하고 끝으로 갈수록 가늘고 성기다(k 3 은 버들잎)
const SG=(k,v)=>hkc('chG'+k+v,A.T*.9,A.T*1.8,(g,w,h)=>{const R=rnd(v*140+k*9),u=A.T,L=lay();for(let j=0;j<11;j++){const o=(j+R())/11-.5,a=w*(.5+o*(.3+.3*R())),X=w*(.5+o*.94),y0=h*(.045+.26*o*o+.07*R()),l=y0+h*(.22+.68*Math.pow(R(),1.1)),my=y0-h*.06*R();ln(g,u*.009,k>2?'#60686280':'#82547e73',[a,y0],[X,my,X,l]);for(let t=0;t<1;t+=u*(k>2?.042:.04+.02*R())/l){const c=1-t,m=t>.04&&t<.28&&k<3&&j%2?2:1;for(let q=0;q<m;q++)L.add(3+(k?0:1)+o*3.4-t*.8+(R()-.5)*5.2,q2(a,X,X,t)+(R()-.5)*u*(.03+.1*c*c),q2(y0,my,l,t)+(R()-.5)*u*.05,u*(k>2?.05:.02+.024*c)*(.6+.75*R()),R()*6)}}L.forEach((P,j)=>fs(g,PK[k][j],P,k>2?lf:fl))});
// 뼈대: 줄기가 그대로 굵은 가지로 이어지고, 다른 굵은 가지는 높이를 달리해 갈라진다. 갈라질 때마다 굵기를 나누고 반대쪽으로 꺾인다(키 1 단위). 한 번만 셈한다
const SK={},bones=(sd,le,M,w0)=>SK[sd]||(SK[sd]=(()=>{const R=rnd(sd*97),B=[],C=[];
 const go=(p,a,w,l,d)=>{const st=.026;let [x,y]=p[p.length-1],sg=R()>.5?1:-1,nx=l*(d<2?.2:.18)+.02;for(let t=st;t<=l;t+=st){const z=t/l;
   if(d===1)a+=((Math.cos(a)>0?-.2:-PI+.2)-a)*st*1.5*z;else a+=(Math.cos(a)>0?1:-1)*st*(z>.5?1.7:-.3);
   a+=(R()-.5)*(d>1?.5:.24);x+=Math.cos(a)*st;y+=Math.sin(a)*st;
   if(t>nx&&d<4&&z<.94){const q=.3+.25*R();go([[x,y,w]],a+sg*(.5+.45*R()),w*Math.sqrt(q)*1.08,(l-t)*(.52+.3*R())+.07,d+1);a-=sg*.14;w*=Math.sqrt(1-q*.75);sg=-sg;nx=t+l*(d<2?.12:.2)*(.7+.6*R())}
   w=Math.max(.0022,w*(1-st*1.5));p.push([x,y,w]);if((d>1&&z>.3||z>.5)&&p.length%3===0)C.push([x,y])}
  B.push([d,p]);C.push([x,y])};
 let a=-PI/2+le,x=0,y=0;const p=[[0,0,w0]],tl=Math.max(...M.map(q=>q[0]));for(let t=0;t<tl;t+=.02){a+=(R()-.5)*.14-le*.04;x+=Math.cos(a)*.02;y+=Math.sin(a)*.02;p.push([x,y,w0*(1-.3*t/tl)])}
 M.forEach(([h,b,l,q],i)=>{const j=Math.min(p.length-1,Math.round(h/.02));if(i)go([p[j].slice(0,2).concat(w0*q)],b,w0*q,l,1)});go(p.slice(),M[0][1],w0*M[0][3],M[0][2],0);
 return {B,C}})());
// 가지 하나: 굵기가 줄어드는 둥근 띠. o 는 옆으로 민 몫(−1 그늘 쪽 … 1 해 쪽), k 는 굵기 몫, f 는 밑동이 벌어진 정도, z 는 띠가 서서히 나타나는 마디 수
const limb=(g,p,o,k,c,f=0,z=0)=>{const L=[],Q=[];for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],h=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/h,ny=(b[0]-a[0])/h,w=p[i][2]*(1+f*Math.exp(-i*.5)),s=nx>=0?1:-1,m=w*o*.5*s,e=w*k*.5*(z?Math.min(1,i/z):1);L.push([p[i][0]+nx*(m-e*s),p[i][1]+ny*(m-e*s)]);Q.unshift([p[i][0]+nx*(m+e*s),p[i][1]+ny*(m+e*s)])}const sm=A=>A.map((q,i)=>i&&A[i+1]?[...q,(q[0]+A[i+1][0])/2,(q[1]+A[i+1][1])/2]:q);sh(g,c,...sm(L),...sm(Q))};
// 나무 다섯: [씨앗, 기운 정도, [갈라지는 높이, 방향, 길이, 굵기 몫]…(첫째가 줄기에서 그대로 이어진다), 밑동 굵기]
const TR=[[3,.22,[[.24,-.85,.68,.8],[.17,-2.6,.62,.66],[.22,-1.85,.58,.56]],.085],[7,-.16,[[.26,-2.25,.7,.78],[.19,-.6,.6,.62],[.24,-1.4,.56,.55]],.085],[12,.1,[[.2,-1.25,.72,.75],[.16,-2.7,.6,.62],[.2,-.5,.56,.6]],.08],[21,-.25,[[.25,-1.9,.7,.8],[.2,-.7,.62,.66]],.08],[33,.15,[[.22,-.95,.66,.75],[.18,-2.45,.66,.7],[.23,-1.6,.5,.5]],.085]];
// 나무: (x,y) 밑동, s 키, i 나무 번호, bx=[왼쪽 끝,오른쪽 끝,위 끝] 안으로 맞춘다, z 꽃 덩이 크기, wp 0 벚나무 1 능수벚나무 2 버드나무(둘은 우산처럼 처진다)
const tree=(g,x,y,s,i,bx,z=1,wp=0)=>{const [sd,le,M,w0]=TR[i],{B,C}=bones(sd,le,M,w0),u=A.T*z,W=u*1.24,H=u*.92,X=C.map(q=>q[0]),x0=Math.min(...X),x1=Math.max(...X),kl=Math.min(1.2,(x-bx[0]-W*.6)/-x0/s),kr=Math.min(1.2,(bx[1]-x-W*.45)/x1/s),kt=Math.min(1.1,(y-bx[2]-H*.64)/-Math.min(...C.map(q=>q[1]))/s),f=q=>[x+q[0]*s*(q[0]<0?kl:kr),y+q[1]*s*kt-(wp?s*.5*(q[0]-(x0+x1)/2)**2*q[1]:0),(q[2]||0)*s],low=y-s*(wp?.32:.26);
 // 꼭대기 쪽 구석이 각지지 않게, 둥근 윤곽 밖(out)의 가지와 꽃은 뺀다. 가지 끝은 가늘게 빠진다
 const R=rnd(sd*31),P=[],top=Math.min(...C.map(q=>f(q)[1])),out=([a,b])=>!wp&&((a-x)/s/(a<x?x0*kl:x1*kr))**2+Math.max(0,(low-b)/(low-top)*1.5-.5)**2>1.06,V=B.map(([d,p])=>{const v=p.map(f),e=d>1?v.findIndex(q=>q[1]>low||out(q)):-1;const r=e<0?wp&&d?v.slice(0,v.length*.7):v:v.slice(0,e);r.forEach((q,i)=>q[2]*=Math.min(1,(r.length-i-.5)/7));return [d,r]}).filter(q=>q[0]<4&&q[1].length>2).sort((p,q)=>q[0]-p[0]);
 for(const q of C){const [a,b]=f(q);if(b<low&&!out([a,b])&&!P.some(p=>Math.hypot((p[0]-a)*.8,p[1]-b)<u*.28))P.push([a,b,R()])}P.sort((p,q)=>p[1]-q[1]);
 const lit=(a,b)=>(a-x)/s*1.3+(low-b)/s*1.1+(R()-.5)*.6>.38,st=(a,b,k)=>{if(wp){const l=Math.min(u*(1.25+.7*R()),(y-b)*(.66+.28*R())),e=l*(.44+.16*R());g.drawImage(SG(wp>1?3:k,R()<.5?0:1),Math.round(a-e/2),Math.round(b-l*.09),e,l)}else{const c=BL(k,Math.floor(R()*3),z);g.drawImage(c,Math.round(a-W/2),Math.round(b-H/2),c.width/A.DPR,c.height/A.DPR)}},
 lb=t=>{for(const [d,v] of V)if(t(d))limb(g,v,0,1,d>2?'#4c3052':'#35223a',d>1?.2:d?.45:.75);for(const [d,v] of V)if(d<3&&t(d)){limb(g,v,.42,.55,'#664556',d?0:.75,d?4:0);limb(g,v,.84,.15,'#d49a8c',d?0:.75,d?5:0)}};
 if(wp)lb(d=>d>1);for(const [a,b] of P)st(a-u*.12,b+u*.14,0);lb(d=>!wp||d<2);
 // 껍질: 벚나무다운 가로 숨구멍과 골
 {const v=V[V.length-1][1],k=Math.min(v.length,24);for(let i=0;i<54;i++){const j=1+Math.floor(R()*(k-2)),q=v[j],o=(R()-.5)*.8,w=q[2]*(1+.75*Math.exp(-j*.5));ln(g,s*.0035,o>.05?'#ecbeac57':'#10061680',[q[0]+(o-.1)*w,q[1]],[q[0]+o*w,q[1]+s*.003,q[0]+(o+.05+.1*R())*w,q[1]-s*.001])}}
 for(const [a,b,q] of P)if(q<.9)st(a+(R()-.5)*u*.3,b+(R()-.5)*u*.2,lit(a,b)?2:1);
 if(wp<2)for(const [d,v] of V)if(d<2)for(const [a,b,w] of v){const t=(low-b)/s*5-.12;if(t<1.2)for(let i=0;i<t*9;i++){const r=u*(.036+.028*R());g.drawImage(ON(cl(Math.round(5+(a-x)/s*5+R()*7),2,13),z),a+(R()-.5)*(w*1.5+u*.1)-r,b+(R()-.5)*u*.16-r,r*2,r*2)}}};
// 가운데 줄: 강둑에 선 나무 넷. 멀어서 푸르게 바랜다
const MD=k=>hkc('chT'+k,A.T*[4.2,3.9,4.0,3.7][k],A.T*[3.1,3.0,2.8,2.9][k],(g,w,h)=>{tree(g,w*[.46,.5,.5,.45][k],h,h*.96,[1,4,2,0][k],[0,w,0],.62,[0,2,0,1][k]);atop(g,()=>rc(g,lgr(g,0,0,0,h,'#c48ec438','#a676be5c','#7a54a694'),0,0,w,h))});
// 가로등: 굽은 팔 끝에 둥근 갓
const lamp=(g,x,y,h,u)=>{un(g,x,y,u,()=>{const D='#33233f';ln(g,.09,D,[0,0],[0,h],[0,h+.42,.5,h+.42]);ln(g,.022,'#ffcec480',[.026,.3],[.026,h]);rc(g,D,-.1,0,.2,.34);el(g,D,.62,h+.34,.3,.17,0,0,PI);el(g,'#ffe9b8',.62,h+.34,.25,.09,0,PI,PI*2)});glo(g,x+u*.62,y-u*(h+.24),u*1.1,'rgba(255,196,140,.2)')};
// 자전거: (x,y) 뒷바퀴가 땅에 닿은 자리. 바퀴살, 톱니와 사슬, 발판, 짐받이, 받침쇠로 이어 단 앞 바구니
const bike=(g,x,y,u)=>un(g,x,y,u,()=>{const R=[0,.36],F=[1.14,.36],B=[.47,.34],M='#5fcabb',D='#2b1d38',S='#d8cfe2',Q='#4a2c46',I='#ecfffacc',N='#5a2c288c',l=(w,c,...v)=>ln(g,w,c,...v),o=(P,r,w,c,a=0,b=7)=>{g.beginPath();g.arc(...P,r,a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke()};
 for(const P of [R,F]){for(let i=0;i<9;i++){const c=Math.cos(i*PI/9)*.31,s=Math.sin(i*PI/9)*.31;l(.007,'#fff0f680',[P[0]-c,.36-s],[P[0]+c,.36+s])}o(P,.335,.05,D);o(P,.3,.014,S);o(P,.03,.03,S)}
 l(.022,D,[.45,.33],[.33,0],[.4,0]);l(.02,D,[0,.405],[.47,.44]);l(.02,D,[0,.315],[.47,.24]);l(.03,D,[-.2,.76],[.3,.78]);l(.018,D,[-.14,.76],R);
 l(.055,M,R,B,[.3,.8]);l(.036,M,R,[.31,.76]);l(.06,M,B,[.97,.72]);l(.055,M,[.35,.62],[.62,.6,.955,.79]);l(.06,M,[.93,.93],[.98,.68]);l(.045,M,[.98,.68],[1.03,.5,...F]);l(.016,I,[.49,.4],[.95,.74]);l(.016,I,[.37,.645],[.62,.63,.94,.81]);o(R,.385,.032,M,.68,2.93);o(F,.385,.032,M,.78,2.68);
 l(.04,S,[.29,.82],[.265,.95]);sh(g,Q,[.42,.97],[.34,1.03,.2,.98,.1,1.03],[.06,.94,.16,.9,.42,.97]);l(.036,S,[.93,.93],[.9,1.08],[.86,1.14,.72,1.08]);l(.052,Q,[.8,1.115],[.68,1.065]);
 o(B,.1,.026,D);o(B,.03,.03,S);l(.03,S,[.37,.2],[.57,.48]);l(.045,D,[.31,.195],[.43,.195]);l(.045,D,[.51,.485],[.63,.485]);
 l(.022,D,[.94,.9],[1.06,.88]);l(.018,D,[1.2,.8],F);sh(g,lgr(g,1,0,1.44,0,'#8f5a44','#e2ac7e'),[1,1.12],[1.44,1.12],[1.36,.8],[1.07,.8]);for(let i=0;i<4;i++)l(.012,N,[1.02+i*.017,1.06-i*.07],[1.43-i*.018,1.06-i*.07]);for(let i=1;i<7;i++)l(.012,N,[1+i*.063,1.12],[1.07+i*.0415,.8]);
 for(let i=0;i<13;i++)fs(g,['#fff3f6','#f4a9c6','#a9bd86'][i%3],[[1.03+.031*i,1.17+.07*hash(i*5),.055,i]]);l(.03,'#a8705a',[.99,1.12],[1.45,1.12])});
// 조팝나무: 둥근 덤불에서 활처럼 휜 가지마다 하얀 꽃이 다닥다닥
const spir=(g,x,y,w,h,sd)=>{const R=rnd(sd),u=A.T,L=lay();for(let i=0;i<41;i++){const o=(i*4%15+R())/7.5-1,q=i<15||i>29,r=u*(i>29?.44:.5+.16*R());g.drawImage(BL(q?3:5,i%3),x+o*w*.36-r/2,y-h*(q?.2+.16*R():.5+.34*R())*(1-.5*o*o)-r*.37,r,r*.74)}
 for(let i=0;i<34;i++){const o=(R()-.5)*2,a=x+o*w*.3,b=y-h*(.35+.4*R())*(1-.5*o*o),l=u*(.3+.4*R()),X=a+(o>0?1:-1)*l*(.4+.6*R()),mx=mix(a,X,.55),my=b-l*.7,Y=b+l*(.1+.4*R());ln(g,u*.01,'#6d6a80',[a,b],[mx,my,X,Y]);for(let t=0;t<1;t+=.05)L.add(4+o-t*.6+(R()-.5)*3.6,q2(a,mx,X,t)+(R()-.5)*u*.045,q2(b,my,Y,t)+(R()-.5)*u*.045,u*(.034-.012*t)*(.7+.5*R()),R()*6)}L.forEach((P,j)=>fs(g,PK[5][j],P))};
// 까치: 난간에 앉아 긴 꼬리를 늘어뜨렸다
const bird=(g,x,y,u)=>un(g,x,y,u,()=>{const D='#231a34',V='#f6eefa';ln(g,.016,D,[-.02,0],[0,.1]);ln(g,.016,D,[.05,0],[.04,.1]);sh(g,'#2f3a68',[.08,.2],[.5,-.03],[.46,-.08],[.02,.1]);sh(g,D,[-.24,.36],[-.2,.46,-.06,.45,-.04,.34],[.06,.32,.18,.2,.16,.12],[.06,.05,-.12,.06,-.15,.2],[-.16,.27,-.19,.3,-.33,.31]);el(g,V,-.05,.13,.1,.06,-.5);el(g,V,.06,.235,.085,.032,-.55);el(g,'#fff',-.17,.375,.014)});
const NP=[
 [6.4,2.3,(g,w,h)=>{// 강가 난간과 하얀 조팝나무, 까치 한 마리
  const u=A.T;un(g,u*.1,h,u,()=>{for(let i=0;i<35;i++)rc(g,'#57425f',6.2*i/34-.014,.12,.028,.86);for(let i=0;i<6;i++){const X=1.22*i-.01;rc(g,lgr(g,X,0,X+.12,0,'#3a2946','#5b435f','#c08a86'),X,0,.12,1.12)}for(const [y,b] of [[1.03,.11],[.815,.045],[.115,.055]])rc(g,lgr(g,0,y,0,y+b,'#6a4560','#eab69c'),-.06,y,6.32,b)});
  spir(g,u*1.35,h,u*2.3,u*1.25,5);spir(g,u*5.2,h,u*1.6,u*.85,400);bird(g,u*3.75,h-u*1.14,u*.86)}],
 [6.8,4.8,(g,w,h)=>{const u=A.T;tree(g,u*3.3,h,u*4.65,0,[0,w,0]);lamp(g,u*.9,h,2.35,u)}],
 [7,4.3,(g,w,h)=>{// 나무 아래 긴 의자와 세워 둔 자전거
  const u=A.T,D='#2f2140';tree(g,u*2.65,h,u*4.1,1,[0,w,0]);un(g,u*3.45,h-u*.14,u,()=>{for(const a of [.18,1.52])ln(g,.07,D,[a,0],[a,.5],[a-.04,1.08]);for(const [y,e] of [[.99,0],[.82,0],[.65,0],[.44,.05]]){rc(g,lgr(g,0,0,1.7,0,'#8a5140','#e6a878'),-e,y,1.7+e*2,.11);rc(g,'#3c142859',-e,y,1.7+e*2,.03)}for(const a of [.12,1.58])ln(g,.045,D,[a,.5],[a-.02,.78],[a,.84,a+.12,.8])});bike(g,u*5.24,h-u*.15,u*1.08)}],
 [7.0,4.5,(g,w,h)=>{// 커피 트럭: 작은 승합차, 줄무늬 차양, 꼬마전구, 입간판
  const u=A.T,X=u*3,Y=h-u*.42,G=(x,y,r,a)=>glo(g,X+u*x,Y-u*y,u*r,`rgba(255,200,130,${a})`),W='#fff1e2',B='#8a5140',K='rgba(110,52,40,.8)';tree(g,u*1.9,h,u*4.3,2,[0,w,0]);G(1.16,1.2,1.2,.3);G(3.34,.5,.6,.5);
  un(g,X,Y,u,()=>{g.save();sh(g,lgr(g,0,0,3.4,0,'#c79aa4','#ffe6d2','#fff6e6'),[.14,0],[0,0,0,.14],[0,.72],[.05,1.7],[.07,1.95,.3,1.95],[2.5,1.95],[2.86,1.95,3.02,1.5],[3.24,.92],[3.42,.86,3.42,.6],[3.42,0]);g.clip();sh(g,lgr(g,0,0,3.4,0,'#2f7f86','#58c0b2','#8fe6cf'),[-1,-1],[-1,.74],[2.2,.74],[2.9,.74,3.6,.98],[3.6,-1]);rc(g,'#ffffffbf',0,.74,2.3,.05);rc(g,lgr(g,0,.3,0,0,'#280a3200','#280a328c'),0,0,3.5,.3);for(const a of [.72,2.72])el(g,'#2a1a36',a,.06,.4);g.restore();
   sh(g,lgr(g,2.36,1.7,3,1,'#443a72','#8f7fb8','#ffc9c4'),[2.36,1.74],[2.62,1.74],[3.08,.98],[2.36,.98]);ln(g,.02,'#32183c8c',[2.24,1.8],[2.24,.1]);ln(g,.03,'#32183cb2',[2.36,.66],[2.54,.66]);
   rc(g,'#3a2348',.3,.8,1.72,.82);rc(g,lgr(g,0,1.6,0,.8,'#ffdf9a','#ffb765'),.35,.84,1.62,.74);rc(g,K,.35,1.265,.7,.035);for(let i=0;i<4;i++)rc(g,K,.42+i*.16,1.3,.09,.1+.03*(i%2));{const S='#f7cfae',M='#4a2832',P='#35787c';el(g,M,1.47,1.17,.135,.15);el(g,M,1.33,1.09,.05,.085,.35);sh(g,W,[1.22,.8],[1.23,1.01,1.4,1.05],[1.6,1.05],[1.77,1.01,1.78,.8]);rc(g,'#e0a988',1.46,1,.09,.1);sh(g,P,[1.34,.8],[1.38,.98],[1.63,.98],[1.67,.8]);for(const a of [1.4,1.61])ln(g,.028,P,[a,.97],[a>1.5?1.57:1.44,1.055]);
   el(g,S,1.505,1.165,.105,.118);sh(g,M,[1.385,1.17],[1.38,1.31,1.5,1.3],[1.62,1.31,1.62,1.17],[1.6,1.235,1.52,1.245],[1.43,1.24,1.385,1.17]);sh(g,'#c8505e',[1.36,1.225],[1.37,1.33,1.5,1.33],[1.64,1.33,1.65,1.225],[1.5,1.27,1.36,1.225]);for(const a of [1.468,1.555])ln(g,.016,'#3a2026',[a-.014,1.165],[a,1.187,a+.014,1.165]);for(const a of [1.437,1.583])el(g,'#ee8f8299',a,1.135,.022,.014);ln(g,.014,'#b24a48',[1.49,1.115],[1.513,1.093,1.536,1.115]);
   ln(g,.075,W,[1.29,.96],[1.2,.93]);el(g,S,1.15,.935,.034)}rc(g,lgr(g,0,0,2.1,0,B,'#e8ad7c'),.18,.79,1.96,.09);for(const a of [.5,.72,1.92])sh(g,a>1?'#ff9cb8':W,[a-.06,1.06],[a+.06,1.06],[a+.045,.88],[a-.045,.88]);
   for(let i=0;i<9;i++){const a=.2+i*.214,t=.36+i*.178,c=i%2?W:'#ef7f98';sh(g,c,[t,1.84],[t+.178,1.84],[a+.214,1.46],[a,1.46]);el(g,c,a+.107,1.46,.107)}rc(g,'#46143c47',.2,1.45,1.93,.05);
   for(const x of [.72,2.72]){el(g,'#20142c',x,.06,.32);el(g,lgr(g,x-.3,.36,x+.3,-.24,'#8d84a6','#e8def0'),x,.06,.186);for(let i=0;i<5;i++)el(g,'#4a3d60',x+Math.cos(i*1.2566)*.115,.06+Math.sin(i*1.2566)*.115,.032);el(g,'#4a3d60',x,.06,.042)}el(g,'#fff3c8',3.3,.5,.08,.13);rc(g,'#4a3a58',3.1,.05,.4,.11);rc(g,'#4a3a58',-.06,.05,.26,.11);sh(g,'#e2556a',[.02,.42],[.02,.62],[.09,.62,.1,.52],[.09,.42,.02,.42]);el(g,'#fff1e2e6',1.72,.42,.2);fs(g,'#f190b4',[[1.72,.42,.14,1.57]]);el(g,'#fff1e2',1.72,.42,.035);sh(g,'#4a3a58',[2.98,1.02],[3.1,1,3.12,1.1],[3.13,1.27,3.05,1.27],[2.99,1.26,2.98,1.02])});
  un(g,u*2.35,h-u*.14,u,()=>{sh(g,B,[-.3,0],[-.22,.86],[.26,.86],[.34,0]);sh(g,'#2e3a44',[-.22,.12],[-.16,.78],[.2,.78],[.26,.12]);for(const P of [[[-.07,.61],[-.04,.47],[.08,.47],[.11,.61],[-.07,.61]],[[-.02,.65],[.02,.69,0,.74]]])ln(g,.028,W,...P)},1.2);tx(g,W,'커피',u*2.37,h-u*.51,u*.15);
  ln(g,u*.06,'#33233f',[u*.4,h],[u*.4,h-u*2.7]);const p=[u*.4,h-u*2.66],q=[u*1.85,h-u*2.12,u*3.3,Y-u*1.95];ln(g,u*.02,'#33233f',p,q);for(let i=1;i<7;i++){const x=q2(p[0],q[0],q[2],i/7),y=q2(p[1],q[1],q[3],i/7)+u*.07;G((x-X)/u,(Y-y)/u,.24,.55);el(g,'#ffeabc',x,y,u*.04,u*.055)}}],
 [7.0,4.4,(g,w,h)=>{// 버스 정류장 위로 드리운 능수벚나무
  const u=A.T,D='#3b2a4c',P='#4b3a68',V='#8f7aa8',B='#3f73d8',W='#fff';tree(g,u*5.05,h,u*4.2,4,[0,w,0],.9,1);glo(g,u*3.97,h-u*1.1,u,'rgba(255,190,170,.25)');
  un(g,u*1.1,h,u,()=>{const r=(...v)=>rc(g,...v);r('#cecefa4c',.1,.33,2.4,1.72);sh(g,'#ffecf433',[.5,2.05],[1,2.05],[.35,.33],[.1,.33],[.1,.95]);for(const a of [0,1.28,2.52,3.14])r(D,a,0,.075,2.05);
   r('#d9c6da',2.6,.45,.54,1.3);r(lgr(g,0,1.7,0,.5,'#f29dba','#f3cfa6'),2.65,.5,.44,1.2);fs(g,'#fff2f6',[[2.87,1.23,.17,1.57]]);el(g,'#e2709e',2.87,1.23,.04);
   r(lgr(g,0,0,3.2,0,'#8a5140','#e8ad7c'),.25,.46,2.05,.1);r(D,.5,0,.07,.46);r(D,1.95,0,.07,.46);sh(g,lgr(g,0,0,3.2,0,P,V),[-.3,2.03],[-.22,2.21],[3.4,2.35],[3.6,2.35,3.58,2.19],[3.5,2.03]);r('#ffe0cebf',-.2,2.015,3.45,.035);
   r(P,-.635,0,.07,2.5);el(g,W,-.6,2.62,.34);el(g,B,-.6,2.62,.295);r(W,-.77,2.52,.34,.26);r(B,-.73,2.63,.26,.11);el(g,W,-.7,2.5,.045);el(g,W,-.5,2.5,.045);r('#e8def0',-.77,1.45,.34,.5);r(B,-.66,1.5,.03,.4);for(let i=0;i<4;i++){el(g,B,-.645,1.53+i*.113,.035);el(g,W,-.645,1.53+i*.113,.018)}});tx(g,'#9c3f68','벚꽃',u*3.97,h-u*.88,u*.17);tx(g,'#9c3f68','축제',u*3.97,h-u*.7,u*.17)}]];
// 산: 겹겹이 옅어지는 능선. 가까운 산에는 산벚꽃과 새잎 난 나무가 섞여 핀다
const ridge=(g,w,h,sd,a,c0,c1)=>{const Y=x=>{const t=x/w*6.2832;return h*(a+.12*Math.sin(t*2+sd)+.09*Math.sin(t*3+sd*2.1)+.045*Math.sin(t*5+sd*3)+.02*Math.sin(t*11+sd))};const P=[[0,h]];for(let x=0;x<=w;x+=5)P.push([x,Y(x)+(hash(x+sd)-.5)*h*.008]);sh(g,lgr(g,0,h*Math.max(0,a-.25),0,h,c0,c1),...P,[w,Y(w)],[w,h]);return Y};
const hill=(id,h)=>hkc('chM'+id,Math.max(1200,Math.ceil(A.W*1.5)),id?h-A.T*.36:h*.68,(g,w)=>{if(!id){ridge(g,w,h,2,.3,'#8468b2','#b98cc0');ridge(g,w,h,4.4,.52,'#6f57a2','#a67fba');return}
 const u=A.T,Y=ridge(g,w,h,5,.36,'#5d4891','#7f5f9f'),P=[];for(let i=0;i<w/u*22;i++){const x=hash(i*3)*w,p=Math.pow(hash(i*7),1.3),t=x/w*6.2832,z=.5+.34*Math.sin(t*5+p*5)+.26*Math.sin(t*13-p*7)+(hash(i*13)-.5)*.5;P.push([x,Y(x)+p*h*.62,z>.62?1:z>.34?3:4,u*(.2+.12*hash(i*11))*(.75+p*.6),p])}P.sort((a,b)=>a[1]-b[1]);
 for(const [x,y,k,r,p] of P){g.globalAlpha=k<4?.85-p*.3:1;for(const X of x<r?[x,x+w]:x>w-r?[x,x-w]:[x])g.drawImage(BL(k,Math.floor(r*7)%3),X-r/2,y-r*.45,r,r*.74)}g.globalAlpha=1;atop(g,()=>rc(g,lgr(g,0,0,0,h,'#7a60b04c','#9670b88c'),0,0,w,h))});
// 강 건너 둑: 크기와 간격이 제각각인 벚나무 줄, 아래로 흰 꽃 덤불과 돌축대, 물에 비친 모습
const bank=()=>hkc('chK',wideW()*1.1,A.T*2.3,(g,w,h)=>{const u=A.T,y0=h-u*.72;let X=-u*.2;for(let i=0;X<w;i++){const k=[0,2,3,0,1,2][i%6],c=MD(k),s=(.3+.17*hash(i*3+1))*(k===1?.85:1),f=hash(i*5)>.5?1:-1;for(const q of [X,X-w,X+w])if(q>-u*2&&q<w+u*2){g.save();g.translate(q,y0+u*.04);g.scale(f*s,s);g.drawImage(c,-c._w/2,-c._h,c._w,c._h);g.restore()}X+=u*(.55+.6*hash(i*7+2))}
 atop(g,()=>rc(g,lgr(g,0,0,0,y0,'#baaae275','#a28ad299'),0,0,w,h));
 for(let i=0;i<w/u*7;i++){const X=hash(i*13)*w,r=u*(.22+.2*hash(i*5));g.globalAlpha=.8;g.drawImage(BL(Math.sin(X/w*6.2832*5)+hash(i*9)>.5?5:3,i%3),X-r/2,y0-r*.42,r,r*.7)}g.globalAlpha=1;
 rc(g,lgr(g,0,y0,0,y0+u*.16,'#8d79a8','#594681'),0,y0,w,u*.16);g.strokeStyle='#3c286452';g.lineWidth=u*.01;g.beginPath();for(let r=0;r<3;r++){const Y=y0+u*(.012+.05*r);g.moveTo(0,Y);g.lineTo(w,Y);for(let X=u*.05*r;X<w;X+=u*(.09+.1*hash(X+r*7))){g.moveTo(X,Y);g.lineTo(X+u*.008,Y+u*.05)}}g.stroke();
 const d=g.canvas.width/w,y1=y0+u*.16,hr=u*.56;g.save();g.globalAlpha=.8;g.translate(0,y1);g.scale(1,-1);g.drawImage(g.canvas,0,(y1-hr*2.6)*d,w*d,hr*2.6*d,0,-hr,w,hr);g.restore();g.save();g.globalCompositeOperation='destination-out';rc(g,lgr(g,0,y1,0,h,'#0000001a','#000'),0,y1,w,h-y1);for(let i=0;i<w/u*14;i++){const p=hash(i*3);el(g,'#0009',hash(i*11)*w,y1+p*hr,u*(.1+.3*hash(i*7)),u*(.008+.014*p))}g.restore()});
// 오리배: 흰 오리 몸통에 페달 밟는 자리와 줄무늬 지붕, 물에 비친 모습
const duck=()=>hkc('chO',A.T*.9,A.T*.84,(g,w,h)=>{const u=A.T*.82,y=u*.8,P=k=>un(g,u*.5,y,u,()=>{for(const a of [-.27,-.02])ln(g,.022,'#8a7aa8',[a,.2],[a,.52]);for(let i=0;i<5;i++)sh(g,i%2?'#fff6f0':'#7cc4c4',[i*.077-.33,.5],[i*.064-.29,.6],[i*.064-.226,.6],[i*.077-.253,.5]);
 sh(g,lgr(g,-.45,0,.45,0,'#b9a4d2','#efe4f2','#fffaf4'),[-.5,.36],[-.4,.34,-.3,.27,.04,.25],[.2,.27,.2,.4,.18,.5],[.15,.64,.24,.73,.34,.71],[.45,.69,.46,.58,.4,.52],[.34,.44,.46,.32,.46,.18],[.46,.04,.36,0,.22,0],[-.3,0],[-.46,.02,-.48,.2,-.5,.36]);ln(g,.016,'#8c6eaab2',[-.36,.2],[-.2,.02,.08,.12]);sh(g,'#f0935e',[.42,.66],[.52,.63,.57,.58],[.5,.55,.41,.56]);el(g,'#2b1d38',.34,.63,.022)},k);
 P(1);g.save();g.beginPath();g.rect(0,y,w,u*.22);g.clip();g.globalAlpha=.3;P(-1);g.restore();for(const [a,l] of [[.01,.52],[.05,.4],[.1,.3]])ln(g,u*.012,'#fff4ec8c',[u*(.5-l),y+u*a],[u*(.5+l),y+u*a])});
// 강물의 잔물결과 떠가는 꽃잎 무리
const water=()=>hkc('chW',wideW(),A.T*1.36,(g,w)=>{const u=A.T,h=u*3.6;for(let i=0;i<w/u*22;i++){const p=hash(i*3),Y=u*.05+p*p*h*.96,k=.4+1.2*p,l=u*(.1+.3*hash(i*7))*k,X=hash(i*11)*w;for(const q of X>w-l*2?[X,X-w]:[X])el(g,i%5<2?'#ffdce233':'#482c8033',q,Y,l,u*.013*k)}
 for(let i=0;i<w/u*26;i++){const c=Math.floor(i/22),p=.06+.9*hash(c*5),X=((hash(c*9)*w+(hash(i*3)-.5)*u*1.9)%w+w)%w;el(g,i%2?'#ffd3e0':'#f3a8c8',X,p*h+(hash(i*7)-.5)*u*.14*(1+p),u*.026*(1+p),u*.01*(1+p))}});
const river=t=>hkc('chw'+t,wideW(),A.T*1.46,(g,w,h)=>{const s=airT(t).sky,c=water();rc(g,lgr(g,0,0,0,h,s[3],s[2],s[1],s[1],s[0]),0,0,w,h);g.drawImage(c,0,A.T*.1,c._w,c._h)});
// 풀밭 띠: k 0 강둑 비탈, 1 길가. 꽃잎이 군데군데 모여 쌓이고 흰 들꽃이 섞인다
const turf=k=>hkc('chV'+k,wideW(),A.T*.62,(g,w,h)=>{const u=A.T,C=k?['#5d6f56','#3b3350','#2a1640','#4c5f4e','#8aa46c']:['#8c9a86','#71837f','#5c6d76','#7d8f86','#b6c498'],Y=x=>h*(.44+.1*Math.sin(x/w*6.2832*(4-k)+1+k)+.07*Math.sin(x/w*6.2832*9+k)),N=Math.round(w/u),P=[[0,h]];for(let x=0;x<=w;x+=4)P.push([x,Y(x)]);sh(g,lgr(g,0,h*.3,0,h,C[0],C[1],C[2]),...P,[w,Y(w)],[w,h]);
 for(const o of [0,1]){g.strokeStyle=C[3+o];g.lineWidth=u*(k?.022:.016);g.beginPath();for(let i=0;i<N*15;i++){const X=hash(i*3+o)*w,m=hash(Math.floor(X/u*2.3)*7+o),b=Y(X)+u*.05,l=u*(.04+.15*m*hash(i*7+o))*(k?1:.7),e=(hash(i*5+o)-.5)*u*.14+u*.03;g.moveTo(X,b);g.quadraticCurveTo(X+e*.2,b-l*.6,X+e,b-l)}g.stroke()}
 for(let i=0;i<N*34;i++){const X=hash(i*11)*w,q=hash(i*17),z=.5+.5*Math.sin(X/w*6.2832*7+2)*Math.sin(X/w*6.2832*3);if(hash(i*23)>z*1.1)continue;g.globalAlpha=.95-q*.5;el(g,['#ffc2d6','#ee9cbf','#ffe0ea'][i%3],X,Y(X)+u*(q*q*.24-.005),u*.034,u*.014,(hash(i*19)-.5)*.8)}g.globalAlpha=1;
 if(k)for(let i=0;i<N*1.1;i++){const X=hash(i*29+4)*w,b=Y(X)-u*(.03+.07*hash(i));fs(g,'#f4ecff',[[X,b,u*.036,i]]);el(g,'#b79be0',X,b,u*.01)}});
// 강둑 비탈: 화면이 위로 따라갈 때 드러나는 풀밭. 아래로 올수록 풀 포기가 크고, 바람에 몰린 꽃잎이 띠처럼 누워 있다
const slope=()=>hkc('chD',Math.max(720,A.W*.6),A.T*3,(g,w,h)=>{const u=A.T,N=w/u;rc(g,lgr(g,0,0,0,h,'#5c6d76','#4a5f6a','#3d4664','#321f50'),0,0,w,h);
 for(let j=0;j<13;j++){const p=j/13;g.strokeStyle=['#6f8b74','#8caa82','#587468','#7e9a86'][j%4];g.lineWidth=u*(.013+.014*p);g.beginPath();for(let i=0;i<N*11;i++){const X=hash(i*11+j)*w,Y=(j+hash(i*3+j)*1.6)/13*h,l=u*(.06+.13*p)*(.6+.8*hash(i*7+j)),e=(hash(i*5+j)-.4)*l;g.moveTo(X-l*.4,Y-l*.7);g.quadraticCurveTo(X-l*.1,Y-l*.4,X,Y);g.quadraticCurveTo(X+e*.3,Y-l*.7,X+e,Y-l)}g.stroke()}
 for(const c of [0,1]){g.fillStyle=c?'#ffd3e0':'#e59abd';g.beginPath();for(let i=0;i<N*36;i++){const p=(i*.618+c*.3)%1,X=hash(i*13+c)*w,Y=p*h,a=u*(.02+.018*p);if(hash(i*7+c)>.55+.5*Math.sin(X/w*12.5664+Y/u*2.4)*Math.sin(X/w*31.416-Y/u))continue;g.moveTo(X+a,Y);g.ellipse(X,Y,a,a*.42,0,0,7)}g.fill()}
 atop(g,()=>rc(g,lgr(g,0,0,0,h,'#5c6d766b','#424c6a29','#321f5080'),0,0,w,h))});
// 구름: 낮은 해를 아래에서 받아 밑이 붉은 옅은 띠
const cloud=k=>hkc('chC'+k,A.T*[7.8,6,4.7][k],A.T*[1.3,1.05,.8][k],(g,w,h)=>{for(const [c,dy,m] of [['rgba(214,176,226,.34)',-.05,34],['rgba(255,206,196,.42)',.09,30],['rgba(255,238,220,.3)',.1,10]])for(let i=0;i<m;i++){const p=hash(i*7+k*50+m),e=Math.sin(p*PI),X=w*(.16+.68*p),Y=h*(.5+dy-(p-.5)*.18+(hash(i*3+k+m)-.5)*.34*e),rx=w*(.05+.12*hash(i*5+k))*(.4+.6*e),ry=h*(.04+.1*hash(i*11+k))*(.4+.6*e);g.drawImage(softS(c),X-rx,Y-ry,rx*2,ry*2)}});
const petal=k=>hkc('chP'+k,16,16,g=>sh(g,lgr(g,2,4,14,12,...[['#ff9fc2','#ffe3ec'],['#ffb6ce','#fff0f4'],['#e27ba8','#ffbdd4']][k]),[1.4,8],[5,2.6,11.6,2.8,14.4,5.8],[12.7,8],[14.4,10.2],[11.6,13.2,5,13.4,1.4,8]));
return {
 scn:{r:.12,y:gy=>gy*.4,halo:['rgba(255,214,176,.62)',4.4,.9],gl:'255,196,170',rf:'255,206,200',st:.3,stars:[50,.26,10,.18]},
 air:{322:{sky:['#3f2f86','#c06a9e','#ffb294','#ffd9b4'],fog:'255,184,170'},292:{sky:['#24236c','#8a5cb0','#efa3b8','#ffd2c0'],fog:'240,170,196'},214:{sky:['#2c51a0','#8fabe2','#fbd3cd','#ffe8d8'],fog:'250,210,208'}},
 near:'44,14,58',hues:[[322,342],[292,320],[214,335]],
 bg(x,gy,bq,pulse,now,sunX,sunY,sunR,tm){const {cx,T,W,H}=A;for(let i=0;i<4;i++)hkc('chZ'+i,1,1,()=>{for(let k=0;k<3;k++){BL(i?i-1:3,k);if(i)BL(i-1,k,.62);SG(i?i-1:3,k&1)}});const cy=A.camY*T,g0=gy+cy,hy=gy-T*1.18+cy*.16,my=gy-T*.36+cy*.3;
  const R0=Math.round(Math.min(W,H)*.12);beat(R0*2.2,sunX,sunY,.12*bq+.1*pulse);{const r=Math.round(sunR*A.DPR)/A.DPR;putS(hkc('chs'+r,r*2+2,r*2+2,(g,w)=>el(g,lgr(g,0,0,0,w,'#fff6da','#ffe3ae','#ffb98c'),w/2,w/2,r)),sunX-r-1,sunY-r-1)}
  for(let k=0;k<4;k++){const c=cloud(k%3),s=[1.1,1,1,.8][k],L=W+c._w*2,X=(((k*.37+.1)*L+now*(3+k)-x*T*(.02+k*.006))%L+L)%L-c._w;putS(fit('chc'+k,c,c._w*s,c._h*s,[.95,.88,.8,.75][k]),X,gy*[.12,.27,.03,.42][k]+cy*.05)}
  const hh=gy*(A.PORT?.36:.5);tileS(hill(0,hh),x*T*.02,hy-hh+T*.3);tileS(hill(1,hh*.74),x*T*.06,hy-hh*.74+T*.3);
  // 해 둘레의 빛이 능선 위로 번진다
  putS(fit('chg',softS('rgba(255,206,160,.55)'),R0*3.8,R0*2.1),sunX-R0*1.9,sunY-R0*.62);
  airPass(tm,hy-T*.12,0,.68,.26,.4);
  for(const [h,al] of tm)if(al>0){cx.globalAlpha=al;tileS(river(h),x*T*.22,hy)}cx.globalAlpha=1;
  for(let k=0;k<4;k++)MD(k);tileS(bank(),x*T*.16,hy-T*1.74);
  // 윤슬: 해 아래 물에 반짝이는 결
  cx.fillStyle='#ffe9c4';for(let j=0;j<3;j++){cx.globalAlpha=.7-.13*j;cx.beginPath();for(let i=j*5;i<j*5+5;i++){const p=(i+.5)/15,q=p*p,l=T*(.12+.5*q)*(.6+.6*hash(i*3))*(.55+.45*Math.sin(now*(1.6+hash(i)*2)+i*2)),X=sunX+(hash(i*7)-.5)*T*(.5+1.1*q)+Math.sin(now*.8+i)*T*.05,Y=hy+T*.12+q*(my-hy+T*.1);cx.moveTo(X+l,Y);cx.ellipse(X,Y,l,T*(.012+.02*p),0,0,7)}cx.fill()}cx.globalAlpha=1;
  {const c=duck(),L=W+c._w*3;putS(c,((W*.95+now*T*.05-x*T*.2)%L+L)%L-c._w*1.5,hy+T*.52-c._h*.78+Math.sin(now*1.3)*T*.012)}
  rowS(x,.3,5.6,5,.28,4,k=>MD(k),c=>my-c._h+T*.1);tileS(turf(0),x*T*.3+T,my-T*.24);
  if(x>8||cy>1){const c=slope();if(cy>1)tileS(c,x*T*.44,my+T*.37)}
  bandS(band('chf',T*.9,(g,q)=>lgr(g,0,0,0,q,'#46226000','#4622608c')),g0-T*.9);
  rowS(x,.58,7.7,91,.12,5,k=>near('ch'+k,NP[k]),c=>g0-c._h+T*.04,(c,X,k)=>{if(k&&k!==2)foot('ch'+k,'rgba(255,190,140,.8)',X+c._w*[0,.23,0,.67,.57][k],g0,c._w*.46,.42,.6,.14+bq*.1+pulse*.04)});
  tileS(turf(1),x*T*.58,g0-T*.56);
  // 꽃잎: 바람에 비스듬히, 뒤집히며 진다
  for(let i=0;i<42;i++){const q=hash(i*3),n=i<31,sp=n?14+q*20:34+q*22,z=n?.32+q*.34:.75+q*.4,L=W+60,yy=((i*61.7+now*sp+Math.sin(now*.9+i)*8)%(g0+30))-15,xx=((i*173.9-now*(n?12+q*14:34+q*20)-x*T*(n?.08+q*.14:.42)+Math.sin(now*1.1+i*2)*16)%L+L)%L-30,a=now*(.8+q*1.4)*(i%2?1:-1)+i;cx.save();cx.translate(xx,yy);cx.rotate(a*.6);cx.scale(z,z*(.35+.65*Math.abs(Math.sin(a*1.3))));cx.globalAlpha=n?.5+q*.35:.92;cx.drawImage(petal(i%3),-8,-8,16,16);cx.restore()}cx.globalAlpha=1}
}};
