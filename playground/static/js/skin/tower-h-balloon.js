/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 하늘 탑 배경 '풍선 하늘'(2027-05-03): 어린이날 놀이공원 위로 풍선과 열기구가 오른다. 편지를 매단 빨간 풍선은 별까지 따라온다
(window.NRS=window.NRS||{})['tower-h-balloon']=A=>{
const {rs,hill,wav,each}=A,{PI,sin,cos,min,max,abs,round,sqrt,ceil}=Math,P=s=>s.split(' ').map(q=>q.match(/.../g).map(h=>'#'+h));
let G,c,s,T,W,H;
const TL=(x,y)=>G.translate(x,y),CO=v=>{G.globalCompositeOperation=v},CP=d=>{G.save();G.clip(new Path2D(d))};
const lg=(...a)=>A.lg(G,...a),O=(...a)=>A.oval(G,...a),box=(x,y,w,h,f)=>{G.fillStyle=f;G.fillRect(x,y,w,h)};
const rg=(x,y,r0,r,c)=>{const l=G.createRadialGradient(x,y,r0,x,y,r);c.forEach((v,i)=>l.addColorStop(i/(c.length-1),v));return l};
const D=(f,d,s,w=.4)=>{const p=new Path2D(d);if(f){G.fillStyle=f;G.fill(p)}if(s){G.strokeStyle=s;G.lineWidth=w;G.stroke(p)}return p};
const C=(x,y,r,w,c)=>{G.strokeStyle=c;G.lineWidth=w;G.beginPath();G.arc(x,y,r,0,7);G.stroke()};
const at=(x,y,r,a,b,f)=>{G.save();TL(x,y);G.rotate(r);G.scale(a,b);f();G.restore()};
const star=(x,y,r,q=.42)=>{let d='';for(let j=0;j<10;j++){const a=j*PI/5-PI/2,R=j%2?r*q:r;d+=(j?'L':'M')+(x+cos(a)*R)+' '+(y+sin(a)*R)}return d+'Z'};
// 한 번 굽고(M) 지금 크기로 옮긴 것(N)을 쓴다. 오래 걸리면 다음 장으로
const M={},LY={},SC=()=>min(innerWidth/360,innerHeight/(innerWidth>innerHeight*1.2?400:560)),Q=max(1.6,min(3,SC()*min(2,devicePixelRatio)));
let N={},bt=0,bm,go,dep=0,pre=0,nt=0;
const bake=(w,h,f)=>{const t=performance.now(),c=document.createElement('canvas'),o=G;c.width=ceil(w);c.height=ceil(h);G=c.getContext('2d');G.lineCap=G.lineJoin='round';G.imageSmoothingQuality='high';dep++;f(c);dep--;G=o;if(!dep)bt+=performance.now()-t+(bm<9)*2;return c};
const mst=(id,w,h,f,q=Q)=>{if(!M[id])(M[id]=bake(w*q,h*q,()=>{G.scale(q,q);f()})).q=q;return M[id]};
const im=(id,w,h,f,k=1,z)=>{const q=max(1,min(4,A.S0*A.dpr)),n=id+'*'+k;if(N.q!==q)N={q};if(N[n])return N[n];if(!M[id]&&!dep&&bt>bm)return;const m=mst(id,w,h,f,z);if(abs(k*q-m.q)>.01&&(dep||bt<bm))return N[n]=bake(w*k*q,h*k*q,c=>G.drawImage(m,0,0,c.width,c.height));m.k=k/m.q;return m};
// 땅은 놀이 화면 크기로 맨 먼저 한 번 굽는다(go)
const rd=v=>round(v*A.dpr)/A.dpr,lay=(id,y,up,h,fill,f,z=H)=>{const d=A.dpr;y=rd(y);if(y>H)return;let m=LY[id];if((!m||m.w<W/s||m.q<min(4,s*d)-.02)&&bt<bm){const q=min(4,max(s,SC())*d),w=max(W/s,innerWidth/SC())+8;m=LY[id]=bake(w*q,h*q,()=>{G.scale(q,q);TL(w/2,up);f(G,w/2)});m.w=w-4;m.q=q}
 if(!m)return;const e=s/m.q,n=min(m.height,ceil((z-y)/e)),b=y+n*e;if(n<1||b<0)return;c.drawImage(m,0,0,m.width,n,rd((W-m.width*e)/2),y,m.width*e,n*e);if(fill&&b<z){c.fillStyle=fill;c.fillRect(0,b-1,W,z-b+1)}};
// 그림 m 의 ax,ay 를 화면 X,Y 에
const put=(m,X,Y,ax=.5,ay=.5,r=0,k=1)=>{if(!m)return;const z=s*k*(m.k||1/N.q),w=m.width*z,h=m.height*z;if(X+w<0||X-w>W||Y+h<0||Y-h>H)return;if(!r&&k===1)return c.drawImage(m,rd(X-w*ax),rd(Y-h*ay),w,h);c.save();c.translate(X,Y);c.rotate(r);c.drawImage(m,-w*ax,-h*ay,w,h);c.restore()};
// 구름: 봉우리마다 솜 덩이를 쌓고 번지는 그늘을 넣는다. 빛은 왼쪽 위
const nz=(c,s)=>{const T=Float32Array.from({length:4096},rs(s));return(x,y)=>{x=x/c+99;y=y/c+99;const i=x|0,j=y|0,k=i+j*61;let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);const f=o=>T[k+o&4095],a=f(0)+(f(1)-f(0))*u;return a+(f(61)+(f(62)-f(61))*u-a)*v}},n1=nz(4,1),n2=nz(12,2),n3=nz(27,3),nf=(x,y)=>n3(x,y)*.7+n2(x,y)*.3;
const puff=v=>M['p'+v]||(M['p'+v]=bake(96,96,()=>{const m=G.createImageData(96,96),d=m.data;for(let o=0;o<9216;o++){const x=o%96-48,y=(o/96|0)-48,X=x+v*150,h=nf(X,y),l=sqrt(x*x+y*y),q=min(1-l/40+(h+n1(X,y)*.12-.55)*1.2,(47-l)/9);if(q>0){let t=max(0,min(1,.76-(x*.45+y*.8)/56+(n3(X+8,y+10)-n3(X,y))*.62+(nf(X+5,y+6)-h)*.25));t*=t*(3-2*t);for(let s=0;s<3;s++)d[o*4+s]=[148,180,222][s]+[107,75,33][s]*t;d[o*4+3]=250*min(1,q*3)}}G.putImageData(m,0,0)}));
// 뭉게구름 0~4 [가운데, 반너비, 높이]…, 조각구름 5~9
const CU=[[[-58,34,20],[-22,38,46],[22,42,36],[60,30,18]],[[-34,30,20],[4,34,38],[38,26,16]],[[-84,34,14],[-44,40,30],[4,36,24],[44,40,42],[88,28,16]],[[-40,34,40],[6,40,28],[52,30,14]],[[-46,36,12],[0,34,22],[36,34,32]]],CS=i=>i>4?[60,30]:[[216,164,272,198,200][i],72];
const cum=(v,k)=>{if(!M.p3)return bt<bm&&puff(M.p2?3:M.p1?2:M.p0?1:0),0;return im('C'+v,...CS(v),()=>{const [w,h]=CS(v),R=rs(v+8),B=h-16,p=(x,y,s,a)=>{G.globalAlpha=a;G.drawImage(puff(R()*4|0),x-s,y-s*.82,s*2,s*1.64)};TL(w/2,0);
 if(v>4)for(let i=0;i<16;i++){const a=R()*7,q=sqrt(R());p(cos(a)*q*18,15+sin(a)*q*6,5+R()*5,.6+R()*.4)}
 else for(const [X,u,t] of CU[v]){for(let r=0;r<7;r++)for(let i=0;i<u/5;i++){const q=1-r/6;p(X+(R()*2-1)*sqrt(1-q*q*.94)*u,B-q*t+R()*5,(10+R()*9)*(1.15-q*.4)*(u+30)/70,.85+R()*.15)}G.globalAlpha=1;CO('source-atop');at(X+u*.34,B-t*.06,0,u*1.15,t*.95,()=>O(0,0,1,1,rg(0,0,0,1,['#7ba0dccc','#7ba0dc00'])));CO('source-over')}
 G.globalAlpha=1;CO('destination-out');box(-w/2,B-6,w,24,lg(0,B-6,0,h-1,'#0000','#000a','#000'))},k,2)};
