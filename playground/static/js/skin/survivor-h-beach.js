/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 네온 생존자 바닥 '여름 바닷가'(2027-07-12): 밤 모래밭과 갯바위, 밀려왔다 가는 야광 물결, 옆걸음 게. 장면 하나가 1024×512, 두 장으로 나눠 깐다(row)
(window.NRS=window.NRS||{})['survivor-h-beach']=A=>{
const {mkc,hfill,lgr,rgr,mixH,hrand,clamp,lineSprite,tileC,spr}=A,{sin,cos,abs,sqrt,pow,floor:fl,round,max,min,atan2,PI}=Math,TU=PI*2,INK='#140e28',sm=(a,b,t)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)},L=a=>`rgba(206,212,255,${a})`,D=a=>`rgba(9,6,30,${a})`,U=a=>`rgba(66,108,255,${a})`; // L 달빛, D 그늘, U 야광
// 길 모양을 짧은 글로: M 옮김, L 곧은 줄, Q·C 휜 줄, Z 닫기
const P=s=>{if(!s.big)return s;const R=[];s.replace(/([A-Z])([^A-Z]*)/g,(_,k,v)=>{const [f,n]={M:['moveTo',2],L:['lineTo',2],Q:['quadraticCurveTo',4],C:['bezierCurveTo',6],Z:['closePath',1]}[k];v=v.match(/-?\d*\.?\d+/g)||[0];for(let i=0;i<v.length;i+=n)R.push([f,v.slice(i,i+n)])});return g=>R.forEach(([f,v])=>g[f](...v))};
const fil=(c,q,f)=>hfill(c,q,P(f)),pen=(c,q,w,f)=>{c.strokeStyle=q;c.lineWidth=w;c.beginPath();P(f)(c);c.stroke()},ink=(c,f,q,w=2)=>{pen(c,INK,w,f);fil(c,q,f)},el=(c,q,X,Y,a,b=a,r=0)=>hfill(c,q,g=>g.ellipse(X,Y,a,b,r,0,7)),dot=(g,X,Y,z)=>{g.moveTo(X+z,Y);g.arc(X,Y,z,0,7)},line=(g,V,o=0)=>V.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0]+o,p[1]+o)),at=(c,X,Y,a,f,s=1,t=s)=>{c.save();c.translate(X,Y);c.rotate(a);c.scale(s,t);f(c);c.restore()},clip=(c,d,f)=>{c.save();c.beginPath();P(d)(c);c.clip();f();c.restore()},ng=(q,k=.3)=>mixH(q,'#2a2550',k);
// 위아래 512 로 이어지는 굽이: SH 물가, RK 갯바위, RIB 야광 띠, SW 물결
const SH=y=>950+14*sin(y*TU/512+.6)+7*sin(y*TU/256+2.1)+3*sin(y*TU/128+.4),RK=y=>572+20*sin(y*TU/512+3.6)+9*sin(y*TU/256+1),RIB=[[.24,1,2],[.52,3.4,1],[.8,.2,2]].map(([t,p,k])=>y=>RK(y)+40+(SH(y)-RK(y)-60)*(t+.11*sin(k*y*TU/512+p)+.04*sin(5*y*TU/512+p))),SW=y=>{const w=y/512*TU;return 147*sin(2*w+.4)+98*sin(3*w+1.7)+49*sin(7*w)};
const run=(g,F,s=8)=>{for(let y=-16;y<=528;y+=s)g[y<-15?'moveTo':'lineTo'](F(y),y)};
/* 땅을 한 점씩 셈(한 줄마다 쉬어 갈 수 있게). 모래결은 방향이 조금씩 다른 잔물결을 겹쳐 저절로 갈라지고 합쳐진다. CT = cos 표 */
const TX={},CT=Float32Array.from({length:1024},(_,i)=>cos(i/1024*TU)),RX=Int32Array.of(22,21,23,20,25,22,24),RY=Int32Array.of(0,3,-2,-5,4,6,-6),RA=Float32Array.of(1,.8,.8,.55,.5,.5,.42),O=new Float64Array(7),C3=new Float64Array(6);
const HUE=Float32Array.of(47,42,74,22,20,27,33,33,66,176,166,232,10,7,34,30,50,104,7,14,40,96,140,236,2,4,20,62,104,255); // 마른 모래·밝기(더함)·젖은 모래·모래결 볕·그늘·얕은 물·깊은 물·물결 볕·그늘·야광
const sand=(X,Y2,d,e,k)=>{const s=.5+.24*CT[(X+Y2+50)&1023]+.18*CT[(2*X-Y2-70)&1023]+.12*CT[(3*X+2*Y2+300)&1023],wt=.86*(1-sm(26,108,d)),f=k?sm(40,116,d)*(e>-40?sm(4,-34,e):1):0;let z=0,Z=9;
 if(f>.02){let u=0,v=0;for(let n=0;n<7;n++){const h=RX[n]*2*X+O[n]|0;u+=RA[n]*CT[h&1023];v+=RA[n]*CT[(h-256)&1023]}
  const t=atan2(v,u)/TU+.5,q=t/.66;z=(t<.66?-.3+1.25*q*sqrt(q):t<.72?.95-(t-.66)*31.6:-.95+(t-.72)*2.32)*f*min(1,sqrt(u*u+v*v)*.55)*(.06+.94*sm(.34,.76,.5+.28*CT[(2*X+Y2+200)&1023]+.2*CT[(X-2*Y2+90)&1023]+.14*CT[(3*X+Y2)&1023]));if(z>0)z*=.23;else{z*=-.36;Z=12}}
 for(let q=0;q<3;q++){let v=HUE[q]+HUE[3+q]*s;v+=(HUE[6+q]-v)*wt;C3[q]=v+(HUE[Z+q]-v)*z}};
const water=(X,d,e,w1,a1,a2,G)=>{const h=8480*Math.log(1+d/260)+w1,dp=sqrt(sm(4,190,d)*sm(-8,120,e)),j=.5+a1*CT[(a2+d*3.9)&1023];let hi=max(0,CT[h&1023]),lo=max(0,CT[(h+640)&1023]),gl=0;hi*=hi*hi*hi*(.25+.75*j*sqrt(j))*(.34-.0005*d);lo*=lo*.3;for(let n=0;n<3;n++){const q=(X-G[n])/(26+n*5);gl+=.11/((1+q*q)*(1+q*q))}
 for(let q=0;q<3;q++){let b=HUE[15+q]+(HUE[18+q]-HUE[15+q])*dp;b+=(HUE[21+q]-b)*hi;b+=(HUE[24+q]-b)*lo;C3[3+q]=b+(HUE[27+q]-b)*gl}};
const land=function*(vr,N){if(TX[vr])return TX[vr];const K=mkc(N+4,N+4),q=K.getContext('2d'),I=q.createImageData(N+4,N+4),E=I.data;let k=0;
 for(let y=-2;y<N+2;y++){const Y=(y+N)%N/N*512,w=Y/512*TU,s1=SH(Y),r1=RK(Y),w1=SW(Y),a1=.5*sin(4*w+1),a2=326*sin(3*w+2.6),G=RIB.map(F=>F(Y));for(let n=0;n<7;n++)O[n]=RY[n]*Y*2+n*n*131;
  for(let a=-2;a<N+2;a++,k+=4){const X=((a+vr*N)/N*512+1024)%1024,rt=X>760,d=rt?X-s1:X+1024-s1,e=rt?999:X-r1,m=rt?sm(7,-9,d):sm(-9,7,e);if(m<1)sand(X,Y*2,d,e,N>99);if(m>0)water(X,max(0,s1-X),e,w1,a1,a2,G);for(let q=0;q<3;q++)E[k+q]=m<=0?C3[q]:m>=1?C3[3+q]:C3[q]+(C3[3+q]-C3[q])*m;E[k+3]=255}yield}
 q.putImageData(I,0,0);K.z=512/N;return K},all=g=>{let q;while(!(q=g.next()).done);return q.value};
