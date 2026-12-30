/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별사탕 합치기 병 배경 '벚꽃 연못 병'(2027-03-22): 산벚꽃 핀 산과 물 위의 정자, 물그림자, 먹빛 잉어와 금빛 잉어, 물가 바위와 창포. 꽃잎이 진다
(window.NRS=window.NRS||{})['starcandy-h-cherry']=A=>{
const {seeded,fbm,ss}=A,PI=Math.PI,WL=53,{sin,cos,min,max,abs,round,hypot}=Math;let c,q,Z=8;// WL = 건너편 물가 높이
const st=(g,k)=>(k.forEach((v,i)=>v.map?g.addColorStop(...v):g.addColorStop(i/(k.length-1),v)),g),
lg=(a,b,d,e,...k)=>st(c.createLinearGradient(a,b,d,e),k),rg=(x,y,r,...k)=>st(c.createRadialGradient(x,y,0,x,y,r),k),
F=(p,f)=>{c.fillStyle=f;c.fill(p)},L=(p,w,f)=>{c.lineWidth=w;c.strokeStyle=f;c.stroke(p)},
nu=s=>s.map?s:s.match(/-?[\d.]+/g).map(Number),
// 네 점 사이를 부드럽게(캣멀롬)
al=(K,t)=>{const m=K.length-1,i=min(m-1,t*m|0),[a,b,d,e]=[-1,0,1,2].map(j=>K[max(0,min(m,i+j))]);t=t*m-i;return b+.5*t*(d-a+t*(2*a-5*b+4*d-e+t*(3*(b-d)+e-a)))},
// 베지어 꼴, 꺾은 꼴, 점을 부드럽게 잇는 꼴
pa=s=>{const a=nu(s),p=new Path2D();p.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=6)p.bezierCurveTo(...a.slice(i,i+6));return p},
pl=s=>{const a=nu(s),p=new Path2D();for(let i=0;i<a.length;i+=2)p.lineTo(a[i],a[i+1]);p.closePath();return p},
cr=s=>{const a=nu(s),n=a.length/2,g=i=>{i=(i+n)%n;return [a[i*2],a[i*2+1]]},p=new Path2D();p.moveTo(...g(0));for(let i=0;i<n;i++){const [B,C,D,E]=[-1,0,1,2].map(j=>g(i+j));p.bezierCurveTo(C[0]+(D[0]-B[0])/6,C[1]+(D[1]-B[1])/6,D[0]-(E[0]-C[0])/6,D[1]-(E[1]-C[1])/6,...D)}return p},
el=(x,y,a,b,t)=>{const p=new Path2D();p.ellipse(x,y,a,b,t||0,0,7);return p},
at=(x,y,s,a,f,h)=>{c.save();c.translate(x,y);if(h)c.scale(1,h);c.rotate(a);c.scale(s,s);f();c.restore()},
cv=(w,h,f)=>{const o=document.createElement('canvas'),e=c;o.width=max(1,round(w));o.height=max(1,round(h));c=o.getContext('2d');f(o);c=e;return o},
// 한 번 그려 두고 찍는 조각(-1…1 칸)
sp=(r,f)=>{const o=document.createElement('canvas'),e=c;o.width=o.height=r*2;c=o.getContext('2d');c.translate(r,r);c.scale(r,r);f();c=e;return o},
pu=(o,x,y,s,a,h)=>at(x,y,s,a||0,()=>c.drawImage(o,-1,-1,2,2),h),
tone=k=>{c.globalCompositeOperation='source-atop';c.fillStyle=k;c.fillRect(-2,-2,4,4);c.globalCompositeOperation='source-over'},
glow=(x,y,a,b,k,v)=>{c.save();c.translate(x,y);c.scale(a,b);F(el(0,0,1,1),rg(0,0,1,`rgba(${k},${v})`,`rgba(${k},${v*.45})`,`rgba(${k},0)`));c.restore()};
// 벚꽃: 끝이 팬 꽃잎 다섯 장. PL = 떨어진 꽃잎 한 장
const PT=pa('0 0 -.25 -.14 -.52 -.46 -.42 -.8 -.33 -1.02 -.1 -1 0 -.86 .1 -1 .33 -1.02 .42 -.8 .52 -.46 .25 -.14 0 0'),PL=pa('0 0 -.14 -.05 -.42 -.26 -.43 -.54 -.44 -.76 -.28 -.95 -.1 -.99 -.06 -1 -.03 -.98 0 -.95 .03 -.98 .06 -1 .1 -.99 .28 -.95 .44 -.76 .43 -.54 .42 -.26 .14 -.05 0 0'),
leaf1=(...k)=>{F(PL,lg(-.4,-.7,.42,-.3,...k));F(pa('0 0 .1 -.3 .1 -.7 0 -.95 .28 -1.1 .44 -.76 .43 -.54 .42 -.26 .14 -.05 0 0'),'#c683');L(PL,.03,'#a475')};
let FW,FS,BD,PE,SH,TP,TY,TG;
// 꽃·잎 뭉치: 작은 붓질을 어두운 것부터. 왼쪽 위가 밝다
const tuft=(n,s,k)=>sp(40,()=>{const o=[];for(let i=0;i<n;i++){const r=Math.sqrt((i+.5)/n)*.84,a=i*2.4+q(),x=cos(a)*r,y=sin(a)*r*.84;o.push([-x*.55-y*.85+(q()-.5)*.95,x,y])}o.sort((a,b)=>a[0]-b[0]);for(const [t,x,y] of o)F(el(x,y,s*(.7+q()*.6),s*(.5+q()*.4),q()*3),k[t<-.5?0:t<0?1:t<.5?2:3])}),
sprites=()=>{
 const face=(h,k)=>sp(36,()=>{c.scale(.97,.97*h);for(let i=0;i<5;i++){const a=i*1.2566+.3;c.save();c.rotate(a);F(PT,rg(0,0,1,'#e89','#fbc','#fee','#fff'));F(PT,`rgba(196,84,136,${.16*(1-cos(a+.8))})`);L(PT,.03,'#a578');L(pa('0 -.3 0 -.5 0 -.6 0 -.72'),.02,'#d796');c.restore()}
  F(el(0,0,.2,.2),rg(0,0,.2,'#b46','#c47b','#d690'));for(let i=0;i<15;i++){const a=i*2.4,r=.2+.24*((i*7%15)/15);L(pa([0,0,0,0,cos(a)*r,sin(a)*r,cos(a)*r,sin(a)*r]),.02,'#feee');F(el(cos(a)*r,sin(a)*r,.045,.045),i%3?'#fc6':'#d83')}if(k)tone(k)}),D='#a486';
 FW=[face(1),face(.68),face(1,D),face(.7,D)];SH=[face(1,'#424'),face(.68,'#424')];
 // 옆모습(꽃받침 위로 벌어진 꽃잎), 봉오리
 const side=k=>sp(34,()=>{c.translate(0,.5);for(const [a,s,d] of [[-.62,.98,1],[.62,.98,1],[-.95,.9,0],[.95,.86,0],[0,1.12,0]]){c.save();c.rotate(a);c.scale(s*.92,s*1.1);F(PT,lg(0,0,0,-1,'#d79','#fcd',d?'#ebc':'#fef'));L(PT,.03,'#a578');c.restore()}F(pa('-.13 .02 -.16 .3 -.1 .42 0 .44 .1 .42 .16 .3 .13 .02 .06 -.1 -.06 -.1 -.13 .02'),lg(-.14,0,.14,0,'#b66','#734'));if(k)tone(k)});
 FS=[side(),side(D)];
 BD=sp(30,()=>{F(pa('0 -.9 -.5 -.7 -.56 -.1 -.2 .4 -.1 .46 .1 .46 .2 .4 .56 -.1 .5 -.7 0 -.9'),lg(-.5,-.6,.5,.2,'#fcd','#e8a','#b57'));L(pa('0 -.88 -.2 -.5 -.16 -.1 .1 .3'),.05,'#9257');F(pa('-.24 .14 -.3 .5 -.14 .9 0 .92 .14 .9 .3 .5 .24 .14 .1 .3 -.1 .3 -.24 .14'),lg(-.3,0,.3,0,'#b65','#624'))});
 PE=[['#fff','#fde','#fbc'],['#fee','#fcd','#e9b'],['#ecd','#dab','#c79']].map(k=>sp(30,()=>{c.translate(0,.9);c.scale(1.9,1.82);leaf1(...k)}));
 TP=[0,1,2].map(()=>tuft(140,.115,['#a79','#c9b','#ebc','#fde']));TY=tuft(50,.16,['#872','#c92','#ec3','#fe8']);
 TG=[['#255','#366','#486','#697'],['#375','#586','#7a6','#ac7'],['#685','#8a6','#ac7','#dd8'],['#a78','#c9a','#ecc','#fdd']].map(k=>tuft(40,.2,k))};
