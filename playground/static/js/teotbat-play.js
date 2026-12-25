/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 손놀이: 부엌 손놀림 여섯 + 작은 놀이 아홉. 네 가지 손맛(문지르기·때 맞추기·자리 누르기·움직이는 것 잡기)만 쓴다.
   지는 일이 없다: 빗나가면 말없이 느려지고 넓어진다(넷이면 무엇이든 맞다). 잘 맞추면 더 반짝일 뿐. 엄지 하나(누르기·문지르기)로 된다. 화면 좌표만 쓴다.
   누른 그 순간 소리·손가락 자리 물결·살짝 튐이 함께 난다(여기서 바로 SND 를 부른다. 다음 그림까지 기다리지 않음).
   TBPlay.open(id,cook,tip,L,{snow,calm}) → {upd(dt),draw(U),down(x,y),move(x,y),up(x,y),auto(),done} · U={g,L,tx,ART,clock,panel,calm} · TBPlay.prep(id,cook,L,env) 그림 미리 굽기 */
(function(){'use strict';
const COOK={namul:['rub','namul'],dallae:['rub','bibim'],geotjeori:['rub','geot',1],soup:['gauge','soup',2],pajeon:['gauge','pajeon',1],beomuri:['gauge','ssuk',2]};
const PLAY={sprout:'spots',eyes:'spots',plant:'spots',ditch:'spots',fog:'fog',ball:'ball',popcorn:'gauge',vinyl:'vinyl',table:'rub'};
const BACK={sprout:'mat',eyes:'mat',plant:'soil',ditch:'soil',fog:'fog',ball:'yard',popcorn:'yard',vinyl:'wind',table:'yard'};
const lerp=(a,b,q)=>a+(b-a)*q,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ART=()=>window.TBDraw||{},snd=(n,q)=>{const S=window.TBArt&&window.TBArt.SND;if(S)S.sfx(n,q)};

// ───────── 그림: 요리 2판(teotbat-fa-cook.js)과 작은 놀이의 바탕을 FarmArt3 에 붙인다
const me=document.currentScript&&document.currentScript.src,DIM={};let asked=0;
function hook(){const A=window.FarmArt3;if(!A||!A.SCREENS||A.SCREENS.play)return;scenes(A);
 if(!asked){asked=1;const s=document.createElement('script');s.src=me?me.replace('teotbat-play','teotbat-fa-cook'):'/js/teotbat-fa-cook.js';s.async=true;s.onload=s.onerror=()=>{const c=A.SCREENS.cook;A.SCREENS.cook=(k,o)=>{const r=c(k,o);DIM[k]=[r.W,r.H];return r}};document.head.appendChild(s)}}
const tm=setInterval(()=>{if(window.FarmArt3){hook();if(window.FarmArt3.SCREENS.play)clearInterval(tm)}},400);
function scenes(A){const {Px,P,Items,Goods,plant}=A,{ell,rect,rr,cap,rot,vn,hash,withSnow,wall}=A._;
 const planks=bg=>bg.each((x,y)=>{const r=Math.floor(y/54),e=y%54,j=(x+r*211)%330;return P.wood.c[e===0||j===0?0:e===1?4:vn(x/60,y/3,r)>.62?2:3]});
 A.SCREENS.play=(kind,o)=>A.stage(kind,o,Z=>{const {W,H,ph,bg}=Z,k=o.k,cx=W/2,sn=o.snow?1:0,cy=ph?Math.round(H*.44):Math.round(H*.46);
  if(k==='mat'){planks(bg);Z.sun=[.5,.3];const c=Items.cloth(ph?396:520,ph?330:290);bg.blit(c,cx-c.w/2|0,cy-c.h/2+6|0);
   Z.put(A.heap('naengi',3,5),ph?64:92,ph?cy-206:cy-60,40);Z.put(Goods.jar(ph?40:46,ph?50:56),ph?W-60:W-84,ph?cy-200:cy-54,54);Z.put(Goods.jar(30,36),ph?W-112:W-138,ph?cy-222:cy-84,38);Z.put(Items.potatoBox(1),ph?78:96,ph?cy+262:cy+132,43);Z.put(Goods.cat(),ph?W-74:W-92,ph?cy+250:cy+128,22);
   return {shade:.3,mood:'indoor',light(M){M.fill(5.8).edge=1.2;M.soft=1;M.shade(Z.sst,0,0,1.4);M.spot(cx,cy,ph?210:270,ph?230:170,1.6,.8);const lx=ph?30:90,ly=cy-(ph?240:170),lw=ph?190:230,lh=ph?210:150;M.each((x,y,v)=>{const b=(y-ly)/lh,a=(x-lx-b*50)/lw;if(a<0||a>1||b<0||b>1)return;const f=(q,n)=>Math.abs((q*n)%1-.5)>.455;return f(a,4)||f(b,3)?undefined:v+1.6})},over(g,t){for(let i=0;i<9;i++){const q=(t*.05+hash(i,3))%1;g.fillStyle='#ffe3a0';g.globalAlpha=.55*Math.sin(q*3.14);g.fillRect(Math.round((ph?60:130)+hash(i,4)*190+Math.sin(t+i)*9),Math.round(cy-170+q*230),2,2)}g.globalAlpha=1}}}
  if(k==='soil'){const rh=ph?64:52,y0=cy-(ph?210:128);bg.each((x,y)=>{if(y<y0||y>cy+(ph?230:150)){const n=vn(x/26,y/9,4);return (sn?P.snow:P.grass).c[n>.62?4:n>.3?3:2]}const v=((y-y0)%rh)/rh,w=vn(x/11,y/5,5),q=v<.08?4:v<.32?3:v<.62?2:v<.82?1:0;return P.soil.c[w>.76?Math.min(4,q+1):w<.2?Math.max(0,q-1):q]});
   for(let i=0;i<(ph?90:120);i++){const x=hash(i,21)*W,y=y0+8+hash(i,22)*(ph?420:260);bg.part(ell(x,y,2+hash(i,23)*4,1.6+hash(i,23)*2),i%5?P.soil:P.stone,{r:1,base:.62})}
   for(let i=0,x=14;x<W;x+=26+hash(i++,24)*22){bg.blit(plant(i%3?'ssuk':'naengi',1+i%3>2?2:1+i%2),x-16|0,y0-30+hash(i,25)*8|0,i%2);bg.blit(plant(i%2?'ssuk':'dallae',2),x-10|0,cy+(ph?214:134)+hash(i,26)*8|0,i%2)}
   Z.put(Items.homi(),ph?W-58:W-86,cy+(ph?196:122),16);Z.put(Goods.bucket(),ph?52:70,cy+(ph?232:140),34);
   return {shade:.24,mood:'morning',light(M){M.fill(5.6).edge=1.8;M.shade(Z.sst,0,0,1.6);M.spot(cx,cy,ph?210:300,ph?200:130,1.7,.8).beams(1,.8)},top(g,t){if(!sn)A.petals(g,W,H,t,10)}}}
  /* 마당과 들: 산 · 담 · 집 · 나무 */
  const hz=k==='yard'?cy-(ph?96:56):cy-(ph?120:70),mood=k==='fog'?'fog':'morning';let top;
  withSnow(sn,()=>{const R=A.ridges(W,hz+10,sn?{frost:1,grow:0,azalea:0,cherry:0}:1,4,mood);top=R.top;bg.blit(R,0,0);
   if(k==='yard'){bg.each((x,y)=>{if(y<hz)return;const n=vn(x/36,(y-hz)/11,4),d=vn(x/7,y/4,9);if(y<hz+12)return (sn?P.snow:P.grass).c[n>.5?3:2];return P.earth.c[d>.8?4:n>.62?4:n>.28?3:2]});for(let i=0;i<40;i++)bg.part(ell(hash(i,31)*W,hz+24+hash(i,32)*(H-hz-30),2+hash(i,33)*3,1.4+hash(i,33)),P.stone,{r:1,base:.6});
    bg.blit(wall(W),0,hz-16);const hx=ph?W*.3:W*.24;Z.put(A.hanok(),hx,hz+26,126,0);Z.put(A.chimney(),hx+(ph?132:136),hz+26,53,0);Z.ch=[hx+(ph?132:136),hz-26];Z.put(A.persimmon(116,122,3,sn?0:1),ph?W-54:W-120,hz+34,118);[[0,24,28],[26,28,34],[56,22,26]].forEach(([d,w,h])=>Z.put(Goods.jar(w,h),(ph?W-150:W-250)+d,hz+34+d%3,h));Z.put(Goods.dogNap(),ph?56:70,H*.5+(ph?250:140),20)}
   else{A.furrows(bg,W,H,hz+22,hz-34,cx,ph?26:30,sn?['yeolmu','bomdong','spinach','jjokpa']:['spinach','yeolmu','sangchu','jjokpa','bomdong'],k==='wind'?.9:1.6);bg.each((x,y)=>{if(y<hz||y>=hz+22)return;return (sn?P.snow:P.grass).c[vn(x/30,(y-hz)/7,4)>.5?3:2]});bg.blit(wall(ph?150:240),ph?-30:-40,hz-14);Z.put(A.scarecrow(0),ph?W-70:W-150,hz+44,58)}});
  return {shade:.24,mood,light(M){M.fill(k==='fog'?6:5.6).edge=k==='fog'?0:1.4;M.haze(top,hz-14,14,12).shade(Z.sst,0,0,1.6).spot(cx,cy+30,ph?210:290,ph?190:120,1.4,.8);if(k!=='fog')M.beams(1.1,.8)},
   over(g,t){if(Z.ch)smk(A,g,Z.ch[0],Z.ch[1],t,1.2)},
   top(g,t){if(k==='fog')A.fogBands(g,W,t,[[hz-70,ph?190:130,9,.85],[hz+10,ph?170:110,-11,.9],[cy-20,ph?200:130,-14,.85],[cy+(ph?90:50),ph?260:150,20,.8]]);else if(k==='wind'){g.fillStyle='#e6f3ff';for(let i=0;i<(ph?16:22);i++){const v=230+hash(i,41)*200,x=(hash(i,42)*(W+200)+t*v)%(W+200)-100,y=hash(i,43)*H*.8+Math.sin(t*2+i)*8,l=18+hash(i,44)*46;g.globalAlpha=.5;g.fillRect(Math.round(x),Math.round(y),Math.round(l),1);g.fillRect(Math.round(x+l*.7),Math.round(y)-1,Math.round(l*.25),1)}g.globalAlpha=1}else if(!sn)A.petals(g,W,H,t,16)}}})}

// ───────── 손놀이 하나
function open(id,cook,tip,L,env){env=env||{};const c=cook?COOK[id]:null,mech=c?c[0]:PLAY[id];if(!mech)return null;hook();warm(id,c,L);
 const W=L.W,H=L.H,P2=L.mode==='P',cx=W/2,cy=Math.round(H*(P2?.44:.46)),o={id,mech,tip,t:0,T:0,TT:0,p:0,n:0,miss:0,done:0,end:0,px:null,fx:[],rings:[],msg:'',mt:0,cook:c&&c[1],bp:0,streak:0,cf:0};
 const bowl=()=>{const d=DIM[P2?'phone':'pc'],q=Math.max(1,W/(P2?390:640),H/(P2?844:360));return o.cook&&d?{x:cx,y:Math.round(((P2?410:196)-(d[1]-Math.ceil(H/q))/2)*q)}:{x:cx,y:cy}};
 const say=(s,t)=>{o.msg=s;o.mt=t||1},bump=k=>{o.bp=Math.max(o.bp,k)},ring=(x,y,c,r)=>{if(o.rings.length>6)o.rings.shift();o.rings.push({x,y,l:0,c:c||'#fff7e2',r:r||26})};
 const burst=(x,y,n,cols,v,up)=>{for(let i=0;i<n;i++){const a=Math.random()*6.28,s=(v||60)*(.4+Math.random());o.fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s*.7-(up==null?50:up),l:.55+Math.random()*.35,c:cols[i%cols.length],s:2+i%3})}},stars=(x,y,n)=>{for(let i=0;i<n;i++){const a=i/n*6.28+.3;o.fx.push({k:'star',x:x+Math.cos(a)*30,y:y+Math.sin(a)*18,vx:Math.cos(a)*95,vy:Math.sin(a)*70-60,l:.75,c:i%2?'#ffe486':'#fffdf2',s:3})}};
 const win=()=>{if(o.end)return;o.end=1.15;snd('nice');const b=bowl();stars(b.x,b.y-10,12);bump(1)};
 const tol=()=>o.miss>=4?9:o.miss>=2?1.8:1,slow=()=>o.miss>=2?.6:1,food={namul:['#55bd45','#a4e05a','#fff6d8'],bibim:['#ffffff','#f57a1f','#55bd45'],geot:['#d8262a','#c5e271','#ffffff'],soup:['#ffd980','#efb244','#ffffff'],pajeon:['#ffc94e','#fff0a0','#a4e05a'],ssuk:['#ffffff','#e6f3ff','#86bd5c']}[o.cook]||['#fff7e2','#ffe486','#e8b878'];
 // ── 자리
 if(mech==='spots'){const N=id==='plant'?5:6;o.sp=[];for(let i=0;i<N;i++){const cols=3;let x,y;if(id==='ditch'){x=cx+(i-(N-1)/2)*Math.min(P2?58:74,(W-60)/N);y=cy-44+i*18+(i%2)*10}else if(id==='plant'){x=cx+(i-(N-1)/2)*Math.min(P2?66:92,(W-50)/N);y=cy+14}else{x=cx+(i%cols-1)*Math.min(P2?92:124,(W-70)/3);y=cy-34+Math.floor(i/cols)*80}o.sp.push({x,y,d:0,q:0,w:0})}o.order=id==='ditch'||id==='plant'}
 if(mech==='ball'){o.b={x:cx+W*.36,z:0,dir:-1,sp:150};o.need=3;o.kick=0}
 if(mech==='vinyl'){o.b={x:cx,y:cy};o.need=3}
 if(mech==='fog'){o.need=3;o.side=1;o.t2=9}
 if(mech==='gauge'){o.need=c?c[2]:1;o.m=0;o.dir=1}
 const near=(q,x,y,r)=>Math.hypot(x-q.x,y-q.y)<r*Math.min(3,tol());
 function spot(x,y,tap){const L2=o.sp,first=L2.findIndex(q=>!q.d);let hit=-1,bd=1e9;for(let i=0;i<L2.length;i++){const q=L2[i];if(q.d||!near(q,x,y,P2?36:34))continue;const d=Math.hypot(x-q.x,y-q.y);if(d<bd){bd=d;hit=i}}
  if(hit<0){if(tap){o.miss++;snd('press')}return}if(o.order&&hit!==first){if(!tap)return;o.miss++;L2[first].w=1;snd('near');return}   // 순서가 있으면 다음 자리가 통통 손짓한다
  const q=L2[hit];q.d=1;o.streak=o.t-(o.lt||-9)<1.1?Math.min(8,o.streak+1):0;o.lt=o.t;snd({eyes:'cut',ditch:'water',plant:'thunk',sprout:'flip2'}[id]);snd('note',o.streak);bump(.55);ring(q.x,q.y,'#ffe486',34);burst(q.x,q.y,10+o.streak*2,id==='ditch'?['#7fb0dd','#dbe8f4','#ffffff']:id==='eyes'?['#fff2c8','#f2dc8c','#ffffff']:['#e8b878','#8a5340','#8ab85a'],70);if(o.streak>=2)stars(q.x,q.y-8,4);if(L2.every(v=>v.d))win()}
 o.down=(x,y)=>{if(o.done)return;ring(x,y);o.px=x;o.py=y;o.dn=1;if(o.end){snd('press');return}
  if(mech==='rub'){o.p+=.035;o.TT+=.4;bump(.5);snd(c?'rub':'brush',.4);burst(x,y,4,food,46);if(o.dust)o.dust(x,y)}
  else if(mech==='gauge'){const d=Math.abs(o.m-.54),z=.14*tol();if(o.t<.3)snd('press');else if(d<z){const best=d<.055;o.n++;o.streak++;o.hit=.8;bump(best?1:.7);const b=bowl();if(id==='popcorn'){snd('poof');burst(cx,cy-20,best?70:50,['#fff7e2','#ffe486','#ffffff'],best?250:210,110);o.pile=1}else{snd(o.cook==='pajeon'?'flip':'lidup');if(o.cook==='soup')snd('bubble');burst(b.x,b.y-30,best?26:16,food,best?130:95)}
     if(best){snd('nice');stars(b.x,b.y-26,10)}if(o.n>=o.need){win();say(best?'딱 좋다!':'좋다!',1.1)}else say(best?'딱 좋다! 한 번 더':'좋다, 한 번 더')}
    else{o.miss++;snd('near');bump(.3);say(o.m<.54?'조금만 더~':'또 온다, 천천히')}}
  else if(mech==='spots')spot(x,y,true);
  else if(mech==='ball'){const b=o.b,gx=(b.x-(cx-W*.3))/(W*.3);if(b.dir<0&&b.x<cx+W*.02*tol()&&b.x>cx-W*.36){const best=gx>.02&&gx<.42;b.dir=1;b.sp=(170+o.n*30)*slow();o.n++;o.kick=.3;snd('bounce');snd('note',o.n+(best?2:0));bump(.6);ring(b.x,cy+34,'#ffe486',34);burst(b.x,cy+44,best?16:9,['#c9a67a','#ffffff','#e8b878'],80);if(best)stars(b.x,cy+20,6);say(best?'제대로 맞았다!':['톡!','와!','한 번 더!'][o.n%3]);if(o.n>=o.need)win()}else{snd('press');o.kick=.2;if(b.dir<0){o.miss++;say('조금 더 가까이 오면')}}}
  else if(mech==='vinyl'){if(near(o.b,x,y,48)){o.n++;snd('catch');snd('note',o.n+1);bump(.7);burst(o.b.x,o.b.y,16,['#ffffff','#dbe8f4'],110);if(o.n>=o.need)win();else say(['','바람이 또 채 간다!','이번엔 끝을 잡았다!'][o.n]||'')}else{o.miss++;snd('brush')}}
  else if(mech==='fog'){const s=x<W/3?0:x<W*2/3?1:2;if(s===o.side||o.miss>=4){o.n++;snd('note',o.n+2);snd('give');bump(.5);stars(W*(o.side+.5)/3,cy,8);if(o.n>=o.need)win();else{say(['','가까워졌다','바로 저기다'][o.n]);o.side=(o.side+1+o.n%2)%3;o.t2=9}}else{o.miss++;snd('near');say('다시 들어 보자');o.t2=9}}};
 o.move=(x,y)=>{if(!o.dn||o.end)return;const d=Math.hypot(x-o.px,y-o.py);o.px=x;o.py=y;if(mech==='rub'){const fast=c&&c[2]&&d>W*.09;if(fast&&o.mt<=0)say('살살, 자는 애 이불 덮듯이');const k=Math.min(d,W*.2)/(W*3.2)*(fast?.35:1);o.p+=k;o.TT+=k*7.4;o.go=(o.go||0)+d;if(o.go>W*.16){o.go=0;snd(c?(o.cook==='geot'?'brush':'rub'):'brush',.5);if(Math.random()<.6)burst(x,y,2,food,34)}if(o.dust)o.dust(x,y)}else if(mech==='spots'&&id!=='eyes')spot(x,y,false)};
 o.up=()=>{o.dn=0};
 o.auto=()=>{if(o.end)return;if(mech==='rub'){o.p+=.2;o.TT+=.8;snd('rub')}else{o.n=9;if(o.sp)o.sp.forEach(q=>q.d=1);win()}};
 if(id==='table'){o.gone=new Set();o.dust=(x,y)=>{for(let i=0;i<150;i++){if(o.gone.has(i))continue;const [a,b]=dustAt(i);if(Math.hypot(a-x,b-y)<30)o.gone.add(i)}}}
 const TW=Math.min(W-40,P2?320:400),TH=P2?150:132,rn=(i,k)=>{const v=Math.sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)},dustAt=i=>[cx-TW/2+14+rn(i,1)*(TW-34),cy-TH/2+12+rn(i,2)*(TH-28)];
 o.upd=dt=>{o.t+=dt;o.bp=Math.max(0,o.bp-dt*6.5);if(o.mt>0)o.mt-=dt;if(o.hit>0)o.hit-=dt;if(o.kick>0)o.kick-=dt;if(o.sp)for(const q of o.sp)if(q.w>0)q.w-=dt;for(let i=o.rings.length-1;i>=0;i--)if((o.rings[i].l+=dt*3.4)>=1)o.rings.splice(i,1);
  o.T+=(o.TT-o.T)*Math.min(1,dt*14);                                                   // 손이 손가락을 바로 따라간다
  for(let i=o.fx.length-1;i>=0;i--){const f=o.fx[i];f.l-=dt;f.vy+=230*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.l<=0)o.fx.splice(i,1)}
  o.sz=(o.sz||0)-dt;if(o.sz<=0&&!o.end){o.sz=o.cook==='pajeon'?.42:o.cook==='soup'?.7:id==='popcorn'?.5:9;if(o.cook==='pajeon')snd('sim',Math.max(.3,1-Math.abs(o.m-.54)*0-(o.m>.4&&o.m<.68?.6:0)));else if(o.cook==='soup')snd('bubble2',o.m);else if(id==='popcorn')snd('shake')}   // 때가 되면 지글지글이 작아진다(요리 귀띔과 같은 말)
  if(o.end){o.end-=dt;if(mech==='rub')o.TT+=dt*.5;if(o.end<=0)o.done=1;return}
  if(mech==='rub'){if(o.dn){o.p+=dt*.03;o.TT+=dt*.7}const q=Math.min(3,Math.floor(o.p*4));if(q>o.cf){o.cf=q;snd('note',q*2);const b=bowl();bump(.7);burst(b.x,b.y-16,14,food,100);if(q===3)say('맛있는 냄새!');else say(q===1?'좋다':'그렇지!')}if(o.p>=1)win()}
  if(mech==='gauge'){o.TT+=dt;const v=(id==='popcorn'?.36:.5)*slow();o.m+=v*dt*o.dir;if(o.m>=1){o.m=1;o.dir=-1}if(o.m<=0){o.m=0;o.dir=1}}
  if(mech==='ball'){const b=o.b;b.x+=b.dir*b.sp*(W/640+.35)*slow()*dt;b.z=Math.abs(Math.sin(o.t*5))*14;if(b.x>cx+W*.36){b.dir=-1;b.sp=130+o.n*18}if(b.x<cx-W*.42){o.miss++;b.dir=1;b.sp=150;say('도윤이가 다시 굴려 준다')}}
  if(mech==='vinyl'){const v=(o.vt=(o.vt||0)+dt*slow()*(1+.12*o.n));o.b.x=cx+Math.sin(v*1.5)*W*.3;o.b.y=cy+Math.sin(v*2.3+1)*H*.12-10}
  if(mech==='fog'){o.t2+=dt;if(o.t2>1.7){o.t2=0;const S=window.TBArt.SND;if(S.call)S.call('sunja','여기야',(o.side-1)*.85)}}};
 // 요리마다 '지금 몇 번째 그림'인지: 누르기 전에는 잔잔히, 맞춘 순간부터 뒤집고 들어 올린다
 const cookT=()=>{const h=o.hit>0?1-o.hit/.8:0;if(o.cook==='pajeon')return o.n?(o.hit>0?.86+h*1.1:1.98+.12*Math.sin(o.t*3)):.36+.28*Math.sin(o.t*1.7);
  if(o.cook==='ssuk')return o.hit>0?3.63+Math.sin(Math.min(1,h*1.3)*1.57)*(o.n>1?2.3:1.5):o.n>1?5.93:3.63+.2*Math.sin(o.t*2);if(o.cook==='soup')return o.t*1.1+(o.hit>0?h*.8:0);return o.T*1.8+.3};
 o.draw=U=>{const {g,tx,ART,clock}=U,F=L.f,A=window.FarmArt3,I=A&&A.Items,img=(k,f)=>(o['_'+k]||(o['_'+k]=f().cv())),put=(cv,x,y,k,kx)=>{k=k||1;const w=cv.width*k*(kx||1);g.drawImage(cv,Math.round(x-w/2),Math.round(y-cv.height*k/2),w,cv.height*k)},b=bowl(),kk=U.calm?0:o.bp*o.bp;
  // 바탕(누르면 그릇을 가운데 두고 살짝 부풀었다 돌아온다. '흔들림 끄기'면 그대로)
  g.save();if(kk>.01){const s=1+.028*kk;g.translate(b.x,b.y);g.scale(s,s);g.translate(-b.x,-b.y)}
  if(o.cook)ART.place(g,'cook',{k:o.cook},cookT(),W,H,P2);else{const ok=A&&A.SCREENS.play&&ART.placeReady&&ART.placeReady();if(ok)ART.place(g,'play',{k:BACK[id],snow:env.snow?1:0},clock%600,W,H,P2);else{g.fillStyle='#6b4a34';g.fillRect(0,0,W,H)}}
  g.restore();if(id==='fog'){o.fg=(o.fg==null?.62:o.fg)+((o.end>0?.05:.62-o.n*.16)-(o.fg==null?.62:o.fg))*.06;g.globalAlpha=o.fg;g.fillStyle='#dbe8f4';g.fillRect(0,0,W,H);g.globalAlpha=1}   // 맞출 때마다 안개가 한 겹씩 걷힌다
  if(o.cook==='soup'&&A&&A.smoke)smk(A,g,b.x-20,b.y-50,clock,2+o.m*2.4,8);else if(o.cook==='ssuk'&&A&&A.smoke&&(o.hit>0||o.m<.4||o.m>.7)&&!o.end)for(const d of [-60,0,60])smk(A,g,b.x+d,b.y-60,clock+60+d,3,7);
  const shade=(x,y,rx,ry,a)=>{g.fillStyle='rgba(43,20,64,'+(a||.34)+')';for(let j=-ry;j<=ry;j++){const w=Math.round(rx*Math.sqrt(1-(j/ry)**2));g.fillRect(Math.round(x-w),Math.round(y+j),w*2,1)}};
  if(mech==='spots'){
   if(id==='ditch'){const seg=(a,q,n,w,c,dy)=>{g.fillStyle=c;for(let k=0;k<=n;k++)g.fillRect(Math.round(lerp(a.x,q.x,k/n))-w,Math.round(lerp(a.y,q.y,k/n))-w*.7+(dy||0)|0,w*2,w*1.4|0)},S0=[{x:-20,y:o.sp[0].y-26}].concat(o.sp,[{x:W+20,y:o.sp[5].y+22}]);for(let i=1;i<S0.length;i++)seg(S0[i-1],S0[i],22,13,'#3d2027');for(let i=1;i<S0.length;i++)seg(S0[i-1],S0[i],22,10,'#5c3330',2);
    for(let i=1;i<S0.length;i++){const q=S0[i],on=i<=o.sp.length?q.d:o.end>0||o.done;if(!on)continue;const a=S0[i-1];seg(a,q,22,8,'#4866a4',2);g.fillStyle='#bcd9f2';for(let k=0;k<4;k++){const u=(clock*.9+k/4)%1;g.fillRect(Math.round(lerp(a.x,q.x,u))-5,Math.round(lerp(a.y,q.y,u))+(k%2?0:4),9,2)}}}
   o.sp.forEach((q,i)=>{if(q.d&&q.q<1)q.q=Math.min(1,q.q+.07);const nx=o.order&&!q.d&&o.sp.findIndex(v=>!v.d)===i,hop=Math.sin(q.q*3.14);
    if(id==='sprout'||id==='eyes'){shade(q.x+5,q.y+22,30-hop*8,9);const k=id==='eyes'?1.7:2;
      if(id==='eyes'&&q.d&&I){const s=q.q*11;put(img('po1'+i%2,()=>I.potato(1,i%2)),q.x-8-s,q.y-hop*12,1.3);put(img('po1'+(i+1)%2,()=>I.potato(1,(i+1)%2)),q.x+8+s,q.y+3-hop*8,1.3)}else if(I)put(img('po'+(q.q>.5?1:0)+i%2,()=>I.potato(q.q>.5?1:0,i%2)),q.x,q.y-hop*30,k,Math.max(.16,Math.abs(Math.cos(q.q*3.14))));
      if(!q.d){if(id==='eyes'){g.fillStyle='#bd343b';for(let k2=-24;k2<24;k2+=8)g.fillRect(Math.round(q.x+k2*.3),Math.round(q.y+k2),3,4)}ART.mark(g,q.x-30,q.y-28,60,56,.45+.35*Math.sin(clock*5+i))}}
    else if(id==='plant'){shade(q.x,q.y+6,26,11,.9);g.fillStyle='#8a5340';for(let j=0;j<7;j++)g.fillRect(Math.round(q.x-26+j*8),Math.round(q.y+11+Math.sin(j)*3),6,4);if(q.d){if(I)put(img('ps',()=>I.potato(1)),q.x,q.y-4-hop*34+q.q*4,1.2);if(q.q>=1){g.fillStyle='#8a5340';for(let j=0;j<9;j++)g.fillRect(Math.round(q.x-22+j*5),Math.round(q.y+6-Math.sin(j/8*3.14)*9),6,9);ART.sprout(g,q.x,q.y+1,.6+.4*Math.min(1,(o.t-(q.dt||(q.dt=o.t)))*2))}}}
    else if(!q.d){shade(q.x,q.y+3,15,9,.8);g.fillStyle='#a9643f';for(let j=0;j<5;j++)g.fillRect(Math.round(q.x-12+j*5),Math.round(q.y-4-(j%2)*3),6,6)}
    if(nx)ART.icon(g,'arrow',q.x-9,q.y-56+Math.sin(clock*(q.w>0?16:6))*(q.w>0?9:4),2)})}
  if(mech==='ball'){const gy=cy+(P2?70:58),k=P2?1.3:1.35,mx=cx-W*(P2?.34:.3),kx=cx+W*(P2?.38:.33),fg=(n,t,q)=>{try{return A.fig(n,Object.assign({k,turn:t,legs:'stand',mood:'smile'},q))}catch(e){return null}},pic=(n,t,x,q,j)=>{shade(x+6,gy,26,7);const f=A&&A.fig&&fg(n,t,q);if(f&&f.c)g.drawImage(f.c,Math.round(x-(f.cx||f.c.width/2)),Math.round(gy-(f.foot||f.c.height)-j));else ART.who(g,n==='kid'?'doyun':'me',x,gy,t>0?2:3,0,null)};
   pic('me',1,mx+(o.kick>0?6:0),{lean:o.kick>0?3:0,mood:o.kick>0?'laugh':'smile'},o.kick>0?Math.sin(o.kick*10)*5:0);pic('kid',-1,kx,{mood:o.b.dir>0?'laugh':'smile'},o.n&&o.b.dir>0?Math.abs(Math.sin(o.t*9))*5:0);
   shade(o.b.x+3,gy-1,15-o.b.z*.3,4);ART.item(g,'ball',o.b.x,gy-17-o.b.z,1);if(o.b.dir<0&&o.b.x<cx+W*.02)ART.ring(g,o.b.x,gy-17-o.b.z,28,1,true)}
  if(mech==='vinyl'){const x=o.b.x,y=o.b.y,sq=o.bp>0?1-o.bp*.35:1;shade(x+10,cy+H*.2,46,8,.22);g.globalAlpha=.86;for(let i=0;i<15;i++){const X=Math.round(x+(-60+i*8)*sq),Y=Math.round(y+Math.sin(clock*8+i*.6)*10-24+Math.abs(i-7)*1.6);g.fillStyle=i%4===0?'#bcd3ea':i%3?'#f3f8fb':'#dbe8f4';g.fillRect(X,Y,8,50);g.fillStyle='#ffffff';g.fillRect(X,Y+10+i%3*6,8,2)}g.globalAlpha=1;g.fillStyle='#6a8abb';for(let i=0;i<15;i++){const X=Math.round(x+(-60+i*8)*sq),Y=Math.round(y+Math.sin(clock*8+i*.6)*10-26+Math.abs(i-7)*1.6);g.fillRect(X,Y,8,2);g.fillRect(X,Y+51,8,2)}ART.icon(g,'hand',x-9,y-6+Math.sin(clock*5)*3,2)}
  if(mech==='fog'&&!o.end){const x=W*(o.side+.5)/3,q=Math.min(1,o.t2/1.2);for(const d of [0,.25]){const u=q-d;if(u>0&&u<1){g.globalAlpha=.8*(1-u);ART.ring(g,x,cy,16+u*52,1,false)}}g.globalAlpha=1;tx('여기~',x,cy-10-q*22,F.l,'#4866a4','center',{ol:'#ffffff',a:Math.max(.15,1-q*.75)});if(A&&A.fig){let f=o._sj;if(!f)try{f=o._sj=A.fig('sunja',{k:1.1,turn:0,legs:'stand',mood:'smile'})}catch(e){}if(f&&f.c&&o.n){g.globalAlpha=.12+.16*o.n;g.drawImage(f.c,Math.round(x-f.c.width/2),Math.round(cy+20-f.c.height*.3));g.globalAlpha=1}}}
  if(id==='popcorn'){const s=o.m>.35&&!U.calm?Math.round(Math.sin(clock*60)*2*o.m):0,x=cx+s,y=cy+6;shade(cx+8,cy+74,96,13);
   if(A&&A.smoke){g.fillStyle='#5c3330';for(let i=0;i<4;i++)g.fillRect(Math.round(cx-34+i*17),cy+62-(i%2)*4,22,7);for(let i=0;i<9;i++){const h=12+8*Math.sin(clock*9+i*2.3);g.fillStyle='#ea4a2c';g.fillRect(cx-36+i*8,Math.round(cy+62-h),7,Math.round(h));g.fillStyle='#ffc94e';g.fillRect(cx-34+i*8,Math.round(cy+62-h*.55),4,Math.round(h*.55))}}
   g.fillStyle='#3d2027';g.fillRect(x-66,y+24,8,46);g.fillRect(x+54,y+24,8,46);g.fillStyle='#6f6478';g.fillRect(x-64,y+24,3,46);g.fillRect(x+56,y+24,3,46);
   const big=I&&(o._mc||(o._mc=(()=>{const {Px,P}=A,{ell,rr,cap}=A._,q=new Px(150,96);q.part(rr(14,20,112,54,26),P.iron,{r:9,k:1.5,base:.5});q.part(ell(26,47,12,26),P.iron,{r:3,base:.65});q.part(ell(116,47,12,26),P.iron,{r:3,base:.65});q.part(cap(126,47,144,47,3,3),P.wood,{r:1});q.part(ell(70,16,9,9),P.stone,{r:2,base:.75});q.part(rr(66,8,8,10,2),P.red,{r:1});return q.outline()})().cv()));if(big)put(big,x,y+4,1.4*(1+(U.calm?0:o.bp*.05)));
   if(A&&A.smoke)smk(A,g,x+34,y-54,clock,1.2+o.m*2.4,8);if(o.pile){g.fillStyle='#e8b878';for(let i=0;i<46;i++)g.fillRect(Math.round(cx+Math.sin(i*2.4)*(30+i*2.6)),Math.round(cy+84+Math.cos(i*2.4)*(6+i*.32))+2,6,3);for(let i=0;i<46;i++){g.fillStyle=i%3?'#fff7e2':'#ffe9b0';g.fillRect(Math.round(cx+Math.sin(i*2.4)*(30+i*2.6)),Math.round(cy+84+Math.cos(i*2.4)*(6+i*.32)),6,4)}}
   if(o.hit>.62&&!U.calm){g.globalAlpha=(o.hit-.62)*2.6;g.fillStyle='#fff7e2';g.fillRect(0,0,W,H);g.globalAlpha=1}if(o.n)tx('뻥!',cx,cy-108,F.x*1.1,'#fff7e2','center',{ol:'#3d2027'})}
  if(id==='table'){const x=Math.round(cx-TW/2),y=Math.round(cy-TH/2);shade(cx+10,y+TH+26,TW*.54,14,.4);g.fillStyle='#5c3330';for(const d of [14,TW-26])g.fillRect(x+d,y+TH-2,13,30);
   const tb=o._tb||(o._tb=(()=>{if(!A)return null;const {Px,P}=A,{rr,vn}=A._,s=new Px(TW+2,TH+14);s.part(rr(0,10,TW,TH,4),P.wood,{r:3,base:.2});s.part(rr(0,0,TW,TH,4),P.wood,{r:3,base:.62,fn:(a,b)=>(a%46<2?-.34:0)+(vn(a/3,b/30,5)>.66?-.1:0)+(b<9||b>TH-9?-.1:0)});return s.outline().cv()})());if(tb)g.drawImage(tb,x,y);else ART.panel(g,x,y,TW,TH,'wood');
   for(let i=0;i<150;i++){if(o.gone.has(i)||i/150<o.p-.55)continue;const [a,b2]=dustAt(i);g.fillStyle=i%3?'#c9b8a4':'#a99684';g.fillRect(Math.round(a),Math.round(b2),9,5)}
   if(o.p>.35){g.fillStyle='#fff7e2';for(let i=0;i<3;i++){const u=(clock*.7+i/3)%1;g.globalAlpha=Math.sin(u*3.14)*Math.min(1,o.p);g.fillRect(Math.round(x+40+i*TW*.32),Math.round(y+30+i*18)-4,2,10);g.fillRect(Math.round(x+36+i*TW*.32),Math.round(y+30+i*18),10,2)}g.globalAlpha=1}
   const hx=o.px==null?cx+Math.sin(clock*2.4)*TW*.24:o.px,hy=o.px==null?cy:o.py;g.fillStyle='#3d2027';g.fillRect(Math.round(hx)-21,Math.round(hy)-13,42,26);g.fillStyle='#fff7e2';g.fillRect(Math.round(hx)-19,Math.round(hy)-11,38,22);g.fillStyle='#e99aa9';g.fillRect(Math.round(hx)-19,Math.round(hy)-5,38,3);g.fillRect(Math.round(hx)-19,Math.round(hy)+3,38,3)}
  for(const q of o.rings){g.globalAlpha=.85*(1-q.l);g.strokeStyle=q.c;g.lineWidth=q.l<.4?4:2;g.beginPath();g.ellipse(Math.round(q.x),Math.round(q.y),8+q.r*q.l,(8+q.r*q.l)*.8,0,0,7);g.stroke()}g.globalAlpha=1;
  for(const f of o.fx){if(f.k==='star'){g.fillStyle=f.c;const s=f.l>.4?4:2,x=Math.round(f.x),y=Math.round(f.y);g.fillRect(x-s,y-1,s*2+1,3);g.fillRect(x-1,y-s,3,s*2+1)}else ART.dot(g,f.x,f.y,f.s,f.c)}
  // 아래 판: 손놀림 한 줄 + 눈금(숫자 없음)
  const bar=mech==='rub'||mech==='gauge',lines=U.wrap(o.tip||'',F.m,Math.min(W-40,340)),w=Math.min(W-16,Math.max(230,...lines.map(s=>U.tw(s,F.m)))+28),h=Math.round(lines.length*F.m*1.32+(bar?36:12)+6),x=Math.round((W-w)/2),y=H-h-(P2?Math.round(H*.105):10);U.panel(x,y,w,h,'paper');lines.forEach((s,i)=>tx(s,cx,y+8+i*F.m*1.32,F.m,'#3d2027','center'));
  if(bar){const bx=x+16,bw=w-32,by=y+h-20,z=Math.min(.4,.14*tol()),inn=mech==='gauge'&&Math.abs(o.m-.54)<z;g.fillStyle='#8a5340';g.fillRect(bx-1,by-1,bw+2,12);g.fillStyle='#f3dfb8';g.fillRect(bx,by,bw,10);if(mech==='rub'){g.fillStyle='#7fc161';g.fillRect(bx,by,Math.round(bw*Math.min(1,o.p)),10);g.fillStyle='#c4e08c';g.fillRect(bx,by+1,Math.round(bw*Math.min(1,o.p)),3)}else{g.fillStyle=inn?'#a4e05a':'#7fc161';g.fillRect(Math.round(bx+bw*(.54-z)),by,Math.round(bw*z*2),10);g.fillStyle='#ffe486';g.fillRect(Math.round(bx+bw*.485),by,Math.round(bw*.11),10)}ART.sprout(g,bx+bw*(mech==='rub'?Math.min(1,o.p):o.m),by+8-(inn?3:0),1)}
  if(o.mt>0)tx(o.msg,cx,y-F.l*1.7-(o.bp*4|0),F.l,'#fff7e2','center',{ol:'#3d2027',a:Math.min(1,o.mt*3)});
  if(o.end>0&&id!=='popcorn'){const q=Math.min(1,(1.15-o.end)*7);tx('됐다!',cx,b.y-26-q*12,F.x,'#f3c24f','center',{ol:'#3d2027',a:q})}};
 return o}
