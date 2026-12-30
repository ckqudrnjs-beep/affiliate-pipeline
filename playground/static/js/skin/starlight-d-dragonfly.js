/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별빛 요격대 기체 '고추잠자리'(2027-08-23): 위에서 본 고추잠자리. 앞뒤 날개가 엇갈려 빠르게 떨리다 잠깐 미끄러지고, 마디진 배가 지나온 길을 따라 휜다
(window.NRS=window.NRS||{})['starlight-d-dragonfly']=A=>{
const {TAU,PS,INK,craft,sprite,oval,lgr,rgr,mixc,spr,lagX,tailX,tailXs,lean,rnd}=A,{sin,cos,pow,abs,min,max,hypot,atan2,PI}=Math,K=.38,U=K*PS,one=v=>max(0,min(1,v));
const hv=i=>{const v=sin(i*127.1)*43758.5453;return v-Math.floor(v)},mode=(x,m)=>{x.globalCompositeOperation=m},pen=(x,c,w)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath()};
// 곡선 [시작, 손잡이 둘과 끝 …]. ring: F 로 가서 B 를 거꾸로 돌아온다(s -1 = 좌우 대칭)
const cv=(x,P,s=1)=>{x.moveTo(P[0]*s,P[1]);for(let i=2;i<P.length;i+=6)x.bezierCurveTo(P[i]*s,P[i+1],P[i+2]*s,P[i+3],P[i+4]*s,P[i+5])};
const ring=(x,F,B=F,s=-1)=>{x.beginPath();cv(x,F);for(let i=B.length-8;i>=0;i-=6)x.bezierCurveTo(B[i+4]*s,B[i+5],B[i+2]*s,B[i+3],B[i]*s,B[i+1]);x.closePath()};
const flow=(x,L)=>{x.beginPath();L.forEach((p,i)=>{const n=L[i+1]||p;x.quadraticCurveTo(...p,(p[0]+n[0])/2,(p[1]+n[1])/2)})};
// 날개: L 길이, n 앞날의 마디, at 붙는 자리와 각, F·B 앞뒤 가장자리. V 큰 맥 [갈라지는 곳, 앞뒤 자리, 뒷날에 닿는 곳, 휨]
const FW={L:70,n:.47,at:[5.2,-19.6,-.2],F:[0,-2.6,11,-4.4,21,-5.6,32.8,-5.5,46,-6.2,59,-5.2,65,-2,68.8,0,70.4,2.4,69.6,5],B:[0,2.4,4,3.6,8,4.6,13,5.8,25,8.8,40,11,51,10.6,60.6,10.2,67.2,8.8,69.6,5]},
 HW={L:66,n:.42,at:[4.8,-11.2,.13],F:[0,-2.6,10,-4.8,19,-6,27.6,-5.9,41,-6.8,54,-5.8,61,-2.6,65,-.4,67,2.2,66,5.2],B:[0,2.6,.4,5,.6,8,1.6,10.6,3.4,15.6,8.6,17.6,16.4,16.8,27,15.6,37,14.2,45.6,12.8,55.4,11.2,64,9.2,66,5.2]},V=[[.09,.26,.985,3],[.24,.32,.93,2.6],[.1,.39,.84,2.4],[.12,.46,.7,2.2],[.1,.54,.54,2.1],[.08,.62,.38,2],[.06,.71,.24,1.7],[.03,.81,.12,1.3]];