// 하늘과 산
const ridge=(K,n,am,f)=>{const p=new Path2D();p.moveTo(-2,60);for(let x=-2;x<=102;x+=.4)p.lineTo(x,al(K,(x+2)/104)-fbm(x*.55,n,0,3)*am);p.lineTo(102,60);F(p,f)},
sky=()=>{c.fillStyle=lg(0,-4,0,50,'#145','#267',[.5,'#699'],[.72,'#cba'],'#ecb');c.fillRect(-2,-5,104,60);glow(6,40,62,30,'255,226,196',.4);
 for(const [x,y,w,h,a] of [[20,24,30,2.6,.26],[58,18.5,26,2,.16],[84,26,24,2.4,.2],[46,30,34,2.4,.26]])glow(x,y,w,h,'255,240,226',a);
 ridge([32,30,27,29,33,31,27,24,27,31,33],3,1.2,lg(0,23,0,48,'#69a','#aba','#dcb'));
 ridge([37,34,31,33,36,37,36,34,31,33,36],9,1.6,lg(0,30,0,50,'#488','#7a9','#cca'));
 // 앞산: 솔숲과 새잎 사이에 산벚꽃이 얼룩졌다
 const h=x=>42-5*Math.exp(-((x-18)**2)/260)-5.4*Math.exp(-((x-90)**2)/260)+1.6*sin(x*.13+1);
 for(let i=0;i<430;i++){const t=i/430,x=q()*106-3,y=h(x)+t*(50-h(x)),n=fbm(x*.13,y*.2,5,3)+(q()-.5)*.16;pu(TG[n>.6?3:n>.52?2:n>.42?1:0],x,y,.9+q()*1.1+t*.4)}
 glow(50,50,66,6,'255,230,212',.4)};
// 건너편 물가: 벚나무, 개나리, 돌로 쌓은 둑
const tree=(x,y,s,m)=>{const S=[];for(const [a,b,r] of [[-.3,-.96,.33],[.16,-1.1,.36],[.54,-.86,.33],[-.66,-.66,.3],[.84,-.54,.25],[-.94,-.42,.2],[0,-.76,.38],[-.42,-.5,.25],[.44,-.52,.28],[-.1,-1.24,.2]])S.push([x+(a+(q()-.5)*.14)*s*m,y+(b+(q()-.5)*.12)*s,r*s*(.9+q()*.25)]);
 c.lineCap='round';for(const [X,Y] of S)L(pa([x,y,x+(q()-.5)*.1*s,y-.3*s,x+(X-x)*.3,y-.36*s,X,Y]),s*.045,'#534');L(pa([x,y+.2,x-.03*s,y-.12*s,x+.02*s,y-.2*s,x,y-.36*s]),s*.1,'#534');L(pa([x-.03*s,y,x-.06*s,y-.12*s,x-.01*s,y-.2*s,x-.03*s,y-.34*s]),s*.03,'#977');
 for(const [X,Y,r] of S){pu(TP[q()*3|0],X,Y,r*1.12,q()*.8-.4,.9);for(let i=0;i<3;i++){const a=q()*6.3;pu(TP[i],X+cos(a)*r*.86,Y+sin(a)*r*.7,r*(.34+q()*.26),q()-.5)}}},