/* 조개·불가사리·소라(크기 1) */
const FAN='M-.26.74Q-1.2.1-.92-.42-1.02-.82-.62-.74-.5-1.12-.2-.88 0-1.22.2-.88.5-1.12.62-.74 1.02-.82.92-.42 1.2.1.26.74Z',CON='M-1.15-.12Q-.7-.42-.3-.56 .3-.86.8-.34 1.12.06.86.44 .5.78 0 .52-.6.3-1.15-.12Z',STA=g=>{for(let i=0;i<5;i++){const a=i*TU/5-PI/2,F=(o,z)=>[cos(a+o)*z,sin(a+o)*z];g[i?'lineTo':'moveTo'](...F(-.2,.86));g.quadraticCurveTo(...F(0,1.12),...F(.2,.86));g.quadraticCurveTo(...F(.5,.44),...F(.628,.42))}g.closePath()};
const body=(c,F,q)=>{at(c,.18,.26,0,c=>fil(c,D(.5),F));pen(c,mixH(q,'#140a24',.72),.2,F);fil(c,rgr(c,-.3,-.5,.1,0,.2,1.4,mixH(q,'#ffffff',.42),q,mixH(q,'#3a1c44',.55)),F)};
const SEA=[(c,q)=>{body(c,FAN,q);pen(c,mixH(q,'#3a1c44',.5),.09,'M-.12.6Q-.62.05-.84-.43M-.06.6Q-.31.05-.48-.7M0 .6L0-.8M.06.6Q.31.05.48-.7M.12.6Q.62.05.84-.43');pen(c,L(.5),.08,g=>g.arc(0,.3,.8,-2.4,-1.5))},
 (c,q)=>{body(c,STA,q);hfill(c,mixH(q,'#f0d8e0',.4),g=>{for(let i=0;i<25;i++){const a=(i%5)*TU/5-PI/2,k=fl(i/5);dot(g,cos(a)*(.12+k*.18),sin(a)*(.12+k*.18),.07-k*.008)}})},
 (c,q)=>{body(c,CON,q);pen(c,mixH(q,'#4a2030',.55),.1,'M-.78-.32Q-.6 0-.72.1M-.46-.5Q-.18-.02-.4.32M-.05-.64Q.24-.2.1.1');el(c,rgr(c,.5,.2,.04,.44,.2,.42,'#4a2040','#9a6478','#c9a4a8'),.42,.2,.4,.24,.5);pen(c,L(.5),.08,'M-.2-.52Q.3-.68.66-.3')}],SC=['#e9b4a2','#d9c3a4','#b9a6dc','#e8a07c','#c9d0e6'].map(q=>ng(q,.24));
/* 갯바위: 윗면·비탈·옆벽으로 면을 나눈 현무암. dry = 마른 돌 */
const rock=(c,X,Y,z,s,dry)=>{const r=hrand(s,41),n=8+s%3,h=z*.46,V=[],T=[],an=(p,q)=>atan2((p[1]+q[1])/2-Y+h*.5,(p[0]+q[0])/2-X),lit=(a,k)=>mixH(mixH('#1d2142','#8790bd',pow(.5+.5*cos(a+2.25),1.5)*k),r()<.5?'#54486e':'#2f3a62',.2);
 for(let i=0;i<n;i++){const a=i/n*TU+(r()-.5)*.4,d=z*(.82+r()*.3),e=d*(.5+r()*.2);V.push([X+cos(a)*d,Y-h*.5+sin(a)*d*.7]);T.push([X-z*.08+cos(a+.1)*e,Y-h*.5-z*.13+sin(a+.1)*e*.66])}
 el(c,D(.5),X+z*.18,Y+h*.66,z*1.1,z*.7);const face=(q,F)=>{c.fillStyle=c.strokeStyle=q;c.lineWidth=.7;c.beginPath();line(c,F);c.closePath();c.fill();c.stroke()},dn=p=>[p[0]-(p[0]-X)*.04,p[1]+h];
 for(let i=0;i<n;i++){const p=V[i],q=V[(i+1)%n],a=an(p,q);if(sin(a)>-.35){const t=lit(a,.5);face(lgr(c,0,Y-h*.4,0,Y+z*.95,mixH(t,'#0a0c22',.18),mixH(t,'#080a1e',.62)),[p,q,dn(q),dn(p)])}}
 for(let i=0;i<n;i++){const p=V[i],q=V[(i+1)%n],u=T[i],w=T[(i+1)%n],t=lit(an(p,q),.86);face(t,[p,q,w,u]);if(r()<.5)face(mixH(t,r()<.5?'#aab0dc':'#101430',.16),r()<.5?[p,q,w]:[q,w,u])}
 face(lgr(c,X-z*.6,Y-z*.7,X+z*.5,Y+z*.2,'#9aa2ce','#6a7199','#474d78'),T);
 pen(c,L(.45),.9,g=>{for(const F of [V,T])F.forEach((p,i)=>{const q=F[(i+1)%n];if(cos(an(p,q)+2.25)>.3)line(g,[p,q])})});
 if(z>11)for(let k=0;k<2;k++){let x=X-z*.3+r()*z*.5,y=Y-h*.5-z*.4,a=1.2+r()*.8;const F=[[x,y]];for(let i=0;i<4;i++){x+=cos(a)*z*.19;y+=sin(a)*z*.17;a+=(r()-.5)*1.5;F.push([x,y])}pen(c,L(.28),.9,g=>line(g,F,.9));pen(c,D(.7),.9,g=>line(g,F))} // 금
 for(let i=0;i<z*.8;i++){const a=r()*TU,d=sqrt(r())*z*.74;el(c,r()<.55?D(.4):L(.3),X+cos(a)*d,Y-h*.55+sin(a)*d*.64,.5+r()*1.1,.4+r()*.6,a)}if(dry)return;
 if(z>8)for(let k=0;k<2;k++){const a=.2+r()*2.6;for(let i=0;i<z*.24;i++){const x=X+cos(a)*z*.74+(r()-.5)*z*.44,y=Y+h*.2+sin(a)*z*.4+(r()-.5)*z*.26,w=.8+r()*.8;el(c,'#0c0e24',x+.4,y+.5,w+.5);el(c,'#a3a2c6',x,y,w);el(c,'#2c2a4a',x+.1,y+.1,w*.4)}} // 따개비
 pen(c,U(.6),1.5,g=>g.ellipse(X,Y+h*.62,z*.98,z*.62,0,.2,2))};