const bz=P=>{const o=[];for(let i=0;i+7<P.length;i+=6)for(let j=0;j<17;j++){const t=j/16,u=1-t,q=k=>u*u*u*P[i+k]+3*u*u*t*P[i+2+k]+3*u*t*t*P[i+4+k]+t*t*t*P[i+6+k];o.push([q(0),q(1)])}return o};
const yAt=(Q,x)=>{for(let i=1;i<Q.length;i++){const a=Q[i-1],b=Q[i];if(x<=b[0]&&b[0]>a[0])return a[1]+(b[1]-a[1])*max(0,(x-a[0])/(b[0]-a[0]))}return Q[Q.length-1][1]};
// 한 번만 그려 두는 날개 [맥과 막, 빛 받은 칸]
const PD=9,HH=42,wing=(w,c)=>{const {L,n}=w,f=bz(w.F),b=bz(w.B),r=rnd(L*7),wd=x=>yAt(b,x)-yAt(f,x),y=(x,t)=>{const p=yAt(f,x);return p+(yAt(b,x)-p)*t},path=x=>ring(x,w.F,w.B,1);
 const T=[()=>0,x=>min(.8,2.3/wd(x)),...V.map(v=>x=>{const X=x/L;return X<v[0]?v[1]:X>=v[2]?1:v[1]+(1-v[1])*pow((X-v[0])/(v[2]-v[0]),v[3])}),()=>1],C=[];
 for(let i=0;i<T.length-1;i++)for(let x=.6+r()*1.4,st;x<L-1;x+=st){st=i?2.1+r():2.7;const g=(T[i+1](x)-T[i](x))*wd(x);if(g<.5)continue;const R=i&&g>6.8?3:i&&g>3.3?2:1;
  for(let q=0;q<R;q++){const o=q%2*st*.5,e=(x,k)=>{x=min(x,L-.5);const a=T[i](x);return[x,y(x,a+(T[i+1](x)-a)*k)]},s=(r()-.5)*.5,P=[0,.5,1,1,.5,0].map((d,j)=>{const l=j>2,p=e(x+o+d*st,(q+l)/R);p[1]+=(l?q<R-1:q)?(l?-1:1)*(d===.5?-.4:.4):0;if(l&&d!==.5)p[0]+=s;return p});C.push(P)}}
 const pt=(x,P)=>{P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath()},mk=fn=>sprite((L+PD*2)*K,HH*K,x=>{x.scale(K,K);x.translate(-L/2,-4);x.lineCap='round';fn(x)});
 const cells=(x,L)=>{const M={};for(const [k,P] of L)(M[k]=M[k]||[]).push(P);for(const k in M){x.fillStyle=k;x.beginPath();for(const P of M[k])pt(x,P);x.fill()}},run=(x,t,e,d)=>{for(let X=.3;X<=e;X+=1.5)X>.3?x.lineTo(X,y(X,t(X))+d):x.moveTo(X,y(X,t(X))+d)};
 const main=mk(x=>{path(x);x.strokeStyle=glow(c);x.lineWidth=3;x.shadowColor=c;x.shadowBlur=9;x.stroke();x.shadowBlur=0;mode(x,'destination-out');x.lineWidth=1.7;x.stroke();x.fill();mode(x,'source-over');x.strokeStyle=INK;x.stroke();mode(x,'destination-out');x.fill();mode(x,'source-over');
  x.save();path(x);x.clip();for(const q of ['rgba(16,12,48,.16)',lgr(x,0,0,L,3,['rgba(255,124,20,.9)',[.09,'rgba(255,150,44,.66)'],[.24,'rgba(255,196,120,.2)'],[.36,'rgba(190,226,255,.1)'],[.85,'rgba(190,226,255,.13)'],'rgba(255,206,170,.34)'])]){x.fillStyle=q;x.fillRect(-5,-20,L+10,50)}
  cells(x,C.map(P=>{const h=sin(P[0][0]*.12+P[0][1]*.36+r()*.8);return[`rgba(${h>.5?'130,226,255':h>-.2?'214,236,255':h>-.7?'204,170,255':'255,214,140'},${[.03,.08,.14,.25][r()*4|0]})`,P]}));
  pen(x,lgr(x,0,0,L,0,['#ff9a4a',[.18,'#ffce94'],[.4,'#f4ecea'],'#cfe6ff']),.34);x.globalAlpha=.62;for(const P of C)pt(x,P);x.stroke();
  x.lineWidth=.62;x.globalAlpha=.9;x.beginPath();T.slice(1,-1).forEach((t,i)=>run(x,t,i?V[i-1][2]*L:L-1,0));x.stroke();x.globalAlpha=1;
  const a=L*.83,g=L*.095,S=[0,.5,1];x.beginPath();pt(x,[...S.map(q=>[a+g*q,y(a+g*q,0)]),...S.reverse().map(q=>[a+g*q-.6,y(a+g*q,T[1](a+g*q)*1.1)])]);x.fillStyle=lgr(x,a,0,a+g,0,['#ff9a5a','#e23a20','#9a1418']);x.fill();x.strokeStyle='#3a0a12';x.lineWidth=.5;x.stroke();x.restore(); // 깃점
  for(const [lw,s,d] of [[1.7,['#8a1016','#8c2a14',[.5,'#6a4030'],'#54506a'],.6],[.85,['#ff5a30','#ff9a50',[.5,'#ffdcb0'],'#eef6ff'],.4]]){pen(x,lgr(x,0,0,L,0,s),lw);run(x,T[0],L-2,d);x.stroke()}
  pen(x,'#ffd2a0',1);x.moveTo(n*L,y(n*L,0)+.2);x.lineTo(n*L-.7,y(n*L,T[1](n*L))+.4);x.stroke()});
 return[main,mk(x=>{path(x);x.clip();cells(x,C.map(P=>{const d=(P[0][0]/L-.42-P[0][1]*.014)*3.2;return[`rgba(236,250,255,${(Math.exp(-d*d*2.4)*(.5+r()*.5)*8|0)/10})`,P]}))})]};
