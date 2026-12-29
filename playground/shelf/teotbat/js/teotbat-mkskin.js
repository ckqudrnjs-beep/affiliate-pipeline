/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 장날 장면 연결층. 새 장터 그림(FarmArt2: teotbat-fa-mk.js)의 장면 한 벌에 게임 상태를 넘긴다.
   게임(teotbat.js)의 규칙·시간은 그대로다. 손님의 차례 자리(cust[].x)는 규칙용이고, 보이는 자리는 여기 ACT 가 따로 갖는다(줄 세우지 않는다).
   게임 → 여기: bind(문) 한 번, tick(짬에 조금씩 굽기), draw(장면), world(말풍선·안내), day/dock(화면 틀), pt(효과 자리 바꾸기)
   어느 날이든 장면은 열린다: TBMk.scene 은 S.day 에서 가장 가까운 다음 장날(3·8·13·18·23) 것 */
(function(){
'use strict';
const F=window.FarmArt2,F1=window.FarmArt,ART=window.TBDraw,MAP=window.TBMap;if(!F||!ART||!MAP)return;
const {CAST,Goods,Jang,UI,POSE,PF,actorP,actorG,walkSide,walkSideG,prepare}=F,cache=F._.cache,DAYS=[3,8,13,18,23];
// ───────── 인물: 게임 이름 → 장터 그림의 사람(얼굴 그림과 같은 차림)
for(const k in F1.CAST)if(!CAST[k]){const o=CAST[k]={...F1.CAST[k]};if(o.mouth==='laugh')o.mouth='grin';if(o.hat&&o.hat.k==='cap2')o.hat={...o.hat,k:'cap'}}
CAST.g1={hair:'silver',hat:{k:'flat',c:'navy'},top:'stone',coat:3,scarf:'red',bottom:'black',stache:'silver',brow:'silver',old:1,turn:1};CAST.dogman={...CAST.dad,hat:{k:'cap',c:'green'}};
POSE.sideR={back:0,turn:1,armL:[-9,7,-9,12],armR:[9,5,13,7]};
for(const t of ['yeolmu','sangchu','jjokpa'])if(!Goods[t])Goods[t]=t==='yeolmu'?Goods.radish:F1.Goods[t];
// 들나물 셋은 장소 그림(FarmArt3)에서 가져온다. 아직 안 왔으면 냉이로 두고 나중에 다시 굽는다
const herbOK=()=>!!(ART.herb&&ART.herb('dallae')),HB={};for(const t of ['dallae','bomdong','ssuk'])if(!Goods[t])Goods[t]=()=>{if(HB[t])return HB[t];const c=herbOK()&&ART.herb(t);if(!c)return Goods.naengi();const s=new F.Px(30,30),k=document.createElement('canvas');k.width=k.height=30;const g=k.getContext('2d'),q=Math.min(1,30/Math.max(c.width,c.height));g.imageSmoothingEnabled=false;g.drawImage(c,Math.round((30-c.width*q)/2),Math.round((30-c.height*q)/2),Math.round(c.width*q),Math.round(c.height*q));const d=g.getImageData(0,0,30,30).data;for(let i=0;i<900;i++)if(d[i*4+3]>120)s.set(i%30,i/30|0,(255<<24|d[i*4+2]<<16|d[i*4+1]<<8|d[i*4])>>>0);return HB[t]=s};
const NAME={boss:'cook',manseok:'cook',mikyung:'fish',bonggu:'popper',kid:'kid',doyun:'kid',sunja:'granny',gran:'halmoni',halmae:'halmoni',mom:'lady',jiyoung:'lady',me:'clerk',hatgp:'g1',fish:'fish'},who=k=>NAME[k]||(CAST[k]?k:'uncle');
const VEG={yeolmu:'radish'},vg=t=>VEG[t]||t;
let K=null,job=null,key='',S2=null,tm=0,font=false;(F.fontReady||Promise.resolve()).then(()=>{font=true});
const kind=()=>K.L.mode==='P'?'phone':'pc',G=()=>K.S,mk=()=>K.S.mk,now=()=>performance.now();
// ───────── 장면 준비: 다음 장날 것을 미리, 화면마다 몇 ms 씩만
const dayFor=d=>DAYS.find(x=>x>=d)||23,TARP={cred:'red',cblue:'sky',cflower:'pink'};
// 이야기 사람(정호·준호·새댁·모자 할아버지)이 지나가는 사람으로 먼저 보이지 않게 행인을 고른다
const FRONT={3:['dogman','girl'],8:['dogman','girl','dad','student','v2'],13:['dad'],18:['dogman','girl','v7'],23:['dogman','girl','dad']},BACK={3:['student','dad'],8:['student','dad','shopper2'],13:['student'],18:['dad','student','shopper2'],23:['dad','shopper2','student']};
function want(){const d=dayFor(G().day),k=kind()+d+(G().eq&&G().eq.cloth||'');if(k===key)return;if(S2&&(G().scene==='market'||G().scene==='night'||K.viewMk())&&S2.kind===kind()&&S2.day===d)return;/* 장날 중에 천막 천을 사도 오늘 장면은 그대로, 다음 장부터 새 천막 */key=k;S2=null;QB.length=0;job=prepare(kind(),{day:d,game:1,spots:[],front:FRONT[d],back:BACK[d],tarp:TARP[G().eq&&G().eq.cloth]||'sky',time:'dusk',time2:'night'})}
const QB=[],QS=new Set();                                          // 뒤에서 구울 몸짓
const ask=(n,p)=>{const k=n+'/'+p;if(!cache[k]&&!QS.has(k)){QS.add(k);QB.push([k,()=>actorG(n,p)])}},askW=n=>{const k='side/'+n;if(!cache[k]&&!QS.has(k)){QS.add(k);QB.unshift([k,()=>walkSideG(n)])}};
let gen=null;
function bake(ms){const t0=now();while(now()-t0<ms){if(!gen){const q=QB.shift();if(!q)return;if(cache[q[0]])continue;gen=q[1]()}if(gen.next().done)gen=null}}
function people(){// 오늘 올 사람의 몸짓을 차례대로 미리
 const m=mk();if(!m||!m.q||people.m===m.q&&people.n===m.q.length)return;people.m=m.q;people.n=m.q.length;const s=new Set();for(const c of m.q)if(c.who)s.add(who(c.who));for(const n of s)askW(n);for(const n of s){const p=spotPose(n);for(const q of [p,'reach','hug','lift','sad','clap0','clap1'])ask(n,q)}}
const EA={d:0};
const MAT=[['granny',-66,216,'eat'],['v3',-26,199,'eatF'],['lady',26,199,'eatF'],['doyun',66,216,'eatL']];
function early(){const S=G(),d=dayFor(S.day);if(d-S.day>1||EA.d===d)return;EA.d=d;if(d===23)for(const q of MAT)ask(q[0],q[3]);const l=d===3?['sunja','boss','h1','h2','s1','s2','s3','b1','b2','g1','g2','g3','party','v2','v5','v1']:['boss','h1','h2','s1','s2','s3','b1','b2','g1','g2','g3','bride','v5','v1','v8','v6','v3','v4','doyun','yawn'];if(d===18)l.push('scarf','unclehat');for(const w of l)askW(who(w));for(const w of l)for(const q of ['reach','hug','lift'])ask(who(w),q)}
// 23일 마당 한 상(FarmArt3)은 큰 그림이라, 장터 들어가는 화면 뒤에서 세 장을 미리 굽는다. 사람·집·산을 한 조각씩(FarmArt3.feastPrep) 구워 두고 마지막에 모은다
let FE=null,FQ=null,fw=0;const feast=()=>{const S=G(),m=mk();if(S.day!==23||S.scene!=='market'||!m||m.kind!=='feast'||!ART.placePrep)return [];if(!FE){const sib=S.seat&&S.seat.m===2?'across':'side';FE=m.fe>1?[{v:'eat',sib}]:m.fe===1?[{v:'before',sib},{v:'eat',sib}]:[{v:'before',n:-1},{v:'before',sib},{v:'eat',sib}];if(K.feastO)FE.forEach(K.feastO);fw=0}return FE};
const feastOn=()=>{const l=feast();return l.length>0&&(ART.placeReady()||fw<240)};
let sx=0,sy=0,st0=0;const still=()=>{const p=K.plyr;if(!p)return false;if(p.x!==sx||p.y!==sy||p.act>0){sx=p.x;sy=p.y;st0=now();return false}return now()-st0>700};
let slow=16,lt=0;                                                 // 요즘 한 장면 걸린 시간(ms): 느린 기기(30ms 넘음)에선 미리 굽는 몫을 반으로
function tick(){const n0=now();if(lt&&n0-lt<400)slow+=(n0-lt-slow)*.05;lt=n0;if(!K||!G()||!K.L||!font||K.modal&&K.modal.k==='play')return;/* 손놀이 중에는 장터를 굽지 않는다(멈칫) */want();if(S2&&feastOn()){fw++;if(!ART.placeReady())ART.loadPlaces();else if(window.TBBake&&TBBake.on){ART.placePrep('feast',FE.shift(),kind()==='phone');fw=0}else if(fw>2){const A=window.FarmArt3,t0=now();if(!FQ)FQ=A.feastPrep?A.feastPrep(kind(),FE[0]):[];while(FQ.length&&now()-t0<30)FQ.shift()();if(!FQ.length&&now()-t0<12){ART.placePrep('feast',FE.shift(),kind()==='phone');FQ=null;if(!FE.length&&A.feastFree)A.feastFree()}}return}const S=G(),sc=S.scene,here=sc==='market'||K.viewMk(),calm=sc==='title'||sc==='night'||sc==='dawn'||!!(K.DLG.length||K.RUN||K.modal),ms=here?(S2?2.5:40):calm?(slow>30?4:8):still()?5:0;if(!ms)return;/* 걷고 일하는 동안에는 굽지 않는다(손맛). 밤·새벽·이야기 중, 가만히 서 있을 때만 */
 if(!job.done){job.step(ms);if(job.ready&&!S2){S2=job.scene;S2.time=undefined}if(!job.done&&!(here&&S2))return;if(!here)return}
 early();if(sc==='market')people();bake(here?2.5:5)}
// ───────── 자리표
const M=k=>{const L=F.LAY[k],[mx,my]=L.my,ty=my+77,ph=k==='phone';let n=0;
 const Q={name:'market'+k,W:L.W,H:L.H,tc:mx,ty:my,k:2.4,obj:[],lanes:[L.lane],sellers:[],boss:{x:L.cook[0],y:L.cook[1]},block:()=>false,rows:[],
  front:[{x:mx-70,y:ty+20},{x:mx+18,y:ty+20}],back:{x:mx+70,y:ty+20},me:{x:mx-26,y:ty+15},share:[{x:mx-34,y:my+204},{x:mx+34,y:my+208}],stall:{x:mx,y:ty+47,w:214},
  counter:{x:mx,gap:48,get y(){return my+4000+400*(n=(n+1)%200)}},       // 손님마다 다른 가로띠 번호: pt() 가 이 번호로 보이는 사람을 찾는다
  get coin(){const h=K&&K.HP.mkcoin;return h?{x:K.VIEW.x+h.x,y:K.VIEW.y+h.y+20}:{x:mx-60,y:ty+20}},
  get focus(){const H=K&&K.L?K.L.H:360;return {x:L.W/2,y:ph&&H<L.core[1]?L.pad[1]+(L.core[1]-H)*.29+H/2:L.H/2}}};return Q};
MAP.marketPc=M('pc');MAP.marketPhone=M('phone');
const map=()=>kind()==='phone'?MAP.marketPhone:MAP.marketPc;
// ───────── 손님: [좌판 가운데에서 가로, 차양에서 발끝까지, 몸짓 둘]
const SPOT={pc:[[56,188,'side','look'],[-44,204,'sideR','lookR'],[-97,138,'lean','lean'],[10,214,'side','lookR'],[106,206,'side','look'],[-98,206,'sideR','lookR'],[146,180,'side','look'],[-150,176,'sideR','lookR']],
 phone:[[56,188,'side','look'],[-44,204,'sideR','lookR'],[-97,138,'lean','lean'],[10,222,'side','lookR'],[104,206,'side','look'],[-100,212,'sideR','lookR'],[80,256,'side','look'],[-72,256,'sideR','lookR']]};
const KID=n=>(CAST[n].leg??9)<6,OLD={granny:1},hs=s=>{let h=7;for(let i=0;i<s.length;i++)h=h*31+s.charCodeAt(i)|0;return Math.abs(h)};
const spotPose=n=>OLD[n]?'sit':KID(n)?'petL':'side',ACT=[],BY={};
const sitting=p=>/^(sit|chin|pet|eat)/.test(p||''),topOf=a=>(KID(a.n)?44:50)-(sitting(a.pose)?9:0);
function place(a,c){const l=SPOT[kind()],used=ACT.filter(o=>o!==a&&o.st!=='out').map(o=>o.s),h=hs(a.n),ord=OLD[a.n]?[1,3]:KID(a.n)?[4,3,1]:c.who==='boss'?[0,3]:c.contest||c.pick?[0,3,1,4]:h%2?[1,0,2,3]:[0,2,1,3];
 const s=[...ord,0,1,3,2,4,5,6,7].find(i=>!used.includes(i)&&!K.NP.some(p=>Math.abs(p.x-map().tc-l[i][0])<30&&Math.abs(p.y-map().ty-l[i][1])<34)),q=l[s==null?3:s],m=map();a.s=s==null?-1:s;a.tx=m.tc+q[0]+(s==null?(h%50)-25:0);a.ty=m.ty+q[1]+(s==null?20:0);a.wp=s===1&&OLD[a.n]?'sit':s===4&&KID(a.n)?'petL':q[2+(h>>3)%2];if(a.wp==='petL')a.ty=m.ty+212;ask(a.n,a.wp)}
function enter(c){const n=who(c.who),m=map(),V=K.VIEW,a={c,n,st:'in',pose:'',t:0,v:70,ph:hs(n)%9};place(a,c);if(n in(CLUE[S2&&S2.day]||{})&&c.st==='visit'){a.wp='hold';a.tx=m.tc+34;a.ty=m.ty+204;ask(n,'hold')}const l=a.tx<m.tc,cook=n==='cook'&&S2&&S2.people.find(p=>p.n==='cook');
 const np=K.NP.find(p=>who(p.w)===n);a.x=np?np.x:cook?cook.x:l?V.x-26:V.x+K.L.W+26;a.y=np?np.y:cook?cook.y:m.ty+236;if(!cook&&!np&&Math.abs(a.tx-a.x)>330)a.x=a.tx+(l?-330:330);askW(n);ACT.push(a);return a}
const bandOf=c=>Math.round((c.y-map().ty-4000)/400);
function sync(dt){const m=mk(),cu=K.cust,sc=G().scene;if(sc!=='market'||!m){ACT.length=0;return}
 // 곧 올 손님은 미리 걸어 들어온다
 if(m.ph==='sell'&&!K.RUN&&!K.DLG.length)for(const o of m.q){if(o.at-m.t>3.6)break;if(o.who&&!ACT.some(a=>a.src===o)&&ACT.length<12){const a=enter({who:o.who,contest:o.contest,pick:o.pick});a.src=o;a.c=null}}
 for(const c of cu){let a=ACT.find(q=>q.c===c);if(!a){a=ACT.find(q=>q.src&&!q.c&&!m.q.includes(q.src)&&q.src.who===c.who)||null;if(a){a.c=c}else if(c.y<3000){a={c,n:who(c.who),st:'in',x:K.VIEW.x-26,y:c.y,tx:c.x,ty:c.y,wp:'',pose:'',s:-2,t:0,v:90,ph:0};if(c.x-a.x>330)a.x=c.x-330;ACT.push(a)}else a=enter(c);
   if(c.st==='stay'&&!c.box&&!c.walker&&c.y<3000){const ph=kind()==='phone';a.tx=map().tc+(ph?4:-72);a.ty=map().ty+(ph?264:236)}
   if(c.walker){a.tx=map().tc-66;a.ty=map().ty+226;a.y=a.ty;a.wp='sideR';a.s=-2;a.x=K.VIEW.x-26}if(c.box){a.s=-2;a.tx=map().tc+(kind()==='phone'?120:134);a.ty=map().ty+214;a.wp='joy2'}}
  if(c.y>3000)BY[bandOf(c)]=a;
  if(c.st==='visit'){if(c.out&&!a.got){a.got=1;a.st='got';a.t=.62;ask(a.n,'hug');ask(a.n,'lift')}continue}
  if(c.got&&!a.got){a.got=1;a.st='got';a.t=0;ask(a.n,'joy')}
  else if((c.st==='leave')&&a.st!=='got'&&a.st!=='out'&&a.st!=='sad'){a.st=c.saidNo||c.preview||c.walker===0||c.pick||c.box===0?'out':'sad';a.t=0;if(a.st==='out')leave(a)}}
 for(let i=ACT.length-1;i>=0;i--){const a=ACT[i],c=a.c;a.t+=dt;
  if(a.src&&!c&&!m.q.includes(a.src)&&a.t>6&&a.st!=='out')leave(a);           // 오지 않게 된 손님은 돌아선다
  if(c&&!cu.includes(c)&&a.st!=='out'&&a.st!=='got'&&a.st!=='sad')leave(a);
  if(a.st==='in'||a.st==='out'){const late=c&&(c.st==='ask'||c.st==='visit'),dx=a.tx-a.x,dy=a.ty-a.y,d=Math.hypot(dx,dy),v=(a.st==='out'?72:late?135:m.ph==='prep'?80:86)*dt;if(d<=v){a.x=a.tx;a.y=a.ty;if(a.st==='out'){ACT.splice(i,1);continue}a.st='wait';a.t=0}else{a.x+=dx/d*v;a.y+=dy/d*v;a.fl=dx<0;a.walk=1}}
  if(a.st==='wait'){a.walk=0;a.pose=c&&c.hand?'reach':c&&c.pose==='up'?(Math.floor(tm*3)%2?'joy':'joy2'):a.wp;if(a.cl>0)a.pose=Math.floor(tm*7)%2?'clap0':'clap1'}
  else if(a.st==='got'){a.walk=0;const stay=c&&cu.includes(c)&&c.st==='stay'||a.gu&&K.RUN;a.pose=a.t<.62?'reach':a.t<1.05?'hug':a.t<1.9||stay?'lift':'lift';if(a.t>1.9&&!stay)leave(a)}
  else if(a.st==='sad'){a.walk=0;a.pose='sad';if(a.t>1.1){leave(a);a.blue=1}}}}
function leave(a){const l=a.x<map().tc;a.st='out';a.t=0;a.tx=l?K.VIEW.x-34:K.VIEW.x+K.L.W+34;a.ty=map().ty+240;if(Math.abs(a.tx-a.x)>420)a.tx=a.x+(l?-420:420)}
// 효과 자리: 규칙용 자리(가로띠) → 보이는 사람 자리. 밭 좌표는 그대로 둔다
function pt(x,y){if(!(y>3000)||!K)return [x,y];const b=Math.ceil((y-map().ty-4040)/400),a=BY[b];if(!a)return [map().tc,map().ty+190+(y-map().ty-4000-b*400)];const dx=a.c?x-a.c.x:0;return [a.x+Math.max(-30,Math.min(30,dx)),a.y+(y-(map().ty+4000+b*400))]}
// ───────── 사람 그리기(장면 안, 발 높이 차례)
function mood(g,a,X,Y){const f=F.Fx.f,h=topOf(a),at=(c,x,y)=>c&&g.drawImage(c,Math.round(x-c.width/2),Math.round(y-c.height/2)),sd=X<map().tc?1:-1;
 if(a.st==='got'&&a.t>.95)for(const [dx,dy,d,b] of [[4,-6,0,1],[20,2,.14,0],[17,-14,.28,0]]){const k=(a.t-.95-d)/.8;if(k>0&&k<1)at(b?f.heart[Math.min(3,Math.floor(k*7))]:f.heartS[k<.25||k>.85?0:1],X+dx*sd+Math.sin(k*6)*2,Y-h-(a.c&&a.c.got?22:4)+dy-k*15)}
 const s=a.st==='sad'?a.t:a.blue>0?9:-1;if(s>=0){const q=Math.min(1,s*6);at(f.cloud,X,Y-h-6-q*4);g.fillStyle='#5c79b8';for(let i=0;i<4;i++){const k=(tm*2.2+i*.37)%1;g.fillRect(Math.round(X-9+i*6),Math.round(Y-h+1+k*9),1,3)}}}
function fig(a,x,y,o){o=o||{};const br=(tm+(a.ph||0))%2.4>1.25?1:0;let f,fl=false;
 if(a.walk){const w=walkSide(a.n),v=a.st==='out'?72:86;f=w[Math.floor((tm+(a.ph||0))*Math.min(14,v/24*6*.62))%6];fl=!!a.fl}else{let p=a.pose||'';if(!cache[a.n+'/'+p]&&p){ask(a.n,p);p=cache[a.n+'/']?'':p}const q=actorP(a.n,p);f=((tm+(a.ph||0))%4.3<.13?q.blink:q.idle)[br]}
 const c=f.c,X=Math.round(x),Y=Math.round(y);
 return {live:1,f:o.f?1:0,y:y,shadow:g=>{const s=f.sh||actorP(a.n,'').idle[0].sh;if(!s)return;if(fl){g.save();g.translate(X+24,Y);g.scale(-1,1);g.drawImage(s,0,0);g.restore()}else g.drawImage(s,X-24,Y)},
  draw:g=>{if(a.cush)g.drawImage(cush(),X-15,Y-5);const d=o.dy||0,k=o.bold?F.bold(c):c;if(fl){g.save();g.translate(X+24,Y-PF-d);g.scale(-1,1);g.drawImage(k,0,0);g.restore()}else g.drawImage(k,X-24,Y-PF-d);if(o.after)o.after(g,X,Y-d)}}}
let cuC=null;const cush=()=>cuC||(cuC=Jang.cushion('red').cv()),umC={},umb=i=>{const r=['red','sky','must','purple','green'][i%5];return umC[r]||(umC[r]=Jang.umbrella(r).cv())};
const memo={},once=(k,f)=>memo[k]||(memo[k]=f());
// 좌판 위 그릇: 남은 단이 줄면 그림도 준다. 다 나가면 빈 그릇
function dish(t,n){const v=vg(t),box=v!==t,lv=n<=0?0:n===1?1:n<4?3:5;return once('di'+t+lv+herbOK(),()=>{const keep=Goods[v];try{if(!lv)Goods[v]=()=>new F.Px(1,1);if(Jang.heap&&(v==='spinach'||v==='naengi'||v==='radish'&&!box&&lv))return Jang.heap(v,lv||5).cv();return lv?F.heap(v,lv===1?1:8,3,46).cv():(()=>{const s=new F.Px(62,49);s.blit(Goods.basket(46),6,16);return s.outline().cv()})()}finally{Goods[v]=keep}})}
const inv=t=>K.inv(t);
const slotOf=(m,t)=>{const f=(m.front||[]).indexOf(t);return f>=0?f:2};
function rival(m){if(!m||m.ph!=='sell'||m.kind||K.DLG.length||K.RUN)return -1;const l=ACT.filter(a=>a.c&&a.st==='wait'&&a.c.st==='ask'&&(a.c.pick||a.c.contest&&m.cres&&a.c.contest===m.cres.pid));return l.length>1&&l[0].c.want===l[1].c.want?slotOf(m,l[0].c.want):-1}
function deck(g,i,x,ty){const pk=S2.pick,dm=pk!==undefined&&pk!==i&&!!K.modal;/* 두 손님이 같은 것을 기다릴 때는 솟기만, 고르는 창에서는 나머지를 흐리게 */const S=G(),m=mk();if(!m)return;const l=K.SELL.filter(t=>inv(t)>0&&!(m.front||[]).includes(t)),t=i<2?(m.front||[])[i]:l[0],n=t?(i<2?inv(t):l.reduce((a,k)=>a+inv(k),0)):0,pr=m.press&&m.press.k===i?Math.min(3,2+m.press.t*3):0;
 g.fillStyle='#7f4b38';g.fillRect(x-24,ty+19,50,3);{const q=dish(t||'jjokpa',n);g.drawImage(dm?F.dim(q):q,x-31,ty-24-Math.round(pk===i?3:Math.max(pr,ACT.some(a=>a.st==='got'&&a.t<.5&&a.c&&a.c.got&&a.c.got!==1&&slotOf(m,a.c.got)===i)?4:0)))}
 if(i===2&&l[1])g.drawImage(once('gd'+l[1]+herbOK(),()=>Goods[vg(l[1])]().cv()),x-2,ty-22);
 const rv=t&&i<2?(m.resv===t?1:0)+(m.cres&&m.cres.t===t?1:0):0;if(rv&&n>0&&n<=rv){g.fillStyle='#8f2638';g.fillRect(x-21,ty+12,43,4);g.fillStyle='#df5043';g.fillRect(x-20,ty+13,41,2);g.fillRect(x-4,ty+11,8,6);g.fillStyle='#ffab7d';g.fillRect(x-3,ty+12,3,2)}} // 맡아 둔 마지막 한 단: 빨간 끈
let GU='';
// 점 그림 물건(좌판에서도 알아보게 작게): 18일 쪽지 사정의 꼬리표, 손님이 들고 온 단서
const PC={k:'#3d2027',r:'#df5043',R:'#8f2638',w:'#fff7e2',s:'#8fc4e0',b:'#7f4b38',B:'#b5764a',y:'#f3c24f',g:'#3fa551',n:'#34467f',p:'#ee92ac',c:'#dcc4a4'},
 PXS={cane:['..kkkk..','.kBBBBk.','.kBkkBk.','..k.kBk.','....kBk.','....kBk.','....kBk.','....kBk.','....kBk.','.....k..'],
 ball:['....kk....','...kwwk...','..kwwwwk..','.kwwwwwwk.','.kwnnnnwk.','kwwnnnnwwk','kwwnnnnwwk','.kkkkkkkk.'],
 med:['..kkkk..','..kwwk..','..kkkk..','.kBBBBk.','.kwwwwk.','.kwrrwk.','.kwrrwk.','.kwwwwk.','.kBBBBk.','..kkkk..'],
 chi:['.....kk.','....kggk','...kgkk.','..krrk..','.krwrrk.','.krrrrk.','.krrrk..','krrrk...','krkk....','kk......'],
 home:['....kk....','...krrk...','..krrrrk..','.krrrrrrk.','krrrrrrrrk','.kwwwwwwk.','.kwBBwswk.','.kwBBwwwk.','.kkkkkkkk.'],
 lens:['.kkkk...kkkk.','ksswsk.ksswsk','kswssskkswssk','ksssskkkssssk','.kkkk...kkkk.'],
 rice:['...kkkkkk..k.','.kkwwwwwwkk..','kwwwwwwwwwwk.','kkkkkkkkkkkk.','ksssswwssssk.','.ksssssssssk.','..ksssssssk..','...kkkkkkk...'],
 chilibag:['kkkkkkkkkk','kwwwwwwwwk','kkkkkkkkkk','krrrrrrrrk','krrkkkgrrk','krrkyykrrk','krrrkkkrrk','krrrrrrrrk','krrrrrrrrk','.kkkkkkkk.'],
 apr:['.kkkkkkkkk.','kpwpwpwpwpk','kwppppppppk','kppppkkpppk','kpppkwwkppk','kppppkkpppk','.kppppppppk','..kkkkkkkk.'],
 boot:['.kkkkk...','.kyyyk...','.kyyyk...','.kyyyk...','.kyyykkk.','.kyyyyyyk','.kyyyyyyk','.kkkkkkkk']},
 px=(k,z)=>once('px'+k+(z||1),()=>{const R=PXS[k],q=z||1,c=document.createElement('canvas');c.width=Math.max(...R.map(r=>r.length))*q;c.height=R.length*q;const g=c.getContext('2d');R.forEach((r,y)=>[...r].forEach((h,x)=>{if(PC[h]){g.fillStyle=PC[h];g.fillRect(x*q,y*q,q,q)}}));return c});
const TAG={father:'cane',stand:'ball',cough:'med',guest:'chi',next:'home'},CLUE={18:{unclehat:'lens',fish:'rice',scarf:0/* 그림이 약병을 쥐고 있다 */,junho:'chilibag',lady:'apr'},13:{bride:'boot'}};
let ordM=null,ordL=[],bagPick='';const orders=()=>{const m=mk();if(!m||m.kind!=='order'||!window.TBStory)return [];if(ordM!==m){ordM=m;const q=window.TBStory.market(G());ordL=q&&q.orders||[]}return ordL};
function bag(g,i,c,x,y){const o=orders()[i],up=o&&bagPick===o.id,b=bagPick&&!up?F.dim(c):c,t=o&&px(TAG[o.id]||'med'),Y=y-(up?5+Math.round(Math.sin(tm*4)):0);g.drawImage(b,x,Y);if(!t)return;const w=t.width+4,h=t.height+4,X=x+19,T=Y+22;g.fillStyle='#3d2027';g.fillRect(X,T,w,h);g.fillStyle='#fff7e2';g.fillRect(X+1,T+1,w-2,h-2);g.drawImage(t,X+2,T+2)}
const DK={v:0,s:null};
// 18일에 고른 간판: 붓질이 끝나고 달 때(#sign_up)부터 좌판 앞에. 조금 기울었다
let BD=null,bd='';function board(){const k=G().sign|0,R=K.RUN;if(!k||[...K.DLG,...(R&&R.q||[])].some(q=>q.k==='cue'&&q.id==='sign_up'))return null;const I=window.FarmArt&&window.FarmArt.Items;if(bd!==k&&I){const c=I.sign(k-1).cv(),q=document.createElement('canvas');q.width=c.width;q.height=c.height+4;const g=q.getContext('2d');for(let i=0,n=4,w=Math.ceil(c.width/n);i<n;i++)g.drawImage(c,i*w,0,w,c.height,i*w,i,w,c.height);BD=q;bd=k}return BD}
function draw(lx,ox,oy,dt){tm+=dt||0;const L=K.L,V=K.VIEW;if(!S2||feastOn()){loading(lx);return}const S=G(),m=mk(),s=S2,cam=[V.x-ox,V.y-oy],mkOn=S.scene==='market';
 sync(dt);s.cam=cam;s.deck=deck;s.board=board();s.quiet=1;{const dk=mkOn?!!(m&&m.ph==='prep'):S.scene==='dawn';if(dk||DK.s!==s){DK.v=dk?1:0;DK.s=s}else DK.v=Math.max(0,DK.v-(dt||0)/2.6);s.mix=DK.v>0?DK.v:1;s.time=DK.v>0?'night':m&&m.ph&&m.ph!=='prep'&&m.ph!=='sell'?'dusk':undefined}/* 장 열기 전은 캄캄한 새벽, 장을 열면 밝아지고, 끝나면 노을 */{const o=K.modal;s.pick=o&&o.k==='pick'||!o&&rival(m)>=0?!o?rival(m):o.slot:o&&o.k==='back'?2:m&&m.press&&m.press.t>.1?m.press.k:undefined}s.noMag=!!(m&&(m.mag||m.st&&m.st.mag));const D=[],here=new Set(),big=K.modal&&['guest','order','hand','gift'].includes(K.modal.k);
 for(const a of ACT){here.add(a.n);const c=a.c;if(big&&c&&c.st==='visit'||c&&K.bigIs(c.who))continue;const wait=a.st!=='in'&&a.st!=='out';a.cush=a.wp==='sit'&&wait;const hop=a.st==='got'&&a.t>1.05&&a.t<1.5?Math.sin((a.t-1.05)/.45*Math.PI)*8:c&&c.hop>0?Math.max(0,Math.sin(c.hop*12)*4+2):0,sh=c&&c.shake>0?Math.sin(tm*50)*2:0;
  D.push(fig(a,a.x+sh,a.y,{f:wait,bold:wait,dy:Math.round(hop),after(g,X,Y){if(c&&c.hatB)ART.bundle(g,c.hatB,X-14,Y-topOf(a)-22,2);if(c&&c.box)ART.box(g,X+2,Y+3);const cl=(CLUE[S2.day]||{})[a.n];if(cl&&a.st!=='got'&&a.st!=='out'){const q=px(cl);g.drawImage(q,Math.round(a.walk?X+(a.fl?-12:2):X-q.width/2),Y-(KID(a.n)?15:19)-(q.height>>1)+(a.walk?4:0))}mood(g,a,X,Y);if(c&&c.hand)ART.icon(g,'hand',X-9,Y-topOf(a)-20+Math.round(Math.sin(tm*5)*2),2);if(DAYU())g.drawImage(umb(a.ph),X-14,Y-(KID(a.n)?35:46)-18+(sitting(a.pose)?7:0));if(a.st==='got'&&a.t>.6&&a.t<1.9&&c&&c.got&&c.got!==1)ART.bundle(g,c.got,X-14,Y-(a.t<1.05?36:topOf(a)+22),2)}}))}
 if(m&&m.kind==='feast')for(const w of K.WALK)if(!/^v\d/.test(w.who))D.push(fig({n:who(w.who),walk:1,ph:w.t%1*0+hs(w.who)%9},w.x,w.y));   // 23일 꽃길: 다 같이 마당으로
 {const O=orders(),o=K.modal;s.gone=O.map(q=>!!m&&(m.od||[]).includes(q.id));bagPick=o&&o.k==='order'&&o.O&&o.O[o.i]?o.O[o.i].id:'';s.bag=bag}
 // 이야기 인물
 for(const p of K.NP){const n=who(p.w==='guest'?K.spriteOf(p.w):p.w);if(!p.call&&here.has(n)||p.al<.05)continue;here.add(n);const go=p.path&&p.path.length,f=fig({n,walk:go&&p.dir>1,fl:p.dir===3,pose:!go&&p.dir===2?'sideR':!go&&p.dir===3?'side':'',ph:hs(n)%9},p.x+(S2.day===23?(p.x<map().tc?-62:62):0),S2.day===23&&Math.abs(p.x-map().tc)<90?Math.min(p.y,map().ty+182):p.y,{f:!go,bold:!go});askW(n);if(p.al<1){const f0=f.draw;f.draw=g=>{g.globalAlpha=p.al;f0(g);g.globalAlpha=1}}D.push(f)}
 if(K.modal&&K.modal.k==='guest'&&!K.cust.length)here.add(K.modal.g.id==='baker'?'uncle':'g1');   // 손님 창의 큰 인물이 곧 그 사람: 뒤 그림에는 세우지 않는다
 if(GU&&!(K.modal&&K.modal.k==='guest')){ACT.push({n:GU,st:'got',t:.62,x:map().tc+16,y:map().ty+196,s:-2,pose:'hug',wp:'',ph:1,gu:1});GU=''}if(K.modal&&K.modal.k==='guest'&&!K.cust.length)GU=K.modal.g.id==='baker'?'uncle':'g1';
 // 23일 돗자리: 지나가던 사람들이 둘러앉아 한 숟갈씩. 꽃길이 시작되면 같이 일어난다
 if(m&&m.kind==='feast'&&S2.day===23&&!K.WALK.some(w=>!/^v\d/.test(w.who)))for(const [n,dx,dy,p] of MAT){if(here.has(n)&&n!=='v3')continue;here.add(n);D.push(fig({n,pose:p,cush:1,ph:hs(n)%9},map().tc+dx,map().ty+dy,{f:1,bold:1}))}
 const vm=K.viewMk();if(vm){const c=map();D.push(fig({n:'clerk',pose:'',ph:3},c.share[0].x-46,c.share[0].y,{f:1,bold:1}))}
 for(const p of s.people)p.off=p!==s.clerk&&(here.has(p.n)||K.bigIs(p.n))||p===s.clerk&&(vm||K.modal&&K.modal.k==='guest');
 const pl=K.plyr;s.clerk.mx=mkOn&&pl?Math.round(pl.x-map().me.x):0;s.clerk.base=m&&m.mag&&m.mag.st==='hold'?'oh':ACT.some(a=>a.c&&a.c.st==='wait')?'look':ACT.some(a=>a.st==='got'&&a.t<.6)?'give':ACT.some(a=>a.st==='got'&&a.t<1.6)?'hold':ACT.some(a=>a.st==='sad')?'oh':undefined;if(s.clerk.base&&!cache['clerk/'+s.clerk.base]){ask('clerk',s.clerk.base)}
 s.dyn=D;s.top=top;const e=lx.getTransform();s.draw(lx,tm,L.W,L.H);lx.setTransform(e);lx.globalAlpha=1}
const DAYU=()=>S2&&S2.day===13;
function loading(g){const L=K.L,w=Math.min(160,L.W*.6),x=Math.round((L.W-w)/2),y=Math.round(L.H/2);if(ART.backdrop)ART.backdrop(g,L.W,L.H);else{g.fillStyle='#2b1b2c';g.fillRect(-4,-4,L.W+8,L.H+8)}K.tx('장터로 가는 길…',L.W/2,y-L.f.m*1.8,L.f.m,'#f8ecd2','center',{ol:'#2b1b2c'});const q=(tm*.6)%1;g.fillStyle='#5c3330';g.fillRect(x,y,w,6);g.fillStyle='#f3c24f';g.fillRect(x+Math.round(q*(w-30)),y+1,30,4)}
// ───────── 말풍선: 찾는 채소 그림. 급하면 빨간 테두리. 숫자·물음표 없음
const bub=(w,hot,tl,say)=>once(['bb',herbOK(),w,hot,tl,say].join(),()=>(say?UI.say(w,tl):UI.bubble(vg(w),hot,tl)).cv());
let TELL=null;const tell=c=>{if(c&&c.line&&(!TELL||TELL.c!==c))TELL={c,t:tm};return !!(c&&c.line)};
// 돌아서며 하는 말: 한 번에 한 사람만(글이 겹치지 않게)
const bye=(c,t)=>{if(!t||TELL&&TELL.bye||!ACT.some(a=>a.c===c))return;c.line=t;c.told=1;TELL={c,t:tm,bye:1}};
const tap=(x,y)=>{const a=ACT.find(a=>a.c&&a.c.st==='ask'&&Math.abs(a.x-x)<20&&y<a.y+4&&y>a.y-topOf(a)-44);return !!a&&tell(a.c)};
// 말풍선끼리, 말풍선과 남의 얼굴이 겹치면 옆으로 조금 민다. 선 사람이 바뀔 때만 다시 잰다
let bk0='';function spread(){const l=ACT.filter(a=>a.st==='wait'&&a.c&&(a.c.want||a.c.say)&&['ask','wait','walk'].includes(a.c.st)),k=l.map(a=>a.n+a.s).join();if(k===bk0)return;bk0=k;const put=[];for(const a of l.sort((p,q)=>p.y-q.y)){const y=a.y-topOf(a)-38,lean=a.wp==='lean'?-30:0;let best=1e9,bd=0;for(const d of [0,-10,10,-20,20]){let e=Math.abs(d)*6;const x=a.x-18+lean+d;for(const p of put)e+=Math.max(0,Math.min(x,p[0])+36-Math.max(x,p[0]))*Math.max(0,Math.min(y,p[1])+38-Math.max(y,p[1]));for(const o of l)if(o!==a)e+=1.5*Math.max(0,Math.min(x+36,o.x+11)-Math.max(x,o.x-11))*Math.max(0,Math.min(y+36,o.y-topOf(o)+24)-Math.max(y,o.y-topOf(o)));if(e<best){best=e;bd=d}}a.bd=bd;put.push([a.x-18+lean+bd,y])}}
// 덤·박수 같은 짧은 말: 앞 말이 끝나면 차례로(두 줄까지, 3초 지나면 버린다)
const SQ=[],say=(c,t)=>{if(!c||!t)return;if(TELL&&TELL.bye){if(SQ.length<2)SQ.push([c,t,tm]);return}bye(c,t)};
function top(g){K.mkExtras();/* 자리 간판·구경꾼은 말풍선 아래 */if(K.modal&&['guest','order','taste','hand','gift'].includes(K.modal.k))return;/* 손님 창이 뜨면 뒤의 말풍선은 접는다 */while(SQ.length&&!(TELL&&TELL.bye)){const [c,t,a]=SQ.shift();if(tm-a<3)bye(c,t)}spread();let last1=null;const BL=[];const V=K.VIEW,L=K.L;if(TELL&&(tm-TELL.t>(TELL.bye?1.7:2.4)||!TELL.bye&&(TELL.c.st==='leave'||TELL.c.got)||!ACT.some(a=>a.c===TELL.c)))TELL=null;
 if(!TELL){const a=ACT.find(a=>a.c&&a.c.line&&!a.c.told&&a.st==='wait'&&a.c.st==='ask');if(a){a.c.told=1;tell(a.c)}}for(const a of ACT){const c=a.c;if(!c)continue;const bb=TELL&&TELL.bye&&TELL.c===c;if(!bb&&(!(c.want||c.say)||!['ask','wait','walk'].includes(c.st)||a.st==='got'||a.st==='out'))continue;if(c.st==='walk'&&a.st==='in')continue;
  if(TELL&&TELL.c===c){last1=()=>{const b=once('ln'+c.line,()=>UI.line(c.line,0).cv());const X=Math.max(V.x+3,Math.min(V.x+L.W-b.width-3,Math.round(a.x-b.width/2))),Y=Math.round(a.y-topOf(a)-b.height+(DAYU()?-15:0)+2);g.drawImage(b,X,Y)};const bw=Math.min(100,c.line.length*8+16);TELL.r=[Math.max(V.x+bw/2+3,Math.min(V.x+L.W-bw/2-3,a.x)),a.y-topOf(a)-44,bw,44];continue}
  if(TELL&&TELL.r&&TELL.c!==c&&Math.abs(a.x-TELL.r[0])<TELL.r[2]/2+16&&a.y-topOf(a)-40<TELL.r[1]+TELL.r[3]&&a.y-topOf(a)>TELL.r[1])continue;   // 말하는 동안 가리는 그림은 잠깐 접는다
  const hot=c.st==='ask'&&!c.preview&&c.pat/(c.pat0||9)<.35?1:0,ln=a.wp==='lean'&&a.st==='wait',b=bub(c.say||c.want,hot,ln?6:0,!!c.say),x=Math.round(a.x-b.width/2+1+(ln?-30:0)+(a.bd||0)),y=Math.round(a.y-topOf(a)-b.height+(DAYU()?-15:0)+2+(Math.sin(tm*2.2+a.ph)>.3?-1:0)-(c.hop>0?4:0));
  BL.push({b,x:Math.max(V.x+3,Math.min(V.x+L.W-b.width-3,x)),y,pv:c.preview,pri:(c.st==='ask'?1e4:0)+(hot?5e3:0)+a.y})}
 // 말풍선이 겹치면 앞줄(찾는 중인 손님, 아래쪽)만 온전히 그리고 뒤는 작은 점으로 줄인다. 누르는 자리는 손님 그대로
 BL.sort((p,q)=>q.pri-p.pri);const OK=[],DOT=[];for(const o of BL){const w=o.b.width,h=o.b.height;if(OK.some(r=>o.x<r.x+r.b.width-5&&o.x+w>r.x+5&&o.y<r.y+r.b.height-5&&o.y+h>r.y+5))DOT.push(o);else OK.push(o)}
 for(const o of DOT){const cx=Math.round(o.x+o.b.width/2),cy=Math.round(o.y+o.b.height-9);g.fillStyle='#3d2027';g.fillRect(cx-4,cy-3,8,6);g.fillRect(cx-3,cy-4,6,8);g.fillStyle='#fff7e2';g.fillRect(cx-3,cy-2,6,4);g.fillRect(cx-2,cy-3,4,6)}
 for(const o of OK.reverse()){g.globalAlpha=o.pv?.75:1;g.drawImage(o.pv?F.dim(o.b):o.b,o.x,o.y);g.globalAlpha=1}if(last1)last1()}
// 같은 한 단을 기다리는 두 사람: 말풍선 사이를 짚끈으로 잇는다
function rope(g,x0,y0,x1,y1,t){for(const [c,w] of [['#3d2027',4],['#f3c24f',2]])for(let x=Math.round(x0);x<=x1;x+=2){const q=(x-x0)/Math.max(1,x1-x0),y=Math.round(y0+(y1-y0)*q+Math.sin(q*Math.PI)*(9+Math.sin(t*4)*2));g.fillStyle=c;g.fillRect(x-w/2,y-w/2,w>2?4:((x>>2)%2?2:1),w)}}
// ───────── 장면 위 안내(세상 좌표): 덤 고리·까치·짝 끈·첫 손님 화살표
function world(lx){if(!S2)return;const m=mk(),M2=map(),S=G(),ck=K.clock,ab=b=>b.y-54;if(!m||m.ph!=='sell')return;
 {const cs=ACT.filter(a=>a.c&&a.c.contest&&m.cres&&a.c.contest===m.cres.pid&&a.c.st==='ask'&&a.st==='wait');if(cs.length===2){const [p,q]=cs[0].x<cs[1].x?cs:[cs[1],cs[0]];rope(lx,p.x+10,p.y-topOf(p)-12,q.x-10,q.y-topOf(q)-12,ck)}}
 const c=K.first();if(S.day===3&&m.served<2&&c&&!m.dumHint){const f=m.front.indexOf(c.want);if(f>=0&&inv(c.want)>0){const b=M2.front[f];ART.icon(lx,'arrow',b.x-11,ab(b)-14+Math.round(Math.sin(ck*5)*3),2)}}
 if(m.dumHint&&c&&c.sp==='sunja3'){const f=Math.max(0,m.front.indexOf(c.want)),b=M2.front[f],ph=ck%1.4/1.4;ART.ring(lx,b.x,b.y-18,25,Math.min(1,ph/.8));ART.icon(lx,'hand',b.x-9,ab(b)-10+(ph<.3?0:5),2)}
 if(m.press){const b=M2.front[m.press.k],r=Math.min(1,m.press.t/.4);if(m.press.t>.1)ART.ring(lx,b.x,b.y-18,25,r,r>=1);if(r>=1)ART.icon(lx,'heart',b.x-9,ab(b)-14,2)}
 const g=m.mag;if(g){ART.magpie(lx,g.x,g.y+8,Math.floor(ck*8)%2?'fly0':'fly1',!(g.st==='out'||g.x<g.tx));if(g.st==='hold'){ART.bundle(lx,g.want,g.x-14,g.y+2,2);ART.ring(lx,g.x,g.y,26,.5+.5*Math.sin(ck*5))}}}
// ───────── 화면 틀: 날짜판 · 바구니 칸 · 오늘 온 손님(새 그림). 단추는 게임 것(btn)을 그대로 쓴다
const drop=c=>{const n=document.createElement('canvas');n.width=c.width;n.height=c.height+3;const g=n.getContext('2d');g.drawImage(c,0,3);g.globalCompositeOperation='source-in';g.fillStyle='rgba(40,28,70,.42)';g.fillRect(0,0,n.width,n.height);g.globalCompositeOperation='source-over';g.drawImage(c,0,0);return n};
let kt=0;/* 한 장에 하나만 굽는다: 나머지는 옛것(없으면 다음 장) */const last={},keep=(k,id,f)=>{const o=last[k];if(o&&o.id===id)return o.c;const n=performance.now();if(n-kt<14)return o?o.c:null;const c=drop(f().cv());kt=performance.now();last[k]={id,c};return c};
function day(lx){const S=G(),m=mk();if(!font||!m)return false;const q=m.ph==='prep'?.06:m.ph==='sell'?Math.min(1,.06+m.t/(m.len||60)*.8):.94,c=keep('day',S.day+'/'+Math.round(q*24),()=>UI.day(Math.round(q*24)/24,F.dayName(S.day)));if(c)lx.drawImage(c,8,8);K.area(118,44);K.L.badge={x:8,y:8,w:118,h:44};K.HP.sun={x:26+84*q,y:38};return true}
function dock(lx){const S=G(),m=mk()||{},L=K.L,ks=K.SELL.filter(t=>inv(t)>0).slice(0,8),st=ks.map(t=>[vg(t),Math.min(8,inv(t))]),b=keep('goods',herbOK()+st.join('|'),()=>UI.goods(st));if(!b)return;const n=Math.max(2,Math.min(5,Math.floor((L.W-20-b.width-8)/24))),gw=n*24+12,seen=[];
 for(const w of m.faces||[]){const k=who(w);const i=seen.indexOf(k);if(i>=0)seen.splice(i,1);seen.push(k)}const f=seen.slice(-n),g=keep('gst',n+f.join(),()=>UI.guests(f,Math.max(gw,86),n)),up=K.bump()>0?2:0;if(!g)return;
 const y=L.H-b.height-5,over=b.width+g.width+20>L.W?52:0;lx.drawImage(b,8,y-up);lx.drawImage(g,L.W-g.width-8,L.H-g.height-5-over);K.area(b.width,48);K.area(g.width,47);K.HP.basket={x:8+st.length*16,y:y+30};K.HP.coin=K.HP.mkcoin={x:8+b.width-34,y:y+34}}
const hint=m=>{const S=G();return S.day===3&&m.served<4?'누르면 건네요 · 꾹 누르면 덤':''};
// 오늘 장 사진: 웃는 얼굴 한 줄
const P0=ART.photo;ART.photo=function(g,x,y,w,h,ph,ck){const f=(ph&&ph.f)||[];if(!f.length||!ART.faceS||h<44)return P0(g,x,y,w,h,ph,ck);x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);const R=(c,a,b,d,e)=>{g.fillStyle=c;g.fillRect(a,b,d,e)};R('#3d2027',x-1,y-1,w+2,h+2);R('#fff7e2',x,y,w,h);R('#b5e0ea',x+3,y+3,w-6,h-6);R('#c99a62',x+3,y+h-12,w-6,9);
 for(let i=0;i*9<w-6;i++){R(i%2?'#f3e4c6':'#df5043',x+3+i*9,y+3,Math.min(9,w-6-i*9),6);R(i%2?'#dcc4a4':'#bd343b',x+3+i*9,y+9,Math.min(9,w-6-i*9),1)}const n=Math.min(f.length,Math.floor((w-8)/20)),st=Math.min(27,(w-12)/n);for(let i=0;i<n;i++)ART.faceS(g,f[i],Math.round(x+w/2+(i-(n-1)/2)*st-13),y+h-30-((ph.w||[]).includes(f[i])||(ph.c||[]).includes(f[i])?Math.round(Math.abs(Math.sin((ck||0)*4+i))*2):0))};
window.TBMk={bind(k){K=k},wait:()=>!!K&&(!S2&&(G().scene==='market'||K.viewMk())||feastOn()),tick,draw,world,day,dock,hint,pt,tap,bye,say,get scene(){return S2},get job(){return job},acts:ACT,left:()=>QB.length};
// ───────── 가게 물건 그림(56×42 한 칸, 물건마다 한 번 굽는다). 천·울타리·모자는 사면 게임에 걸리는 모습 그대로
const SHC={},SW=58,SHh=44;
const shopMake={
 pack(t,col){const {Px,P,Goods:Gd}=F1,{poly,rr,rect,ell,rot}=F1._,s=new Px(SW,SHh);
  s.part(poly([[13,5],[43,3],[45,42],[12,42]]),P[col],{r:3,k:1.2,base:.62});s.part(poly([[13,3],[43,1],[43,9],[13,11]]),P[col],{r:1,base:.44});s.box(15,12,27,1,P[col].c[1]);
  s.part(rr(16,14,25,25,4),P.cream,{r:1,base:.9});const v=Gd[t]();s.blit(v,14,11);
  for(const [x,y] of [[48,38],[52,35],[50,41],[54,40],[5,40],[8,37]])s.part(ell(x,y,1.9,1.5),P.brown,{r:1,base:.6});return s.outline()},
 tray(){const {Px,P}=F1,{poly,rr,rect,rot,cap}=F1._,s=new Px(SW,SHh);
  for(const x of [14,29,44]){s.part(poly([[x-7,26],[x+7,26],[x+5,40],[x-5,40]]),P.black,{r:2,base:.5});s.part(rr(x-8,23,16,5,2),P.black,{r:1,base:.7});s.part(rr(x-6,23,12,3,1),P.soil,{r:1,base:.4,line:false});
   for(const [a,b,q,w] of [[-5,16,-.7,6],[5,16,.7,6],[-2.5,11,-.25,5],[3,10,.35,5],[0,17,0,5]])s.part(rot(x+a,b,3.8,w,q),P.lime,{r:2,k:1.8,base:.55,fn:(X,Y)=>Math.abs(X-x-a)<.8?.2:0});}return s.outline()},
 vinyl(){const {Px,P}=F1,{cap,ell,poly}=F1._,s=new Px(SW,SHh);
  s.part(poly([[8,30],[30,20],[52,30],[30,41]]),P.sky,{r:2,base:.78,fn:(x,y)=>(x+y*2)%13<2?.25:0});
  for(const [dy,dx] of [[0,0],[-10,3]]){s.part(cap(13+dx,28+dy,43+dx,18+dy,6,6),P.snow,{r:4,k:1.8,base:.55});s.part(ell(43+dx,18+dy,4,6),P.snow,{r:1,base:.8});s.part(ell(43+dx,18+dy,2,3),P.wood,{r:1,base:.5});s.part(cap(18+dx,23+dy,36+dx,17+dy,.9,.7),P.white,{r:1,base:.95,line:false});s.part(cap(26+dx,18+dy,29+dx,29+dy,1.1,1.1),P.red,{r:1,base:.6,line:false})}return s.outline()},
 cloth(k){const {Px,P}=F1,{poly,rr,or,ell}=F1._,s=new Px(SW,SHh),A={cred:P.red,cblue:P.sky,cflower:P.pink}[k];
  /* 좌판 위에 걸친 천: 윗면은 비스듬, 앞은 물결 단 */
  s.part(rr(10,20,3,22,1),P.wood,{r:1,base:.4});s.part(rr(44,20,3,22,1),P.wood,{r:1,base:.4});
  const st=(x,y)=>k==='cflower'?0:Math.floor((x-(y<17?(x-28)*(17-y)*.018:0))/6)%2;
  const top=poly([[12,5],[45,5],[52,17],[5,17]]),fr=(x,y)=>x>=5&&x<=52&&y>=17&&y<=31+Math.round(Math.abs(Math.sin((x-5)*Math.PI/12))*4);
  for(const [f,b] of [[top,.78],[fr,.55]]){s.part((x,y)=>f(x,y)&&!st(x,y),k==='cflower'?P.cream:A,{r:2,k:.9,base:b,line:false});s.part((x,y)=>f(x,y)&&st(x,y),P.white,{r:2,k:.9,base:b+.12,line:false})}
  if(k==='cflower')for(const [x,y,c] of [[16,10,'pink'],[29,9,'must'],[41,11,'purple'],[11,24,'purple'],[22,26,'red'],[33,23,'pink'],[45,26,'must']]){for(const [a,b] of [[-2,0],[2,0],[0,-2],[0,2]])s.box(x+a-1,y+b-1,2,2,P[c].c[2]);s.box(x-1,y-1,2,2,c==='must'?P.red.c[2]:P.must.c[3]);s.box(x+3,y+2,2,1,P.leaf.c[2])}
  s.box(6,17,46,1,(k==='cflower'?P.pink:A).c[0]);return s.outline()},
 hat(k){const {Px,P}=F1,{ell,rr,or,poly,cap,rect}=F1._,s=new Px(SW,SHh),x0=29;
  /* 짚 머리에 씌운 모자 */
  s.part(ell(x0,29,12,11),P.straw,{r:4,k:1.6,base:.68,fn:(x,y)=>(x*3+y)%7===0?-.12:0});for(const a of [-8,-4,0,4,8])s.part(cap(x0+a*.6,39,x0+a,43,1,.6),P.straw,{r:1,base:.55});
  s.box(x0-6,30,2,3,P.brown.c[0]);s.box(x0+4,30,2,3,P.brown.c[0]);s.box(x0-3,35,6,1,P.red.c[1]);s.box(x0-9,33,3,2,P.pink.c[2]);s.box(x0+6,33,3,2,P.pink.c[2]);
  if(k==='hknit'){s.part((x,y)=>ell(x0,20,14,14)(x,y)&&y<21,P.must,{r:4,k:1.6,base:.6,fn:(x,y)=>x%4===0?-.16:y%4===0?.1:0});s.part(rr(x0-15,19,30,7,3),P.must,{r:2,base:.75,fn:x=>x%3===0?-.22:0});s.part(ell(x0,5,4.6,4.4),P.white,{r:2,base:.75})}
  else{s.part((x,y)=>ell(x0,21,14,13)(x,y)&&y<22,P.red,{r:4,k:1.7,base:.55,fn:x=>Math.abs(x-x0)===7?-.18:0});s.part(poly([[x0-14,20],[x0+15,20],[x0+24,25],[x0+8,26],[x0-13,24]]),P.red,{r:2,base:.42});s.part(ell(x0,8,2,1.6),P.red,{r:1,base:.8});s.part(ell(x0+3,15,4.5,4),P.white,{r:1,base:.9});s.box(x0+2,13,3,4,P.leaf.c[2])}return s.outline()},
 fence(k){const {Px,P}=F1,{rect,poly,cap,rot,ell}=F1._,s=new Px(SW,SHh),B=k==='fpaint'?[P.sky,P.white]:[P.wood,P.straw];
  for(const y of [20,32])s.part(rect(2,y,54,4),B[0],{r:1,base:.5});for(let i=0;i<5;i++){const x=4+i*11;s.part(poly([[x,14],[x+3.5,8],[x+7,14],[x+7,42],[x,42]]),i%2&&k==='fpaint'?B[1]:B[k==='fpaint'?0:1],{r:2,k:1.3,base:.6,fn:(X,Y)=>k!=='fpaint'&&(Y*3+X)%11===0?-.2:0});s.box(x+3,21,1,1,P.brown.c[0]);s.box(x+3,33,1,1,P.brown.c[0])}
  if(k==='fflower'){for(let x=2;x<56;x+=1.2)s.part(ell(x,24+Math.sin(x/5)*7,1.4,1.3),P.leaf,{r:1,base:.4,line:false});for(let i=0;i<13;i++){const x=4+i*4.2,y=24+Math.sin(x/5)*7;s.part(rot(x,y+(i%2?4:-4),3.4,2,i%2?.6:-.6),P.leaf,{r:1,base:.6})}
   for(const [x,y,c] of [[8,29,'pink'],[20,16,'red'],[30,24,'pink'],[40,31,'must'],[50,18,'red']]){for(let i=0;i<5;i++){const a=i*1.257-1.57;s.part(ell(x+Math.cos(a)*2.8,y+Math.sin(a)*2.8,2.1,2.1),P[c],{r:1,base:.7,line:false})}s.box(x-1,y-1,2,2,c==='must'?P.red.c[2]:P.must.c[3])}}return s.outline()},
 go(){const {Px,P}=F1,{poly,rr,rect,ell}=F1._,s=new Px(SW,SHh);s.part(rect(27,20,4,22),P.wood,{r:1,base:.5});s.part(poly([[8,7],[40,7],[51,15],[40,23],[8,23]]),P.straw,{r:2,k:1.2,base:.7,fn:(x,y)=>y%6===0?-.12:0});s.part(poly([[17,16],[25,10],[33,16]]),P.red,{r:1,base:.55});s.part(rect(20,16,11,5),P.cream,{r:1,base:.9});s.box(24,17,3,4,P.brown.c[0]);s.part(ell(29,42,11,2.4),P.grass,{r:1,base:.6});return s.outline()}};
const SHF={jjokpa:()=>shopMake.pack('jjokpa','sky'),yeolmu:()=>shopMake.pack('radish','must'),sangchu:shopMake.tray,vinyl:shopMake.vinyl,go:shopMake.go};for(const k of ['cred','cblue','cflower'])SHF[k]=()=>shopMake.cloth(k);for(const k of ['hknit','hred'])SHF[k]=()=>shopMake.hat(k);for(const k of ['fpaint','fflower'])SHF[k]=()=>shopMake.fence(k);
ART.shopItem=(g,id,cx,y)=>{const c=SHC[id]||(SHC[id]=SHF[id]().cv());g.drawImage(c,Math.round(cx-c.width/2),Math.round(y))};
// 동전 하나 + 숫자(가게 창에서만). al: 'center' 가운데 맞춤, 'right' 오른쪽 맞춤. sz 글자 크기, tx 는 게임의 글자 함수
let CN=null;ART.price=(g,n,x,y,sz,col,al,tx)=>{CN=CN||F1.Goods.coin(5).cv();const w=CN.width+3+String(n).length*sz*.5,X=Math.round(al==='right'?x-w:x-w/2);g.drawImage(CN,X,Math.round(y+(sz*1.02-CN.height)/2));tx(String(n),X+CN.width+3,y,sz,col,'left')};
})();