// 거품 레이스: 칠해 둔 띠에 점마다 제 몫의 칸(보로노이)을 벽만 남기고 뚫는다. pt() → [가로, 세로, 간격, 벽 두께], k 세로 늘이기
const lace=(c,n,k,pt)=>{const F=[];for(let i=0;i<n;i++){const q=pt();if(F.every(p=>(p[0]-q[0])**2+(p[1]-q[1])**2>((p[2]+q[2])/2)**2))F.push(q)}c.globalCompositeOperation='destination-out';hfill(c,'#000',g=>{for(const p of F){const V=[],N=F.filter(q=>(q[0]-p[0])**2+(q[1]-p[1])**2<5.8*p[2]*p[2]),md=i=>{const a=V[i],b=V[(i+1)%11];return[(a[0]+b[0])/2,(a[1]+b[1])/2]};for(let i=0;i<11;i++){const u=cos(i*TU/11),v=sin(i*TU/11);let R=p[2]*1.2;for(const q of N){const t=u*(q[0]-p[0])+v*(q[1]-p[1]);if(t>0)R=min(R,((q[0]-p[0])**2+(q[1]-p[1])**2)/2/t)}R=max(.2,R-p[3]);V.push([p[0]+u*R,(p[1]+v*R)*k])}g.moveTo(...md(10));V.forEach((q,i)=>g.quadraticCurveTo(...q,...md(i)))}});c.globalCompositeOperation='source-over'};
const deco=function*(c,vr){const OX=vr*512,r=hrand(37,19),V=[-512,0,512];
 const put=(X,Y,R,f)=>{for(const a of [-1024,0,1024])for(const b of V){const x=X-OX+a,y=Y+b;if(x>-R&&x<512+R&&y>-R&&y<512+R)at(c,x,y,0,f)}}; // 끝에 걸치면 맞은편에도
 for(let n=0;n<1900;n++){const X=r()*511,Y=r()*511,z=.7+r()*1.1,q=r(),a=r();if(vr&&X+512<SH(Y)+4&&X+512>RK(Y)-8)continue;c.globalAlpha=.07+a*.17;c.fillStyle=q<.52?'#c9bfff':'#0a0620';c.fillRect(X,Y,z,z)}c.globalAlpha=1;yield; // 모래알
 const band=(X,f)=>{for(const a of [-1024,0,1024]){const x=X-OX+a;if(x>-260&&x<772)at(c,a-OX,0,0,f)}};
 band(780,()=>{ // 바다: 물마루의 볕 조각, 야광 알갱이
  for(let n=1;n<8;n++){const F=y=>SH(y)-260*(Math.exp((1024*n-SW(y))/8480)-1);for(let i=0;i<5;i++){const Y=r()*512,l=12+r()*r()*66,w=.7+r()*1.5;for(const b of V)if(Y+b>-90&&Y+b<602)hfill(c,`rgba(150,184,255,${.42-n*.04})`,g=>{for(let k=0;k<25;k++){const t=k<13?k/12:(24-k)/12,y=Y+b+(t*2-1)*l;g[k?'lineTo':'moveTo'](F(y)+(k<13?1:-1)*w*sin(PI*t)*(.6+.4*sin(t*9+Y)),y)}})}}
  RIB.forEach(F=>{for(let i=0;i<34;i++){const Y=r()*512,X=F(Y)+(r()+r()+r()-1.5)*24,z=1.5+r()*r()*4.5;for(const b of V)if(Y+b>-8&&Y+b<520)el(c,rgr(c,X,Y+b,0,X,Y+b,z,'rgba(150,188,255,.85)',U(.36),U(0)),X,Y+b,z)}})});
 yield;band(1000,()=>{ // 젖은 모래: 비친 하늘빛, 파도가 닿았다 간 자국
  for(let i=0;i<30;i++){const Y=r()*512,d=6+r()*52,l=10+r()*34;for(const b of V)pen(c,`rgba(132,146,232,${.04+r()*.05})`,3+r()*5,g=>line(g,[-1,-.5,0,.5,1].map(q=>[SH(Y+q*l)+d,Y+q*l+b])))}
  for(const [d,H,k,p,a] of [[14,20,3,.4,.36],[34,24,2,1.5,.28],[62,17,3,2.4,.22]]){const F=y=>SH(y)+d+H*(.6*pow(abs(sin(k*PI*y/512+p)),.7)+.42*pow(abs(sin((k*2+1)*PI*y/512+p*2)),.7))+1.8*abs(sin(17*PI*y/512))+1.2*sin(y*TU*9/512);for(const [q,o,w] of [[D(.3),1.7,1.5],[L(a+.06),0,.95]])hfill(c,q,g=>{for(let i=0;i<=216;i++){const y=(i<109?i:216-i)*5-14;g[i?'lineTo':'moveTo'](F(y)+o+(i<109?w:-w)*pow(.5+.5*sin(y*TU*(k+1)/512+p*4),1.3),y)}});for(let i=0;i<46;i++){const Y=r()*512;pen(c,L(a*.9),.7,g=>g.arc(F(Y)-1-r()*r()*9,Y,.6+r()*1.3,0,7))}}});
 yield;
 // 어른과 아이의 맨발 자국
 const SOLE=P('M-3.2-5.6C-3-7.6 2.4-8 4-5.4 5.4-3 4.2.2 3.4 2.6 3.2 4.6 3.8 6.6 2.6 8.8 1.2 11-2.6 10.8-3.2 8.2-3.8 5.6-1.6 3.6-1.8.8-2-1.6-3.6-3.2-3.2-5.6Z'),FT=g=>{SOLE(g);[[-2.5,-9.7,1.75],[.2,-10.4,1.25],[2.1,-9.8,1.1],[3.7,-8.6,1],[4.9,-7,.85]].forEach(q=>dot(g,...q))},FX=y=>184+26*sin(y*TU/512+1.2)+8*sin(y*TU/256);
 for(const [n,d,z,w] of [[14,0,1.05,6],[22,27,.62,4]])for(let i=0;i<n;i++){const Y=(i+.4)*512/n,s=i%2?1:-1;put(FX(Y)+d-s*w,Y+(r()-.5)*3,14,g=>at(g,0,0,PI-atan2(FX(Y+4)-FX(Y-4),8)+s*.16,g=>{at(g,-s*.9,-1.1,0,g=>fil(g,L(.3),FT));fil(g,D(.6),FT);el(g,L(.12),-s*.5,6,1.5,2.4);el(g,L(.12),0,-4,2.6,1.5,.3)},z*s,z))}};