// 몸 색 [빛, 밝은 면, 본색, 그늘, 짙은 줄]: 새빨간 수컷. 떼에는 노란 암컷과 푸른 밀잠자리도
const RED=['#ffc6a6','#ff6240','#e42a1c','#a20f1a','#560812'],GOLD=['#fff0ba','#ffc552','#dc8f22','#8c4e12','#4a2408'],BLUE=['#f2fcff','#b6def6','#7cb0d8','#3e6690','#1c2c4a'];
const TH=[0,-29,5.4,-29,9,-26,9.4,-19.6,9.6,-13,8.4,-6.6,5,-3,5,-3,0,-3,0,-3],BR=[0,-43.8,2.4,-43.8,4.8,-42.6,5.2,-37.4,5.2,-37.4,0,-37,0,-37],PL=[0,-2.6,2.4,-2.8,5.2,-1.8,4.9,.6,4.6,2.8,2.6,3,2.2,5,2,6.8,.8,7.2,0,7.2],EY=[.1,-38.8,3,-42.2,9.8,-42.2,11.4,-36,12.4,-31,9.6,-27.4,6.2,-26.8,3,-26.6,.1,-29.6,.1,-32.4];
const front=(x,P)=>{const line=(w,...L)=>{pen(x,P[4],w);x.moveTo(L[0],L[1]);x.quadraticCurveTo(L[2],L[3],L[4],L[5]);x.stroke()};x.lineCap='round';
 // 가슴: 앞쪽 등판 둘과 날개 사이의 판 둘
 ring(x,TH);x.fillStyle=lgr(x,-9,-26,9,-8,[P[0],[.18,P[1]],[.48,P[2]],[.8,P[3]],P[4]]);x.fill();x.save();x.clip();x.fillStyle=lgr(x,0,-14,0,-2,[P[4]+'00',P[4]+'b0']);x.fillRect(-10,-14,20,13);
 for(const s of [-1,1]){x.fillStyle=P[4]+'9a';x.beginPath();cv(x,[.4,-20.6,3,-23.6,6,-24.6,10,-24.6,10,-24.6,10,-22.8,10,-22.8,6,-22.8,3,-21.6,1.2,-18.6],s);x.fill();oval(x,s*4,-25.6,1.6,2.4,s<0?P[0]+'8c':P[1]+'66',s*.7)}
 for(const [Y,z] of [[-19.6,1],[-10.4,.82]]){x.save();x.translate(0,Y);x.scale(z,z);ring(x,PL);x.fillStyle=lgr(x,-4.6,-2,4.6,6,[P[0],[.2,P[1]],[.6,P[2]],P[3]]);x.fill();x.strokeStyle=P[4]+'c8';x.lineWidth=.8;x.stroke();x.restore()}
 line(.8,0,-29,0,-20,0,-5);x.restore();
 // 머리: 정수리에서 맞닿는 큰 겹눈
 ring(x,BR);x.fillStyle=lgr(x,-4,-43,5,-38,[P[0],[.35,P[1]],P[3]]);x.fill();line(.7,-3.4,-40.6,0,-39,3.4,-40.6);
 for(const s of [-1,1]){x.beginPath();cv(x,EY,s);x.closePath();x.strokeStyle=INK;x.lineWidth=2;x.stroke();x.fillStyle=lgr(x,s*2,-41,s*9,-27,s<0?[P[3],[.34,P[4]],[.66,P[3]],P[1]]:[P[3],[.3,P[4]],[.72,P[3]],P[2]]);x.fill();
  x.save();x.clip();x.fillStyle=P[0]+'3c';x.beginPath();for(let i=0;i<12;i++)for(let j=0;j<11;j++){const X=s*(.8+i*1.05+(j%2)*.52),Y=-42+j*1.5;x.moveTo(X+.3,Y);x.arc(X,Y,.3,0,TAU)}x.fill();
  x.fillStyle=rgr(x,s*5.4-1.6,-37.4,5.4,['rgba(255,236,226,.75)',[.4,'rgba(255,200,180,.28)'],'rgba(255,190,170,0)']);x.fillRect(-13,-44,26,18);x.restore();oval(x,s*5.4-1.5,-37.9,1.7,1,'rgba(255,255,255,.95)',-.45)}
 oval(x,0,-28.2,1.7,1.5,P[4]);oval(x,-.2,-28.5,1,.8,P[1])};