// 풍선 [밝은 색, 본색, 그늘, 짙은 색]. v 8 물방울, 9 종이 가루, 10 별, 11 하트
const BC=P('f99e33b12701 fe9fc2e90a60 bef4ae26c148 cf95c52a5163 fcef7bd38815 dcfa7e74b437 fc9f82d51920 fffeefbcd78a');
const hi=(x,y,r,a,b)=>at(x,y,r,a,b,()=>O(0,0,1,1,rg(0,0,0,1,['#fff','#fffc','#fff0'])));
const bal=(v,w)=>im('b'+v,42,54,()=>{const c=BC[v>7?[0,3,2,4][v-8]:v],R=rs(v+3);TL(21,19.4);G.scale(16,16);
 const Z=v===10?-.62:0;D(c[2],`M-.08 ${1.2+Z}H.08L.2 ${1.44+Z}Q0 ${1.36+Z}-.2 ${1.44+Z}Z`,c[3],.04);
 if(v>9){const S=v>10?'M0 1.24C-.3.9-1.12.42-1.12-.28-1.12-.96-.3-1.1 0-.56.3-1.1 1.12-.96 1.12-.28 1.12.42.3.9 0 1.24Z':'M0-1.16Q.12-1.16.2-.98L.4-.42 1-.4Q1.22-.36 1.06-.18L.6.2.8.86Q.82 1.1.6 1L0 .62-.6 1Q-.82 1.1-.8.86L-.6.2-1.06-.18Q-1.22-.36-1-.4L-.4-.42-.2-.98Q-.12-1.16 0-1.16Z';
  D(lg(-.8,-.9,.7,1,c[0],c[1],c[2]),S);CP(S);if(v<11)for(let i=0;i<10;i++){const a=i*PI/5-PI/2,b=a+PI/5,r=i%2?.55:1.3,s=i%2?1.3:.55,n=cos((a+b)/2+2.2);D((n>0?'#fff':c[3])+(abs(n)*6|1),`M0 0L${cos(a)*r} ${sin(a)*r} ${cos(b)*s} ${sin(b)*s}Z`)}
  else O(.5,.3,.8,.9,rg(.5,.3,0,.9,[c[3]+'9',c[3]+'0']));D(0,S,c[3]+'8',.16);D(0,S,'#fff9',.07);v>10?hi(-.52,-.5,-.6,.2,.34):hi(-.1,-.62,.1,.09,.3);return G.restore()}
 const S='M0-1.1C.64-1.1 1-.64 1-.08 1 .5.5 1 .1 1.24L-.1 1.24C-.5 1-1 .5-1-.08-1-.64-.64-1.1 0-1.1Z',t=v===9;
 D(t?rg(-.3,-.4,.1,1.5,['#fff3','#dff4','#acfa']):rg(-.36,-.46,.04,1.75,[c[0],c[1],c[1],c[2],c[3]]),S);CP(S);
 if(v===8)for(let y=-3;y<4;y++)for(let x=-3;x<4;x++){const X=(x+(y&1)/2)*.5,Y=y*.42;O(sin(X)*1.1,sin(Y*.9)*1.2,.13*max(.1,cos(X)),.13*cos(Y*.8),'#fffc')}
 if(t)for(let i=60;i-->0;){const a=R()*7,r=sqrt(R())*.95;O(cos(a)*r,.1+sin(a)*r,.09,.05+R()*.05,BC[i%7][1],R()*3)}
 at(.34,.6,-.6,.6,.34,()=>O(0,0,1,1,rg(0,0,0,1,['#fff6','#fff0'])));D(0,S,c[3]+(t?'5':'6'),.12);G.restore();hi(-.44,-.5,-.66,.25,.42);O(-.1,-.88,.1,.05,'#fffb',.2);D(0,'M.78.24Q.66.62.38.86','#fff8',.06)},w/32);