// 땅에 놓인 것: 굽지 않고 칸마다 딴 자리에 놓아 위아래로 되풀이되지 않는다. S 조개 W 만조선 해초 H 게 집과 모래 경단 G 갈매기 발자국 B 갯돌(4~7 마른 돌, 8·9 잔돌)
const GA=[-.7,.5,2.4],SL=[[0,8,.5],[0,5.4,-1],[1,11,.3],[2,9,-.5],[0,6.4,2.2],[0,7.6,1.1],[1,8.7,1.4],[2,7,2.4],[0,6.8,-.7],[0,4.6,2.8]],GD={
S:n=>[30,30,c=>{const [k,z,a]=SL[n];at(c,15,15,a,c=>SEA[k](c,k?ng(k>1?'#dcb48a':n>2?'#aab2ec':'#c9aaee'):SC[n%5]),z)}],
W:n=>[44,98,c=>{c.translate(-8,-15);const r=hrand(n,37);for(let i=0;i<13;i++){const q=r(),z=3+r()*(i%6?5:11),b=(r()-.5)*(i%6?7:16);at(c,30+(r()-.5)*(r()<.25?32:13),(i%2?44:84)+(r()+r()-1)*(i%3?15:30),r()*TU,g=>{if(q<.66){let F=`M${-z} 0Q0 ${b} ${z} 0`;if(q<.36)for(let k=0;k<3;k++){const u=r()*1.6-.8,y=b*.5*(1-u*u);F+=`M${u*z} ${y}L${u*z+(r()-.5)*5} ${y+(r()<.5?-1:1)*(1.6+r()*3)}`}at(g,.4,1,0,g=>pen(g,D(.6),2.6,F));pen(g,ng(q<.36?'#54694a':q<.5?'#6e4f60':'#3f5a5e',.16),i%6?1.5:2.3,F)}else if(q<.78){at(g,.3,1,0,g=>pen(g,D(.6),2.4,`M${-z} 0L${z} .6`));pen(g,'#857192',1.3,`M${-z} 0L${z} .6M${z*.2} .2L${z*.6}-2`)}else{el(g,D(.5),.7,.9,2,1.5);el(g,SC[i%5],0,0,1.8,1.3)}})}}],
H:n=>[68,58,c=>{const r=hrand(n,3),s=1-n*.12;c.translate(34,27);el(c,L(.36),.9,.9,5.4*s,4.2*s);el(c,'#0a0620',0,0,4.8*s,3.7*s);for(let i=0;i<46;i++){const a=n*1.7-.9+r()*4.4,d=(9+sqrt(r())*24)*s,z=(1+r()*1.1)*s,x=cos(a)*d,y=sin(a)*d*.8;el(c,D(.55),x+.8,y+1,z);el(c,'#8d84b8',x,y,z);el(c,L(.65),x-z*.3,y-z*.35,z*.4)}}],
G:n=>[18,18,c=>at(c,9,9,GA[n],c=>{const F='M0 0L4.4-3.2M0 0L5.4 0M0 0L4.4 3.2M0 0L-2 0';at(c,.5,.9,0,c=>pen(c,L(.26),1,F));pen(c,D(.6),1,F)})],
B:n=>{const z=[24,13,19,10,21,9,15,11,5,7.6][n];return[z*2.6+2,z*2.2+2,c=>rock(c,z*1.26+1,z*1.14+1,z,n*7+3,n>3)]}};
/* 타일: 처음엔 성긴 땅만 깔고, 모래결과 놓인 것들은 air 가 틈틈이 이어 굽는다(시작할 때 안 멈칫하게) */
const JB=[],floor=(TP,vr)=>{const [cv,c]=tileC(TP),lay=K=>{const z=K.z;c.drawImage(K,-2*z,-2*z,K.width*z,K.height*z)};lay(TX[vr]||all(land(vr,64)));
 JB.push((function*(){const dv=mkc(TP,TP),d=dv.getContext('2d');d.scale(TP/512,TP/512);d.lineJoin=d.lineCap='round';yield*deco(d,vr);TX[vr]=yield*land(vr,256);c.imageSmoothingQuality='high';lay(TX[vr]);c.drawImage(dv,0,0,512,512)})());return cv};