// 외곽선 위의 잔털과 짧은 더듬이
const fuzz=P=>x=>{const r=rnd(4);pen(x,mixc(P[0],'#ffe9c0',.5),.42);x.globalAlpha=.7;for(let i=0;i<120;i++){const a=r()*TAU,q=i<70?1:.35+r()*.6,c=cos(a),s=sin(a),X=c*8.6*q,Y=-16.4+s*12*q,l=1.8+r()*1.3;if(q===1&&(abs(c)>.86||abs(X)<4.4&&Y>-10))continue;x.moveTo(X,Y);x.quadraticCurveTo(X+c*l*.6,Y+s*l*.5+.3,X+c*l*.9,Y+s*l*.7+1)}x.stroke();x.globalAlpha=1;pen(x,P[4],.6);for(const s of [-1,1]){x.moveTo(s*2.2,-42.6);x.quadraticCurveTo(s*3.4,-46,s*5.6,-47.4)}x.stroke()};
// 배 마디: [길이, 앞 반너비, 뒤 반너비]
const SG=[[6,5.6,5.7],[8,5.6,4.3],[9,4,3.5],[9.4,3.5,4.2],[9.4,4.3,5.2],[8.8,5.3,5],[6.8,4.8,3.8],[4.6,3.7,2.8],[3.4,2.7,1.9]],SN=SG.length;
const seg=(P,i)=>sprite(13*U,(SG[i][0]+7)*U,x=>{const [l,a,b]=SG[i],m=(a+b)/2+.55;x.scale(U,U);x.translate(0,-l/2);x.lineCap='round';
 if(i===SN-1)for(const [w,c] of [[2.4,INK],[1.3,P[3]]]){pen(x,c,w);for(const s of [-1,1]){x.moveTo(s,l-.5);x.quadraticCurveTo(s*2,l+1.4,s*1.3,l+3.2)}x.stroke()}
 ring(x,[0,-1,a,-1,a,-1,a,-1,m,l*.35,m,l*.65,b,l,b*.6,l+.8,0,l+.8,0,l+.8]);x.fillStyle=lgr(x,-a,0,a,0,[P[1],[.1,P[0]],[.26,P[1]],[.46,P[2]],[.74,P[3]],[.94,P[4]],P[3]]);x.fill();x.clip();
 x.fillStyle=lgr(x,0,l-2.6,0,l+1.2,[P[4]+'00',[.6,P[4]+'88'],P[4]]);x.fillRect(-7,l-2.8,14,6);if(i){x.fillStyle=lgr(x,0,-1,0,2.4,[P[4]+'aa',P[4]+'00']);x.fillRect(-7,-1.2,14,4)}
 oval(x,0,l*.55,.95,l*.6,P[4]+'c0');if(i>1&&i<7)for(const s of [-1,1])oval(x,s*b,l*.86,1.5,l*.3,P[4]+'c0');oval(x,-a*.52,l*.36,.5,l*.22,'rgba(255,246,238,.9)',.04);if(!i){mode(x,'destination-in');x.fillStyle=lgr(x,0,-1.4,0,3.6,['rgba(0,0,0,0)','#000']);x.fillRect(-7,-2,14,12)}});