// 떠오르는 풍선: 작을수록 멀고 느리다. 높이 갈수록 준다
const BL=[];for(let i=0;i<30;i++){const z=((i*.61803+.1)%1)**1.3,b=z>.55;BL.push({z,b,w:[9,12,16,21,27,32][min(5,z*6.6|0)],v:[0,1,2,4,3,9,5,6,8,1,10,2,7,0,11,4][i%16],x:b?(i%2?.03+(i*.3819%1)*.17:.8+(i*.3819%1)*.17):(i*.7548+.2)%1,p:(i*.4142+.15)%1,l:1.15+[0,.25,.5,.9,1.4][i*3%5],s:i*2.4,o:26+(i*11%30)})}
BL.sort((a,b)=>a.z-b.z);
const SK=k=>{for(const [q,w] of[['#3f649a70',1.05],['#fffd',0]]){c.strokeStyle=q;c.lineWidth=w*k||1/A.dpr;c.stroke()}};
const cord=(X,Y,w,l,q,k=1)=>{w*=s*k;l*=s*k;c.beginPath();c.moveTo(X,Y);c.bezierCurveTo(X+sin(T*.9+q)*w*.3,Y+l*.3,X-sin(T*1.3+q)*w*.34,Y+l*.62,X+sin(T*.8+q)*w*.3,Y+l);SK(w>18*s?s*k:0)};
const rise=(lo,hi,alt)=>{const n=W/s<520;BL.forEach((b,i)=>{if(b.z<lo||b.z>=hi||n&&(i%3===1||b.b&&b.x<.1&&i<26)||alt>b.o+3.9)return;const R=H/s*b.l,u=(b.p*R+T*(5+b.z*11))%R,k=min(1,5-u/R*5,(b.o+4-alt)/4),Y=H+(A.camY*(.16+b.z*.3)-u)*s,X=b.x*W+sin(T*.4+b.s)*(5+b.z*7)*s,w=b.w;if(Y<-80*s||Y>H+60*s)return;cord(X,Y+w*k*(b.v===10?.4:.7)*s,w,w*(b.b?1.7:1.3),b.s,k);put(bal(b.v,w),X,Y,.5,.36,0,k)})};
// 열기구 [무늬, 크기, 색]: 세로 조각 i, 가로 단 j. 멀수록 하늘빛에 묻힌다
const HD=[[0,1,'e54fda2a9ffd'],[0,.42,'27cffdf64fff'],[1,.62,'e43f82fd3fff4b85a8'],[3,.34,'e44f93fd45b638c86b'],[2,.46,'fc2fffe54'],[4,.27,'f6afffa4d'],[5,.2,'2a7fe9'],[1,.52,'235f53fc37cffff'],[4,.16,'e33fffe33'],[2,.38,'4c9ffff6a3aa'],[3,.13,'fc4e54']];
const hab=v=>{const [p,z,k]=HD[v],c=P(k)[0];return im('H'+v,92*z,146*z,()=>{G.scale(z,z);TL(46,50);const n=p?12:10,m=p?6:36,X=y=>y<-8?42*sqrt(max(0,1-((y+8)/40)**2)):42*cos(((y+8)/64)**1.35*1.36),E=(t,y)=>[sin((t/n-.5)*PI)*X(y),y+cos((t/n-.5)*PI)*X(y)*.09],L=(i,u,w)=>{let d='';for(let q=0;q<=m;q++)d+='L'+E(i,u+(w-u)*q/m);return d},F=(i,u,w,f)=>D(f,'M'+E(i,u)+L(i,u,w)+L(i+1,w,u)+'Z',f,.5);
 for(let i=0;i<n;i++)if(p)for(let j=0;j<9;j++)F(i,j*11.8-48,j*11.8-36.2,c[[0,i+j,j+abs(i%4-2),i,j<3||j>5?0:1+(i+j)%2,abs(i%4-2)+abs(j%4-2)<2?1:0][p]%c.length]);else F(i,-48,58,c[i%2]);
 let b='',e='';if(!p){for(let t=0;t<=n;t+=.25){b+=(b?'L':'M')+E(t,-15);e='L'+E(t,3)+e}D(c[2],b+e+'Z');for(let i=1;i<n;i++){const [x,y]=E(i,-6);at(x,y,0,cos((i/n-.5)*PI),1,()=>D(c[3],star(0,0,4.4)))}}
 CO('source-atop');for(let i=1;i<n;i++)D(0,'M'+E(i,-48)+L(i,-48,58),'#4133',.7);box(-50,-50,100,110,rg(-16,-26,4,74,['#fff8','#fff2','#0240','#0245','#024a']));box(-50,30,100,30,lg(0,34,0,56,'#4120','#412a'));CO('source-over');
 for(const x of[-8,-2.6,2.6,8])D(0,`M${x} 56L${x*.72} 75`,'#543',.5);O(0,56.4,9,1.6,'#5327');G.save();G.clip(D('#b9713c','M-7 75H7L5.8 87Q0 88.6-5.8 87Z'));for(let y=76;y<88;y+=1.7)for(let x=-8;x<8;x+=2.4)box(x+(y*3|0)%2*1.2,y,1.5,.8,'#fda6');box(1,74,9,16,'#3126');G.restore();D(0,'M-7.4 75H7.4','#7a4422',1.8);
 for(const [x,h,s] of[[-3,'#432','#e54'],[2.6,'#321','#fc3']]){D(s,`M${x-2} 75Q${x-2} 71 ${x} 71T${x+2} 75Z`);O(x,69.6,1.7,1.8,'#fcb');O(x,69,1.8,1.4,h)}D(0,'M-4.6 72.4-7 69','#fcb',.8);
 if(z<.7){CO('source-atop');box(-46,-50,92,146,`rgba(158,206,248,${.62-z*.85})`)}})};
// 버너: 가끔 불을 뿜고, 밤엔 속이 환하다
const fire=()=>im('Z',12,24,()=>D(lg(0,0,0,24,'#ff5a1a00','#ff8a2a','#ffd24a','#fff6c8','#8fd0ff'),'M6 0C7 8 11 12 9 19 8 24 4 24 3 19 1 12 5 8 6 0Z'),1,3),lamp=()=>im('G',92,146,()=>{TL(46,50);G.clip(new Path2D('M0-48C44-46 54-6 34 24L9 57H-9L-34 24C-54-6-44-46 0-48Z'));O(0,26,46,52,rg(0,32,2,52,['#ffdf9a','#ffb54ac0','#ff7a2050','#ff6a1000']))},1,1),lit=(v,z=HD[v][1])=>im('L'+v,92*z,146*z,()=>{const d=m=>G.drawImage(m,0,0,92*z,146*z);d(hab(v));CO('overlay');d(lamp());CO('lighter');G.globalAlpha=.4;d(lamp())}),fly=(v,X,Y)=>{const m=hab(v),z=HD[v][1],f=max(0,sin(T*.8+v*2.4)-.7)*3.3;if(!m)return;put(m,X,Y);if(f)put(fire(),X,Y+47*z*s,.5,1,0,z*(.5+f*.5));if(nt){c.globalAlpha=nt*(.8+.2*sin(T*1.7+v));put(lit(v),X,Y);c.globalAlpha=1}};
// 떠오르는 열기구 [그림, 닿는 층, PC x y, 폰 x y](x -1~1, y 0~1)
const FB=[[10,13,.52,.2,-.2,.16],[8,16,-.5,.3,.5,.13],[6,12,-.93,.52,-.55,.2],[5,19,.44,.55,.12,.22],[3,15,.9,.62,-.28,.29],[9,21,-.72,.45,.84,.56],[4,17,.56,.33,.3,.31],[7,23,.86,.2,.62,.21],[2,14,-.86,.3,-.72,.55]];
const fest=(lo,hi,alt)=>{const w=W>H;FB.forEach(([v,a,x,y,p,q],i)=>{const z=HD[v][1];if(z<lo||z>=hi)return;const X=W/2+(w?x:p)*W/2+sin(T*.07+i*2)*9*s,Y=(w?y:q)*H+(max(0,a-alt)*26+(alt-22)*(1+z*5)+max(0,alt-37)**2*(.3+z)+sin(T*.4+i)*3)*s;if(Y<H+60*z*s)fly(v,X,Y)})};
// 고래 풍선(은박). 꼬리는 따로 흔든다
const whale=()=>im('W',78,52,()=>{TL(38,29);const S='M-34 2C-35-13-19-22-1-21 17-20 25-12 33-10L34-3C28 3 22 9 12 13-4 19-32 18-34 2Z';D('#2a72c8','M-11.8 15H-10.2L-8.8 21Q-11 19.8-13.2 21Z','#1d5cae',.4);D('#a8dafa',S,'#a8dafa',1.3);D(lg(0,-22,0,18,'#bfe6ff','#5fb4f2','#2f7fd6','#1d5cae'),S);CP(S);D(lg(0,2,0,18,'#fff','#d3e6f7'),'M-36 1C-22 8-6 5 6 5 14 6 18 10 8 20H-36Z');for(let i=0;i<6;i++)D(0,`M${-30+i*5} ${6+i*.3}Q${-24+i*5} 13 ${-14+i*4} 17`,'#8fb4d8',.5);
 at(-9,-14,.06,17,4.4,()=>O(0,0,1,1,rg(0,0,0,1,['#fffd','#fff8','#fff0'])));G.setLineDash([.5,2.9]);D(0,S,'#fff6',4.6);G.lineDashOffset=1.1;D(0,S,'#0d3f8544',6);G.setLineDash([]);D(0,S,'#0d3f8530',3);G.restore();D(lg(0,6,4,16,'#7cc4f8','#2a72c8'),'M-6 6C-4 13 0 18 6 19 7 13 4 8 1 6Z','#1d5cae66',.4);O(-23.5,-2.6,2,2.3,'#123');O(-24.2,-3.4,.7,.8,'#fff');D(0,'M-31 3.6Q-26 7-21 4.4','#1d4a88',.7);O(-19,2.4,2.4,1.4,'#f9a9');
 D(0,'M-10-21C-11-27-16-28-17-25M-10-21C-9-27-4-28-3-25','#e4f5ff',1.5);O(-17,-24.4,1.1,1.3,'#e4f5ff');O(-3,-24.4,1.1,1.3,'#e4f5ff')});