shore=()=>{
 F(cr('-3 49.4 8 48.7 22 49 40 48.6 60 49 80 48.5 103 49 103 52 -3 52'),lg(0,48,0,51,'#ab6','#696'));
 tree(6,49.4,17,1);tree(42,49.2,9.5,1.05);tree(26,49.6,13.5,1.1);tree(95,49.6,15,1);
 // 장대석 두 단
 c.fillStyle='#455';c.fillRect(-2,49.8,104,3.6);for(let r=0;r<2;r++){let x=-3-q()*3;while(x<103){const w=3.4+q()*4.2,y=49.8+r*1.76,k=q()*4|0;F(pl([x,y+.06,x+w-.2,y,x+w-.24,y+1.6,x+.04,y+1.62]),lg(0,y,0,y+1.7,['#ccb','#bba','#cbb','#aaa'][k],['#898','#788','#898','#787'][k]));if(r)F(pl([x,y+.7,x+w-.2,y+.8,x+w-.2,y+1.7,x,y+1.7]),'#2546');x+=w}}
 // 개나리: 둑 너머로 늘어진 노란 가지
 for(const [x,w,n] of [[17,2,3],[49.6,4.6,7],[87.6,2.6,4]]){for(let i=0;i<n;i++)pu(TY,x+(i/(n-1)*2-1)*w*.8,49.1-sin(i/(n-1)*PI)*w*.32-q()*.8,1.1+w*.13+q()*.7,q()-.5);const N=n*2.4;for(let i=0;i<N;i++){const t=(i+q())/N*2-1,X=x+t*w,Y=49+q()*.8,e=X+t*1.5+q()-.5,f=50.2+q()*q()*2.8;L(pa([X-t*1.4,Y-1.2,X,Y-1.4,e,Y,e,f]),.16,'#972');for(let j=0;j<6;j++){const u=j/5;F(el(X+(e-X)*u**.6+(q()-.5)*.4,Y-1+(f-Y+1)*u*u,.27,.22,q()*3),['#fe7','#ec3','#da2'][q()*3|0])}}}
 for(let i=0;i<54;i++)pu(PE[i%2],q()*104-2,48.9+q()*.9,.26+q()*.16,q()*6,.6)};
// 물 위에 선 정자(사모지붕)
const V=[.5,-19.4],LC=[-13,-10.7],FC=[5.3,-9.3],RC=[14,-10.9],
rf=(a,b,t,s)=>[a[0]+(b[0]-a[0])*t+(V[0]-(a[0]+b[0])/2)*s,a[1]+(b[1]-a[1])*t+(V[1]-(a[1]+b[1])/2)*s+1.9*sin(PI*s)+.95*sin(PI*t)*(1-s)**2],
pav=()=>{const B='#8a4a36',D='#54301f',W='#a98258',X1='#6d5138';// 기둥(석간주) 볕·그늘, 난간(나무) 볕·그늘
 // 돌기둥과 마루 밑
 F(pl('-8 .6 4.4 1.4 9.6 0 9 2.6 -7.6 2.8'),'#123c');for(const [X,Y] of [[8.7,.2],[-7.4,.9],[3.8,1.5]])F(pl([X-.7,Y,X+.7,Y,X+.8,4.6,X-.8,4.6]),lg(X-.8,0,X+.8,0,'#dcb','#aa9','#677'));
 // 뒷기둥, 뒷난간
 F(pl('-2.7 -1 -1.9 -1 -1.9 -9 -2.7 -9'),D);L(pl('-7 -2.4 -2.2 -3 8.6 -2.4 -2.2 -3'),.26,X1);
 F(pl('-8.4 .2 -2.4 -1.2 9.8 -.5 4.4 1'),lg(-8,0,9,0,'#c9a070','#8a6a48'));F(pl('-8.4 .2 4.4 1 4.4 1.9 -8.4 1'),'#77573a');F(pl('4.4 1 9.8 -.5 9.8 .3 4.4 1.9'),'#4e3a29');
 // 앞난간
 for(const [a,b,k,n] of [[[-7.4,.2],[3.8,.9],W,11],[[3.8,.9],[8.8,-.3],X1,6]]){const g=(t,h)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-h],l=(h,w,k)=>L(pl([...g(0,h),...g(1,h)]),w,k);for(let i=1;i<n;i++)L(pl([...g(i/n,.2),...g(i/n,2.2)]),.17,k);l(.4,.3,k);l(1.5,.2,k);l(2.4,.42,k);l(2.52,.14,'#ffe2b499')}
 // 기둥
 for(const [X,Y,w,r] of [[8.8,-.3,.42,1],[-7.4,.2,.5,0],[3.8,.9,.54,0]])F(pl([X-w,Y,X+w,Y,X+w,-8.6,X-w,-8.6]),lg(X-w,0,X+w,0,r?'#7a3f2e':'#b8694c',r?D:B,'#43251b'));
 // 창방(뇌록 바탕에 흰 줄, 양 끝은 붉고 노란 머리초)과 낙양각: 멀리서도 처마 밑이 초록으로 읽힌다
 for(const [a,b,k] of [[[-7.9,-6.5],[4.2,-6],['#6fd0a6','#3a9474','#2b765c']],[[4.2,-6],[9.2,-6.6],['#419479','#2a6a55','#1e5042']]]){const w=b[0]-a[0],g=t=>a[1]+(b[1]-a[1])*t,h=2.3,V=(t0,t1,y0,y1,k)=>F(pl([a[0]+w*t0,g(t0)-y0,a[0]+w*t1,g(t1)-y0,a[0]+w*t1,g(t1)-y1,a[0]+w*t0,g(t0)-y1]),k),M=k[0]=='#6fd0a6';
  for(const d of [0,1]){const X=d?b[0]-.5:a[0]+.9,s=d?-1:1,Y=g(d)-.1;F(pa([X,Y,X,Y+1,X+.1*s,Y+1.9,X+.1*s,Y+1.9,X+.5*s,Y+.8,X+1*s,Y+1.3,X+1.1*s,Y+.7,X+1.8*s,Y+1,X+2.4*s,Y+.2,X+3.2*s,Y]),k[1])}
  F(pl([a[0],a[1]-h,b[0],b[1]-h,...b,...a]),lg(0,-9,0,-6,...k));for(const [p,m] of [[0,1],[1,-1]])for(const [u,v,q] of [[0,.05,M?'#d4583c':'#8e3b2a'],[.05,.075,M?'#f6ecd0':'#a9a58e'],[.075,.12,M?'#f0b83e':'#a07c2c'],[.12,.14,M?'#f6ecd0':'#a9a58e']])V(p+u*m,p+v*m,.25,h-.3,q);
  V(0,1,h-.02,h-.24,M?'#d9f2dccc':'#8fb8a488');V(0,1,.24,.04,M?'#d9f2dc99':'#8fb8a466');for(const t of [.3,.5,.7]){const x=a[0]+w*t,y=g(t)-h/2;F(el(x,y,w*.045,.5),M?'#e0603f':'#94402e');F(el(x,y,w*.02,.24),M?'#f8e6b0':'#b5a272')}}
 // 처마 밑과 서까래
 const e=[];for(let i=0;i<=20;i++)e.push(...(i<11?rf(LC,FC,i/10,0):rf(FC,RC,i/10-1,0)));
 F(pl([...e,9.4,-8.6,4.2,-7.9,-8,-8.6]),lg(0,-10.6,0,-8,'#1c3a33','#2c5a4b'));for(const [a,b,u,v,n] of [[LC,FC,[-7.8,-8.9],[4.2,-8.3],19],[FC,RC,[4.2,-8.3],[9.2,-9],10]])for(let i=1;i<n;i++){const t=i/n,p=rf(a,b,t,0);L(pl([p[0],p[1]+.5,u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t]),.3,a===LC?'#a64':'#743');F(el(p[0],p[1]+.62,.2,.2),a===LC?'#8cb':'#587')}
 // 기와지붕: 골과 마루
 for(const [a,b,n,k,u,v] of [[LC,FC,20,['#bcb','#899','#577'],'#eed9','#2349'],[FC,RC,12,['#577','#456','#345'],'#9aa6','#1229']]){const p=[],P=(t,s)=>rf(a,b,t,s);for(let i=0;i<=12;i++)p.push(...P(i/12,0));for(let i=1;i<=12;i++)p.push(...P(1-i/24,i/12));for(let i=11;i>0;i--)p.push(...P(i/24,i/12));F(pl(p),lg(0,-19,0,-9.4,...k));
  for(let i=1;i<n;i++){const t=i/n,m=2*min(t,1-t),l=d=>{const o=new Path2D();for(let j=0;j<=6;j++){const z=P(t,m*j/6);o.lineTo(z[0]+d,z[1])}return o};L(l(.2),.26,v);L(l(-.04),.2,u)}
  for(let i=0;i<=n;i++){const z=P(i/n,0);F(el(z[0],z[1]+.12,.34,.36),'#345');F(el(z[0]-.05,z[1]+.08,.2,.22),a===LC?'#ccc':'#788')}}
 // 내림마루와 절병통
 for(const [a,k,l] of [[RC,'#345','#788'],[LC,'#567','#eed'],[FC,'#456','#ccc']]){const o=d=>{const p=new Path2D();for(let i=0;i<=10;i++){const s=i/10,z=a===RC?rf(FC,RC,1-s/2,s):a===LC?rf(LC,FC,s/2,s):rf(LC,FC,1-s/2,s);p.lineTo(z[0]+d,z[1]-.3-(1-s)**6*.35)}return p};c.lineCap='round';L(o(0),1,k);L(o(-.12),.3,l)}
 F(pa('-.6 -18.9 -1 -19.8 -.4 -20 -.3 -20.2 -.9 -20.6 -.5 -21.4 .5 -22.6 1.5 -21.4 1.9 -20.6 1.3 -20.2 1.4 -20 2 -19.8 1.6 -18.9'),lg(-.8,0,1.8,0,'#ddc','#789','#355'))};