// 배 마디 자리: 지나온 길을 따라 늦게 휘되 길이는 그대로
const chain=(X,px,py,ro)=>{const P=[[px+sin(ro)*5*U,py-5*U]];for(let i=0;i<SN;i++){const l=SG[i][0]*U,d=max(-.85,min(.85,(X[i+1]-X[i])/l)),h=hypot(d,1);P.push([P[i][0]+d/h*l,P[i][1]+l/h])}return P};
const tail=(x,P,S,c)=>{const N=P.map((p,i)=>{const a=P[max(0,i-1)],b=P[min(SN,i+1)],d=hypot(b[0]-a[0],b[1]-a[1]);return[(b[1]-a[1])/d,(a[0]-b[0])/d]}),out=e=>{const L=[],go=s=>{for(let j=1;j<=SN;j++){const i=s>0?j:SN+1-j,w=((i<SN?SG[i][1]:2)*U+e)*s;L.push([P[i][0]+N[i][0]*w,P[i][1]+N[i][1]*w])}},q=(3.4+e)/hypot(...N[SN]);go(1);L.push([P[SN][0]-N[SN][1]*q,P[SN][1]+N[SN][0]*q]);go(-1);flow(x,L);x.stroke()};
 x.lineJoin=x.lineCap='round';x.strokeStyle=c;for(const [w,a] of [[4.4,.14],[2.6,.22],[.95,.95]]){x.globalAlpha=a;x.lineWidth=w;out(1.5)}x.globalAlpha=1;x.strokeStyle=INK;x.lineWidth=2.3;out(0);
 for(let i=SN-1;i>=0;i--){const a=P[i],b=P[i+1];spr(x,S[i],(a[0]+b[0])/2,(a[1]+b[1])/2,atan2(a[0]-b[0],b[1]-a[1]),1)}};
// 날갯짓: 여섯 장에 한 번(뒷날개는 반 박자 늦게). 빠른 순간일수록 지나온 자리가 번진다
const FL=6,put=(x,t,w,s,p0,al,am)=>{const p=am*cos(p0),q=1+sin(p)*.09,[a,b,ro]=w.at;x.save();x.scale(s,1);x.translate(a,b);x.rotate(ro-am*.13*sin(p0));x.scale(cos(p)*q,q*(1-.12*am*abs(sin(p0))));x.globalAlpha=al;x.drawImage(t.c,-PD,-HH/2+4,t.w/K,t.h/K);x.restore()};
const wings=(x,p,am)=>{for(const [w,t,o] of [[HW,D.h,2.3],[FW,D.f,0]])for(const s of [-1,1]){if(am>.2)for(const [d,a] of [[1.05,.13],[.8,.18],[.52,.26],[.26,.36]])put(x,t[0],w,s,p+o-d,a,am);put(x,t[0],w,s,p+o,am>.2?.86:1,am);
  mode(x,'lighter');put(x,t[1],w,s,p+o,(.5+.5*cos(p+o-(s<0?.4:1.3)))*(s<0?.55:.34),am);mode(x,'source-over')}x.globalAlpha=1};
