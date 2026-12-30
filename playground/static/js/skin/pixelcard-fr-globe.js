/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 게이머 면허증 테두리 '스노볼'(2027-12-27): 둥근 유리 속 눈 내리는 밤 마을(오락실·붕어빵 수레·가로등)과 호두나무 받침
(window.NRS=window.NRS||{})['pixelcard-fr-globe']=A=>{
const {sr}=A,T=6.28319,{sin,cos,pow,round,max,abs,hypot}=Math;
let S=1;const R=(a=1,b=0)=>b+(a-b)*sr(S++),J=k=>(R()-.5)*2*k; // 늘 같은 난수
const cv=(w,h,k)=>{const c=document.createElement('canvas'),g=c.getContext('2d');c.width=w*k;c.height=h*k;g.scale(k,k);return[c,g]};
const stops=(k,q)=>{q.forEach((c,i)=>k.addColorStop(...(c.map?c:[i/(q.length-1),c])));return k};
const rg=(g,r,q,x=0,y=0)=>stops(g.createRadialGradient(x,y,0,x,y,r),q),lg=(g,x,y,X,Y,q)=>stops(g.createLinearGradient(x,y,X,Y),q);
const at=(g,x,y,k,f)=>{g.save();g.translate(x,y);g.scale(k,k);f();g.restore()};
const oval=(g,x,y,a,b,c,t=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,t,0,T);g.fill()};
const pen=(g,c,w,p)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';p?g.stroke(p):g.stroke()};
const thru=(g,P)=>P.forEach((p,i)=>{const n=P[i+1];i&&n?g.quadraticCurveTo(...p,(p[0]+n[0])/2,(p[1]+n[1])/2):g.lineTo(...p)});
const line=(g,P,c,w)=>{g.beginPath();thru(g,P);pen(g,c,w)};
const poly=(g,P,c)=>{g.beginPath();P.forEach(p=>g.lineTo(...p));g.closePath();if(c){g.fillStyle=c;g.fill()}};
const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const box=(x,y,w,h,r)=>{const p=new Path2D;p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);return p};
/* 부드러운 빛(납작하게도) */
const glow=(g,x,y,r,c,a,k=1)=>{g.save();g.translate(x,y);g.scale(1,k);g.globalAlpha=a;rect(g,-r,-r,r*2,r*2,rg(g,r,[c+'ff',c+'80',c+'26',c+'00']));g.restore()};
const text=(g,t,x,y,s,c)=>{g.font=`900 ${s}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(t,x,y)};
/* 굴뚝 연기와 김: 흔들리며 퍼지는 한 줄기 */
const puff=(g,x,y,w,h,c)=>{for(const k of [1,.7,.4,.18]){const a=[],b=[];for(let i=0;i<15;i++){const t=i/14,X=x+sin(t*6+x)*w*t*1.3+t*t*h*.3,W=w*(.4+t*1.5)*k;a.push([X-W,y-t*h]);b.unshift([X+W,y-t*h])}g.beginPath();thru(g,[...a,...b]);g.fillStyle=lg(g,0,y,0,y-h,[c+'30',c+'2a',c+'14',c+'00']);g.fill()}};
/* 눈 언덕: 등성이 P, 칠 c, 등성이 빛 e */
const hill=(g,P,c,e,w=1.3)=>{g.beginPath();thru(g,P);g.lineTo(P[P.length-1][0],999);g.lineTo(P[0][0],999);g.fillStyle=c;g.fill();e&&line(g,P,e,w)};
/* 전나무: 층마다 잎 치마 위에 눈 이불. o 면 꼬마전구 */
const fir=(g,x,y,h,k=.3,o=0)=>{const n=max(4,round(h/(13+h*.035)));glow(g,x+h*.06,y,h*k*1.3,'#0a1a48',.75,.2);rect(g,x-h*.02,y-h*.1,h*.04,h*.1,'#33242c');
 for(let i=0;i<n;i++){const t=i/n,W=h*k*pow(1-t,.86)*R(1.14,.88)+h*.012,H=h/n*R(2.1,1.8)*(1-t*.18),Y=y-h*(.05+.86*t),X=x+J(W*.07),m=max(5,round(W/2)),e=(u,d)=>[X+u*W,Y+(1-u*u)*H*.15-d*H],P=[[X,Y-H]];
  for(let j=0;j<=m;j++)P.push(e((1-j/m*2)*R(1.05,.95),j%2?.17+J(.05):J(.04)));poly(g,P,lg(g,X-W,0,X+W,0,['#3a7672','#1c4c52','#0c2836']));
  const p=new Path2D,q=max(3,round(W/3.6));let a=e(.76,.44);p.moveTo(X,Y-H-h*.012);p.lineTo(...a);
  for(let j=1;j<=q;j++){const b=e(.76-1.64*j/q+(j<q?J(.4/q):0),.42+J(.09));p.quadraticCurveTo((a[0]+b[0])/2,max(a[1],b[1])+H*R(.3,.08),...b);a=b}p.closePath();
  g.save();g.translate(W*.04,H*.07);g.fillStyle='#5474bc';g.fill(p);g.restore();g.fillStyle=lg(g,X-W,Y-H,X+W*.9,Y,['#ffffff','#e6f0ff','#86a2de']);g.fill(p);
  if(o&&i<n-1)for(let j=0,z=round(W/5)+1;j<=z;j++){const [X,Z]=e((j/z-.5)*1.8+J(.06),.14+J(.05));glow(g,X,Z,5,'#ffc04a',.75);oval(g,X,Z,1.3,1.3,['#fff6cf','#ffdf8a','#ff9f7a'][(i+j)%3])}}};
const pine=(g,x,y,h,c)=>{const P=[[x,y-h]];for(const s of [1,-1])for(let i=0;i<8;i++){const j=s>0?i:7-i,t=j/7;P.push([x+s*h*(.05+.24*t-(j%2?.07:0)),y-h*(.86-.86*t)])}poly(g,P,c)};
/* 잎 진 겨울나무와 가지 눈 */
const bare=(g,x,y,h,n=5,a=-1.6,w=h*.04)=>{const X=x+cos(a)*h*.3,Y=y+sin(a)*h*.3,m=[(x+X)/2+J(h*.025),(y+Y)/2+J(h*.02)];line(g,[[x,y],m,[X,Y]],'#2a2540',w);if(abs(cos(a))>.3)line(g,[[x,y-w*.5],[m[0],m[1]-w*.5],[X,Y-w*.5]],'#e6efff',w*.55+.2);if(n)for(const s of R()>.6?[-1,.1,1]:[-1,1])bare(g,X,Y,h*R(.84,.64),n-1,a+s*R(.66,.3),w*.68)};
/* 불 켜진 창 */
const win=(g,x,y,w,h)=>{glow(g,x+w/2,y+h/2,w*1.6,'#ffb040',.5);rect(g,x-1,y-1,w+2,h+2,'#4a2a22');rect(g,x,y,w,h,lg(g,x,y,x,y+h,['#fff4c0','#ffcc62','#ff9c3a']));rect(g,x+w/2-.4,y,.8,h,'#5a3426');rect(g,x,y+h*.45,w,.8,'#5a3426');line(g,[[x-1.6,y+h+1.2],[x+w/2,y+h+.7],[x+w+1.6,y+h+1.2]],'#eef5ff',1.7)};
/* 눈 지붕 집: 앞벽 w, 옆벽 s, 벽 h, 지붕 r. f 가 창과 간판을 그린다 */
const house=(g,x,y,w,s,h,r,c,f,K=1)=>{g.save();g.translate(x,y);g.scale(K,1);const d=s*.12,e=w*.1,k=e*r/w*2,wall=()=>poly(g,[[0,0],[w,0],[w,-h],[w/2,-h-r],[0,-h]]);
 poly(g,[[w,0],[w+s,-d],[w+s,-h-d],[w,-h]],lg(g,w,0,w+s,0,[c[1],c[2]]));for(let i=1;i<h/3;i++)line(g,[[w,-i*3],[w+s,-i*3-d]],'#00000024',.5);
 wall();g.fillStyle=lg(g,0,-h-r,w*.6,0,[c[1],c[0],c[1]]);g.fill();g.save();wall();g.clip();for(let i=1;i<(h+r)/3;i++)line(g,[[0,-i*3+J(.2)],[w,-i*3+J(.2)]],i%2?'#00000026':'#ffffff14',.6);line(g,[[-e,-h+k+4],[w/2,-h-r+5],[w+e,-h+k+4]],'#0a102a80',6);g.restore();
 const X=w/2+s*.45,Y=-h-r*.72-d;poly(g,[[X,Y],[X+w*.13,Y],[X+w*.13,Y-r*.6],[X,Y-r*.6]],'#8a463a');poly(g,[[X+w*.13,Y],[X+w*.19,Y-1],[X+w*.19,Y-r*.62],[X+w*.13,Y-r*.6]],'#4c2422');oval(g,X+w*.095,Y-r*.62,w*.13,r*.1,'#f6faff');puff(g,X+w*.1,Y-r*.66,w*.055,r*1.9,'#d4e0fa');
 poly(g,[[w/2,-h-r-1],[w/2+s,-h-r-d-1],[w+s+e,-h-d+k],[w+e,-h+k]],lg(g,w/2,-h-r,w+e,-h+k,['#f7fbff','#cfdef8','#8fabe0']));
 line(g,[[w+e,-h+k+.6],[w+s*.5+e,-h+k-d*.5+1.4],[w+s+e,-h-d+k+.4]],'#dfeaff',3.2);
 for(let i=0;i<s/4;i++){const u=R(),q=R(5,1.6);poly(g,[[w+e+s*u-.7,-h+k-d*u+1],[w+e+s*u+.7,-h+k-d*u+1],[w+e+s*u,-h+k-d*u+1+q]],'#d8ecffd0')}
 for(const [c,z,o] of [['#7f9ad4',.115,1.6],['#fbfdff',.1,0]]){g.beginPath();g.moveTo(-e,-h+k+o);g.lineTo(w/2,-h-r-1+o);g.lineTo(w+e,-h+k+o);pen(g,c,z*w)}f();line(g,[[-1,.6],[w*.5,-.4],[w,.7],[w+s*.5,-d*.4],[w+s+1,-d+.6]],'#e6efff',1+w*.025);g.restore()};
const cot=(g,x,y,k,c,K)=>house(g,x,y,30*k,18*k,24*k,17*k,c,()=>{g.scale(k,k);win(g,5,-19,8,9);win(g,17,-19,8,9);win(g,35,-17,7,8);win(g,12,-33,6,6)},K);
const sign=(g,x,y,w,h,t,z)=>{glow(g,x+w/2,y+h/2,max(w,h)*.75,'#ff7a4a',.5);g.fillStyle='#8e1f2c';g.fill(box(x,y,w,h,1.6));pen(g,'#ffd98a',.8,box(x,y,w,h,1.6));z?[...t].forEach((c,i)=>text(g,c,x+w/2,y+w*(.62+i*.98),w*.84,'#fff2c2')):text(g,t,x+w/2,y+h*.54,h*.82,'#fff2c2');line(g,[[x-1,y-.6],[x+w*.4,y-1.3],[x+w+1,y-.6]],'#f4f9ff',1.8)};
const shop=(g,x,y,k)=>{house(g,x,y,54*k,30*k,42*k,25*k,['#e8c79a','#c4966a','#5e4058'],()=>{g.scale(k,k);sign(g,7,-46,40,10.5,'오락실');win(g,5.5,-30,17,15);rect(g,29,-31,17,31,'#5e2f28');win(g,32,-27,11,12);oval(g,43.6,-12,.9,.9,'#ffd98a');win(g,21.5,-60,10,8);win(g,60,-27,8,11);win(g,73,-28,7,11)});glow(g,x+30*k,y+2,34*k,'#ffb35a',.6,.16)};
/* 붕어빵 수레 */
const cart=(g,x,y,k)=>at(g,x,y,k,()=>{glow(g,27,-1,40,'#ffb35a',.7,.2);glow(g,27,-24,38,'#ffa848',.55);for(const X of [11,43]){oval(g,X,-4.6,4.6,4.6,'#231820');oval(g,X,-4.6,3,3,'#97a3c4');oval(g,X,-4.6,1.1,1.1,'#231820')}
 rect(g,4,-35,46,17,lg(g,0,-35,0,-18,['#7a3220','#ffcf78']));for(let i=0;i<5;i++){const X=9+i*7.6,Y=-20.4-i%2*.5;poly(g,[[X+2,Y],[X+5,Y-2],[X+4.6,Y+1.8]],'#b4682a');oval(g,X,Y,3,1.9,'#e29a42')}
 for(const X of [4,50])line(g,[[X,-18],[X,-36]],'#dfe8fb',1.5);g.fillStyle=lg(g,0,-19,0,-6,['#f47a42','#bf3a2a']);g.fill(box(1,-18.5,52,12.5,2));line(g,[[1,-18.6],[53,-18.6]],'#ffe9b8',1.8);text(g,'붕어빵',27,-11.6,10,'#fff6d8');
 for(let i=0;i<8;i++){const X=-3+i*7.5,c=i%2?'#e2472f':'#fbf4e4';poly(g,[[3+i*6,-43],[9+i*6,-43],[X+7.5,-34],[X,-34]],c);oval(g,X+3.75,-34,3.75,2.6,c)}
 line(g,[[2,-43.6],[14,-45.4],[30,-44.4],[42,-45.6],[52,-43.4]],'#f8fbff',4);puff(g,56,-22,2.6,32,'#f4f7ff')});
/* 가로등 */
const lamp=(g,x,y,h)=>{glow(g,x,y-h*.93,h*.42,'#ffc766',.55);glow(g,x,y,h*.24,'#ffc766',.6,.25);line(g,[[x,y],[x,y-h*.86]],'#10182c',h*.024);line(g,[[x-h*.004,y],[x-h*.004,y-h*.86]],'#6478a4',h*.008);oval(g,x,y,h*.045,h*.018,'#f0f6ff');poly(g,[[x-h*.026,y-h*.87],[x+h*.026,y-h*.87],[x+h*.042,y-h*.975],[x-h*.042,y-h*.975]],lg(g,0,y-h,0,y-h*.86,['#fff8d8','#ffce6e','#ffae4a']));poly(g,[[x-h*.055,y-h*.972],[x+h*.055,y-h*.972],[x+h*.02,y-h*1.01],[x-h*.02,y-h*1.01]],'#18223c');oval(g,x,y-h*1.008,h*.045,h*.017,'#f6faff')};
/* 성에: 60도로 갈라지는 가지 */
const frost=(g,x,y,a,l,b,d=0)=>{const n=[9,5,1][d];for(let i=0;i<n;i++){g.moveTo(x,y);x+=cos(a)*l/n;y+=sin(a)*l/n;a+=b;g.lineTo(x,y);if(d<2)for(const s of [-1,1])frost(g,x,y,a+s*1.05,l*(1-i/n)*[.2,.4][d]*R(1.2,.6),0,d+1)}};
const art=(g,w,h)=>{S=9;const wide=w>h,sq=w===h,[p,b]=cv(w,h,.25),H=wide?26:sq?36:38,Q=h-H,r=wide?60:104,C=wide?54:80,D=38;
 const dome=i=>{const p=new Path2D,k=r-i;p.moveTo(D,Q+3-i);p.quadraticCurveTo(i,Q-2-i,i,Q-C);p.arcTo(i,i,w/2,i,k);p.arcTo(w-i,i,w-i,h/2,k);p.lineTo(w-i,Q-C);p.quadraticCurveTo(w-i,Q-2-i,w-D,Q+3-i);return p},E=dome(0);
 // 밤하늘
 const [X,Y,M]=wide?[502,50,17]:sq?[66,146,28]:[25,206,14];rect(b,0,0,w,h,lg(b,0,0,0,h,['#0a1638','#0e2049','#143060','#1d4078','#18366a']));glow(b,X,Y,M*6,'#9fc4ff',.55);
 if(wide)glow(b,720,190,190,'#4a7cc8',.6);else for(const x of [30,w-30])glow(b,x,Q-90,260,'#4a7cc8',.6);
 g.drawImage(p,0,0,w,h);for(let i=0;i<(wide?80:130);i++)oval(g,R(w),R(h*.6),R(.8,.3),R(.8,.3),'#dcecff'+['50','80','b0'][i%3]);
 oval(g,X,Y,M,M,rg(g,M*1.9,['#fffef4','#f2ecd8','#b8c2dc'],X-M*.4,Y-M*.4));for(const [u,v,q] of [[-.44,-.08,.4],[-.2,-.42,.36],[.17,-.3,.3],[.38,-.02,.32],[.3,.26,.2],[.66,-.3,.15],[-.2,.34,.28]])oval(g,X+u*M,Y+v*M,q*M,q*M,rg(g,q*M,['#7f90bc66','#7f90bc58','#7f90bc2a','#7f90bc00'],X+u*M,Y+v*M));oval(g,X-M*.1,Y+M*.7,M*.07,M*.06,'#ffffffb0');
 const white=['#ffffff','#d6e4ff','#8fadea','#5a7fc6','#3a5fa6'];
 if(wide){
  hill(g,[[150,500],[290,404],[400,300],[500,234],[590,184],[650,175],[720,180],[810,170]],lg(g,0,172,0,216,['#6f94d4','#2f5598','#21447f','#1c3d78','#1a3a72']),lg(g,592,0,690,0,['#a9c6ff00','#a9c6ff90']));
  for(let i=0;i<12;i++)pine(g,603+i*9+J(4),183-i*.5,R(24,12),i%3?'#24467f':'#2f5694');
  cot(g,630,182,.64,['#c98f7c','#a4685c','#523a58'],-1);bare(g,607,185,48,4);cot(g,634,180,.98,['#93b8c8','#62899e','#364b70']);fir(g,678,184,58,.26);
  const G=[[300,510],[430,372],[550,268],[630,218],[700,205],[760,206],[810,200]];hill(g,G,lg(g,0,201,0,226,['#e6efff','#a9c2f2','#4a70b8','#23447f','#1a376e']),lg(g,640,0,716,0,['#ffffff00','#ffffffd0']));shop(g,682,208,1.1);fir(g,785,214,50,.24);for(const [y,x] of [[288,766],[357,760],[425,764]]){hill(g,[[x-1,y+50],[x+1,y+30],[x+6,y+15],[x+13,y+9],[x+20,y+2],[x+31,y],[812,y-6]],lg(g,776,y-6,783,y+54,['#ffffff','#dbe7ff','#a9c1f2','#5b80c8','#2a4c90','#1a376e']),lg(g,0,y,0,y+26,['#ffffffe0','#ffffff00']));y<400&&lamp(g,...y<300?[783,291,60]:[789,358,46])}fir(g,774,366,32,.3);
  hill(g,[[-9,438],[14,449],[30,461],[40,476],[200,479],[380,476],[440,468],[500,456],[560,459],[600,473],[700,477],[756,466],[810,450]],lg(g,0,0,w,0,[[0,'#dfeaff'],[.036,'#c3d6ff'],[.05,'#1c3a74'],[.53,'#17336a'],[.58,'#b9cfff'],[.64,'#f2f7ff'],[.7,'#c9dbff'],[.745,'#1c3a74'],[.94,'#17336a'],[.97,'#b9cfff'],[1,'#e6efff']]));
  fir(g,19,464,66,.18);lamp(g,31,470,136);cart(g,488,472,.82);fir(g,560,471,35,.31);fir(g,579,471.5,22,.31);fir(g,785,470,80,.17);
 }else{
  const y=sq?404:716;hill(g,[[-9,y],[70,y-16],[150,y+20],[w/2,y+30],[w-140,y+4],[w-60,y-18],[w+9,y]],lg(g,0,y-20,0,y+90,['#3f66ac','#234580','#1b3a72']),'#a9c6ff80');for(let i=0;i<34;i++)pine(g,(i<17?i*8:w-136+(i-17)*8)+J(5),y+8+J(8),R(52,20),i%3?'#24467f':'#2f5694');
  const z=sq?474:798;if(sq){fir(g,104,z-6,150,.2);bare(g,532,z,120)}else{bare(g,15,z,220);pine(g,560,z,90,'#1b3a6c')}
  hill(g,[[-9,z-6],[50,z+4],[130,z-4],[w/2,z+14],[w-120,z],[w-50,z-5],[w+9,z+2]],lg(g,0,z-6,0,z+130,white),'#ffffff');
  if(sq){shop(g,18,z+8,1.12);fir(g,590,z+6,232,.19,1);cart(g,520,z+11,.92);fir(g,25,572,62,.21);lamp(g,617,580,86)}
  else{rect(g,46,42,508,776,'#143064');fir(g,33,z+10,104,.19);lamp(g,19,z+9,146);house(g,559,z+10,24,12,96,13,['#c98f7c','#a4685c','#523a58'],()=>{win(g,7.5,-20,9,13);for(const y of [-42,-66,-90])win(g,3.5,y,6,11);sign(g,12,-92,11,37,'오락실',1)})}}
 // 떠도는 눈: 글자 자리에는 작고 옅게
 for(let i=0;i<(wide?560:460);i++){const x=R(w),y=R(Q),t=wide&&x>40&&x<768&&!(x>596&&y>84&&y<205)&&y>20&&!(x>440&&x<598&&y>430);if(t&&i%3||wide&&x>676&&x<784&&y>124&&y<210)continue;const z=t?R(.9,.3):pow(R(),3)*2.2+.45,a=t?'50':['ff','c0','90'][i%3];z>1.4&&glow(g,x,y,z*2.4,'#ffffff',.5);oval(g,x,y,z,z,'#ffffff'+a)}
 // 눈 결정 몇 송이
 for(const [x,y,q] of wide?[[21,268,8],[20,304,5],[619,112,7],[704,106,4.6]]:sq?[[30,250,9],[96,300,6],[600,130,9],[540,212,6],[620,232,5]]:[[22,330,9],[31,404,6],[574,232,9],[584,330,6],[571,470,8],[585,560,5],[300,20,8],[372,24,5]]){const o=R(1),K=[[R(.5,.3),R(.4,.16)],[R(.82,.64),R(.3,.14)]];g.beginPath();for(let i=0;i<6;i++){const a=o+i*T/6;g.moveTo(x,y);g.lineTo(x+cos(a)*q,y+sin(a)*q);for(const [t,l] of K)for(const s of [-1,1]){g.moveTo(x+cos(a)*q*t,y+sin(a)*q*t);g.lineTo(x+cos(a)*q*t+cos(a+s)*q*l,y+sin(a)*q*t+sin(a+s)*q*l)}}pen(g,'#f4f9ffe0',q*.1+.2)}
 // 유리 두께, 성에, 비친 빛
 b.clearRect(0,0,w,h);for(let i=1;i<10;i++)pen(b,lg(b,0,0,0,Q,['#030c2816','#030c2814','#030c2806']),i*5,E);pen(b,'#cfe6ff30',7,E);glow(b,r*.27,r*.27,r,'#e6f4ff',.55);g.drawImage(p,0,0,w,h);
 const ed=(s,d)=>{const k=r-d,l=k*T/4,a=T/2+s/k;return s<0?[d,r-s]:s>l?[r+s-l,d]:[r+cos(a)*k,r+sin(a)*k]},cres=(s,e,d,q,c)=>{const a=[],b=[];for(let i=0;i<=30;i++){const t=i/30,z=q*sin(T/2*t);a.push(ed(s+(e-s)*t,d-z));b.unshift(ed(s+(e-s)*t,d+z))}poly(g,[...a,...b],c)};
 g.beginPath();for(const [s,a,l,b] of [[.86,-.44,1.4,.1],[.66,2.1,1.15,-.09],[1.62,.1,.8,-.02],[-.12,1.46,.7,.02],[.4,1.5,.5,.03]])frost(g,...ed(s*r,8),a,l*(r*.5+34),b);pen(g,'#f2f9ffb8',.7);
 const f=wide?1:1.5;cres(-200*f,-36*f,13,2.4,lg(g,0,r+36*f,0,r+200*f,['#ffffff20','#ffffff80','#ffffff20']));g.save();g.translate(w,0);g.scale(-1,1);cres(-74*f,r*2.3,11,4.4,lg(g,0,r*1.6,r*2.4,0,['#ffffff30','#ffffffd0','#ffffff30']));cres(-60*f,r*1.6,19,.9,'#ffffff60');g.restore();
 pen(g,lg(g,0,0,0,Q,['#e0f0ff60','#e0f0ff40','#e0f0ff00']),.8,dome(7));pen(g,lg(g,0,0,0,Q,['#ffffff','#d6e8ffb0','#a8c6f0a0','#ffe0b8d0']),2.4,E);
 // 유리 밖을 비우고 받침을 놓는다
 g.clearRect(0,Q+2,w,H);g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.beginPath();for(const s of [0,1]){const x=u=>s?w-u:u;g.moveTo(x(0),0);g.lineTo(x(r),0);g.arcTo(x(0),0,x(0),r,r);g.closePath();g.moveTo(x(0),Q-C);g.quadraticCurveTo(x(0),Q-2,x(D),Q+3);g.lineTo(x(0),Q+3);g.closePath()}g.fill();g.globalCompositeOperation='source-over';
 const tier=(y,z,i,c)=>{const p=box(i,y,w-i*2,z,z*.38);g.fillStyle=lg(g,0,y,0,y+z,c);g.fill(p);g.save();g.clip(p);if(z>9)for(let k=0;k<w/14;k++){const x=R(w),l=R(170,40),v=y+R(z);line(g,[[x,v],[x+l*.4,v+J(1.6)],[x+l,v+J(1)]],k%3?'#2a140870':'#f0b87a48',R(.9,.4))}rect(g,0,y,w,z,lg(g,i,0,w-i,0,['#14060390','#14060300','#ffe6bc40','#14060300','#14060330','#140603b0']));line(g,[[i+4,y+1],[w-i-4,y+1]],'#ffe2b4a0',.9);g.restore()};
 tier(Q+H*.14,H*.52,14,['#d09a64','#96602f','#5a331a']);tier(Q+H*.6,H*.4,3,['#c48c56','#84522a','#3a1f10']);tier(Q-1,H*.2,30,['#fff0b4','#d8a84a','#8a6020']);
 const N=wide?112:150,m=box((w-N)/2,Q+H*.26,N,H*.6,2);g.fillStyle=lg(g,(w-N)/2,0,(w+N)/2,0,['#a87a30','#fbe6a0','#d2a650','#fff0b8','#b08236']);g.fill(m);pen(g,'#4a2e0c',.9,m);text(g,'첫눈 마을',w/2,Q+H*.575,H*.42,'#4a2a08');for(const u of [-1,1])oval(g,w/2+u*(N/2-5),Q+H*.56,1.2,1.2,'#6a4818')};
return{c1:'#bfe3ff',c2:'#ffcf7a',bg1:'#18366a',bg2:'#0a1638',nw:304,art}};