const fluke=()=>im('F',22,28,()=>{TL(4,14);D(lg(0,-12,0,12,'#8fd0ff','#3f90e2','#1d5cae'),'M-3-3.4C4-4 6-12 15-12.6 16-6 12-1 8 0 12 2 16 7 14 12 6 11 4 4-3 3Z','#ffffff88',.6);D(0,'M0 0H7M8-1Q11-4 13-9M8 1Q11 4 12 9','#1d5cae66',.5)});
// 종이비행기, 비눗방울
const plane=()=>im('P',26,18,()=>{TL(13,9);D('#7f9cc4','M11 0-3 1-6 3.4Z');D(lg(0,0,-4,7,'#c3d5ec','#96b2d6'),'M11 0-3 1-7 7Z');D(lg(-10,-7,6,2,'#fff','#fff','#dfeaf8'),'M11 0-12-6.4-3 1Z');D(0,'M11 0-3 1','#8fabd0',.4)});
const bub=w=>im('B',16,16,()=>{const r=7.6;TL(8,8);const c=G.createConicGradient(.6,0,0);['#9efc','#c9fc','#fadc','#fe9c','#9fbc','#9efc'].forEach((h,i)=>c.addColorStop(i/5,h));O(0,0,r,r,c);CO('destination-in');O(0,0,r,r,rg(0,0,r*.45,r,['#0001','#0002','#0004','#000b']));CO('source-over');D(0,'M-5-1.5Q-4.2-4.7-1.2-5.3','#fffe',1.1);O(3.2,3.8,1,.6,'#fffb',-.7)},w/16);
const TC=P('f65fffb12 3bcfff16a fc4fffd80 a8effe73b'),stamp=(m,x,y,w,h,k,ax,ay)=>G.drawImage(m,x-w*k*ax,y-h*k*ay,w*k,h*k);
// 줄무늬 천막
const tent=v=>mst('t'+v,128,120,()=>{TL(62,114);const [a,b,c]=TC[v],n=11,f=i=>sin((i/n-.5)*PI);O(4,1,58,4,'#1254');
 for(let i=0;i<n;i++)D(i%2?b:a,`M${f(i)*46}-36V0H${f(i+1)*46}V-36Z`);box(-46,-37,92,37,lg(-46,0,46,0,'#fff5','#fff0','#1240','#1246'));box(-46,-37,92,12,lg(0,-37,0,-25,'#1247','#1240'));
 D(lg(0,-28,0,0,'#523','#845'),'M-15 0C-14-16-8-26 0-28 8-26 14-16 15 0Z');D(b,'M-15 0C-14-16-8-26 0-28-3-18-9-10-9 0ZM15 0C14-16 8-26 0-28 3-18 9-10 9 0Z',c,.6);
 const e=i=>{const s=f(i);return[s*56,-38+(1-s*s)*6]};for(let i=0;i<n;i++){const [p,u]=e(i),[q,t]=e(i+1),m=(p+q)/2;D(i%2?b:a,`M0-92Q${p*.24}-54 ${p} ${u}L${q} ${t}Q${q*.24}-54 0-92Z`,i%2?b:a,.4);D(i%2?a:b,`M${p} ${u-.6}Q${p} ${u+9} ${m} ${(u+t)/2+9}T${q} ${t-.6}Z`,c+'9',.5)}
 D(lg(-50,-60,52,-40,'#fff7','#fff1','#1240','#124a'),'M0-92Q-13-54-56-38-28-32 0-32T56-38Q13-54 0-92Z');D(0,'M-56-38.4Q-28-32 0-32T56-38.4',c,1);D(0,'M0-92V-108','#fff',1.6);D(a,'M.6-108Q8-111 13-106T22-104L13-101Q7-103 .6-99Z',c,.4);O(0,-92,2.4,2.4,'#fd5')});
// 둥근 나무
const TR=P('3855a57c5ae7 3764a67c7ae9 4846a49c4ce7'),tree=v=>mst('T'+v,60,72,()=>{const R=rs(v*5+2),c=TR[v];TL(30,70);D(lg(-3,0,3,0,'#a8704a','#6b4230'),'M-2.6 0Q-1.4-14-2-26L-9-38H-7L0-30 6-40H8L2-26Q1.4-14 2.8 0Z');const L=[];for(let i=0;i<9;i++){const a=i*2.4;L.push([cos(a)*(i?15:0),-44+sin(a)*(i?12:0),10+R()*3])}
 for(let k=0;k<4;k++)for(const [x,y,r] of L)for(let i=0;i<12;i++){const a=R()*7,q=sqrt(R())*r*(.96-k*.17);O(x-k*2.4+cos(a)*q,y-k*3+sin(a)*q*.9,2.7-k*.35,2-k*.3,c[k],R()*3)}});