const bodyOf=(c,P)=>({b:craft(44,66,K,x=>{x.translate(0,20);front(x,P)},c,1.4,1.1,null,x=>{x.translate(0,20);fuzz(P)(x)}),s:SG.map((_,i)=>seg(P,i))}),glow=c=>mixc(c,'#ffffff',.35);
let D,FF,IC,M;
const pose=(x,B,p,am)=>{x.scale(K,K);wings(x,p,am);x.drawImage(B.b.c,-22,-53,44,66)},pic=f=>{const g=f>=42,i=g?6:f%FL;return M[i]||(M[i]=sprite(164*K,108*K,x=>pose(x,D,g?PI/2:i/FL*TAU,g?.16:.55)))};
const whole=(c,B,p,am,k)=>sprite(164*K,130*K,x=>{pose(x,B,p,am);x.scale(1/U,1/U);tail(x,chain(SG.concat(0).map((_,i)=>k*i*i*.12),0,0,0),B.s,glow(c))});
// 첫 장은 목숨 표시에도 쓰여 배까지 붙인다. 나는 동안에는 배가 따로 휘니 배 없는 장으로 바꿔 끼운다
const mk=(c,f)=>{if(f)return pic(f);D={h:wing(HW,c),f:wing(FW,c),...bodyOf(c,RED)};M={};pic(0);return IC=whole(c,D,PI/2,.16,0)};
// 억새 홀씨: 낟알 끝에서 솜털 마흔 가닥이 둥글게 퍼진다
const fluff=()=>sprite(26,26,x=>{const r=rnd(6);x.lineCap='round';oval(x,0,-2,9,8,rgr(x,0,-2,9,['#fff4d470',[.6,'#fff4d42c'],'#fff4d400']));for(let i=0;i<40;i++){const u=i/39*2-1,a=-PI/2+u*1.95+(r()-.5)*.16,l=(8+r()*2.6)*(1-abs(u)*.18),X=cos(a)*l,Y=sin(a)*l;pen(x,i%3?'#fffbef':'#ffe6b0',.34);x.globalAlpha=.5+r()*.5;x.moveTo(0,0);x.quadraticCurveTo(X*.5+Y*.05,Y*.5-X*.05,X,Y);x.stroke()}x.globalAlpha=1;pen(x,'#e8cfa0',.6);x.moveTo(0,0);x.lineTo(.4,6);x.stroke();oval(x,.5,8,1,2.4,'#a8743c',-.06);oval(x,.2,7.4,.35,1.1,'#f0cf94')});
return{mk,n:54,fps:54,sr:48,my:36,
 back(x){const lag=lagX(),g=A.G,fr=A.SP.fr;lean(lag,.22);FF=FF||fluff();if(fr&&fr[0]===IC){fr[0]=pic(0);fr[0].sh=IC.sh}x.save();
  // 뒤로 억새 홀씨가 흩날린다
  for(let i=0;i<8;i++){const u=g.t*.46+i*.618,n=Math.floor(u),q=u-n,h=hv(i+n*37),o=(i%2?1:-1)*(9+h*36);spr(x,FF,tailX(lag,q*.6,120*q)+o*(1+q*.4)+sin(g.t*1.9+i*2.1)*9*q,g.py+6+hv(i*3+n)*24+q*88,sin(g.t*1.3+i*2)*.8+o*.012,.55+h*.45,min(1,q*6)*(1-q*q))}
  x.restore()},
 front(x){const lag=lagX(),g=A.G,X=tailXs(lag,SN,q=>.02+q*.17,34).map((v,i)=>v+sin(g.t*2.3-i*.35)*1.3*i/SN);x.save();tail(x,chain(X,g.px,g.py,g.ktl||0),D.s,glow(A.SP.shipCol));x.restore()},
 // 필살기: 잠자리 떼와 억새 홀씨가 부채꼴로 날아오른다. NV = 잠자리 [빨강·노랑·파랑][날개 모습 셋], 부채꼴 빛
 nv:c=>[...[RED,GOLD,BLUE].map(P=>{const B=P===RED?D:bodyOf(c,P);return[0,2,4].map((f,k)=>whole(c,B,f/FL*TAU,.55,k-1))}),
  sprite(80,80,x=>{x.fillStyle=rgr(x,0,0,40,['rgba(255,206,140,0)',[.3,'rgba(255,206,140,.7)'],[.78,'rgba(150,212,255,.9)'],'rgba(150,212,255,0)']);x.fillRect(-40,-40,80,80);mode(x,'destination-in');x.fillStyle=lgr(x,0,3,0,-24,['rgba(0,0,0,0)','#000']);x.fillRect(-40,-40,80,80)})],
 nova(x,{cx,cy,f,a,NV}){if(!NV)return;const u=min(1,f*8)*min(1,a*2.6),ez=(q,p)=>1-pow(1-one(q),p);mode(x,'source-over');spr(x,NV[3],cx,cy,0,2.4+ez(f,2)*14,u*.3);
  // 부채살을 따라 솟는 길
  const ray=(o,q,R,i)=>{const r=18+q*R,n=o*(.5+.7*q)+sin(q*6+i*1.7)*.06;return[cx+sin(n)*r,cy-cos(n)*r]};
  // 떼: 먼 것은 작고 느리게, 가까운 둘은 크게
  for(let i=0;i<34;i++){const e=ez((f-hv(i+50)*.2)/.8,1.5),p=ray((hv(i+60)*2-1)*1.2,e,120+hv(i+70)*500,i);spr(x,FF,p[0],p[1],sin(i*3+f*4)*.9,.7+hv(i)*.9,u*min(1,e*5))}
  for(let i=0;i<31;i++){const z=i/30,q=(f-hv(i+9)*.3)/(1-hv(i+9)*.3);if(q<=0)continue;const n=i>28,e=ez(q,1.55),o=n?(i%2?-.62:.7):(hv(i)*2-1)*(1.2-z*.25),R=n?820:170+hv(i+5)*260+z*260,p=ray(o,e,R,i),b=ray(o,e+.02,R,i);spr(x,NV[i%5===1?2:i%3===1?1:0][(f*22+i)%3|0],p[0],p[1],atan2(b[0]-p[0],p[1]-b[1]),PS*(n?.5+e*1.1:.16+z*.34+e*.22),u*(n?.92:.7+z*.3))}
 }}};