/* ── 소품: 빛은 왼쪽 위, 그림자는 오른쪽 아래 ── */
const grain=(c,r,n,X,Y,w,h)=>{for(;n-->0;){c.fillStyle=r()<.5?D(.35):L(.3);c.fillRect(X+r()*w,Y+r()*h,.4+r()*.8,.4+r()*.6)}};
const PR=[
 [52,c=>{const r=hrand(3,9),S4=['#cbbde6','#a899cb','#77699f','#4b4072']; // 모래성: 양동이로 찍은 탑 셋, 무너진 귀퉁이, 둘레 도랑
  el(c,D(.42),6,24,48,20);el(c,rgr(c,0,20,30,0,22,48,D(.75),D(.6),D(0)),0,22,49,21);const B0='M-40 24Q-42 13-31 11-22 3-6 5 12 1 25 8 38 10 41 21 40 31 22 33 4 38-14 35-38 34-40 24Z';fil(c,lgr(c,-30,0,26,36,'#a99acb','#7d6fa6','#4c4174'),B0);clip(c,B0,()=>grain(c,r,200,-42,2,84,36));
  const tw=(X,Y,b,t,h)=>{const F=`M${X-b-1.5} ${Y}Q${X-t-1} ${Y-h*.6} ${X-t} ${Y-h}L${X+t} ${Y-h}Q${X+t+1} ${Y-h*.6} ${X+b+1.5} ${Y}Q${X} ${Y+b*.5} ${X-b-1.5} ${Y}Z`;el(c,D(.5),X+b*.7,Y+2,b*1.05,b*.42);pen(c,D(.5),1.6,F);fil(c,lgr(c,X-b,0,X+b,0,...S4),F);
   clip(c,F,()=>{grain(c,r,b*14,X-b-2,Y-h,b*2+4,h+b*.5);hfill(c,lgr(c,0,Y-h*.3,0,Y+b*.4,D(0),D(.4)),g=>g.rect(X-b-3,Y-h*.4,b*2+6,h));for(const i of [.3,.6])pen(c,D(.24),.8,g=>g.ellipse(X,Y-h+h*i,t+i*2,t*.34,0,0,PI))});el(c,'#8f80b5',X,Y-h,t,t*.36);el(c,'#6b5d95',X+.4,Y-h+.5,t*.66,t*.2);
   for(let i=0;i<7;i++){const a=TU*i/7+.35,x=X+cos(a)*t*.86,y=Y-h+sin(a)*t*.3,w=t*.27,k=t*.44*(.85+r()*.3),G=`M${x-w} ${y}L${x-w*.9} ${y-k}Q${x} ${y-k-1.2} ${x+w*.9} ${y-k}L${x+w} ${y}Z`;pen(c,D(.35),1,G);fil(c,mixH('#d6c9ee','#5a4d83',.5+.5*cos(a)),G)}};
  tw(13,13,10,7.6,31);tw(-20,17,11,8.6,20);fil(c,lgr(c,-14,0,18,0,...S4.slice(1)),'M-14 27L-13 10Q0 6 14 10L16 27Q0 33-14 27Z');fil(c,'#1a1234','M-5 28L-5 20Q-4.6 14 0 13.6 4.6 14 5 20L5 28Q0 30-5 28Z');pen(c,L(.6),1,'M-6.4 27L-6.4 20Q-6 12.6 0 12.2');at(c,0,9,0,c=>SEA[0](c,ng('#e9b4a2',.12)),3.6);tw(28,26,8,6.4,13);
  fil(c,lgr(c,30,20,46,34,...S4.slice(1)),'M25 30Q28 24 33 24.4 36 20.6 39.6 24 45 25 48 31.4 38 35.4 25 30Z');for(let i=0;i<30;i++){const x=24+r()*26,y=26+r()*7,z=.4+r()*r()*1.7;el(c,D(.5),x+.5,y+.7,z);el(c,S4[r()<.5?1:2],x,y,z)}
  ink(c,'M13-17L14.4-37','#0000');pen(c,'#8d7892',1.2,'M13-17L14.4-37');fil(c,lgr(c,15,-37,30,-28,'#7fa06c','#3c5c4c'),'M14.4-36.6Q22-41 31-33.4 23-29 14.2-31.4Z');pen(c,D(.7),.8,'M14.4-34Q22-35.4 29.6-33.2')}],
 [42,c=>{const Z=g=>{g.ellipse(0,0,34,27.5,0,0,7);g.closePath();g.moveTo(14,-1.6);g.ellipse(-.5,-1.6,14.5,10,0,0,-TU,true)}; // 튜브
  at(c,4,6,0,c=>fil(c,D(.5),Z));ink(c,Z,'#b9b6dc',2.4);clip(c,Z,()=>{for(let i=0;i<4;i++)hfill(c,'#a9455c',g=>{g.moveTo(0,-1);for(let k=0;k<9;k++){const b=i*PI/2+.35+k*.0982;g.lineTo(cos(b)*50,-1+sin(b)*40)}});
   at(c,0,0,0,c=>el(c,rgr(c,-1,-2,13,-1,-1,36,D(.72),D(.12),L(.1),D(.16),D(.78)),0,0,60),1,.8);hfill(c,lgr(c,-26,-24,26,24,L(.24),D(0),D(.5)),g=>g.rect(-50,-50,100,100))});
  pen(c,L(.85),2.6,g=>g.ellipse(-1,-1.6,26.5,20.6,0,3.55,4.25));pen(c,L(.7),2,g=>g.ellipse(-1,-1.6,26.5,20.6,0,4.42,4.56));pen(c,U(.6),1.6,g=>g.ellipse(0,0,31,24.6,0,.35,1.2));el(c,INK,25,12,3.6,2.9,.5);el(c,'#d8d4ee',24.7,11.6,2.5,1.9,.5)}],
 [60,c=>{const BD='M47-1.8Q34-7.6 17-7.4 8-7 3-9.4-6-13.6-16-14.4-19.6-12.4-18-9.6-22.4-8.4-20.4-4.8-24.4-2.6-21.8 1-24.6 4.2-20.8 6.4-22 10.2-17.4 10.8-17.4 14.4-12.4 13.8-3 11.4 4 8.4 9 6.6 17 7 34 6.6 47 1.8Z',PO='M-54 0L53 0'; // 접은 파라솔: 끈에서 잘록, 밑단은 물결
  at(c,5,7,-.5,c=>{fil(c,D(.5),BD);pen(c,D(.5),3.6,PO)});c.rotate(-.5);pen(c,INK,4.8,PO);pen(c,lgr(c,0,-1.5,0,1.5,'#e4e6ff','#8f93b8','#474a70'),3,PO);el(c,INK,53.6,0,3.4);el(c,rgr(c,53,-1,.4,53.6,0,3,'#e9d3a4','#a5783e'),53.6,0,2.4);pen(c,INK,2.4,BD);
  clip(c,BD,()=>{const Q=[-14.8,-9.4,-4.6,1,6.2,10.6,14.6];for(let i=0;i<6;i++){const u=Q[i],v=Q[i+1],F=`M50 0Q30 ${u*.5} 12 ${u*.5}Q-4 ${u*.72}-26 ${u}L-26 ${v}Q-4 ${v*.72} 12 ${v*.5}Q30 ${v*.5} 50 0Z`;fil(c,i%2?'#b8b4d8':'#b4853f',F);fil(c,lgr(c,0,u,0,v,L(.3),D(0),D(.6)),F)}hfill(c,lgr(c,0,-13,0,13,L(.2),D(.06),D(.6)),g=>g.rect(-26,-16,76,32));hfill(c,lgr(c,2,0,20,0,D(0),D(.5),D(0)),g=>g.rect(2,-12,18,24))});
  pen(c,INK,5.4,'M11-7.6Q14 0 11.4 7.4');pen(c,'#8b4a62',3.2,'M11-7.2Q14 0 11.4 7');pen(c,L(.55),1.1,'M10.6-6Q11.8-4 12.2-2M-12-12.6Q-2-10.6 4-7.8M18-6Q32-6 44-2')}],
 [30,c=>{const F='M-19-5C-18 9-8 16 1 16 11 16 19 8 19-5L16.4-3.2Q14.6 1.6 10.4.4 8.8 6 3.4 4.4-.2 8.4-4.4 4.8-9.6 6-10.8 1-15.2 1.8-16.4-3Z',RD='M-18-6C-17 8-8 14.6 1 14.6 10 14.6 18 7 18-6',seed=(x,y,a)=>{el(c,L(.2),x+.6,y+.7,1.2,1.9,a);el(c,'#120a1c',x,y,1.1,1.8,a)}; // 수박 껍질
  for(const [X,Y,a,s] of [[-6,-4,-.35,1],[12,12,.75,.72]]){at(c,X+3,Y+4,a,c=>fil(c,D(.5),F),s);at(c,X,Y,a,c=>{ink(c,F,'#b04a62',2.2);clip(c,F,()=>{pen(c,'#c8d0c4',7,RD);pen(c,'#8fb893',4,RD);pen(c,'#2f6650',2.8,'M-19-6C-18 9-8 16 1 16 11 16 19 8 19-6');hfill(c,D(.35),g=>g.rect(2,-10,20,30))});seed(-8,8,.5);seed(3,8.6,-.2);seed(11,5,-.7);pen(c,L(.5),1,'M-17.6 1Q-15 9-8.6 12.4')},s)}
  for(const q of [[-20,14,.4],[-14,19,1.4],[24,-6,.2],[-24,4,2],[2,22,.9]])seed(...q)}],
 [40,c=>{const r=hrand(6,6),Q=[]; // 모닥불 자리(숯불은 따로 깜박인다)
  el(c,rgr(c,0,2,8,0,2,38,D(.85),D(.55),D(0)),0,2,38,30);el(c,'#1d1730',0,2,20,14);for(let i=0;i<90;i++){const a=r()*TU,d=sqrt(r())*19,z=.5+r()*1.8;el(c,r()<.5?L(.24):D(.6),cos(a)*d,2+sin(a)*d*.7,z,z*.6,a)}
  for(let i=0;i<10;i++){const a=i/10*TU+r()*.24;Q.push([cos(a)*27,3+sin(a)*20,6.2+r()*2.6,i*3+11,1])}Q.sort((a,b)=>a[1]-b[1]);const st=k=>Q.forEach(q=>q[1]<3===k&&rock(c,...q));st(true);
  for(const [a,l,X,Y] of [[.5,19,0,1],[-.62,18,1,2],[1.45,14,-1,0]])at(c,X,Y,a,c=>{el(c,D(.6),1,2,l,3.4);const F=`M${-l}-3Q0-4.6 ${l-2}-3.2L${l} 0 ${l-2.4} 3Q0 3.6 ${-l} 2.8Z`;ink(c,F,lgr(c,-l,0,l,0,'#6a5468','#2a1f34','#15101f','#241a2c'));pen(c,L(.3),.8,g=>{for(let i=0;i<5;i++){const x=-l+3+i*l/2.8;line(g,[[x,-2.6+r()*2],[x+4+r()*4,-2.2+r()*3.4]])}});el(c,'#8a7288',-l,0,1.7,3);el(c,'#4a3850',-l,0,.8,1.6)});
  st(false);c.globalCompositeOperation='source-atop';c.fillStyle='rgba(84,58,74,.26)';c.fillRect(-40,-40,80,80)}],
 [28,c=>{const F='M-20-6.4C-22-6-22.6-3-22.6 0-22.6 3.4-21.6 6.6-19 7L3 7.4C8 7 9.6 3.8 13.4 3.4L19 3.2 19-3.2 13.4-3.4C9.6-3.8 8-6.6 3-7Z',M='-24 5-15 8.6-7 4.6 0 8 8 3.4 12 8.6 19 9.6 20 14'; // 편지 든 유리병: 반쯤 모래에 묻힘
  at(c,3.4,2.4,-.5,c=>fil(c,D(.5),F));at(c,0,-1,-.5,c=>{ink(c,'M18-2.7L24.4-2.3 24.4 2.3 18 2.7Z','#8b6a5e',1.4);fil(c,lgr(c,0,-7,0,7,'rgba(96,142,140,.75)','rgba(40,84,104,.72)','rgba(16,36,62,.86)'),F);
   clip(c,F,()=>{fil(c,D(.4),'M-15-1L2 0 2 6-15 5.6Z');fil(c,lgr(c,0,-4,0,4,'#d9cdb8','#a89aa0','#6d6284'),'M-16-3.6L1-3.8Q3.2-3.6 3.2 0 3.2 3.6 1 3.8L-16 3.6Q-18.4 0-16-3.6Z');pen(c,'#8b3f56',2,'M-7.4-4Q-6 0-7.4 4');pen(c,D(.4),.7,'M1-3.8Q-1.2 0 1 3.8')});pen(c,'#0f1c33',1.5,F);pen(c,L(.85),1.4,'M-17-4.6L-2-5M1-5L4-4.7M11-2.2L17-2.1');pen(c,L(.4),1.3,'M-19 5.2L0 5.8M17.6-3.2L17.6 3.2')});
  fil(c,lgr(c,0,4,0,20,'#7d70a6','#5b5087','rgba(80,70,122,0)'),`M-28 13Q${M} 10 20-6 19-24 20-28 13Z`);pen(c,L(.5),1,`M-28 13Q${M}`);const r=hrand(8,8);grain(c,r,80,-24,9,42,8)}],
 [22,c=>{const F='M-4.6-12.4C-1.8-15 4.4-14.4 5.6-9.4 6.4-5 4.2-1.6 4 2 3.9 5.4 5 8.2 3.4 11.4 1.4 14.4-3.4 14.2-4.8 11-6 8-4.8 5-5.2 1.6-5.6-3-7.4-9.4-4.6-12.4Z',G='M-5.6-1Q-3.4-6.6-.4-8.4 3.4-6 4.4-.6'; // 벗어 놓은 슬리퍼
  for(const [X,Y,a,s] of [[-8,1,-.2,1],[9,4,.55,-1]]){at(c,X+1.6,Y+2.6,a,c=>fil(c,D(.55),F),s,1);at(c,X,Y,a,c=>{ink(c,F,'#4c3a68');at(c,-.5,-1.2,0,c=>fil(c,lgr(c,-6,-12,6,12,'#c08aa8','#94607f','#6a4468'),F));pen(c,INK,3.6,G);pen(c,'#cfc8e8',2.2,G);el(c,INK,-.4,-9,1.2)},s,1)}}]];