// 물: 위쪽 풍경을 줄마다 흔들어 되비춘다
const water=()=>{c.fillStyle=lg(0,WL,0,138,[0,'#8a9'],[.1,'#588'],[.3,'#266'],[.55,'#155'],[.78,'#155'],[1,'#265']);c.fillRect(-2,WL,104,90);
 const m=c.getTransform(),k=m.a,H=34,h=max(2,Math.round(k*.45)),o=document.createElement('canvas');o.width=103*k;o.height=H*k;o.getContext('2d').drawImage(c.canvas,1.5*k-m.e,-(m.f+(WL-H)*k));
 c.save();c.setTransform(1,0,0,1,0,0);for(let y=0;y<39*k;y+=h){const d=y/k/1.18,z=max(0,d+sin(d*2.7)*.12*d**.6);c.globalAlpha=.9*(1-ss(5,H-1,d));c.drawImage(o,0,max(0,(H-z)*k-h),o.width,h,m.e+(sin(d*1.9)*(.06+d*.016)+sin(d*.63+1)*d*.02-2.5)*k,Math.round(m.f+WL*k)+y,105*k,h)}c.restore();
 c.fillStyle=lg(0,WL,0,100,'#1451','#1455','#1450');c.fillRect(-2,WL,104,48);
 c.fillStyle=lg(0,WL-.3,0,WL+1.6,'#022d','#1330');c.fillRect(-2,WL-.3,104,2)},