// 이야기 앞머리에서 그림을 미리 굽는다(누르는 순간 멈칫하지 않게)
// 김: 한 굵기에 열여섯 장이라 여기서 구우면 멈춘다 → 일꾼에게 부탁하고, 오기 전엔 가까운 굵기로 대신하거나 비워 둔다
const WK={},smk=(A,g,x,y,t,k,n)=>{const b=window.TBBake,C=A._&&A._.cache;k=Math.max(.5,Math.round((k||1)*2)/2);if(b&&b.on&&C&&!C['wisp'+k]){if(!WK[k]){WK[k]=1;b.first(['wisp',k])}const o=[-.5,.5,-1,1,-1.5,1.5].map(d=>k+d).find(q=>C['wisp'+q]);if(!o)return;k=o}A.smoke(g,x,y,t,k,n)};
const prep=(id,cook,L,env)=>{hook();const wk=cook&&COOK[id]?{soup:[3,2,2.5,3.5,4,4.5],ssuk:[3]}[COOK[id][1]]:null;if(wk&&window.TBBake&&TBBake.on)for(const k of wk)if(!WK[k]){WK[k]=1;TBBake.first(['wisp',k])}const c=cook?COOK[id]:null;if(!c&&!PLAY[id])return;const f=()=>{const A=window.FarmArt3;if(A&&A.SCREENS.play&&ART().placePrep)ART().placePrep(c?'cook':'play',c?{k:c[1]}:{k:BACK[id],snow:env&&env.snow?1:0},L.mode==='P')};setTimeout(f,30);warm(id,c,L)};
// 움직이는 그림은 처음 한 번이 느리다: 첫 손길 전에 조금씩 나눠 그려 둔다
const HOT={};function figs(){const A=window.FarmArt3;if(A&&A.fig)for(const k of [1.3,1.35])for(const [n,t] of [['me',1],['kid',-1]])for(const q of n==='me'?[{lean:0,mood:'smile'},{lean:3,mood:'laugh'}]:[{mood:'smile'},{mood:'laugh'}])if((k===1.3)===(innerHeight>innerWidth))try{A.fig(n,Object.assign({k,turn:t,legs:'stand',mood:'smile'},q))}catch(e){}}
function warm(id,c,L){if(HOT[id])return;HOT[id]=1;if(id==='ball'){setTimeout(figs,80);return}if(!c||window.TBBake&&TBBake.on)return;const cv=document.createElement('canvas');cv.width=8;cv.height=8;const g=cv.getContext('2d');for(let i=0;i<10;i++)setTimeout(()=>{const A=ART();if(A.placeReady&&A.placeReady())try{A.place(g,'cook',{k:c[1]},.3+i*.26,L.W,L.H,L.mode==='P')}catch(e){}},90+i*70)}
window.TBPlay={open,prep,COOK,PLAY};
})();