// 철쭉, 잔디, 튤립 화분
const bush=v=>mst('u'+v,24,20,()=>{const R=rs(v+8);TL(12,17);O(1,1,9,2,'#1243');for(let k=0;k<3;k++)for(let j=0;j<18;j++){const t=R()*PI,q=sqrt(R())*(8.4-k);O(-k+cos(t)*q,-k*1.6-sin(t)*q*1.05,2-k*.3,1.6-k*.2,['#2f7a4a','#4a9c50','#7cc45e'][k],R()*3)}for(let j=0;j<17;j++){const t=R()*PI,q=sqrt(R())*8.2,X=-.6+cos(t)*q,Y=-1.4-sin(t)*q*1.05;for(let p=0;p<5;p++)O(X+cos(p*1.257)*.85,Y+sin(p*1.257)*.85,.76,.76,['#e8478c','#ff8fc0','#fff','#d9366f'][v]);O(X,Y,.42,.42,'#ffe27a')}});
const turf=()=>mst('g',120,100,()=>{const R=rs(6);for(let i=0;i<330;i++){const x=2+R()*116,y=3+R()*95;D(0,`M${x} ${y}l${R()*2-1} ${-1.5-R()*2*(1+y/60)}`,R()<.5?'#d8f7a366':'#3f8a4a44',.6)}for(let i=0;i<22;i++){const x=4+R()*112,y=5+R()*90,k=.7+y/90;for(let p=0;p<5;p++)O(x+cos(p*1.257)*k,y+sin(p*1.257)*k*.7,.75*k,.6*k,i%3?'#fff':'#ffd9ec');O(x,y,.6*k,.45*k,'#ffc93d')}});
const pot=()=>mst('o',34,46,()=>{TL(16,42);O(2,1,14,3,'#1236');D(lg(-12,0,12,0,'#ffb79a','#e0785a','#a84a3c'),'M-11-12H11L8.6 1Q0 3-8.6 1Z');box(-12,-14,24,3.4,lg(-12,0,12,0,'#ffcdb4','#c9604a'));for(let i=0;i<13;i++){const X=-10+i*1.7,h=9+(i*37%7),c=BC[[0,1,4,7][i%4]];D(0,`M${X*.8} -13L${X} ${-13-h}`,'#4f9a4a',.8);at(X,-13-h,(i%3-1)*.12,1,1,()=>D(lg(-2,0,2,0,c[0],c[1],c[2]),'M-2.3-2.4C-2.6.8-1.2 1.6 0 1.6S2.6.8 2.3-2.4L1.2-1.2 0-3.2-1.2-1.2Z'))}for(let i=0;i<7;i++)at(-9+i*3,-13,(i-3)*.22,1,1,()=>D('#5fb052','M-1.2 0Q-1.4-6 0-9 1.4-6 1.2 0Z'))});
// 땅 세 겹
const rail=x=>94+25*sin(x*.019+1.1)+13*sin(x*.043+2.2)+5*sin(x*.09),f1=x=>50+wav(x,13,.0152,2,2.4),f2=x=>34+wav(x,4,.014,1,2),f3=x=>19+wav(x,2.4,.02,.8,1);
const yp=(p,u)=>H+A.camY*A.S*p-(34+u)*s,st=(id,p,up,fill,f,n,z,d=14)=>lay(id,yp(p,up),up,up+d,fill,f,LY[n]?z:H);
const grove=()=>mst('v',44,24,()=>{const R=rs(5);for(let i=0;i<9;i++){const x=6+i*4+R()*3,y=17-R()*6,k=.8+R()*.5;for(let j=0;j<3;j++)O(x-j*.9,y-j*1.5,(5-j*1.2)*k,(4.2-j)*k,['#5fae84','#7cc48c','#9ad99a'][j])}});
const far=()=>st('f',.3,150,'#6fb98a',(g,w)=>{hill(g,w,x=>70+wav(x,18,.0105,3,.6),lg(0,-100,0,0,'#a9d8ee','#8fc9d2'));
 let a='',b='',t='';for(let x=-ceil(w/12+1)*12;x<=w+8;x+=4){const y=-rail(x),q=a?'L':'M';a+=q+x+' '+y;b+=q+x+' '+(y+3.4);t+=`M${x} ${y}V${y+3.4}`;if(x%16===0){t+=`V0`;for(let v=y+6;v<-24;v+=16)t+=`M${x} ${v}l16 16m0-16l-16 16`}}
 D(0,t,'#f4fbff',.7);D(0,b,'#e8f4fc',.9);D(0,a,'#f38ba0',1.7);D(0,a,'#fbc4cc',.6);hill(g,w,f1,lg(0,-72,0,14,'#9bd6a0','#6fb98a'));each(w,31,(x,n,i)=>stamp(grove(),x+n%3*5,4-f1(x)+n*7%4*7,44,24,.8+n%3*.2,.5,.8))},'m',yp(.36,26));
const mid=()=>st('m',.36,118,'#58a45c',(g,w)=>{const T=(x,k,v)=>stamp(tree(v),x,7-f2(x),60,72,k,.5,.97);each(w,34,(x,n,i)=>T(x+(n%5)*4,.66+(n%4)*.07,n%3));hill(g,w,f2,lg(0,-44,0,14,'#a4dc78','#6cb862','#58a45c'));
 for(const [x,k,v] of[[-196,.92,0],[236,.96,1],[-306,.78,2],[340,.8,3],[-432,.9,1],[456,.84,0]])stamp(tent(v),x,9-f2(x),128,120,k,62/128,.95);for(const [x,k,v] of[[-256,.86,0],[-144,.7,1],[-118,.84,2],[104,.8,0],[186,.76,2],[292,.9,1],[-368,.9,2],[396,.84,0],[-478,.8,1],[510,.9,2]])T(x,k,v);
 g.globalCompositeOperation='source-atop';box(-w-4,-118,w*2+8,140,lg(0,-118,0,-20,'#bfe4ff66','#bfe4ff1c'))},'n',yp(.43,14));
const near=()=>st('n',.43,44,'#94d272',(g,w)=>{hill(g,w,f3,lg(0,-22,0,0,'#b5e682','#7cc862','#94d272'));g.globalCompositeOperation='source-atop';each(w,120,x=>G.drawImage(turf(),x,-24,120,54));g.globalCompositeOperation='source-over';
 each(w,13,(x0,n,i)=>{const x=x0+(n%4)*1.5,a=((i%14)+14)%14;if(a<10&&abs(x-146)>30)stamp(bush((((i/14)|0)+4+(n%7===0))%4),x,3-f3(x),24,20,.9+(n%3)*.08,.5,.85)});
 each(w,5.2,(x,n,i)=>{const a=((i%27)+27)%27,y=7-f3(x);if(a>19||abs(x-146)<32)return;D(lg(x-2,0,x+2,0,'#fff','#d5e2ee'),`M${x-1.7} ${y}V${y-9.6}L${x} ${y-11.8} ${x+1.7} ${y-9.6}V${y}Z`,'#8fa9c655',.3);if(a<19)for(const k of[-3,-7])box(x+1.7,y+k,1.9,1.2,'#e6eef6')})},'p',yp(1,-35),30);
// 광장
const GD=['#94d272','#57a556'],plaza=(g,w)=>{box(-w,0,w*2,100,lg(0,0,0,100,...GD));each(w,120,x=>G.drawImage(turf(),x,0,120,100));
 const cy=40,E=(k,f)=>O(0,cy,k,k*.36,f);O(0,43,178,64,'#2f6a3a55');E(176,'#cbb7a6');E(173,'#fff6e8');E(168,'#d9b99a');E(167,lg(0,-10,0,96,'#ffe7c6','#f6d2a6','#e2b083'));
 G.save();G.beginPath();G.ellipse(0,cy,167,60,0,0,7);G.clip();for(const [a,b,c] of[[150,128,'#f7b9a4'],[104,100,'#fff3df'],[58,54,'#fff3df']]){G.fillStyle=c+'99';G.beginPath();G.ellipse(0,cy,a,a*.36,0,0,7);G.ellipse(0,cy,b,b*.36,0,0,7,1);G.fill('evenodd')}
 for(let i=0;i<12;i++){const p=(r,q)=>cos(i*PI/6+q)*r+' '+(cy+sin(i*PI/6+q)*r*.36);D(['#f58f8688','#ffd97799','#8fd3e888'][i%3],`M0 ${cy}L${p(98,0)}Q${p(74,.36)} ${p(52,.52)}Z`)}
 let l='';for(let i=0;i<48;i++){const a=i*PI/24,r=i%2?104:58;l+=`M${cos(a)*r} ${cy+sin(a)*r*.36}L${cos(a)*170} ${cy+sin(a)*61}`}D(0,l,'#a9744a40',.6);for(const k of[116,139,158]){G.strokeStyle='#a9744a38';G.beginPath();G.ellipse(0,cy,k,k*.36,0,0,7);G.stroke()}G.restore();
 D(lg(0,0,0,13,'#5a2a3a66','#5a2a3a00'),'M-105 0H105L140 13H-80Z');for(const x of[-172,174,-262,268,-352,356])stamp(pot(),x,34,34,46,1,.47,.91)};