// 물결 한 줄: 가운데가 도톰한 빛
wave=(x,y,w,h,k)=>F(pa([x-w,y,x-w*.4,y-h,x+w*.3,y-h*.9,x+w,y,x+w*.3,y+h*.1,x-w*.4,y-h*.05,x-w,y]),k);
// 잉어(머리는 오른쪽): 물가에서 비스듬히 내려다본 모습이라 등이 보이고 등마루(v=-.3)가 가운데보다 위에 온다. u = 주둥이 0 … 꼬리자루 1, v = 먼 옆구리 -1 … 가까운 옆구리 1
const HU=[.056,.084,.104,.117,.121,.116,.102,.081,.057,.039,.034],HL=[.054,.09,.114,.129,.134,.127,.109,.085,.058,.039,.034],
carp=(K,w,h)=>cv(w*Z,h*Z,o=>{c.scale(o.width/2,o.width/2);c.translate(1,h/w);c.lineCap='round';const T=1.24,P=(u,v)=>[.72-T*u,(v*al(v<0?HU:HL,u)*(u<.1?Math.sqrt(1-(1-u/.1)**2*.8):1)+.012*sin(u*PI))*T],
 S=(n,f)=>{const o=[];for(let i=0;i<=n;i++)o.push(...f(i/n));return o},body=pl([...S(48,t=>P(t,-1)),...P(1.03,0),...S(48,t=>P(1-t,1))]),
 // 지느러미: 밑동 두 점 사이에서 살이 부챗살로 뻗는다(각은 뒤쪽이 0, 위가 +)
 fin=(A0,A1,a0,a1,l,v)=>{const n=l.length-1,a=P(...A0),e=P(...A1),R=l.map((k,i)=>{const t=i/n,g=a0+(a1-a0)*t,x=a[0]+(e[0]-a[0])*t,y=a[1]+(e[1]-a[1])*t;return [x,y,x-cos(g)*k*T,y-sin(g)*k*T]}),m=[(a[0]+e[0])/2,(a[1]+e[1])/2],f=cr([...a,...R.flatMap(t=>[t[2],t[3]]),...e]);c.globalAlpha=v;F(f,rg(...m,max(...l)*T*1.05,K[9],K[10],K[11]));for(const [x,y,X,Y] of R)L(pa([x,y,x,y,(x+X)/2,(y+Y)/2+.004,X,Y]),.007,K[12]);L(f,.007,K[12]);c.globalAlpha=1};
 // 먼 쪽 가슴·배지느러미, 꼬리, 가까운 쪽 배지느러미
 fin([.25,-.8],[.3,-.86],1.15,.42,[.05,.115,.14,.14,.11,.06],.75);fin([.52,-.8],[.57,-.8],.95,.4,[.04,.07,.07,.045],.7);
 fin([.985,-.9],[.985,.9],.5,-.54,[.17,.28,.32,.3,.24,.185,.15,.14,.155,.195,.26,.325,.345,.31,.19],.94);
 fin([.52,.8],[.57,.8],-1.05,-.42,[.05,.095,.1,.08,.045],.85);fin([.76,.7],[.83,.7],-.8,-.3,[.03,.07,.07,.04],.8);
 // 몸: 등마루가 가장 짙고 옆으로 내려가며 밝아진다
 c.save();c.clip(body);const N=24;for(let i=0;i<N;i++){const v0=i/N*2-1,v1=v0+2.8/N,s=(i+.5)/N*8,j=s|0;for(const [k,z] of [[K[j],1],[K[j+1],s-j]]){c.globalAlpha=z;F(pl([...S(26,t=>P(t,v0)),...S(26,t=>P(1-t,v1))]),k)}}c.globalAlpha=1;
 // 비늘: 뒤로 볼록한 그물, 앞쪽 가장자리에 빛
 for(let i=0;i<24;i++)for(let j=-4;j<=4;j++){const u=.235+i*.033+(j&1?.0165:0),v=j*.235+.03;if(u>1)continue;L(pa([P(u-.006,v-.25),P(u+.026,v-.18),P(u+.026,v+.18),P(u-.006,v+.25)].flat()),.0095,K[13]);L(pa([P(u-.012,v-.14),P(u+.007,v-.11),P(u+.007,v+.04),P(u-.004,v+.11)].flat()),.011,K[14])}
 // 머리: 비늘 없이 매끈하다. 양쪽 아가미덮개, 정수리의 골
 for(const [a,w,k] of [[.012,.03,K[13]],[0,.013,K[13]],[-.014,.014,K[14]]])L(pa([P(.17+a,-1),P(.225+a,-.75),P(.215+a,-.42),P(.2+a,-.3),P(.2+a,-.1),P(.27+a,.3),P(.19+a,1)].flat()),w,k);
 L(pa([P(.05,-.28),P(.1,-.32),P(.14,-.32),P(.19,-.3)].flat()),.012,K[13]);F(el(...P(.12,.12),.07,.018,.05),K[14]);
 c.restore();for(const v of [-1,1]){const o=new Path2D();for(let i=0;i<=48;i++)o.lineTo(...P(i/48,v));L(o,.011,K[13])}
 // 눈: 가까운 쪽 하나만 보이고 먼 쪽은 볼록한 자국뿐. 콧구멍, 수염 두 쌍
 F(el(...P(.105,-.96),.024,.014),K[0]);{const [x,y]=P(.11,.62);F(el(x,y,.03,.027),K[13]);F(el(x,y,.023,.02),'#d8c47e');F(el(x+.001,y,.015,.015),'#101010');F(el(x-.005,y-.006,.006,.006),'#fff')}F(el(...P(.045,.05),.008,.006),K[13]);F(el(...P(.045,-.5),.007,.005),K[13]);
 for(const [u,v,w,h] of [[.03,.8,.055,.06],[.012,.5,.03,.035],[.028,-.9,.045,-.04]]){const [x,y]=P(u,v);L(pa([x,y,x+.02,y+h*.5,x+.01,y+h,x-w,y+h*1.05]),.01,K[3])}
 // 등지느러미: 등마루에 서서 뒤로 눕는다. 가까운 쪽 가슴지느러미
 fin([.35,-.4],[.74,-.34],1.3,.55,[.05,.135,.14,.125,.11,.1,.093,.088,.083,.078,.07,.055,.03],.95);
 fin([.235,.7],[.29,.86],-1.2,-.34,[.06,.135,.17,.178,.158,.115,.055],.92);
 // 물에 잠긴 빛깔
 c.globalCompositeOperation='source-atop';c.fillStyle=K[15].map?lg(0,-.24,0,.26,...K[15]):K[15];c.fillRect(-1,-1,2,2)}),