// 큰 갯바위 무리(하나에는 갈매기가 잔다)와 둘레 거품. 넷이 두 줄에 한 바퀴, 다섯째는 물 가운데
const BR=[[-6,2,37,5,27,20,15,9,-34,22,10,14],[-24,6,23,12,10,2,32,8,32,26,9,3],[17,-9,24,33,-14,4,33,19,27,18,17,40],[8,-6,27,21,-12,12,29,16,24,24,12,30,1],[-13,-2,30,27,22,9,24,36,-4,25,12,5]].map(q=>c=>{for(let i=0;i<12;i+=4)rock(c,...q.slice(i,i+4));if(q[12])at(c,-18,-13,0,c=>{el(c,D(.45),3,7.6,12,3.4);pen(c,'#b0705e',1.3,'M.6 5L.8 8.4M-1 8.6L2.6 8.4');
  ink(c,'M-9-1.6C-10-6-5-8 0-7.4 6-6.4 12-1.6 17 1.6 10 3.6 6 6 .4 6-5 6-8.4 3-9-1.6Z',lgr(c,-4,-9,3,7,'#e6e8ff','#b6b7de','#6f6ea2'),1.8);fil(c,'#1b1836','M9-.8L19 2 10 2.6Z');fil(c,lgr(c,-2,-6,6,4,'#8088b4','#565d8a','#3c4168'),'M-1-5C5-6.6 10-2 16.4 1.6 8 3.4 0 3.6-2-.6-2.4-2.6-2.2-4.2-1-5Z');pen(c,D(.6),.8,'M1-1.6Q7-.6 12 1.4M0-3.8Q6-3 10-.4');
  ink(c,g=>g.ellipse(-5,-7.6,4.8,4.2,.2,0,7),lgr(c,-8,-11,-3,-4,'#f0f1ff','#a9aad4'),1.6);ink(c,'M-1.8-8.6L3.4-5.8-1.6-5.4Z','#c79a5c',1);pen(c,INK,.9,'M-5.4-8.4Q-4.4-7.4-3.2-8.2')})});
let K={},S,W,H,x,G,Z=1,zs=0,zn=0,nb=0,lt=0,id=0,lx=0,ly=0;
const pic=(w,h,f)=>{const R=Z,cv=mkc(w*R,h*R),c=cv.getContext('2d');c.scale(R,R);c.lineJoin=c.lineCap='round';f(c,R);return{cv,w,h}};
const foam=n=>pic(n?126:154,114,c=>{ // n 1 = 물 쪽만
 const r=hrand(n,71);c.translate(n?49:77,57);at(c,0,0,0,c=>el(c,rgr(c,0,0,30,0,0,76,'rgba(170,190,255,.85)','rgba(150,176,255,.6)','rgba(96,136,255,.22)',U(0)),0,0,78),1,.74);lace(c,1700,1,()=>{const a=r()*TU,d=34+r()*48;return[cos(a)*d,sin(a)*d*.74,2.4+(d-34)*.09+r()**3*13,(.2+1.3*r()*r())*(1.5-(d-34)*.016)]});c.globalCompositeOperation='destination-in';if(n){c.fillStyle=lgr(c,-30,-16,34,16,D(0),'#000');c.fillRect(-86,-70,172,136)}});
