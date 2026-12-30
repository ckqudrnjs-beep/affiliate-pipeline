/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 별빛 요격대 기체 '산타 썰매'(2027-12-13): 뒤쪽 위에서 본 순록과 썰매. 순록이 먼저 꺾고 썰매가 끌려 돈다
(window.NRS=window.NRS||{})['starlight-d-sleigh']=A=>{
const {TAU,PS,INK,craft,sprite,poly,mixc,spr,lagX,tailX,lean,rnd,dropSh}=A,{sin,cos,pow,min,max,hypot,atan2,PI}=Math,K=.315,U=K*PS,YS=35,rep=(n,f)=>[...Array(n)].map((_,i)=>f(i)),W=f=>[-1,1].forEach(f),hv=i=>(sin(i*127.1)*43758.5%1+1)%1;
// x 붓, put 옮겨서, cut 안에만, shp 곡선, ring 대칭, band 굵기가 변하는 띠
let x,D,IC,M,bp=()=>x.beginPath(),Q=f=>c=>{x=c;x.lineCap=x.lineJoin='round';f()},Z=(w,h,f,k=K)=>sprite(w*k,h*k,Q(()=>{x.scale(k,k);f()})),put=(X,Y,r,f,s=1)=>{x.save();x.translate(X,Y);x.rotate(r);x.scale(s,s);f();x.restore()},cut=f=>{x.save();x.clip();f();x.restore()},ov=(...a)=>A.oval(x,...a),G=(...a)=>A.lgr(x,...a),R=(...a)=>A.rgr(x,...a),
cv=(P,s)=>{x.moveTo(P[0]*s,P[1]);for(let i=2;i<P.length;i+=6)x.bezierCurveTo(P[i]*s,P[i+1],P[i+2]*s,P[i+3],P[i+4]*s,P[i+5])},shp=(P,s=1)=>{bp();cv(P,s);x.closePath()},loop=F=>{cv(F,1);for(let i=F.length-8;i>=0;i-=6)x.bezierCurveTo(-F[i+4],F[i+5],-F[i+2],F[i+3],-F[i],F[i+1]);x.closePath()},ring=F=>{bp();loop(F)},
flow=L=>{bp();L.forEach((p,i)=>{let n=L[i+1]||p;x.quadraticCurveTo(...p,(p[0]+n[0])/2,(p[1]+n[1])/2)})},qd=(a,b,c,d,e,f)=>t=>{let u=1-t;return[u*u*a+2*u*t*c+t*t*e,u*u*b+2*u*t*d+t*t*f]},
band=(P,w,n=12)=>{let L=[],N=[];rep(n+1,i=>{let t=i/n,p=P(t),a=P(max(0,t-.02)),b=P(min(1,t+.02)),k=w(t)/(hypot(b[0]-a[0],b[1]-a[1])||1),X=(b[1]-a[1])*k,Y=(b[0]-a[0])*k;L.push([p[0]+X,p[1]-Y]);N.unshift([p[0]-X,p[1]+Y])});flow(L.concat(N));x.closePath()},
// 빛깔 다섯 단
[BR,CR,RD,GD,GN,BL,WH,BK]=['f6c890cf9058a2633a6c3b2534181a','fffcf2f8ebd0dfc49caa87665e4236','ff9c84ee3e34c21f2a7d10243a0719','fff8cfffd660dd97288c501643210c','93e0ac2f9c621a6a490d433506241f','cfeaff6aa6e83563b4203a7c101c46','ffffffeff3fcb4c1de7484ac3c4668','a6abc0565c78292b4014141f0c0814'].map(s=>s.match(/.{6}/g).map(h=>'#'+h)),
ink=(c,w)=>{x.strokeStyle=c;x.lineWidth=w;x.stroke()},dye=(f,l,w=.7)=>{x.fillStyle=f;x.fill();if(l)ink(l,w)},pt=(C,a,b,c,d,w)=>dye(G(a,b,c,d,C),C[4],w),hair=(C,w,a,L)=>{bp();for(let h of L){x.moveTo(h[0],h[1]);x.quadraticCurveTo(...h.slice(2))}x.globalAlpha=a;ink(C,w);x.globalAlpha=1},soft=(X,Y,r,c)=>ov(X,Y,r,r,R(X,Y,r,[c,c.slice(0,7)+'00'])),
// 흰 털 띠
fur=(P,w,sd,n=18)=>{let r=rnd(sd),N=rep(n+1,i=>(.92+r()*.24)*min(1,1.9*sin(PI*i/n))),B=k=>band(t=>P(.5-cos(PI*t)/2),t=>w*k*N[Math.round(t*n)],n);B(1);dye(WH[2],WH[4],.6);cut(()=>{for(let [k,c] of [[.88,WH[1]],[.42,WH[0]]]){x.translate(-w*.13,-w*.23);B(k);dye(c)}});
 for(let [c,a] of [[WH[3],.35],['#fff',.8]])hair(c,.36,a,rep(n*3,()=>{let t=.1+r()*.8,p=P(t),q=P(t+.03),h=hypot(q[0]-p[0],q[1]-p[1]),s=(r()*2-1)*w/h,X=(q[1]-p[1])*s,Y=(p[0]-q[0])*s;return[p[0]+X*.5,p[1]+Y*.5,p[0]+X*.8+.4,p[1]+Y*.8,p[0]+X+.5,p[1]+Y+.5]}))},
bell=(X,Y,r)=>{ov(X,Y,r+.5,r+.5,GD[4]);ov(X,Y,r,r,R(X,Y,r*1.2,GD,X-r*.35,Y-r*.4));hair(GD[4],r*.26,1,[[X-r*.75,Y+r*.25,X,Y+r*.62,X+r*.75,Y+r*.25]]);ov(X,Y+r*.62,r*.2,r*.24,GD[4])},
// 리본(w 나부낌)
bow=(C,w=0)=>{W(s=>{band(qd(0,1,s*2+w,5,s*3.4+w*2.4,9.4),t=>.9+t*.75,6);pt(C,-4,0,6,12,.5)});W(s=>{shp([0,0,3,-5,9,-7,10,-2,10,3,4,3,0,0],-s);pt(C,-11,-6,s<0?20:5,4,.55);shp([2,-.6,4,-3,7,-3.4,7.7,-1.6,7.6,.4,4.6,.7,2,-.6],-s);dye(C[3])});ov(0,0,2.4,2.6,C[4]);ov(0,0,2,2.2,R(0,0,4,C,-.7,-.8))},
flake=r=>{bp();rep(6,i=>{let a=i*PI/3,X=cos(a)*r,Y=sin(a)*r;x.moveTo(0,0);x.lineTo(X,Y);W(s=>{for(let [q,l] of [[.5,.42],[.78,.25]]){x.moveTo(X*q,Y*q);x.lineTo(X*q+cos(a+s*.95)*r*l,Y*q+sin(a+s*.95)*r*l)}})})},
// 모마다 빛이 다른 별
star=(r,l,C=GD)=>{let L=rep(11,i=>{let a=i*PI/5-PI/2,q=i%2?r*.5:r;return[cos(a)*q,sin(a)*q]});for(let w of [l,0]){poly(x,L.flat());ink(C[w?4:1],r*.3+w)}x.shadowBlur=0;rep(10,i=>{let a=L[i],b=L[i+1],v=1.6-1.7*cos(atan2(a[1]+b[1],a[0]+b[0])+(i%2?1.8:2.8)),k=max(0,v|0),c=mixc(C[k],C[k+1],max(0,v)%1);poly(x,[0,0,...a,...b]);dye(c,c,.2)})},
// 선물 통과 뚜껑(C 종이, E 끈)
rib=(q,y,Y,k,l,E)=>{poly(x,[-q*k,y,q*k,y,q*l,Y,-q*l,Y]);dye(G(-q,0,q*3,0,E),E[4],.4)},
box=(C,E,w,h,m)=>{let a=w/2,t=-h/2;poly(x,[-a,t+1,a,t+1,a*.95,-t,-a*.95,-t]);dye(G(-a*1.6,t,a*1.3,-t,C),C[4],.8);cut(()=>{if(m)rep(24,i=>{let j=i/6|0;ov(-a+(i%6+.5+j%2*.5)*w/6,t+4+j*h*.24,.75,m>1?2:.75,C[0]+'b0',.7)});x.fillStyle=G(0,t,0,t+5,['#0a001880','#0a001800']);x.fillRect(-a,t,w,5)});rib(w*.1,t+1,-t,1,.95,E);ov(0,t+.6,a+.5,w*.13+.5,C[4]);ov(0,t+.6,a,w*.13,R(0,t,a,['#fffbe0','#ffd36a',C[3]]))},
lid=(C,E,w,h)=>{let a=w/2,b=a+.9,d=w*.26,t=-h/2;poly(x,[-a*.86,t-d,a*.86,t-d,b,t,-b,t]);dye(G(-a,t-d,a*2,t+d,C),C[4]);rib(w*.1,t-d,t,.8,1,E);poly(x,[-b,t,b,t,b,t+3,-b,t+3]);pt(C,-a,0,a*1.6,0);rib(w*.1,t,t+3,1.05,1.05,E);put(0,t-d*.5,0,()=>bow(E),w/22)},
// 순록(p 달리는 박자: 0 쭉 뻗음, PI 모음). 앞발은 귀 앞까지, 뒷발은 꼬리 뒤까지
BD=[0,-44,4,-44,7,-42,9,-38,12,-35,12.6,-31,12,-26,11,-22,9.6,-20,10,-16,11.6,-13,13.4,-9,12.6,-4,11,.6,6,1.6,0,1.6],
AN=[[9,-1,12,-6,11,-14,1.5,.4],[15,-4,18,-10,16,-18,1.5,.4],[20,-8,27,-7,32,-14,1.5,.4],[24,-16,30,-18,32,-25,1.4,.4],[21,-10,28,-19,23,-27,2,.4],[2,2.4,13,1,22,-11,2.5,1.9]],
leg=(s,f,p)=>{let k=cos(p),e=max(0,k),m=max(0,-k),X=s*7,Y=f?-31:-8,H=[s*(8+e*(f?13:8)+m*2),f?-31-e*20+m*9:-8+e*21-m*8],P=qd(X,Y,s*(13+e*4),Y+(H[1]-Y)*(f?.36:.4),...H),b=P(.9);
 band(P,t=>4.6-pow(t,.55)*2.9);dye(G(X,Y,...H,[BR[2],BR[1],BR[2]]),BR[4],.7);band(t=>P(.72+t*.2),t=>2.1,3);dye(CR[0],BR[4],.5);put(...H,atan2(H[1]-b[1],H[0]-b[0])-PI/2,()=>W(o=>{shp([0,-2,2.6,-2,2.9,1.8,.5,3.8,0,2.2,0,0,0,-2],o);pt(BK,-2,-2,2,4,.5)}))},
deer=q=>{x.translate(0,-4);let p=q-.8*sin(q),c=cos(p),r=rnd(9);for(let f of [0,1])W(s=>leg(s,f,p+(f?.42-s*.5:s*.45-.36)));
 x.save();x.transform(1-.04*c,0,0,1+.05*c,0,.6*c);
 ring(BD);pt(BR,-14,-30,16,2,.8);cut(()=>{ov(0,-20,6.4,26,G(-5,0,5.4,0,[BR[4]+'00',BR[4]+'70',BR[4]+'00']));soft(-7.4,-8,7.4,BR[0]+'b0');soft(-7.6,-31,7.4,BR[0]+'b0');soft(9.4,-6,9,BR[4]+'90');soft(9.4,-31,6,BR[4]+'70');soft(0,-47,12,BR[4]+'d0');
  // 엉덩이 흰 털
  shp([0,-6,5,-7,9.6,-3,9,2.4,6,5,-6,5,-9,2.4,-9.6,-3,-5,-7,0,-6]);dye(R(-2,-1,11,[CR[0],CR[1],CR[2]]));
  hair(BR[4],.45,.4,rep(46,i=>{let X=(r()*2-1)*12,Y=-36+r()*30,s=X/13;return[X,Y,X+s*.4,Y+1.4,X+s*1.5,Y+2.6+r()]}));
  // 갈기
  ov(0,-39,12,9,G(0,-47,0,-34,[CR[3],CR[2],CR[1]]));for(let o of [3,0])hair(CR[o],.5,.9,rep(26,i=>{let X=hv(i+o)*19-9.5,Y=-45+hv(i+9+o)*8;return[X,Y,X*1.04,Y+2,X*1.14,Y+4.6]}));
  [[4.6,-24],[8,-20.6],[5.6,-16.4],[9,-12.6],[4.4,-10.6]].map(([X,Y],i)=>W(s=>ov(s*X+i*.1,Y-s*.3,1.05,1.3,CR[0])))});
 put(0,-2.4,sin(q+1)*.2,()=>{ring([0,-3,1,-3,2.4,-3,3.2,-1.4,5.4,2.4,3.6,6.4,0,8.6]);pt(BR,-5,0,8,12,.7);ov(0,3.4,2,4,CR[0])});
 // 방울 목띠
 
 let CL=qd(-12,-33.6,0,-26.6,12,-33.6);band(CL,t=>2.3);pt(RD,-12,-36,14,-24);for(let o of [1.3,-1.3]){flow(rep(13,i=>{let p=CL(i/12);return[p[0],p[1]+o]}));ink(G(-12,0,16,0,GD),.65)}for(let [t,q] of [[.04,1.8],[.26,2.2],[.5,2.8],[.74,2.2],[.96,1.8]]){let b=CL(t);bell(b[0],b[1]+1.6+q*.3,q)}x.restore();
 // 끄덕이는 머리와 가지 뿔
 put(0,sin(p+.7)*1.1-c*1.2-51,0,()=>{W(s=>put(s*6,3,s*(.35+sin(p+.4)*.15),()=>{shp([0,-2,4,-5,9,-3.6,12,3,8.6,5,4,4.6,1,2,0,1,-1,-1,0,-2],s);pt(BR,s<0?-12:-10,-5,s<0?2:16,7);ov(s*6,.4,3.6,2.2,G(s*2,0,s*10,0,['#8c4a40','#eebfa4']),s*.4)}));
  ring([0,-18,3,-18,5,-17,5,-14,5,-11,5,-10,6,-7,7,-5,9,-4,9,0,9,4,7,7,5,8,3,9,0,9,0,9]);pt(BR,-9,-10,11,11,.75);cut(()=>ov(0,-13,7,8,G(1,-12,-1,-7,[CR[1],CR[2]+'00'])));
  band(qd(-5.4,-8.6,0,-14,5.4,-8.6),t=>1.15);pt(RD,-7,-14,9,-3);bp();x.ellipse(0,-15.8,4.3,3.1,0,0,TAU);dye(R(0,-16,5,['#a37a66','#5c382e','#2c1614'],-1.4,-17.6),'#1c0c0e',.6);ov(-1.4,-17.4,1.3,.6,'#ffeee2cc',-.2);
  W(s=>{ov(s*5.4,-9,1.5,1.5,GD[4]);ov(s*5.4,-9,1,1,GD[1]);ov(s*7.7,-4.4,2.4,4,BR[4],s*-.12);ov(s*7.7,-4.2,1.9,3.4,R(s*7.8,-3,3.6,['#7a3c1c','#35160f','#190809']),s*-.12);ov(s*7.5-.5,-5.8,.8,.9,'#fff');hair(BR[0],.7,1,[[s*5.6,-7.4,s*4.6,-4.2,s*6,-1.4]])});
  W(s=>{x.rotate(s>0?.03:0);for(let [k,w,q,o] of [[1,.75,BR[4],0],[1,0,R(0,2,40,[BR[3],[.14,'#a06a3e'],[.5,'#dcae78'],'#fff0cc']),0],[.36,-.04,'#fff6dec0',.5]])for(let a of AN){let z=a[6]*o;band(qd(a[0]*s-z,a[1]-z,a[2]*s-z,a[3]-z,a[4]*s,a[5]),t=>((a[6]+(a[7]-a[6])*t)*k+w)*(o?sin(PI*(t*.9+.08)):1),10);dye(q)}});
  ov(0,2,7.4,7.4,R(0,2,7.4,[BR[2],[.6,BR[2]],BR[2]+'00']));hair(BR[4],.4,.4,rep(26,()=>{let X=(r()*2-1)*6,Y=-6+r()*13;return[X,Y,X*1.03,Y+1,X*1.14,Y+1.6+r()]}));put(-17.4,-5.4,-.5,()=>bow(RD,sin(p)*1.2+.8),.8)})},
// 썰매
TB=[0,-24,7,-24,12,-24,14.6,-20,17.4,-14,20,-8,22.6,0,25,8,26,14,24.6,21,23.4,27,18,30.6,11,31.4,6,31.6,0,31.6],IN=[0,-20.6,6,-20.6,10,-20.6,12.4,-16,15,-11,17.4,-5,19.4,2,21,8,21.6,13,19.6,16,15.6,20.4,8,21,0,21],
curl=(X,Y,r)=>rep(17,i=>{let q=i/16,a=(q-1)*8.2,d=.5+(r-.5)*q;return[X+cos(a)*d,Y+sin(a)*d]}),mir=L=>[L,L.map(p=>[-p[0],p[1]])],
gold=(w,f)=>{for(let [k,c,o] of [[1.4,GD[4],0],[0,G(-26,-30,36,46,['#ffe89a',...GD.slice(1)]),0],[-w*.72,GD[0]+'c0',.19]])put(-w*o,-w*o,0,()=>f(c,w+k))},wire=(w,L)=>gold(w,(c,k)=>L.forEach(P=>{flow(P);ink(c,k)})),rim=(c,k)=>{ring(IN);ink(c,k)},
sled=()=>{
 poly(x,[-24,-24,24,-24,29,8,22,27,-22,27,-29,8]);dye('#150a1c');wire(1.4,mir([[13,-17],[20,-18],[26,-15]]));wire(2.2,mir([...curl(23,-26.4,4.4),[28,-19],[27.4,-10],[29,0],[30.6,10],[29.4,20],[26.4,27],[23.6,33.6]]));
 ring(TB);pt(RD,-22,-20,30,36,.9);ring(IN);dye(G(0,-20,0,12,['#4a1020','#1c0a18']));
 gold(1.9,rim);
 ring([0,-30,5,-30,10,-29.4,13,-26,15,-24,14,-21.6,11,-21.4,8,-23,4,-23.8,0,-23.8]);pt(RD,-3,-30,2,-19,.8);hair(GD[2],.9,1,[[-12,-22.6,0,-26.6,12,-22.6]]);hair(GD[1],.7,1,[[-11.6,-27.4,0,-31.6,11.6,-27.4]]);
 // 산타: 고삐 쥔 팔, 몸
 W(s=>{ov(s*12.4,-19.6,3.9,4.3,GN[4],s*.3);ov(s*12.4,-19.6,3.2,3.6,G(s*12.4-3,-24,s*12.4+4,-13,GN),s*.3);band(qd(s*9,2,s*18.6,-5,s*12.6,-15.8),t=>4.6-t*1.3,10);pt(RD,s<0?-18:0,-14,s<0?-2:26,8,.8);fur(qd(s*8.6,-15,s*12.6,-16,s*16.6,-14.6),2.1,s+7,8)});
 ring([0,-9,6,-9,10,-8,11.6,-2,12.8,4,12.6,12,10,18,0,18]);dye(G(-14,-8,14,16,RD.slice(1)),RD[4],.8);for(let [X,Y,a,C,E,h,m] of [[.4,14.4,.05,CR,RD,11,0],[-10,16,-.24,BL,GD,10,1],[10.4,16.2,.22,GN,RD,11,2]])put(X,Y,a,()=>{box(C,E,11.4,h,m);lid(C,E,11.4,h)});
 // 뒤판
 poly(x,[-40,8,40,8,40,50,-40,50]);cut(()=>{bp();loop(TB);loop(IN);x.fillStyle=G(-22,-14,28,34,RD);x.fill('evenodd');ring(TB);ink(RD[4],.9);gold(1.9,rim)});
 wire(.9,mir([...curl(9.6,26,2),[13,24.4],[17,23.6],[20.4,20.6],[22.4,15.4]]));put(0,26.2,0,()=>star(3.1,1))},
// 이쪽을 보는 산타 얼굴과 모자, 방울
hat=()=>{ring([0,1,5,1,8.6,-4,9.2,-3,10.4,1,9.4,5,7.6,7,7.4,9.4,5.4,9.6,4.6,11.4,3.4,13.4,1.6,12.4,0,14.4]);dye(G(-3,-2,3,14,[WH[1],WH[0],WH[1],WH[2]]),WH[4],.8);
 ov(0,.8,7.2,5,R(-1.4,-.4,8,['#ffe6d2','#fbc7a4','#e2936e']));W(s=>{ov(s*4.8,3,2.1,1.5,'#ee6a5a90');ov(s*2.9,1,1,1.4,'#2a1420');ov(s*2.9-.3,.5,.4,.45,'#fff');shp([0,3.8,2.4,3.4,5,5,8.6,3,8.4,6.8,3.4,8.4,0,6.2],s);dye(G(0,3,0,8,WH),WH[3],.6)});ov(0,3.2,1.9,1.6,R(-.5,2.6,2.4,['#ffd6c0','#f4937a','#c4503c']));
 hair(WH[3],.5,.8,[[0,8.6,.6,10.6,0,13],[-3.4,8.6,-3.6,9.8,-2.8,11.6],[3.4,8.6,3.8,9.8,2.8,11.6]]);
 x.translate(0,-2.8);shp([-9,-3,-10,-9.6,-7,-15,-.6,-15.4,8,-16,17,-11,19.4,3,16,-1,12,-6,7,-4,3,-2,-5,-2,-9,-3]);dye(R(-3,-9,22,RD,-4,-11),RD[4],.8);hair(RD[3],.7,1,[[.4,-12,9,-13,14.4,-4],[2.4,-8.6,8,-10,11.4,-5]]);fur(qd(-9.6,-3.6,0,3.4,9.6,-3.6),2.5,11)},
pom=()=>{for(let [r,c] of [[2.3,WH[4]],[1.8,WH[1]]])rep(11,i=>ov(cos(i*.571)*2.9,sin(i*.571)*2.9,r,r,c));ov(0,0,3.8,3.8,R(0,0,6,['#fff',...WH],-1,-1.2))},
sw=t=>{let s=sin((t-1)*TAU/6.4);return 17*s/Math.sqrt(.15+s*s)},ph=g=>(g.t*22|0)%12/12*TAU,at=(X,Y,R,a,b)=>[X+(a*cos(R)-b*sin(R))*U,Y+(a*sin(R)+b*cos(R))*U],pic=(c,f)=>M[f]||(M[f]=craft(84,182,K,Q(()=>deer(f/12*TAU)),c,1.4,1.1)),
// 첫 장은 목숨 표시용(순록만)
mk=(c,f)=>{if(f)return pic(c,f);M={};D={s:dropSh(craft(76,90,K,Q(sled),c,1.5,1.1)),h:Z(46,40,hat),p:Z(13,13,pom),b:Z(9,9,()=>bell(0,0,2.4)),g:Z(30,30,()=>rep(8,i=>soft(cos(i*2.4)*i,sin(i*2.4)*i,8,'#dcebff38'))),f:Z(16,16,()=>{flake(6);ink('#8fb4e8a0',2);ink('#fff',1)}),t:Z(16,16,()=>star(4.6,1.2))};let d=pic(c,0);return IC=Z(106,106,()=>x.drawImage(d.c,-42,-55,84,182))};
return{mk,n:12,fps:22,sr:55,my:55,
 // 화면 맨 아래에서는 썰매가 순록에 바짝 붙는다
 back(c){let lag=lagX(),g=A.G,F=A.SP.fr,r=g.ktl||0,X=tailX(lag,.17,24),w=max(0,1-Math.abs(X-g.px)/12),Y=g.py+YS*U+sin(ph(g))*.7-max(0,g.py-586)*.45,a;X-=w*sw(g.t);a=atan2(g.px-sin(r)*4-X,Y-g.py-cos(r)*4)*.9;lean(lag,.3);g.ktl+=w*sw(g.t)*.0013;if(F&&F[0]===IC){F[0]=dropSh(pic(A.SP.shipCol,0));for(let o of F)o.sh=F[0].sh}
  D.at=[X,Y,a];x=c;x.save();
  // 날 끝에서 이어지는 눈길과 눈송이
  let tr=q=>tailX(lag,.17+q*.34,90)-tailX(lag,.17,90)+w*(sw(g.t)-sw(g.t-q*.9)),E=[-1,0,1].map(s=>at(X,Y,a,s*21,34)),T=(s,q)=>[E[s][0]+tr(q)+(s-1)*q*5,E[s][1]-4+q*88],v=g.t*20;
  for(let i=0;i<36;i++){let s=i%2*2,n=i>>1,q=(n+v%1)/18,h=hv((n-(v|0))*7+s);spr(x,D.g,...T(s,q),h*9,.5+q*1.5+h*.35,(1-q)*.8)}
  for(let i=0;i<92;i++){let m=i>69,u=g.t*(m?1:1.3)+i/(m?22:70),n=u|0,q=u-n,h=hv(i+n*37),k=hv(i*3+n),s=i%2*2,[X,Y]=T(s,q);if(m)spr(x,i%5?D.f:D.t,X+(s-1)*q*h*16+k*8-4,Y-12-q*h*36,g.t*(h-.5)*5+i,(.75+h*.8)*(1-q*.3),min(1,q*7)*(1-q));else{x.globalAlpha=(1-q)*.85;ov(X+(k-.5)*(3+q*12),Y-2-q*h*36,.4+h*.9,.4+h*.9,'#f4f9ff')}}x.restore()},
 front(c){x=c;let g=A.G,p=ph(g),[X,Y,a]=D.at;x.save();
  // 방울 달린 끌줄은 썰매 밑, 고삐는 앞판 위로 지나 손까지
  let rope=(A0,B0,X1,Y1,o,w,C)=>W(s=>{let m=at(g.px,g.py,g.ktl||0,s*A0,B0),b=at(X,Y,a,s*X1,Y1),P=qd(...m,(m[0]+b[0])/2+s*o,(m[1]+b[1])/2+sin(p+s)*1.6,...b);
   for(let [c,l] of [[INK,w+1.3],[C[3],w],[C[1],w*.5]]){band(P,t=>l/2,8);dye(c)}
   for(let t of w>1?[.02,.36,.68]:[0]){let q=P(t);spr(x,D.b,q[0],q[1]+1,sin(p*2+t*9)*.4,PS*(t<.1?1:.85),1)}});
  rope(12,-19,13,-25,2,1.3,RD);spr(x,D.s,X,Y,a,PS);rope(6,-35,12.4,-20,5,.9,BR);let h=a+sin(p+.6)*.07,H=at(X,Y,a,0,-8);spr(x,D.h,...H,h,PS,1);spr(x,D.p,...at(...H,h,19,1.2+sin(p+1.6)*.8),h,PS,1);x.restore()},
 // 필살기: 선물이 솟구쳐 펑 열리며 별이 된다
 nv:c=>[...[[RD,GD,1],[GN,CR,2],[BL,WH,1],[CR,RD,0]].flatMap(([C,E,m])=>[box,lid].map(f=>Z(38,46,()=>{x.translate(0,7);f(C,E,24,21,m)},.8))),...[GD,WH].map(C=>Z(44,44,()=>{x.shadowColor=C[1];x.shadowBlur=14;star(12,1.6,C)},.8)),Z(60,60,()=>ov(0,0,30,30,R(0,0,30,['#ffe7a4b0',[.4,'#ffdc8c44'],'#ffcf7000'])),.8),
  Z(80,80,()=>rep(22,i=>put(...[cos,sin].map(f=>f(i*2.4)*(12+hv(i)*24)),i*1.9,()=>{let C=[RD,GD,GN,BL][i%4],a=2.4+hv(i+4)*2.6,b=a*.62;if(i%3){poly(x,[-a,-b,a*.8,-b*1.2,a,b*.8,-a*.7,b]);dye(C[1],C[3],.4);poly(x,[-a,-b,a*.8,-b*1.2,-a*.7,b]);dye(C[0])}else{bp();for(let j=0;j<17;j++)x.lineTo(j*.7-6,sin(j*.8)*1.6);ink(C[3],1.9);ink(C[1],1.2)}})),.8)],
 nova(c,{cx,cy,f,a,NV}){if(!NV)return;x=c;let u=min(1,f*8)*min(1,a*2.8),ez=(q,p)=>1-pow(1-max(0,min(1,q)),p);x.globalCompositeOperation='source-over';
  spr(x,NV[10],cx,cy+20,0,1+ez(f,2)*7,u*max(0,1-f*1.8));
  for(let i=0;i<40;i++){let q=ez(f-hv(i)*.1,1.8),o=i*2.4,r=50+hv(i+3)*340;spr(x,D.f,cx+cos(o)*r*q,cy+sin(o)*r*q+f*f*60,i+f*5,.9+pow(hv(i+6),3)*3.4,u*.9)}
  for(let i=0;i<32;i++){let z=i/31,d=hv(i+9)*.14,q=(f-d)/(1-d);if(q<=0)continue;let o=((i*.618)%1*2-1)*1.32,P=ez(q,2.4)*(170+hv(i+5)*200+z*200),X=cx+sin(o)*P,Y=cy+20-cos(o)*P+110*q*q,T=.24+hv(i+3)*.24,s=(.5+z*1.2)*min(1,q*6),t=(hv(i+7)-.5)*7*q,B=i%4*2,v=(q-T)/(1-T);
   if(v<0){let k=s*(1+max(0,.1+v)*3);spr(x,NV[B],X,Y,t,k,u);spr(x,NV[B+1],X,Y,t,k,u);continue}
   let w=(1-pow(1-min(1,v*3.4),3))*(1+.5*max(0,1-v*3.4)*sin(v*9)),L=(hv(i+4)-.5)*160;
   if(v<.42){let e=u*(1-v/.42);spr(x,NV[10],X,Y,0,s*(.8+v*3),e);spr(x,NV[11],X,Y,i,s*(.45+ez(v*2.4,2)*.9),e);spr(x,NV[B],X,Y+v*70,t,s,e);spr(x,NV[B+1],X+L*v,Y-v*190,t+v*L/9,s,e)}
   spr(x,NV[i%5===3?9:8],X,Y-ez(v,2)*34,(hv(i+8)-.5)*.8+v*.7,s*(.25+w*.95),u)}
 }}};