INK=['#2c383a','#445250','#1c2628','#10181b','#22302f','#5c6c66','#a3b1a0','#cfd6bc','#6c7a70','#34423f','#6a7a72','#a9b6a8bb','#0d1417bb','#0a1013bb','#e4eed866','#1a666a42'],
GLD=['#8a5a1c','#b87a24','#7a4e16','#4a2d0c','#8f5d1a','#e4a438','#ffdc7c','#fbcb60','#8f6424','#cc8c30','#f2c258','#ffe6a0bb','#5a3a1470','#4a341478','#fff2bc66',['#1a666a2c','#1a666a8a']];
// 바닥의 자갈
const near=()=>{for(let i=0;i<230;i++){const y=104+q()**.8*34,x=q()*106-3,s=(y-92)*.04*(.5+q()*.8);c.globalAlpha=ss(100,136,y)*.55;const k=[['#897','#465'],['#998','#564'],['#687','#355'],['#aa8','#665']][q()*4|0];F(el(x+.15,y+.3,s,s*.6,q()-.5),'#0229');F(el(x,y,s,s*.58,q()-.5),lg(x-s,y-s*.6,x+s,y+s*.6,...k))}c.globalAlpha=1},
// 물 위(잉어보다 위): 잔물결과 떠 있는 꽃잎. 꽃잎은 물가 쪽에 몰리고 가운데는 성글게
face=()=>{for(let i=0;i<54;i++){const y=WL+3+q()**1.3*78,d=(y-WL)/84;wave(q()*104-2,y,2+q()*9*(.4+d),.1+d*.42,i%3?`rgba(214,244,228,${.1+q()*.16})`:`rgba(4,44,52,${.12+q()*.12})`)}
 const dr=(x0,y0,x1,y1,x2,y2,n,w)=>{for(let i=0;i<n;i++){const t=q(),u=1-t,X=u*u*x0+2*u*t*x1+t*t*x2+(q()-.5)*w*2.2,Y=u*u*y0+2*u*t*y1+t*t*y2+(q()-.5)*w*.8,d=(Y-WL)/84,s=(.34+d*1.15)*(.75+q()*.5);F(el(X+.1,Y+s*.3,s*.9,s*.4),'#0235');pu(PE[q()<.5?0:q()<.6?1:2],X,Y,s,q()*6.3,.5+d*.2)}};
 dr(-2,58,16,66,34,58,60,3);dr(-2,94,10,104,24,124,38,7);dr(102,68,88,84,94,108,48,7);dr(70,130,84,122,102,112,28,8);dr(20,72,48,92,80,74,8,12);dr(24,133,50,124,70,134,10,8);dr(44,62,54,64,62,60,14,3)};
// 물가 바위와 창포
const rocks=()=>[['-1 .7 -1.02 .3 -.96 .02 -.8 -.26 -.72 -.36 -.42 -.52 -.1 -.7 .06 -.73 .34 -.64 .56 -.5 .64 -.42 .8 -.12 .94 .14 1 .4 .98 .7','-.8 -.26 -.72 -.38 -.42 -.54 -.1 -.72 .08 -.74 .32 -.62 .2 -.42 -.06 -.34 -.3 -.2 -.62 -.12','.34 -.7 .64 -.46 .86 -.1 1.1 .3 1.1 .9 .3 .9 .44 .4 .34 0 .22 -.36','-.4 -.24 -.3 -.06 -.42 .1 -.2 .3'],
['-1 .7 -.98 .36 -.86 .1 -.62 -.1 -.5 -.16 -.3 -.42 -.16 -.56 .14 -.74 .3 -.8 .48 -.76 .7 -.5 .76 -.38 .82 -.06 .96 .24 1 .7','-.62 -.1 -.5 -.18 -.3 -.44 -.14 -.58 .16 -.76 .3 -.8 .3 -.6 .08 -.36 .02 -.12 -.3 .02','.3 -.86 .5 -.78 .78 -.4 .9 0 1.1 .3 1.1 .9 .36 .9 .5 .3 .3 .02 .34 -.4','.02 -.14 .12 0 .08 .16 .3 .24'],
['-1 .7 -.94 .28 -.82 .06 -.7 -.02 -.4 -.3 -.24 -.36 .1 -.42 .3 -.38 .56 -.24 .74 -.02 .82 .04 .98 .32 1 .7','-.74 0 -.4 -.32 -.24 -.38 .1 -.44 .3 -.38 .14 -.2 -.2 -.1 -.5 .1','.3 -.42 .6 -.24 .86 .04 1.1 .4 1.1 .9 .3 .9 .4 .5 .22 .14 .14 -.16','-.2 -.1 -.12 .1 -.2 .2 -.1 .42']].map(([s,a,b,d])=>sp(96,()=>{const p=cr(s);F(p,lg(-.7,-.8,.7,.7,'#ccb','#aa9','#677','#344'));c.save();c.clip(p);
 // 볕 드는 윗면, 그늘진 옆면: 가장자리를 여러 번 겹쳐 무르게
 for(const [k,v] of [[a,'#ffd2'],[b,'#1332']])for(const e of [.02,.08,.15,.22]){F(cr(k),v);L(cr(k),e,v)}
 for(let i=0;i<170;i++){const X=q()*2-1,Y=q()*1.8-1;F(el(X,Y,.006+q()*.02,.006+q()*.012,q()),q()<.5?'#ffe6':'#1336')}for(let i=0;i<9;i++)F(el(q()*2-1,q()*1.4-.8,.08+q()*.16,.05+q()*.08,q()),i%2?'#ffd1':'#1332');
 L(pa(d),.02,'#1228');c.translate(.02,.01);L(pa(d),.012,'#ffe6');
 for(let i=0;i<120;i++){const t=q(),X=t*1.5-.8,k=nu(s);let Y=-.7;for(let j=0;j<k.length-2;j+=2)if(k[j]<=X&&k[j+2]>X)Y=k[j+1]+(k[j+3]-k[j+1])*(X-k[j])/(k[j+2]-k[j]);if(fbm(X*3,s.length,0,2)<.47)continue;F(el(X,Y+q()**2*.24,.025+q()*.045,.018+q()*.02),['#464d','#684d','#9b6c'][q()*3|0])}
 c.restore();c.globalCompositeOperation='source-atop';c.fillStyle=lg(0,.12,0,.5,'#1330','#1338','#144e');c.fillRect(-1,.1,2,1);c.globalCompositeOperation='destination-out';c.fillStyle=lg(0,.44,0,.7,'#0000','#000');c.fillRect(-1,.44,2,1)})),