// 관람차: 바퀴는 0.5px 넘게 돌 때만 다시 그린다
const WR=78,HUB=104,GC=P('f77d34 fc6e80 fe7db2 9d85a4 6cf28b 79f45c c9f85c f9cd59');
const rim=()=>im('R',WR*2+8,WR*2+8,()=>{TL(WR+4,WR+4);const n=16,X=(a,r)=>cos(a)*r+' '+sin(a)*r,r=WR-9;let z='',k='',s='',t='';
 for(let i=0;i<n;i++){const a=i*PI/8,b=a+PI/8;D(GC[i%8][0]+'c',`M${X(a,WR)}A${WR} ${WR} 0 0 1 ${X(b,WR)}L${X(b,r)}A${r} ${r} 0 0 0 ${X(a,r)}Z`);for(const q of[-1,1])k+=`M${X(a+q*.32,6)}L${X(a+q*.018,r)}`;const p=`M0 0L${X(a-.13,15)} ${X(a,25)} ${X(a+.13,15)}Z`;i%2?s+=p:t+=p}
 for(let i=0;i<n*4;i++){const a=i*PI/32;z+=`M${X(a,WR)}L${X(a+PI/64,r-.6)} ${X(a+PI/32,WR)}`}D(0,k,'#5f86b0',1.1);D(0,k,'#fff',.7);D(0,z,'#fff',.7);for(const [r,w] of[[WR,3],[WR-9.6,2],[WR*.46,1.3]]){C(0,0,r,w+.8,'#6b90ba');C(0,0,r,w,'#f4faff')}
 D('#ffd24d',s,'#fff',.5);D('#ff6f61',t,'#fff',.5);for(let i=0;i<48;i++){const a=i*PI/24;O(cos(a)*WR,sin(a)*WR,.95,.95,i%2?'#fff3b0':'#ff8f7f')}});
const spin=(m,X,Y,a,ay=.5)=>{if(!m)return;const o=m.o=m.o||document.createElement('canvas'),w=m.width,h=m.height,k=round(a*h*.7);if(o.a!==k){o.a=k;o.width=w;o.height=h;const g=o.getContext('2d');g.translate(w/2,h*ay);g.rotate(a);g.drawImage(m,-w/2,-h*ay)}o.k=m.k;put(o,X,Y,.5,ay)};
const legs=b=>im('L'+b,96,HUB+14,()=>{TL(48,8);const l=b?26:38,c=b?['#c8d8ea','#8fa9c6','#6d8bad']:['#fff','#e3edf8','#9db6d2'];for(const q of[-1,1]){let z='';for(let i=0;i<9;i++){const t=.16+i*.093,u=t+.093;z+=`M${q*(l-4)*t} ${HUB*t}L${q*(l+4)*u} ${HUB*u}L${q*(l-4)*u} ${HUB*u}`}D(0,z,c[1],.8);for(const o of[-4,4])D(0,`M0 0L${q*(l+o)} ${HUB}`,lg(q*l*.5-3,0,q*l*.5+3,0,...c),2.6);D(c[1],`M${q*l-8} ${HUB}h16v5h-16Z`)}if(!b){D(0,`M${-l*.72} ${HUB*.72}H${l*.72}`,c[1],1.6);O(0,0,8.4,8.4,rg(-2,-3,1,10,['#fff','#ffd95e','#f0921e']));D('#fff',star(0,0,6))}});
const cab=v=>im('g'+v,15,19,()=>{const [a,b]=GC[v];TL(7.5,1.5);D(0,'M0 0V3.4','#7c93ad',1.2);D(lg(-6,0,6,0,a,b),'M-6 9V13.6Q-6 16.6-3 16.6H3Q6 16.6 6 13.6V9Z');D(lg(-5,3,5,9,'#eaf8ff','#a9dcf6','#6cb2dc'),'M-5.4 8.6V5.6H5.4V8.6Z');D(0,'M0 5.4V9M-5.4 5V9.2M5.4 5V9.2','#fff',.7);D('#f6c9a2','M-3.6 9.2V7.4H-1.8V9.2ZM1.6 9.2V7.2H3.4V9.2Z');D(lg(-6,2,6,5,'#fff',a,b),'M-6.6 5.4Q-6 2.4 0 2.2 6 2.4 6.6 5.4Z',b,.4);box(-6,9,12,1,'#fff9')});
// 회전 그네
const pole=()=>im('S',70,126,()=>{TL(35,120);O(0,0,24,4,'#1238');D(lg(-22,0,22,0,'#ffb3c0','#f0627c','#b83a58'),'M-22 0L-19-9H19L22 0Z');D('#fff','M-19.6-8.4-18.4-12.4H18.4L19.6-8.4Z');D(lg(-6,0,6,0,'#fff','#ffe9c9','#d9a878'),'M-6.4-12-3.6-100H3.6L6.4-12Z');for(let i=0;i<8;i++)D(i%2?'#f0627c':'#4fb8d8',`M${-6.1+i*.33} ${-18-i*10.4}L${6-i*.33} ${-24-i*10.4}V${-28.4-i*10.4}L${-6+i*.33} ${-22.4-i*10.4}Z`);box(-6,-100,3,88,'#fff5')});
const seat=(v,f)=>im('k'+v+f,11,13,()=>{TL(5.5,2);G.scale(f,1);const [a,b]=GC[v];D(0,'M-1.6 6.4 3 6.6 4.4 9.6M-1.6 6.4 2 7 3 10.2','#f3c39c',1.3);D(a,'M-3 7Q-3.2 2.8-.6 2.4 2 2.6 1.8 7Z',b,.3);D(0,'M-2.6 7.6H2.4','#a4552e',1);O(-.4,.6,1.9,2,'#f9cba6');D(['#3a2418','#5a3420','#201814'][v%3],'M-2.4 1Q-2.6-1.9-.2-1.9 1.9-1.8 1.5-.2-.6-.4-.9 2-2.2 2.2-2.4 1Z')});
const swing=(X,Y)=>{const n=14,L=[[],[]],k=.66+.05*sin(T*.5),R=30+42*sin(k);for(let i=0;i<n;i++){const a=T*.95+i*2*PI/n,x=cos(a),y=sin(a);L[y<0?0:1].push([x*29,y*7,x*R,y*R*.27+42*cos(k),i])}
 L.forEach((Q,f)=>{c.beginPath();for(const q of Q)for(const o of[-1.4,1.4]){c.moveTo(X+q[0]*s,Y+q[1]*s);c.lineTo(X+(q[2]+o)*s,Y+(q[3]+3)*s)}c.strokeStyle=f?'#fffc':'#fff8';c.lineWidth=1/A.dpr;c.stroke();for(const q of Q)put(seat(q[4]%8,f?-1:1),X+q[2]*s,Y+q[3]*s,.5,.1);if(!f)put(pole(),X,Y+102*s,.5,120/126)});
 c.save();c.translate(X,Y);c.scale(s,s);const h=PI/8,o=T*.95/h;for(let i=0;i<9;i++){const a=max(0,(i-o%1)*h),b=min(PI,(i+1-o%1)*h);if(a>=b)continue;const u=(i+(o|0))%2,m=(a+b)/2,l=cos(m),p=t=>[-cos(t)*35,sin(t)*8.4];c.fillStyle=(u?['#ffe6ea','#fff','#ffd9de']:['#e2556f','#f36f86','#ff8c9c'])[l<-.2?0:l<.5?1:2];c.beginPath();c.moveTo(0,-20);c.lineTo(...p(a));c.lineTo(...p(b));c.fill();c.fillStyle=u?'#f36f86':'#fff';c.beginPath();c.moveTo(...p(a));c.quadraticCurveTo(p(m)[0],p(m)[1]+9,...p(b));c.fill()}
 c.fillStyle='#ffd24d';c.beginPath();c.arc(0,-21,2.6,0,7);c.fill();c.restore()};