// 달랑게: f 0~2 옆걸음, 3 집게를 번쩍, 4 가만히
const crab=f=>lineSprite(17,c=>{const Q=ng('#d8745a',.2),mv=f<3;c.scale(.76,.76);el(c,D(.45),2,9,16,4);
 for(const o of [0,1])for(const m of [-1,1])for(let i=0;i<4;i++){const h=f*TU/3+i*PI+m,u=mv?max(0,sin(h)):0;pen(c,o?mixH(Q,'#2a1838',.12+i*.08):INK,o?1.7:3.2,`M${m*7} ${1+i}L${m*(13+i*.2)} ${-4+i*2.8-1.8*u}L${m*(18.4-i*1.8)+(mv?2.2*cos(h):0)} ${5.6+i*1.6-1.8*u}`)}
 for(const m of [-1,1]){const u=f===3?-4:0,q=(d,w,F)=>{pen(c,INK,w+1.8,F);pen(c,Q,w,F)};q(0,2,`M${m*3}-6L${m*3.8}-11`);el(c,INK,m*3.9,-12.4,2.1,2.6);el(c,'#fff',m*3.9-.7,-13.4,.7);q(0,2.6,`M${m*7.6}-1L${m*11.4} ${-3+u*.7}`);const z=m>0?1.12:.78;at(c,m*11.6,-3.4+u,0,c=>ink(c,'M-1.6 1.6C-4.4-1.4-3.4-7.4 1-10 .8-7.4 1.4-6 2.4-4.6 3-7 4.4-8.6 6-9 8-4.4 5 1.4 1.4 2.4Z',lgr(c,-3,-9,5,2,mixH(Q,'#ffe8d8',.6),mixH(Q,'#ffd0b4',.2),Q),2.2),m*z,z)}
 ink(c,'M-8.6-1.6C-8.6-5.6-5-6.8 0-6.8 5-6.8 8.6-5.6 8.6-1.6 8.4 2.6 5.4 5.4 0 5.4-5.4 5.4-8.4 2.6-8.6-1.6Z',rgr(c,-3,-4.6,.6,0,-1,10,mixH(Q,'#fff0e4',.55),Q,mixH(Q,'#3a1838',.5)));pen(c,mixH(Q,'#3a1838',.5),.9,'M-2.4 2Q0 3.6 2.4 2M-5-2Q-4-3-3-2.4M3-2.4Q4-3 5-2');el(c,L(.5),-4.2,-4.4,2.2,.9,-.3)});