// 창포: 칼 모양 잎. 잎맥 한쪽은 빛, 한쪽은 그늘
flag=(x,y,n,h,w)=>{for(let i=0;i<n;i++){const t=(i+.5+(q()-.5)*.8)/n*2-1,H=h*(.55+q()*.5)*(1-.25*t*t),e=t*w+(q()-.5)*2.4,X=x+t*w*.32,b=.55+q()*.4,tx=X+e*1.15,ty=y-H+(q()<.3?H*.16:0),mx=X+e*.35,my=y-H*.62,k=[['#bc7','#695'],['#8b7','#475'],['#7a6','#365']][i%3],s=d=>pa([X,y,X+d*b,y-H*.3,mx+d*b*1.1,my,tx,ty,mx,my+.2,X,y-H*.3,X,y]);F(s(-1),k[0]);F(s(1),k[1]);L(pa([X,y,X,y-H*.3,mx,my,tx,ty]),.12,'#eeb8')}},
edge=()=>{const R=rocks(),rk=(i,x,y,z,a,h)=>{glow(x+z*.1,y+z*.42,z*1.3,z*.34,'3,28,32',.7);pu(R[i],x,y,z,a,h);L(pa([x-z*.94,y+z*.4,x-z*.5,y+z*.52,x+z*.4,y+z*.54,x+z*.97,y+z*.38]),.18,'#ded4')};
 flag(9,121,9,34,8);rk(1,4,121,11.5,0);flag(18,130,7,24,7);rk(0,14.5,131,12,0);rk(2,28.5,134.6,7,.05);
 flag(92,124,8,30,-7);rk(0,97,126.5,11,.08,.9);flag(84,132,6,20,-6);rk(1,86.5,133.4,9,-.06,.94);rk(2,74.5,135.6,5,-.04);
 for(const [x,y,n] of [[4,114,5],[14,123,7],[96,120,5],[87,128,5]])for(let i=0;i<n;i++)pu(PE[i%2],x+(q()-.5)*9,y+(q()-.3)*4,1+q()*.4,q()*6,.6)};
// 머리 위로 드리운 벚나무 가지
const twig=(s,a,b)=>{const m=nu(s),[X,Y]=[0,1].map(k=>m.filter((v,i)=>i%2==k)),N=X.length*8,P=t=>[al(X,t),al(Y,t)];
 // 겉·속·빛 세 겹. 빛 쪽(왼쪽 위)으로 밀어 그린다
 P.w=()=>{const e=(d,z)=>{const u=[],w=[];for(let i=0;i<=N;i++){const t=i/N,[x,y]=P(t),[g,h]=P(min(1,t+.01)),[g0,h0]=P(max(0,t-.01));let nx=h-h0,ny=g0-g;const l=Math.hypot(nx,ny)*(nx+ny>0?-1:1),r=(a+(b-a)*t**.8)*(1+.14*sin(i*1.7+a*9)*(1-t))/l;u.push(x+nx*r*(d+z),y+ny*r*(d+z));w.unshift(y+ny*r*(d-z));w.unshift(x+nx*r*(d-z))}return pl([...u,...w])};F(e(0,1),'#323');F(e(.22,.66),'#755');F(e(.5,.26),'#b88');
  for(let i=1;i<N*.7;i+=1.1){const t=i/N,r=a+(b-a)*t**.8;if(r<.6)break;const p=P(t),z=(q()-.6)*r;L(pa([p[0]+z-.3*r,p[1]+z*.4-.3*r,p[0]+z,p[1]+z*.4-.2*r,p[0]+z,p[1]+z*.4,p[0]+z+.1*r,p[1]+z*.4+.3*r]),.14,'#dcb8')}};return P},
// 짧은 마디 하나에서 꽃 여러 송이가 꽃자루에 매달린다
spur=(x,y,a,n,d)=>{const o=[];for(let i=0;i<n;i++){const b=a+(i-(n-1)/2)*(.6+q()*.3),l=1.6+q()*2.1;o.push([x+cos(b)*l,y+sin(b)*l+.5,b,l])}for(const [X,Y] of o)L(pa([x,y,x,y,(x+X)/2,(y+Y)/2-.4,X,Y]),.2,'#965');
 o.sort((p,r)=>r[3]-p[3]);for(const [X,Y,b,l] of o){const s=1.9+q()*.85,i=q()<.42?1:0,e=l>2.6&&q()<.5,r=e?b+PI/2:q()*6.3;if(!e){c.globalAlpha=.26;pu(SH[i],X+.35,Y+.6,s,r);c.globalAlpha=1}pu(e?FS[d]:FW[d*2+i],X,Y,e?s*.9:s,r)}},
bough=()=>{const T=[['-4 29 5 20 16 15 28 13.4 38 16 45 21.5',2.1,.32,14],['9 18 12.5 26 9.5 36 12 46.5',.7,.2,9],['22 14 27 20.5 26.5 28.5',.55,.2,5],['15 15.2 20 8 30 4',.75,.25,5],['31 13.8 39 8.6 47 7',.5,.2,5],['104 8 95 12 88 17.5 84 24.5',1.7,.3,8],['95 12 97.6 24 92.5 34 94.6 43',.62,.2,9],['90 16 82 10.5 73 9.4',.6,.2,5]].map(([s,a,b,n])=>[twig(s,a,b),n]),
 each=(m,f)=>{for(const [P,n] of T)for(let i=0;i<n*m;i++){const t=min(1,(i+.3+q()*.8)/n/m);f(...P(t),t,i)}};
 each(1,(x,y,t,i)=>spur(x+.6,y+1,PI*.5+(q()-.5)*3,2+q()*2,1));for(const [P] of T)P.w();
 each(1,(x,y,t,i)=>{if(q()<.45||t>.9)for(let j=0;j<2;j++){const a=q()*2.4+.3,X=x+cos(a)*3.8,Y=y+sin(a)*3.6;L(pa([x,y,x,y+1,X-.4,Y-2,X,Y-.8]),.2,'#965');pu(BD,X,Y,.95,PI+(x-X)*.12)}spur(x,y,i%2?PI*.2+q()*.8:PI*.9-q()*.8,1+q()*3.4|0,q()<.2?1:0)})};