const park=()=>{const Y=yp(.36,0);if(Y-200*s>H)return;const X=W/2-74*s,y=Y-(f2(-74)+HUB-4)*s,a=T*.11;
 put(legs(1),X+3*s,y,.5,8/(HUB+14));spin(rim(),X,y,a);for(let i=0;i<16;i++)put(cab(i%8),X+cos(a+i*PI/8)*WR*s,y+sin(a+i*PI/8)*WR*s,.5,.08);put(legs(0),X,y,.5,8/(HUB+14));swing(W/2+146*s,Y-(f2(146)+94)*s)};
// 아이들(o 1 치마, 2 오른팔, 4 왼팔 들기), 풍선 수레
const kid=(v,o)=>im('K'+v,28,36,()=>{TL(14,34);const [a,b]=GC[v],h=['#3a2418','#241812','#5a3622'][v%3],S='#f0bd94',f=o&1,B='M-4.8-14.4C-5.2-18-5.6-21-2.6-21.6H2.6C5.6-21 5.2-18 4.8-14.4Z';O(1.5,.2,8,1.8,'#1236');D(0,'M-2.3-9V-2M2.3-9V-2',S,3);D(0,'M-2.3-3.2V-2M2.3-3.2V-2','#fff',3.1);D(f?'#e8453c':'#3f6fd0','M-4.6-.1Q-4.6-2.8-2.3-2.8T-.3-.1ZM.3-.1Q.3-2.8 2.3-2.8T4.6-.1Z');
 D(f?lg(-6,0,6,0,'#fff',...GC[(v+3)%8]):lg(-5,0,5,0,'#6f9fe0','#35569c'),f?'M-4.4-15H4.4L7-7.4Q0-5.6-7-7.4Z':'M-4.7-15H4.7L5.1-7H.7L0-9.6-.7-7H-5.1Z');D(0,o&2?'M4-19.6 9-26.4':'M4.2-19.6Q7-16.6 6-12.6',S,2.3);D(0,o&4?'M-4-19.6-8.4-26':'M-4.2-19.6Q-7-16.6-6-12.6',S,2.3);D(lg(-5,-20,5,-14,a,a,b),B);
 O(-5,-25.8,1.2,1.6,S);O(5,-25.8,1.2,1.6,'#e0a47a');if(f)for(const q of[-1,1]){O(q*7.2,-23,2.1,3.4,h,q*.35);O(q*5.6,-27.4,1.2,1.2,a)}D(lg(-5,-32,5,-22,h,h,'#120a08'),'M-5.4-25.6C-5.8-31.6-2.8-32.4 0-32.4S5.8-31.6 5.4-25.6C5.2-22.2 3-21 0-21S-5.2-22.2-5.4-25.6Z');D(0,'M-3.6-29.4Q-1.6-31 1-30.8','#fff5',.8);if(f)D(0,'M0-32V-22','#f6cda877',.5);
 else{D(lg(-5,-32,5,-27,GC[v-1][0],...GC[v-1]),'M-5.7-26.8C-6-33.4 6-33.4 5.7-26.8Q0-25.2-5.7-26.8Z');D(h,'M-2-26Q0-28.8 2-26Z');O(0,-32.2,.8,.6,'#fff')}});
const cart=()=>im('c',70,68,()=>{TL(32,64);O(3,0,30,3.4,'#1237');for(const q of[-19,19])box(q-1,-56,2,28,lg(q-1,0,q+1,0,'#fff','#b9c9da'));
 D(lg(-6,0,8,0,'#7fc4f0','#3f86c4'),'M-7-28C-7-37-5-39 0-39S7-37 7-28Z');D('#fff','M-3.4-28V-36.6H3.4V-28Z');O(0,-43,4.2,4.5,'#f6cda8');for(const q of[-1,1]){O(q*1.6,-42.8,.5,.7,'#321');O(q*2.8,-41.4,.8,.5,'#f99a')}D(0,'M-1.6-40.9Q0-39.6 1.6-40.9','#a4452e',.6);O(0,-45.6,7.2,1.6,'#d9a85a');D(lg(-4,0,4,0,'#ffe9b0','#e0b266'),'M-4-45.8C-4-50.4 4-50.4 4-45.8Q0-44.8-4-45.8Z');D(0,'M-4-46.4Q0-45.4 4-46.4','#d8453f',1);
 D(lg(-23,0,23,0,'#a8ecdc','#5fcdb6','#349c8a'),'M-23-28H23L21-9H-21Z');D('#fff8dc','M-18-24.6H18L17-12H-17Z','#e8a13a',.8);G.font='900 10.5px sans-serif';G.textAlign='center';G.textBaseline='middle';G.fillStyle='#d63f3a';G.fillText('풍선',0,-18);box(-24.6,-30.4,49.2,2.8,lg(0,-30.4,0,-27.6,'#fff','#d9c0a0'));D(0,'M23-27H30Q32-27 32-24','#c98b4e',1.6);
 for(const q of[-14,14]){O(q,-7,7,7,'#7a3a2a');O(q,-7,5.8,5.8,'#cfeee6');for(let i=0;i<8;i++)D(0,`M${q} -7L${q+cos(i*PI/4+.2)*5.8} ${-7+sin(i*PI/4+.2)*5.8}`,'#e8a13a',.9);C(q,-7,6.2,1.3,'#e8453c');O(q,-7,1.5,1.5,'#ffd24d')}
 for(let i=0;i<8;i++){const p=-26+i*6.5,q=-22+i*5.5;D(i%2?'#fff':'#f2544e',`M${q} -63H${q+5.5}L${p+6.5} -53Q${p+3.25} -48.6 ${p} -53Z`)}D(lg(0,-63,0,-50,'#fff5','#fff0','#1233'),'M-22-63H22L26-53H-26Z')});