const ember=()=>pic(44,34,c=>{const r=hrand(5,5);el(c,rgr(c,22,17,1,22,17,17,'rgba(255,120,50,.34)','rgba(230,70,40,.14)','rgba(200,40,40,0)'),22,17,17,13);for(let i=0;i<26;i++){const a=r()*TU,d=sqrt(r())*12,z=.6+r()*1.3;el(c,r()<.4?'rgba(255,196,110,.9)':'rgba(255,104,52,.8)',22+cos(a)*d,17+sin(a)*d*.7,z,z*.6,a)}});
/* ── 파도 ── */
const WW=138,WH=336,CW=62,CH=300,ST=[],CE=new Map,now=()=>performance.now(),B=(k,f,e)=>K[k]||(JB[0]||now()>nb?K[e]:K[k]=f()); // 한 장에 nb 까지만 굽는다. e = 그동안 대신 쓸 것
const dr=(s,wx,wy,a)=>{if(!s||a<.02)return;const w=s.w*S,h=s.h*S,q=s.cv,X=(wx-G.cx)*S+W/2,Y=(wy-G.cy)*S+H/2;if(X>W||Y>H||X<-w||Y<-h)return;x.globalAlpha=a;abs(w/q.width-1)<.06?x.drawImage(q,round(X+(w-q.width)/2),round(Y+(h-q.height)/2)):x.drawImage(q,X,Y,w,h)},sp=(s,wx,wy)=>s&&spr(s,wx,wy,S);
const rows=(c,R,h,F,l,w,...q)=>{c.fillStyle=lgr(c,l,0,l+w,0,...q);for(let y=0;y<h;y+=2/R){c.save();c.translate(F(y),0);c.fillRect(l,y,w,2/R);c.restore()}}; // 굽은 줄을 따라가는 번짐
const ends=(c,w,h,e)=>{c.globalCompositeOperation='destination-in';c.fillStyle=lgr(c,0,0,0,h,D(0),...Array(e).fill('#000'),D(0));c.fillRect(0,0,w,h);c.fillStyle=lgr(c,0,0,30,0,D(0),'#000');c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'};
// 모래로 밀려온 파도 끝(앞 = 오른쪽)
const wave=n=>pic(WW,WH,(c,R)=>{const r=hrand(n,61),F=y=>{const t=clamp(y/WH,0,1);return 62+44*pow(sin(PI*t),.6)+10*pow(abs(sin(y*PI/(86+n*9)+n*1.3)),.7)+4.5*pow(abs(sin(y*PI/31+n)),.8)+1.3*sin(y*.43+n)};
 rows(c,R,WH,F,-1,15,U(.34),U(.1),U(0));rows(c,R,WH,F,-128,128,'rgba(24,46,124,0)','rgba(26,52,140,.42)','rgba(34,64,160,.5)','rgba(64,108,236,.5)');
 const b=pic(WW,WH,(c,R)=>{rows(c,R,WH,F,-74,74,'rgba(120,150,255,0)','rgba(126,152,246,.36)','rgba(138,160,240,.47)','rgba(174,188,240,.73)');lace(c,1500,1.4,()=>{const y=r()*WH,d=2+pow(r(),1.25)*74;return[F(y)-d,y/1.4,3.2+d*.13+r()*r()*r()*17,(.25+1.5*r()*r())*(1.7-d*.015)]});c.globalCompositeOperation='destination-out';for(let i=0;i<44;i++){const y=r()*WH,X=F(y)-16-r()*56,z=1.5+r()*4;if(i<34)el(c,'#000',X,y,z,z*1.7);else el(c,rgr(c,X,y,2,X,y,z*8,'rgba(0,0,0,.75)','rgba(0,0,0,0)'),X,y,z*8)}});c.drawImage(b.cv,0,0,WW,WH);
 pen(c,L(.72),1.4,g=>{for(let y=0;y<=WH;y+=3)g[y?'lineTo':'moveTo'](F(y)-.6,y)});hfill(c,L(.76),g=>{for(let i=0;i<110;i++){const y=r()*WH;dot(g,F(y)-1.5-r()*r()*8,y,.5+r()*r()*1.3)}});ends(c,WW,WH,4)});
// 다가오는 물마루
const crest=n=>pic(CW,CH,(c,R)=>{const r=hrand(n,83),F=y=>40+9*sin(PI*y/CH)+3*sin(y*.045+n*2)+1.6*sin(y*.11+n);rows(c,R,CH,F,0,18,D(.5),D(0));rows(c,R,CH,F,-38,38,U(0),U(.14),'rgba(92,140,255,.5)');
 for(let y=6;y<CH-10;){const l=14+r()*46,w=.6+r()*1.2;hfill(c,'rgba(186,206,255,.8)',g=>{for(let k=0;k<17;k++){const t=k<9?k/8:(16-k)/8,q=y+t*l;g[k?'lineTo':'moveTo'](F(q)+(k<9?.7:-1.5)*w*sin(PI*t),q)}});y+=l*(.8+r()*.7)}
 hfill(c,'rgba(170,196,255,.8)',g=>{for(let i=0;i<46;i++){const y=r()*CH;dot(g,F(y)-2-r()*r()*26,y,.4+r()*.8)}});ends(c,CW,CH,2)});
// 물·젖은 모래를 밟으면 켜지는 야광 발자국
const step=n=>pic(46,34,c=>{const r=hrand(n,29);c.translate(23,17);c.scale(1,.7);el(c,rgr(c,0,0,1,0,0,22,U(.4),U(.24),'rgba(110,156,255,.45)',U(0)),0,0,22);for(let i=0;i<20;i++){const a=r()*TU,d=5+r()*13;el(c,L(.95),cos(a)*d,sin(a)*d,.5+r())}});
// 칸마다 다른 소품 [종류, X, Y, 난수]. 종류는 칸을 따라 돌아 이웃끼리 안 겹친다
const cell=(m,n)=>{const k=m*8191+n;let Q=CE.get(k);if(!Q){if(CE.size>99)CE.clear();const r=hrand(m*57+n*101+92,n*31-m*17+89),t=((m*3+n*2)%6+6)%6,o=n&1,y=r()*512,X=q=>q?238+r()*180:88+r()*40;r();Q=[];const PK=[0,4,5,2,3,6,0],put=(q,X,Y)=>Q.push([q,X,Y,r()]);
 for(const i of [0,1]){const Y=i?310+r()*140:70+r()*130;put('R'+(n*2+m+i&3),RK(Y)-14+r()*40,Y)}if(r()<.45)put('R4',710+r()*80,y);r();put(n+2*m&3?'':1,690+r()*150,(y+180+r()*150)%512); // 튜브(1)는 물에만, 넉 줄에 하나
 put(PK[t],X(o),90+r()*90);if(o||r()<.75)put(PK[t+1],X(!o),325+r()*95);const cx=50+r()*75,cy=60+r()*222;put('c',cx,cy);if(r()<.6)put('c',330+r()*100,120+r()*350);
 // 땅에 놓이는 것
 const e=r();for(let i=0;i<21;i++){const Y=(i+r())*24.4,s=i%5%2,d=s?(r()<.5?-1:1)*(34+r()*28):r()*40-26,X=RK(Y)+d,q='B'+(s?8+(i&1):(d<-14?4:0)+fl((e+i*.618+r()*.2)%1*4));put(Q.some(q=>abs(q[1]-X)<34&&abs(q[2]-Y)<26)?'':q,X,Y)}
 for(let i=0;i<5;i++){const Y=(i+.2+r()*.6)*102.4,j=n*5+i;if(r()<.88)put('W'+(j%9+9)%9,SH(Y)-918+9*abs(sin(3*PI*Y/512+1))+9*sin(j*.9+m),Y)}
 for(let i=0;i<10;i++)put('S'+(i*7+e*10|0)%10,(e+i*.618)%1*480-20+r()*30,(i+r())*51.2);
 n+m&1||put('H'+(n>>1&3),cx-24-r()*30,cy-50+r()*24); // 게 집은 두 줄에 하나
 if(r()<.7){const d=fl(r()*3),a=GA[d],X=110+r()*200,Y=r()*512;for(let i=0;i<9;i++)if(i%6-3)put('G'+d,X+cos(a)*i*22-sin(a)*(i%2*6-3),Y+sin(a)*i*22+cos(a)*(i%2*6-3)+r()*2)}CE.set(k,Q)}return Q};
const air=(p,T,w,h,s)=>{if(p.bz===undefined)p.bz=id++%46;if(p.bz)return;[W,H,S]=[w,h,s];x=A.x;G=A.G;{const t=now();nb=lt&&t+clamp((t-lt)*.4,16,60);lt=t}while(JB[0]&&now()<nb)if(JB[0].next().done)JB.shift();zn=S===zs?zn+1:0;zs=S;Z=zn>9&&abs(S/A.RES-1)>.06?S:A.RES; /* 보스전처럼 배율이 바뀌어 머물면 파도를 다시 굽는다 */const still=A.V&&A.V.rm;if(still)T=8.3; // 알갱이 46개 가운데 하나에서만 = 한 장에 한 번. still = 움직임 줄이기
 const hw=W/2/S,hh=H/2/S,x0=G.cx-hw,x1=G.cx+hw,y0=G.cy-hh,y1=G.cy+hh,each=f=>{for(let m=fl((x0-70)/1024);m<=fl((x1+70)/1024);m++)for(let n=fl((y0-70)/512);n<=fl((y1+70)/512);n++)for(const [k,X,Y,h] of cell(m,n)){const wx=m*1024+X,wy=n*512+Y;if(k!==''&&wx>x0-90&&wx<x1+90&&wy>y0-90&&wy<y1+90)f(k,X,Y,h,wx,wy)}};
 each((k,X,Y,h,wx,wy)=>{if(GD[k[0]]){const s=B(k,()=>pic(...GD[k[0]](+k[1])));s&&dr(s,wx-s.w/2,wy-s.h/2,1)}});
 for(let m=fl((x0-1100)/1024);m<=fl((x1+300)/1024);m++){const X=m*1024;if(X+640<x1&&X+1060>x0)for(let k=fl((y0-WH)/256);k*256<y1;k++){const q=T/6.3+k*.37+m*.21+.45,c=fl(q),u=q-c,sx=X+SH(k*256+168),v=(u+.56)%1,o=abs(k*7+(u<.44?c-1:c)*3+m)%3; // u 물마루가 다가옴, v 밀려와 멈췄다 물러남
   if(u<.5)dr(B(Z+'c'+(k+c&1),()=>crest(k+c&1),A.RES+'c'+(k+c&1)),sx-290+u*392,k*256+18,sm(0,.3,u)*sm(.5,.42,u)*(.45+u));
   dr(B(Z+'w'+o,()=>wave(o),A.RES+'w'+o),sx-106+(v<.3?-58+(1-(1-v/.3)**2)*(86+o*9):28+o*9-62*pow(max(0,v-.36)/.64,1.5)),k*256,sm(0,.1,v)*sm(1,.52,v))}}
 const hx=((G.px%1024)+1024)%1024;if(!still&&Math.hypot(G.px-lx,G.py-ly)>19){lx=G.px;ly=G.py;if(hx>RK(ly)+8&&hx<SH(ly)+52){ST.push([lx,ly+11,T,ST.c=(ST.c||0)+1&1]);if(ST.length>10)ST.shift()}}
 for(const q of ST){const a=1-(T-q[2])/1.9;if(a>0&&a<=1)dr(B('s'+q[3],()=>step(q[3])),q[0]-(q[3]?19:27),q[1]-17,a*sqrt(a)*.95)}
 each((k,X,Y,h,wx,wy)=>{x.globalAlpha=1;if(GD[k[0]])return;
  if(k==='c'){const f=t=>fl(sin(t*127.1+h*311)*4e3)%47,q=T/2.3+h*9,i=fl(q),v=q-i;let mv=v<.42;wx+=f(i)+(f(i+1)-f(i))*sm(0,.42,v);const dx=wx-G.px,d=Math.hypot(dx,wy-G.py);if(d<96){wx+=(dx<0?-1:1)*52*sm(96,30,d);mv=1}const F=mv?fl(T*11)%3:v>.7&&h>.4?3:4;sp(B('k'+F,()=>crab(F)),wx,wy)} // 다가가면 옆으로 후다닥
  else if(k[0]==='R'){{const F=X<680?1:0;dr(B('f'+F,()=>foam(F)),wx-(F?49:77),wy-51,.55+.4*sin(T*.9+h*9))}dr(B(k,()=>pic(108,80,c=>{c.translate(52,36);BR[k[1]](c)})),wx-52,wy-36,1)}
  else{if(X>600){wx+=sin(T*.6+h*9)*5;wy+=sin(T*.9+h*7)*3}sp(B(k,()=>lineSprite(...PR[k])),wx,wy);if(k===4)dr(B('e',ember),wx-22,wy-15,.55+.25*sin(T*5+h)+.2*sin(T*12.7))}});
 x.globalAlpha=1};
return{bg:'#0c0a1e',g1:'#4f74ff',g2:'#9a6bff',row:1,floor,set:()=>{K={};return{a:[lineSprite(1,()=>{})]}},air}};