// ── 움직이는 것: 잉어 둘과 그 위에 덮는 물 위 띠(y 82~113), 물결 동그라미, 떠가는 꽃잎
let FI,FR,FP;// 잉어 [그림, 가는 쪽, 물속 높이, 처음 자리, 빠르기, 길의 굽이, 굽이의 때], 물 위 띠, 떠가는 꽃잎
const turn=n=>{q=seeded('cherry-pond');while(n-->0)q()},// 난수를 n 번 뽑은 자리로: 바위·창포·꽃가지의 생김새를 고정한다
FY=82,FH=31,RP=[[52,74],[22,92],[86,80],[60,104],[36,84],[72,90]],
moving=G=>{FI=[[carp(INK,43,18),1,86.2,64,1.5,1.5,.8],[(o=>cv(o.width,o.height,()=>{c.scale(-1,1);c.drawImage(o,-o.width,0)}))(carp(GLD,41,17.2)),-1,99.8,64,1.25,4.8,.3]];
 // 잉어를 덮는 띠: 물결·꽃잎·창포·바위. 게임이 배경에 까는 어둠을 똑같이 미리 깔아 이음매가 안 보이게
 FR=cv(105*Z,FH*Z,()=>{c.scale(Z,Z);c.translate(2,-FY);c.drawImage(G,-2,WL,105,87);c.globalCompositeOperation='source-atop';const g=(k,x)=>{c.fillStyle=k;c.fillRect(x,FY,x?11:105,FH)},v=a=>`rgba(4,36,46,${a})`;g(lg(0,-4,0,136,[0,v(.1)],[.45,v(.096)],[1,v(.24)]),-2);for(const x of [-1.5,101.5]){c.fillStyle=lg(x,0,x<0?9.5:90.5,0,v(.6),v(0));c.fillRect(x<0?x:90.5,FY,11,FH)}c.fillStyle='rgba(255,255,255,.035)';c.fillRect(-2,FY,105,FH);c.globalCompositeOperation='destination-in';c.fillStyle=lg(0,FY,0,FY+FH,[0,'#0000'],[.12,'#000'],[.84,'#000'],[1,'#0000']);c.fillRect(-2,FY,105,FH)});
 FP=[0,1,2].map(i=>cv(3*Z,3*Z,()=>{c.scale(1.5*Z,1.5*Z);c.translate(1,1);c.drawImage(PE[i],-1,-1,2,2)}))};
return {
 jar(k){c=k;Z=max(4,min(9,c.getTransform().a));q=seeded('cherry-pond');c.save();c.imageSmoothingQuality='medium';sprites();sky();shore();at(66,49.6,.94,0,pav);water();near();const G=cv(105*Z,87*Z,()=>{c.scale(Z,Z);c.translate(2,-WL);face();turn(9095);edge()});c.drawImage(G,-2,WL,105,87);// 넘침선이 내려오는 높이(y 14~24)의 꽃은 진분홍으로 한 겹 그늘지게: 흰 점선이 꽃잎에 묻히지 않는다
 c.drawImage(cv(105*Z,60*Z,()=>{c.scale(Z,Z);c.translate(2,5);turn(13804);bough();c.globalCompositeOperation='source-atop';c.fillStyle=lg(0,-5,0,36,[0,'rgba(146,52,108,.2)'],[.7,'rgba(146,52,108,.2)'],'rgba(146,52,108,0)');c.fillRect(-2,-5,105,41)}),-2,-5,105,60);moving(G);c.restore()},
 live(k,t,wx,wy,K){c=k;const f=K/Z,md=(a,b)=>(a%b+b)%b;
  // 잉어: 그림을 세로로 열세 토막 내어, 길(잔잔한 물결 길)과 몸짓(꼬리로 갈수록 커지는 물결)만큼 비스듬히 밀어 찍는다
  for(const [o,d,y0,p,v,h,g] of FI){const W=o.width*f,H=o.height*f,m=md(t*v+p-14,140)-20,X=wx(d>0?m:100-m)-W/2,X0=Math.floor(X),n=13,off=x=>{const s=d>0?1-x/W:x/W,w=(X+x-wx(0))/K;return wy(y0+h*sin(w/17+g)+(.16+.84*s*s)*2.1*sin(t*2.1-s*5+y0))-H/2};
   for(let i=0;i<n;i++){const a=round(i*W/n),b=round((i+1)*W/n),e=(X+(a+b)/2-wx(0))/K,z=min(e,100-e);if(z<-5)continue;const ya=off(a),yb=off(b);c.save();c.globalAlpha=(d>0?.96:.9)*(.34+.66*ss(-3,10,z));c.transform(1,(yb-ya)/(b-a),0,1,X0+a,ya);c.drawImage(o,(a-X+X0)/f,0,(b-a)/f,o.height,0,0,b-a,H);c.restore()}}
  c.globalAlpha=1;c.drawImage(FR,round(wx(-2)),round(wy(FY)),round(FR.width*f),round(FR.height*f));
  // 가끔 번지는 동그란 물결
  c.strokeStyle='#e2f8ec';for(let i=0;i<3;i++){const g=t/6.4+i*.36+.3,p=g%1,[x,y]=RP[((g|0)*2+i*5)%6];c.globalAlpha=.55*(1-p)*min(1,p*8);c.lineWidth=.24*K*(1-.5*p);for(const m of [1,.52]){const r=(1+6.5*p)*m*K;c.beginPath();c.ellipse(wx(x),wy(y),r,r*.34,0,0,7);c.stroke()}}
  // 물 위를 떠가는 꽃잎
  for(let i=0;i<9;i++){const x=md(i*37.7+t*(.45+.25*(i%3)),108)-4,y=60+23*(i*.618%1)+.3*sin(t*.8+i),s=(.5+(y-53)/70)*K,z=ss(-3,8,min(x,100-x));c.save();c.globalAlpha=z;c.translate(wx(x),wy(y));c.scale(1,.55);c.rotate(i*2+.5*sin(t*.35+i)+t*.05);c.drawImage(FP[i%3],-s,-s,2*s,2*s);c.restore()}c.globalAlpha=1},
 lip(k){c=k;q=seeded('cherry-lip');if(!PE)sprites();for(const [x,s] of [[0,1],[A.JW,-1]]){for(let i=0;i<34;i++){const t=q(),X=x+s*(1.6-t*7.4),h=2.8*sin(PI*min(1,max(0,(t*7.4+.6)/8.4)));pu(PE[i%3],X,-5.2-q()*h,1.05+q()*.4,q()*6.3,.7)}}for(const [x,y,a] of [[.4,-3.5,2.2],[-3.4,-3.4,2.9],[101.9,-3.4,3.5],[99.8,-3.7,4]])pu(PE[0],x,y,1,a,.86);pu(FW[0],-3.2,-8.2,2.4,.3);pu(FW[1],A.JW+2.4,-7.7,2.2,.9);pu(FW[0],A.JW+5,-6.7,1.9,2)},
 mov:[12,3,k=>{c=k;c.translate(0,.9);c.scale(1.9,1.82);leaf1('#fffafb','#ffdde7','#f3a8c1')}],way:'berry',thm:['#071a22','#2e2038','#ffdbe6'],glo:'255,176,200',dim:['4,36,46',.24]}};