// 풍선 다발, 편지, 바람개비
const bunch=()=>im('N',84,96,()=>{TL(42,90);const L=[[-15,-52,5],[14,-55,2],[0,-62,1],[-25,-40,3],[25,-42,0],[-8,-46,9],[10,-41,4],[-17,-30,6],[18,-28,1],[0,-32,0],[-6,-22,2],[8,-18,10]];for(const [x,y,v] of L)D(0,`M${x} ${y+(v>9?7:12)}Q${x*.5} ${y*.2} 0 0`,'#fffb',.45);for(const [x,y,v] of L){bal(v,32);stamp(M['b'+v],x,y,42,54,.56,.5,.36)}D('#ffd24d','M-1.4 1Q-4-3-1-2 0-3 1-2 4-3 1.4 1Z')});
const letter=()=>im('l',15,13,()=>{TL(7.5,7);G.rotate(-.12);D(lg(-6,-4,6,4,'#fff','#fff6e6','#e6d3b8'),'M-6-4H6V4.4H-6Z','#c9b08c',.4);D(0,'M-6-4 0 .8 6-4M-6 4.4-1.4-.4M6 4.4 1.4-.4','#c9b08c',.45);D('#e8453c','M0 2.4C-3-.2-1.4-1.8 0-.6 1.4-1.8 3-.2 0 2.4Z')});
const mill=()=>im('w',10,10,()=>{TL(5,5);G.scale(.75,.75);for(let i=0;i<4;i++)at(0,0,i*PI/2,1,1,()=>{const c=BC[[0,1,2,4][i]];D(lg(0,-6,3,0,c[0],c[1]),'M0 0V-6L4.4-3.6Z');D(c[2],'M0 0 4.4-3.6 3 0Z')});O(0,0,1,1,'#fff')});
// 풍선 별자리
const sign=()=>im('z',70,106,()=>{TL(35,30);const L=[[0,-24],[17,-18],[23,-1],[15,15],[0,25],[-15,14],[-23,-3],[-16,-19],[0,-24],0,[0,25],[5,38],[-4,52],[2,68]];let d='',q='M';for(const p of L)p?(d+=q+p,q='L'):q='M';D(0,d,'#bcd4ff66',.7);L.forEach((p,i)=>{if(!p||i===8)return;const r=[3.4,2,2.8,2,3][i%5];O(p[0],p[1],r*1.5,r*1.5,rg(p[0],p[1],0,r*1.5,['#dbe8ffaa','#dbe8ff00']));at(p[0],p[1],0,r,r,()=>D('#fff','M0-1Q.1-.1 1 0 .1.1 0 1-.1.1-1 0-.1-.1 0-1Z'))})});
// 구름 [층, 자리, 모양, 시차, 빠르기, 크기]
const CL=[[2,-150,0,.2,2,1],[5,110,1,.26,2.4,1],[8,-250,2,.3,1.6,1],[10.5,250,0,.36,2.2,1]];for(let i=0;i<22;i++){const k=.12*1.105**i;CL.push([18.4+sin(i*4)*.9,(i*.618%1-.3)*760,i<9?i*3%5:5+i%5,k,1+k*3,i<9?.24+i*.03:round(k*8)/4])}CL.sort((a,b)=>a[3]-b[3]);
const clouds=(lo,hi)=>{const R=W/2/s+150,cy=max(A.camY,-85);for(const L of CL){const [a,x,v,k,sp,z,o]=L;if(k<lo||k>=hi)continue;const [w,h]=CS(v),Y=H/2+(cy-a*34)*k*s,X=W/2+(((x+T*sp+R)%(R*2)+R*2)%(R*2)-R)*s;if(Y<-h*s*z||Y>H+h*s*z)continue;const t=max(Y/s-h*z*.4-62,abs(X-W/2)/s-w*z*.45-48)<5?0:A.phase==='idle'&&Y>H*.2&&Y<H*.46?.45:1,q=L[6]=o+(t-o)*.1||t;if(q>.02){c.globalAlpha=q;put(cum(v,z),X,Y)}}c.globalAlpha=1};
return{hue:14,air:[[0,'#2f86de','#c4ecff'],[18,'#2a78d6','#a6dcff'],[40,'#1b469f','#74aef0'],[75,'#080f38','#28408f']],pln:['#ffe9c2','#ff9db0','#7a4aa8','#fff0d8'],scn:{gd:['#0000','#0000'],star:.9,sky(alt){bm=A.phase==='idle'?26:8;bt=go?0:99;({cx:c,S0:s,T,W,H}=A);hab(0);const w=W>H,Y=(a,k,b=H/2)=>b+((max(A.camY,-85)-a*34)*k+max(0,alt-28)**2*.5)*s;nt=max(0,min(1,(alt-30)/14));
  if(alt>48){c.globalAlpha=min(1,(alt-48)/9);put(sign(),W/2-min(W/2-46*s,250*s),H*.22+min(4,alt*2-128)*s,.5,.45);c.globalAlpha=1}
  clouds(0,.32);fest(0,.3,alt);rise(0,.5,alt);
  fly(1,W*.6+sin(T*.09)*14*s,Y(11,.2)+H*.36-148*s+sin(T*.4)*4*s);fest(.3,.5,alt);const x=(w?W/2-min(W/2-60*s,246*s):W*.63)+sin(T*.05)*(w?14:26)*s,y=(w?Y(12,.24):Y(-2.5,.24,H*(A.phase==='idle'?.12:.245)))+sin(T*.7)*4*s;cord(x-12*s,y+23*s,30,44,1);put(fluke(),x+34*s,y-4*s,.18,.5,sin(T*1.7)*.14);put(whale(),x,y);
  clouds(.32,.7);fest(.5,.9,alt);w||rise(.5,9,alt);fly(0,W/2+min(W/2-46*s,204*s)+sin(T*.11)*7*s,Y(5.4,.2)+sin(T*.45)*5*s);clouds(.7,9);if(bt<2&&pre<36){pre<9?cum(pre+1):pre<20?hab(pre-9):pre<32?bal(pre-20,32):[lamp,bunch,letter,plane][pre-32]();pre++}},
 land(){if(!go)bt=0;const a=max(0,A.camY/34);far();mid();park();W>H&&rise(.5,9,a);near()},
 front(){const gy=H+A.camY*A.S;
  // 빨간 풍선
  const x=W/2-min(W/2-30*s,166*s)+sin(T*.23)*13*s,y=H*.33+sin(T*.5)*9*s,e=sin(T*.9),X=x-e*3*s+sin(T*.8)*4*s,Y=y+72*s;c.beginPath();c.moveTo(x-e*.8*s,y+22*s);c.bezierCurveTo(x+e*7*s,y+38*s,X-e*8*s,y+54*s,X,Y);SK(s);put(letter(),X,Y+3*s,.5,.5,sin(T*1.1)*.16);put(bal(0,31),x,y,.5,.36,e*.06);
  // 종이비행기
  for(let i=0;i<2;i++){const f=i?-1:1,R=W/s+120,q=t=>{const u=((t*(27-i*7)+i*150)%R)-60,h=t*.9+i*2;return[(f>0?u-9*sin(h):R-60-u+9*sin(h))*s,H*(.56-i*.26)+(16*cos(h)+10*sin(t*.31+i))*s]},[a,b]=q(T),[d,g]=q(T+.05);c.fillStyle='#fff9';for(let k=1;k<9;k++){const [m,n]=q(T-k*.24-.1);if(abs(m-a)<120*s){const r=(1-k/10)*1.1*s;c.fillRect(m-r/2,n-r/2,r,r)}}c.save();c.translate(a,b);c.scale(f,1);put(plane(),0,0,.5,.5,Math.atan2(g-b,(d-a)*f));c.restore()}
  lay('p',gy,0,100,GD[1],plaza);
  if(gy<H+120*s){spin(bunch(),W/2-150*s,gy-46*s,sin(T*.8)*.035,.94);put(cart(),W/2-150*s,gy+17*s,32/70,64/68);for(let i=0;i<3;i++)put(mill(),W/2+(-168+i*7)*s,gy+(-19-i%2*4)*s,.5,.5,T*(2+i*.4)+i);for(const [x,y,v,o] of[[-120,24,5,1],[140,26,1,2],[160,31,4,5],[-232,26,6,3],[236,30,2,1]])put(kid(v,o),W/2+x*s,gy+y*s,.5,.94)}
  // 비눗방울
  for(let i=0;i<9;i++){const u=(T*.06+i/9)%1,w=[16,9,12,7,14,8,11,6,10][i],Y=gy-(4+u*300)*s;if(Y<H+20*s&&Y>-20*s){c.globalAlpha=min(1,u*14,(1-u)*9);put(bub(w),W/2+(153+sin(i*7+u*6)*(6+u*34)-u*14)*s,Y,.5,.5,0,min(1,.35+u*5))}}c.globalAlpha=1;go|=!bt}}}};
