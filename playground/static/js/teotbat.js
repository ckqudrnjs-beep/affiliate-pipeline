/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 1장 「겨울 끝 텃밭」 — 위에서 본 넓은 텃밭 마을(카메라가 따라감) + 3·8 오일장.
   파일 넷: teotbat-art.js(작은 그림·소리) → teotbat-draw.js(그리기 표 ART) → teotbat-map.js(지도·자리 표) → 이 파일(규칙·대사·카메라·UI). 그림은 ART.* 로만 그린다.
   기획: /mnt/project-files/5raksil-farm/기획-한장.md. 하루 3분, 1장 = 게임 안 8일(장날 2번), 실제 하루에 게임 3일까지, 안 와도 벌 없음.
   저장: 행동마다 localStorage(tb_save_v1, 판 번호 v), 하루 시작마다 백업(tb_bak_v1), 깨지면 백업으로. 5락실 프로필(nr_bonus.tb)에도 사본 → 복구 코드로 다른 기기에서 이어 함.
   디버그: 주소 끝 #teotbatdebug → window.__tb (bot, fast, poster, go, speed). */
(function(){
'use strict';
const A=window.TBArt,{P,PEOPLE,SND,hash}=A,ART=window.TBDraw||{},MAPS=window.TBMap||{};
const KEY='tb_save_v2',BAK='tb_bak_v2',OLD='tb_save_v1',OLDB='tb_bak_v1',MUTE='tb_mute',V=2,STEP=1/60;   // OLD = 8일판(v1) 기록: 읽기만 하고 지우지 않는다
const LAST=()=>window.TBStory?24:8,ENM=d=>(d||S.day)===1?32:24;   // 이번 장 마지막 날 · 하루 기운(첫날은 넉넉히)
const DEBUG=/teotbatdebug/.test(location.hash);
const KDAY=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const CR={spinach:{n:'시금치',d:0,pr:2},naengi:{n:'냉이',d:0,pr:2},yeolmu:{n:'열무',d:3,pr:3},sangchu:{n:'상추',d:3,pr:2},jjokpa:{n:'쪽파',d:4,pr:3},gamja:{n:'씨감자',d:99,pr:0}};
const SELL=['spinach','naengi','yeolmu','sangchu','jjokpa'],SEEDS=['yeolmu','sangchu','jjokpa'];
const DAYN=['','첫째 날','둘째 날','셋째 날','넷째 날','다섯째 날','여섯째 날','일곱째 날','여덟째 날','아홉째 날','열째 날','열하루째 날','열이틀째 날','열사흘째 날','열나흘째 날','보름째 날','열엿새째 날','열이레째 날','열여드레째 날','열아흐레째 날','스무째 날','스무하루째 날','스무이틀째 날','스무사흘째 날','스무나흘째 날'];
const MARKET=d=>d%5===3,FROST=d=>d===2||d===6;
const PLOT=i=>{const M=FM(),b=M.beds[i<12?0:1],k=i<12?i:i-12,w=M.cell.w,h=M.cell.h,x=b.x+k%b.cols*w,y=b.y+Math.floor(k/b.cols)*h;return {x,y,w,h,cx:x+w/2,cy:y+h/2}},NGS=()=>S.plots.length>12?FM().naengi2:FM().naengi,NG=k=>NGS()[k];   // 밭 칸(0~11 큰 밭, 12~17 셋째 고랑)·냉이 자리는 지도 표에서
const plotAt=(x,y)=>{const M=FM();for(let q=0;q<2;q++){const b=M.beds[q],c=Math.floor((x-b.x)/M.cell.w),r=Math.floor((y-b.y)/M.cell.h);if(c>=0&&c<b.cols&&r>=0&&r<b.n/b.cols&&(!q||S.plots.length>12))return q*12+r*b.cols+c}return -1},ngAt=(x,y)=>NGS().findIndex(n=>Math.hypot((x-n.x),(y-n.y+8)*1.2)<26);
const JO=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-44032;return w+(c>=0&&c<11172&&c%28?a:b)};
// 장터 가게: 씨앗·비닐(쓸 것) + 꾸미기(겉모습만 — 좌판 천·허수아비 모자·울타리). 값은 동전 그림 개수로만 보여 준다(가격표 숫자 없음)
const SHOP=[
 {id:'jjokpa',k:'seed',n:'쪽파 씨',p:3,give:s=>{s.seeds.jjokpa+=4}},
 {id:'yeolmu',k:'seed',n:'열무 씨',p:2,give:s=>{s.seeds.yeolmu+=4}},
 {id:'sangchu',k:'seed',n:'상추 모종',p:2,give:s=>{s.seeds.sangchu+=2}},
 {id:'vinyl',k:'tool',n:'비닐 두 장',p:1,give:s=>{s.vinyl+=2}},
 {id:'cred',k:'cloth',n:'빨간 줄 좌판 천',p:5},{id:'cblue',k:'cloth',n:'파란 줄 좌판 천',p:8},{id:'cflower',k:'cloth',n:'꽃무늬 좌판 천',p:11},
 {id:'hknit',k:'hat',n:'허수아비 털모자',p:3},{id:'hred',k:'hat',n:'허수아비 빨간 모자',p:6},
 {id:'fpaint',k:'fence',n:'색칠한 울타리',p:9},{id:'fflower',k:'fence',n:'꽃 넝쿨 울타리',p:14}];

// ───────── 저장(기록 보호 최우선)
const PLOT0={s:0,c:'',g:0,w:0,q:3,fr:0,cv:0,h:0,th:0,tq:0,lc:0};
// 저장 글: 밭 칸은 기본값과 다른 것만, 자람은 셋째 자리까지, 화면용 값(pop·wig)은 뺀다 → 24일째 18칸도 짧게(프로필 사본 6,000자 한도)
function ser(o){return JSON.stringify(Object.assign({},o,{plots:o.plots.map(p=>{const q={s:p.s,c:p.c,g:Math.round(p.g*1000)/1000};for(const k of ['w','q','fr','cv','h','th','tq','lc'])if((p[k]||0)!==PLOT0[k])q[k]=p[k]||0;return q})}))}
// 지난날의 '오늘 한 번' 표시는 새날에 지운다(고른 것·이야기 표시는 남김)
function tidyEv(){const d=S.day;for(const k of Object.keys(S.ev)){const m=/^(?:(\d+)[a-z]+|(?:in|mk|tired|scl|bm)(\d+))$/.exec(k);if(m&&+(m[1]||m[2])<d)delete S.ev[k]}}
function fresh(){const plots=[];for(let i=0;i<12;i++)plots.push({s:0,c:'',g:0,w:0,q:3,fr:0,cv:0,h:0,th:0,tq:0});
 for(const i of [0,1,2,3])Object.assign(plots[i],{s:2,c:'spinach',g:1});
 return {v:V,n:0,t:Date.now(),ch:1,day:1,f:0,scene:'field',en:32,can:5,plots,ng:[1,1,1],inv:{},seeds:{yeolmu:4,sangchu:4,jjokpa:0},vinyl:0,coins:0,own:{},eq:{cloth:'',hat:'',fence:''},
  ev:{},tut:0,rd:KDAY(),today:[],px:64,py:44,mk:null,kidL:0,hatT:0,
  pick:{},rel:{},memo:[],cook:{},seat:{},sign:0,due:[]}}
const prog=s=>s.day*1000+Math.min(999,s.n||0)+(s.scene==='end'?500:0);
// 장터 단계는 이 목록 하나로만(저장·검사·불러오기 모두 이것을 본다): 새 단계를 넣으면 여기에도 넣어야 저장이 안 깨진다
const MK_PH=['prep','sell','after','photo','shop'];
const SCENES=['field','dawn','market','night','end','title'],isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x),isN=x=>typeof x==='number'&&isFinite(x);
// 모양까지 깊게 본다: 깨진 저장을 불러와 매 프레임 오류 나는 일이 없게(깨졌으면 백업 → 프로필 사본 → 새 판)
function valid(o){try{if(!(isO(o)&&o.v===V&&Number.isInteger(o.day)&&o.day>=1&&o.day<=24&&Array.isArray(o.plots)&&(o.plots.length===12||o.plots.length===18)))return false;
 if(!(isO(o.pick)&&isO(o.rel)&&isO(o.cook)&&isO(o.seat)&&Array.isArray(o.memo)&&Array.isArray(o.due)&&isN(o.sign)))return false;
 if(!o.plots.every(p=>isO(p)&&isN(p.s)&&isN(p.g)&&typeof p.c==='string'))return false;
 if(!(isO(o.inv)&&isO(o.seeds)&&isO(o.eq)&&isO(o.ev)&&isO(o.own)&&isN(o.coins)&&o.coins>=0&&isN(o.en)&&isN(o.can)))return false;
 if(!Object.values(o.inv).every(a=>Array.isArray(a)&&a.length===4&&a.every(isN)))return false;
 if(typeof o.scene!=='string'||!SCENES.includes(o.scene))return false;
 if(o.scene==='market'&&!(isO(o.mk)&&MK_PH.includes(o.mk.ph)&&Array.isArray(o.mk.front)))return false;
 if(o.mk!=null&&!isO(o.mk))return false;if(o.night!=null&&!isO(o.night))return false;if(o.today!=null&&!Array.isArray(o.today))return false;
 return true}catch(e){return false}}
function parse(str){try{const o=JSON.parse(str);if(isO(o)&&isO(o.mk)&&o.mk.ph==='photo')o.mk.ph='shop';if(isO(o)&&o.v===V&&Array.isArray(o.plots))o.plots=o.plots.map(p=>isO(p)?Object.assign({},PLOT0,p):p);/* 사진 3초 사이에 닫힌 저장은 가게부터(동전·날 그대로) */return valid(o)?o:null}catch(e){return null}}
const lsg=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lss=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
function profTb(){try{const b=JSON.parse(lsg('nr_bonus')||'{}');return b&&isO(b.tb)?b.tb:null}catch(e){return null}}
function profCopy(){const t=profTb();return t&&typeof t.s==='string'?parse(t.s):null}
// 8일판(v1) 기록: 새 이야기는 첫째 날부터 새로 하고, 모은 동전과 산·받은 꾸미기만 옮긴다. 옛 기록 자체는 그대로 둔다
function parse1(str){try{const o=JSON.parse(str);return isO(o)&&o.v===1&&isN(o.coins)&&o.coins>=0&&isO(o.own)&&Number.isInteger(o.day)?o:null}catch(e){return null}}
function oldSave(){const t=profTb(),a=[lsg(OLD),lsg(OLDB),t&&t.s,t&&t.o&&t.o.s].map(x=>typeof x==='string'?parse1(x):null).filter(Boolean);return a.length?a.reduce((x,y)=>prog(y)>prog(x)?y:x):null}
function carry(o){const s=fresh(),ids=SHOP.map(i=>i.id);s.coins=Math.min(999,Math.floor(o.coins));for(const k in o.own)if(ids.includes(k)&&o.own[k])s.own[k]=1;if(isO(o.eq))for(const k of ['cloth','hat','fence'])if(s.own[o.eq[k]])s.eq[k]=o.eq[k];if(isO(o.gift))s.gift=Object.assign({},o.gift);s.ev.v1=1;return s}
// 이 기기 저장·하루 시작 백업·프로필 사본 중에서 고른다: 이 기기 것이 멀쩡하면 그것과 프로필 사본 중 더 진행한 쪽, 깨졌으면 백업과 프로필 사본 중 더 진행한 쪽
function loadSave(){const main=parse(lsg(KEY)),bak=parse(lsg(BAK)),pc=profCopy();let pick=main||bak,why=main?'':bak?'bak':'';
 if(pc&&(!pick||prog(pc)>prog(pick)||(prog(pc)===prog(pick)&&(pc.t||0)>(pick.t||0)+5000))){pick=pc;why='profile'}
 if(!pick){const o=oldSave();if(o){pick=carry(o);why='v1'}}
 if(!main&&lsg(KEY))lss('tb_broken_'+Date.now().toString(36),lsg(KEY));   // 깨진 원본은 지우지 않고 따로 남김
 return {s:pick,why}}
let saveErr=0,lastT=0,stale=false;
// 다른 창(탭)이 이 창보다 앞선 기록을 써 두었으면 그 기록(아니면 null). 기록은 절대 뒤로 가지 않는다(BK 12/24)
function diskNewer(){const d=parse(lsg(KEY));return d&&d.t!==lastT&&S&&prog(d)>=prog(S)?d:null}
function goStale(){if(stale)return;stale=true;modal=null}
function save(){if(!S||S._title||stale)return;if(diskNewer()){goStale();return}S.t=Date.now();S.n=(S.n||0)+1;const str=ser(S);if(lss(KEY,str))lastT=S.t;else saveErr++;}
// 다른 창에서 이어 하던 기록을 이 창으로 불러온다(제목 화면부터)
function resumeHere(){const r=loadSave();if(r.s){S=r.s}lastT=(parse(lsg(KEY))||{}).t||0;stale=false;modal=null;DLG.length=0;cust.length=0;S._scene=S.scene;S._title=1;S._has=true;S.scene='title'}
addEventListener('storage',e=>{if(!ov||!S||stale)return;if(e.key===KEY&&e.newValue){const d=parse(e.newValue);if(d&&d.t!==lastT&&prog(d)>(S._title?prog(Object.assign({},S,{scene:S._scene||S.scene})):prog(S))){if(S._title)resumeHere();else goStale()}}});
function backup(){if(S&&!stale){const b=parse(lsg(BAK));if(!b||prog(b)<=prog(S))lss(BAK,ser(S))}}
// 5락실 프로필로 사본 보내기(nr_bonus.tb → 'bonus-save' → 복구 코드 서버). 하루가 바뀔 때·장 마칠 때·살 때·닫을 때만(서버 부담)
function mirror(){if(!S||S._title)return;try{const b=JSON.parse(lsg('nr_bonus')||'{}')||{};const str=ser(S);if(str.length>6000)return;
 const old=b.tb;if(stale||(old&&old.s===str))return;if(old&&old.v===V&&typeof old.p==='number'&&old.p>prog(S))return;   // 프로필 사본은 절대 줄이지 않는다
 const o1=old?old.v===1?{p:old.p,t:old.t,s:old.s}:old.o:null;b.tb={v:V,p:prog(S),t:S.t||Date.now(),s:str};if(o1)b.tb.o=o1;   // 8일판 사본은 o 칸에 따로 남긴다
 lss('nr_bonus',JSON.stringify(b));dispatchEvent(new Event('bonus-save'))}catch(e){}}
const ownIt=id=>{if(S.own[id])return true;try{const it=SHOP.find(x=>x.id===id);return !!(it&&window.Bonus&&Bonus.state().own['g:teotbat:'+it.k+':'+id])}catch(e){return false}};
const inv=t=>{const a=S.inv[t]||[0,0,0,0];return a[1]+a[2]+a[3]};
function addInv(t,q){const a=S.inv[t]=S.inv[t]||[0,0,0,0];a[q]++}
function takeInv(t){const a=S.inv[t];if(!a)return 0;for(let q=3;q>=1;q--)if(a[q]>0){a[q]--;return q}return 0}
const stage=p=>{if(p.s!==2)return -1;const d=CR[p.c].d;if(p.g>=d)return 3;if(p.g<.3)return 0;return p.g<d*.5?1:2};
const mature=p=>p.s===2&&p.c!=='gamja'&&p.g>=CR[p.c].d;
const ngReady=k=>S.ng[k]<=S.day;

// ───────── 화면: 세상(지도 픽셀) 위를 카메라가 본다. 한 화면 = PC 640×360(1080p 3배·1440p 4배), 휴대폰 세로 약 390×844(3배). 창 크기가 어중간하면 검은 여백 대신 세상을 더 보여 준다
let botDum=false,botMiss=0;let ov=null,cv,cx,lo,lx,L=null,S=null,running=false,raf=0,last=0,acc=0,hits=[],texts=[],dpr=1,speed=1,shake=0,opts={};
const ptr={down:false,x:0,y:0,id:null,hold:null};
const FX=[],POP=[],DLG=[];let modal=null,mg=null,ball=null,cust=[],keys={},plyr=null,botOn=false,botT=0,lastStep=0,clock=0,dc=0,endC0=null,todoOpen=null;

function layout(){const w=innerWidth,h=innerHeight,phone=Math.min(w,h)<540;dpr=Math.min(3,devicePixelRatio||1);const Wd=Math.round(w*dpr),Hd=Math.round(h*dpr),FMp=Hd>Wd?MAPS.farmPhone:MAPS.farmPc,WW=FMp.W,WH=FMp.H;   // 화면이 밭 지도보다 커지지 않는 배율
 let s=phone?Math.max(1,Math.round(dpr)):Math.max(1,Math.floor(Math.min(Wd/640,Hd/360)+.45));while(Wd/s>WW||Hd/s>WH)s++;
 const c=dpr/s,min=13*c;// c = CSS 1픽셀이 화면 틀 몇 픽셀인가. 글자는 어느 기기든 13 CSS픽셀 이상
 const f=phone?{s:13*c,m:15*c,l:19*c,x:38*c}:{s:Math.max(7.2,min),m:Math.max(8.6,min*1.1),l:Math.max(11.5,min*1.4),x:Math.max(32,min*2.4)};
 L={s,W:Math.ceil(Wd/s),H:Math.ceil(Hd/s),Wd,Hd,offX:0,offY:0,phone,mode:Hd>Wd?'P':'L',c,f,u:phone?1.75*c:f.s/7.2,k:2,ui:(MAPS.UI||{})[phone?'phone':'pc'],dlg:null};
 cv.width=Wd;cv.height=Hd;cv.style.width=w+'px';cv.style.height=h+'px';lo.width=L.W;lo.height=L.H;lx.imageSmoothingEnabled=false;cx.imageSmoothingEnabled=false;VIEW.k=''}
const E=n=>Math.round(n*L.u);                                      // 창 크기 단위: PC 1 = 휴대폰 약 1.75(글자 크기에 맞춤)

// ── 카메라: 세상 좌표 → 화면 = 세상 - VIEW
const VIEW={x:0,y:0,fx:0,fy:0,k:''};
const mkMap=()=>L&&L.mode==='P'?MAPS.marketPhone:MAPS.marketPc,FM=()=>L&&L.mode==='P'?MAPS.farmPhone:MAPS.farmPc,mapNow=()=>S.scene==='market'?mkMap():FM(),MW=M=>M.W||MAPS.W*MAPS.T,MH=M=>M.H||MAPS.H*MAPS.T;
const ending=()=>(S.scene==='end'&&!S.ev.endShown)||(S.scene==='night'&&!!(S.night&&S.night.end)&&DLG.length>0&&DLG[0].who==='phone');
function camera(dt){const M=mapNow(),P2=L.mode==='P',F=M.focus.pc?M.focus[P2?'phone':'pc']:M.focus;let x=F.x,y=M.beds&&L.H<330?255:F.y;
 if(ending()){const h=M.spot.seat;x=h.x+(P2?40:0);y=h.y+(P2?80:-20)}
 else if(M.beds&&plyr&&S.scene!=='title'&&S.scene!=='night'){// 가운데 넓은 구역 안에서는 화면이 가만히 있고, 벗어나면 따라간다
  const dx=L.W*(P2?.2:.3),dy=L.H*(P2?.2:.18);if(plyr.x>x+dx)x=plyr.x-dx;else if(plyr.x<x-dx)x=plyr.x+dx;if(plyr.y>y+dy)y=plyr.y-dy;else if(plyr.y<y-dy)y=plyr.y+dy;
  if(npc.kid&&!P2)y=Math.max(y,npc.kid.y+(DLG.length?54:-20))}
 const k=M.name+L.W+(ending()?'e':'');if(VIEW.k!==k){VIEW.k=k;VIEW.fx=x;VIEW.fy=y}else{const q=Math.min(1,dt*4);VIEW.fx+=(x-VIEW.fx)*q;VIEW.fy+=(y-VIEW.fy)*q}
 VIEW.x=Math.round(Math.max(0,Math.min(MW(M)-L.W,VIEW.fx-L.W/2)));VIEW.y=Math.round(Math.max(0,Math.min(MH(M)-L.H,VIEW.fy-L.H/2)))}

// ── 글자: 픽셀 화면 위에 실제 해상도로 쓴다(한글이 깨지지 않게). x·y 는 화면 좌표
const FONT='Jua, "Noto Sans KR", sans-serif';
function tx(str,x,y,size,col,al,o){texts.push({str:String(str),x,y,size:size||L.f.m,col:col||P.ink,al:al||'left',o:o||{}})}
function tw(str,size){cx.font=((size||L.f.m)*L.s)+'px '+FONT;return cx.measureText(str).width/L.s}
function wrap(str,size,maxW){const out=[];for(const para of String(str).split('\n')){let line='';for(const ch of para){const t=line+ch;if(tw(t,size)>maxW&&line){let k=line.lastIndexOf(' ');if(k>0&&line.length-k<8){out.push(line.slice(0,k));line=line.slice(k+1)+ch}else{out.push(line);line=ch}}else line=t}out.push(line)}return out}
const LH=size=>size*1.32;                                          // 줄 간격
function flushText(){const s=L.s;cx.textBaseline='top';for(const t of texts){cx.font=(t.size*s)+'px '+FONT;cx.textAlign=t.al;const X=t.x*s,Y=t.y*s;cx.globalAlpha=t.o.a==null?1:t.o.a;
  if(t.o.ol){cx.lineJoin='round';cx.lineWidth=Math.max(2,t.size*s*(t.o.olw||.2));cx.strokeStyle=t.o.ol;cx.strokeText(t.str,X,Y)}cx.fillStyle=t.col;cx.fillText(t.str,X,Y)}cx.globalAlpha=1;texts=[]}

// ── 판·단추
function occlude(x,y,w,h){if(texts.length)texts=texts.filter(t=>{const cy=t.y+t.size/2,hw=t.w??(t.w=tw(t.str,t.size)),a=t.al==='center'?t.x-hw/2:t.al==='right'?t.x-hw:t.x;return !(a<x+w&&a+hw>x&&cy>=y&&cy<=y+h)})}
let uiA=0;const area=(w,h)=>{uiA+=w*h};                            // 화면에 얹힌 UI 넓이 재기(시험용)
function panel(x,y,w,h,st){x|=0;y|=0;w|=0;h|=0;occlude(x,y,w,h);area(w,h);ART.panel(lx,x,y,w,h,st||'paper')}
function btn(x,y,w,h,label,fn,o){o=o||{};x|=0;y|=0;w|=0;h|=0;const hot=ptr.down&&!o.off&&ptr.x>=x&&ptr.x<x+w&&ptr.y>=y&&ptr.y<y+h,d=hot?1:0,sz=o.size||L.f.m;panel(x,y+d,w,h,o.off?'dim':o.st||'green');
 if(o.icon&&ART.cornerIcon&&o.corner){ART.cornerIcon(lx,o.icon,x+(w-17)/2,y+(h-18)/2+d,o.off2)}else if(o.icon){const [iw,ih]=ART.iconSize(o.icon,L.k);ART.icon(lx,o.icon,x+(w-iw)/2,y+(h-ih)/2+d,L.k)}
 if(label)tx(label,x+w/2,y+(h-sz)/2+d+sz*.04,sz,o.off?P.snowS:o.col||P.white,'center',{ol:o.off?null:P.ink});
 const py=L.phone?Math.max(0,Math.ceil((44*L.c-h)/2)):0,px=L.phone?(o.px??3):0;if(!o.off)hits.push({x:x-px,y:y-py,w:w+px*2,h:h+py*2,fn,id:o.id||label})}   // 휴대폰 누르는 곳은 44 CSS픽셀 이상

// ───────── 세상 그리기: 바닥(지도마다 한 장) → 두둑 → 서 있는 것들(발 높이 차례로)
// 땅의 계절(0 늦눈 → 1 봄꽃): 눈 1~8일, 젖은 땅 9~14, 새싹 15~22, 꽃 23~
function sp(d){d=d||S.day;if(LAST()===8)return Math.min(1,Math.max(0,(d-1)/7));const a=[[1,0],[8,.36],[14,.6],[22,.86],[23,1],[24,1]];for(let i=1;i<a.length;i++)if(d<=a[i][0]){const [x,y]=a[i-1],[u,v]=a[i];return y+(v-y)*(d-x)/(u-x)}return 1}
const GND={};
function ground(){const M=mapNow(),k=S.day,c=GND[M.name];if(c&&c.k===k)return c.c;const n=ART.ground(M,{sp:sp()});GND[M.name]={k,c:n};return n}
const ENT=[],ent=(y,draw)=>ENT.push({y,draw});
const seen=(x,y,mx,mt)=>x>VIEW.x-mx&&x<VIEW.x+L.W+mx&&y>VIEW.y-20&&y<VIEW.y+L.H+(mt||180);
function person(k,x,y,dir,fr,pose,flip){ent(y,()=>ART.who(lx,k,x,y,dir,fr,pose,{flip}))}
// 밭: 칸 상태를 그림 모듈이 받는 모양으로(st 자람 0~3, mode 1 목마름 2 서리, dx·lift 꾹 누를 때 흔들림)
function plotView(p,i){if(p.pop>0)p.pop-=STEP;if(p.s!==2)return {s:p.s,h:p.h};const h=ptr.hold&&ptr.hold.k==='plot'&&ptr.hold.i===i?ptr.hold:null;let ox=0,sq=0;
 if(h&&h.t>0){const a=Math.min(1,h.t/HOLD);ox=Math.sin(clock*40)*a*2.5;sq=a}
 if(p.wig>0){ox+=Math.sin(p.wig*30)*2.2;p.wig-=STEP}
 else if(!h&&mature(p)&&p.c!=='gamja'){const ph=(clock*.45+i*.37)%1;if(ph<.16)ox+=Math.round(Math.sin(ph/.16*Math.PI*3)*2)}// 다 큰 작물은 가끔 살랑: 눌러 보고 싶게
 return {s:2,c:p.c,st:stage(p),wet:p.w,mode:p.fr?2:p.th&&!p.w?1:0,cover:p.cv,sparkle:mature(p),dx:Math.round(ox),lift:Math.round(sq*4)}}
function ngView(){return [0,1,2].map(k=>{const h=ptr.hold&&ptr.hold.k==='ng'&&ptr.hold.i===k?ptr.hold:null,a=h?Math.min(1,h.t/HOLD):0;return a?[Math.round(Math.sin(clock*40)*a*2.5),Math.round(a*4)]:[0,0]})}
function drawScene(){ENT.length=0;const M=mapNow(),v=sp(),dusk=ending();if(M.beds){drawFarm(M,v,dusk);return}
 for(const o of M.obj){if(o.len?!(o.x<VIEW.x+L.W+20&&o.x+o.len>VIEW.x-20):o.wire?!(o.x<VIEW.x+L.W+20&&o.x+o.wire>VIEW.x-20):!seen(o.x,o.y,130))continue;if(dusk&&o.y<250)continue;const f=ART.prop[o.n];if(!f)continue;
  o.sp=v;o.clock=clock;o.S=S;if(o.n==='pump')o.pump=!!(plyr&&plyr.pump>0&&Math.sin(plyr.pump*18)>0);
  if(o.n==='scarecrow'){o.wob=S.ev.scw>0?Math.sin(clock*25)*1.4:0;o.noHat=!!(mg&&mg.hat);o.lost=S.ev.d5hat==='lost'}
  ent(o.n==='rug'?-1:o.y,()=>f(lx,o.x,o.y,o))}
 drawMarketEnts(M);
 for(const w of WALK)person(w.who,w.x,w.y,w.vx<0?3:2,Math.floor(w.t*6)%2?1:2,null);
 if(plyr||S.scene==='title')drawPlayer(M);
 if(mg)drawMag();
 ENT.sort((a,b)=>a.y-b.y);for(const e of ENT)e.draw()}
function drawMag(){ent(mg.y+50,()=>{const fl=mg.st==='fly'||mg.st==='out'||mg.st==='in';ART.magpie(lx,mg.x,mg.y,fl?(Math.floor(clock*12)%2?'fly0':'fly1'):(mg.st==='peck'&&Math.floor(clock*6)%2?'sit1':'sit0'),mg.vx<0);if(mg.hat)ART.hat(lx,mg.x+(mg.vx<0?-8:8),mg.y-6,S.eq.hat,false)})}
function drawFarm(M,v,dusk){const sp2=M.spot;
 for(const [x,y,n] of M.fence)ent(y,()=>ART.fence(lx,x,y,n,S.eq.fence||''));
 ent(sp2.scare.y,()=>ART.scare(lx,sp2.scare.x,sp2.scare.y,{t:clock,wob:S.ev.scw>0,hat:(mg&&mg.hat)||S.ev.d5hat==='lost'?'none':S.eq.hat||''}));
 if(npc.sunja)person('sunja',sp2.sunja.x,sp2.sunja.y,0,0,null);
 if(npc.kid)person('kid',npc.kid.x,npc.kid.y,npc.kid.dir,npc.kid.fr||0,null);
 if(ball)ent(ball.y+4,()=>ART.ball(lx,ball.x,ball.y,ball.z));
 if(dusk&&S.scene==='end')duskGuests();
 for(const w of WALK)person(w.who,w.x,w.y,w.vx<0?3:2,1,null);
 if(plyr||S.scene==='title')drawPlayer(M);
 if(mg)drawMag();
 const g3=NGS();ART.farm.draw(lx,M,{t:clock,w:L.W,h:L.H,sp:v,plots:S.plots.map(plotView),ng:[0,1,2].map(ngReady),ngp:g3.map(n=>[n.x,n.y+6]),ngm:ngView(),ents:ENT.slice()})}
const ACT={hoe:['hoe',.36],water:['water',.6],plant:['sow',.3],pull:['pull',.42],dig:['pull',.42]};
function drawPlayer(M){if(S.scene==='night'||S.scene==='title'||ending()){const h=M.spot&&M.spot.seat;if(h)ent(M.house.y+2,()=>ART.sitMe(lx,h.x,h.y));return}
 const p=plyr,q=p.sl?Math.min(1,p.sl.t):1,x=p.sl?p.sl.x+(p.x-p.sl.x)*q:p.x,y=p.sl?p.sl.y+(p.y-p.sl.y)*q:p.y,h=ptr.hold&&ptr.hold.arr?ptr.hold:null,a=p.act>0?ACT[p.actK]:null;
 ent(y+.5,()=>{if(h&&ART.meAct){ART.meAct(lx,x,y,'pull',.05+(Math.floor(clock*9)%2)*.17,p.dir===3,h.k==='ng'?'naengi':(S.plots[h.i]||{}).c);return}   // 꾹: 잡고 버티기
  if(a&&ART.meAct){const e=1-p.act/a[1];ART.meAct(lx,x,y,a[0],a[0]==='pull'?.5+e*.5:e,p.dir===3,p.veg);return}
  ART.who(lx,'me',x,y,p.dir,p.moving||q<1?1:0,null,{sq:p.sq})})}

// ───────── 장터 물체
const MK={get front(){return mkMap().front},get back(){return mkMap().back},get coin(){return mkMap().coin},get counter(){return mkMap().counter}};
const MX=v=>{const m=mkMap();return m.counter.x+(v-68)*m.k};       // 옛 한 화면 장터의 가로 자리 v(0~128) → 지금 세상 좌표. 거리·빠르기를 모두 k배 하므로 걷는 시간은 그대로다
const HEAD=(o,n)=>o.y-ART.PH-(n||4);                               // 머리 위(말풍선 꼬리)
const OVER=(o,n)=>o.y-ART.PH-54-(n||0);                            // 말풍선보다 위(외치는 글자)
function drawMarketEnts(M){const m=S.mk;if(!m)return;const st=M.stall;
 ent(st.y,()=>{ART.ourStallTable(lx,st.x,st.y,st.w,{gift:S.gift});ART.ourStallRoof(lx,st.x,st.y,st.w,S.eq.cloth);
  const b=M.back,rest=SELL.filter(t=>inv(t)>0&&!m.front.includes(t));ART.basket(lx,b.x,b.y,rest[0],rest.length?Math.min(3,rest.reduce((a,t)=>a+inv(t),0)):0);if(rest[1])ART.bundle(lx,rest[1],b.x-4,b.y-43,2);
  for(let k=0;k<2;k++){const f=M.front[k],t=m.front[k],rv=t?(m.resv===t?1:0)+(m.cres&&m.cres.t===t?1:0):0;ART.basket(lx,f.x,f.y,t,t?inv(t):0,rv&&inv(t)>0&&inv(t)<=rv)}// 맡아 둔 마지막 한 단: 빨간 끈
  ART.coinTub(lx,M.coin.x,M.coin.y,S.coins,coinBump>0)});
 for(const c of cust){const x=c.x+(c.dx||0);if(c.box)ent(c.y-.5,()=>ART.box(lx,x,c.y));if(c.hatB)ent(c.y+.5,()=>ART.bundle(lx,c.hatB,x-14,c.y-ART.PH-20,2));
  person(c.who,x+(c.shake>0?Math.sin(clock*50)*2:0),c.y-(c.box?16:0)-(c.hop>0?Math.round(Math.sin(c.hop*12)*4+4):0)-(c.shrug>0?2:0),c.dir,c.moving||Math.abs(c.dx||0)>2?(Math.floor(clock*8)%2?1:2):0,c.pose||null,c.flip)}
 for(const [o,g] of GHOST)if(g.x>VIEW.x-40)person(o.who,g.x,M.counter.y,2,g.mv?(Math.floor(clock*8)%2?1:2):0,null);
 for(const sl of M.sellers){const u=Math.floor(clock*1.3+sl.x*.07)%4===0;if(seen(sl.x,sl.y,30))person(sl.who,sl.x,sl.y,0,0,u?'up':null)}// 옆 장사꾼들(손짓)
 if(!cust.some(c=>c.who==='boss'))person('boss',M.boss.x,M.boss.y,0,0,Math.floor(clock*1.5)%2&&m.ph==='sell'?'up':null);
 const pot=M.obj.find(o=>o.n==='pot');if(pot&&Math.random()<.3)FX.push({x:pot.x-20+Math.random()*40,y:pot.y+ART.potSteam.dy,vx:(Math.random()-.5)*8,vy:-20-Math.random()*12,life:1.5,max:1.5,c:P.white,s:2+Math.floor(Math.random()*2),g:0,k:'steam'})}
// 곧 올 손님은 화면 밖에서부터 걸어 들어오는 모습으로 먼저 보인다(그림만. 차례·시각은 plan 그대로)
const GHOST=new Map();
function updGhost(dt){const m=S.mk;if(!m||m.ph!=='sell'){GHOST.clear();return}const x0=MX(-12),v=46*mkMap().k;for(const o of m.q){if(!o.who||o.at-m.t>3.2)break;const to=x0-(o.at-m.t)*v;let g=GHOST.get(o);if(!g){g={x:Math.min(to,VIEW.x-24)};GHOST.set(o,g)}const d=to-g.x,st=Math.sign(d)*Math.min(Math.abs(d),v*2.2*dt);g.mv=Math.abs(st)>.3;if(st>0)g.x+=st}
 for(const o of GHOST.keys())if(!m.q.includes(o))GHOST.delete(o);
 for(const c of cust)if(c.dx){const s=v*1.4*dt;c.dx=Math.abs(c.dx)<=s?0:c.dx-Math.sign(c.dx)*s}}

// ───────── 효과(세상 좌표). 글자는 POP, 나머지는 FX
function puff(x,y,n,cols,sp2,up){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(sp2||20)*2*(.4+Math.random());FX.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.6-(up||12)*2,life:.5+Math.random()*.3,max:.8,c:cols[i%cols.length],s:Math.random()<.4?4:2,g:120})}}
function pop(x,y,str,col,size){const g=L.f.m*1.3;if(POP.some(p=>p.str===str&&p.life>.5&&Math.abs(p.x-x)<44))return;for(let k=0;k<4&&POP.some(p=>p.life>.45&&Math.abs(p.x-x)<44&&Math.abs((p.y-(1-p.life/1.1)*22)-y)<g);k++){y-=12;y-=Math.max(0,g-12)}/* 같은 자리 글자는 겹치지 않게 차례로 위로 */POP.push({x,y,str,col:col||P.white,life:1.1,size:(size||6)/6*L.f.m})}
function fly(it,x,y,tx2,ty2,done){FX.push({k:'fly',it,x,y,sx:x,sy:y,tx:tx2,ty:ty2,t:0,life:.6,max:.6,done})}// it = 채소 이름 또는 'coin'
function drawFX(dt){for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.life-=dt;if(f.life<=0){FX.splice(i,1);if(f.done)f.done();continue}
 if(f.k==='press'||f.k==='flash'||f.k==='dark'){ART.press(lx,f.x,f.y,f.w||48,f.h||f.w||48,f.k,(f.a||(f.k==='dark'?.35:1))*f.life/f.max);continue}
 if(f.k==='fly'){f.t+=dt/f.max;const t=Math.min(1,f.t),e=t*t*(3-2*t),x=f.sx+(f.tx-f.sx)*e,y=f.sy+(f.ty-f.sy)*e-Math.sin(t*Math.PI)*40;if(Math.random()<.7)FX.push({x:x+(Math.random()-.5)*8,y:y+(Math.random()-.5)*8,vx:0,vy:8,life:.3,max:.3,c:f.it==='coin'?P.coin:P.leafL,s:2,g:0});if(f.it==='coin')ART.icon(lx,'coin',x-9,y-9,2);else ART.bundle(lx,f.it,x-14,y-14,2);continue}
 f.vy+=(f.g||0)*dt;f.x+=f.vx*dt+(f.k==='petal'?Math.sin(clock*3+f.y*.08)*26*dt:0);f.y+=f.vy*dt;lx.globalAlpha=f.k==='steam'?Math.min(.55,f.life/f.max):Math.min(1,f.life*3);if(f.ic)ART.icon(lx,f.ic,f.x,f.y,2);else ART.dot(lx,f.x,f.y,f.s,f.c);lx.globalAlpha=1}
 for(let i=POP.length-1;i>=0;i--){const p=POP[i];p.life-=dt;if(p.life<=0){POP.splice(i,1);continue}const k=1-p.life/1.1,sc=k<.12?.6+k*3.5:1,hw=tw(p.str,p.size)/2+4,px=Math.max(hw,Math.min(L.W-hw,p.x-VIEW.x));tx(p.str,px,Math.max(4,p.y-VIEW.y-k*22),p.size*sc,p.col,'center',{ol:P.ink,a:Math.min(1,p.life*2.5)})}}// 글자가 화면 밖으로 안 나가게
function ambient(dt){// 햇살 먼지·눈송이·꽃잎(뒤쪽 날) + 굴뚝 연기
 const vx0=VIEW.x,vy0=VIEW.y;
 if(S.scene!=='market')return;/* 밭의 연기·눈송이·꽃잎은 그림 모듈이 그린다 */
 if(S.scene!=='night'&&sp()>.6&&Math.random()<dt*4)FX.push({x:vx0+Math.random()*L.W,y:vy0-4,vx:12+Math.random()*8,vy:20+Math.random()*10,life:14,max:14,c:Math.random()<.7?P.wall:P.white,s:2+Math.floor(Math.random()*2),g:0,k:'petal'});
 const n=S.scene==='night'?0:sp()<.4?1:.4;if(Math.random()<dt*14*n){const sn=sp()<.45;FX.push({x:vx0+Math.random()*(L.W+60),y:sn?vy0-4:vy0+Math.random()*L.H,vx:sn?-8+Math.random()*5:4+Math.random()*6,vy:sn?22+Math.random()*16:-2-Math.random()*4,life:sn?16:3,max:sn?16:3,c:sn?P.snow:P.straw,s:sn&&Math.random()<.5?2:1,g:0,k:'amb'})}}

// ───────── 지나가는 동네 사람(누르지 않음): 밭 앞 길, 장날엔 장터 길. 볼일 마친 손님도 여기로 넘어와 화면 밖까지 걸어간다
const WALK=[];let walkT=2;
function lanes(){const M=mapNow();return M.back_lanes?M.lanes.concat(M.back_lanes):M.lanes}
function updWalkers(dt){const mk=S.scene==='market',on=mk||S.scene==='field'||S.scene==='dawn'||S.scene==='end',max=mk?(L.mode==='P'?7:8):2;
 for(let i=WALK.length-1;i>=0;i--){const w=WALK[i];w.t+=dt;w.x+=w.vx*dt;if(w.x<VIEW.x-60||w.x>VIEW.x+L.W+60)WALK.splice(i,1)}
 if(!on){WALK.length=0;return}walkT-=dt;if(walkT<=0&&WALK.length<max){walkT=mk?.8+Math.random()*1.4:4+Math.random()*6;const ln=lanes(),y=ln[Math.floor(Math.random()*ln.length)],r=Math.random()<.5;
  WALK.push({who:'v'+(1+Math.floor(Math.random()*8)),x:r?VIEW.x-24:VIEW.x+L.W+24,y:y+Math.floor(Math.random()*4),vx:(r?1:-1)*(34+Math.random()*22),t:Math.random()})}}
function seedWalkers(){WALK.length=0;if(S.scene!=='market')return;const ln=lanes(),M=mkMap();for(let i=0;i<(L.mode==='P'?6:7);i++){const r=i%2===0;WALK.push({who:'v'+(1+i%8),x:M.focus.x+(Math.random()-.5)*L.W,y:ln[i%ln.length]+Math.floor(Math.random()*4),vx:(r?1:-1)*(34+Math.random()*22),t:Math.random()})}}

// ───────── 길 찾기: 8픽셀 칸 격자(개울·물건 발밑은 못 지나감) + 곧은 길로 다듬기
const NAV={},NC=8;
function nav(){const M=mapNow();if(NAV[M.name])return NAV[M.name];const w=Math.ceil(MW(M)/NC),h=Math.ceil(MH(M)/NC),b=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(M.block?M.block(x*NC+NC/2,y*NC+NC/2):M.rows[Math.floor(y*NC/MAPS.T)][Math.floor(x*NC/MAPS.T)]==='w')b[y*w+x]=1;
 for(const o of M.obj)if(o.solid){const [a,c,d,e]=o.solid;for(let y=Math.floor((o.y+c-2)/NC);y<=Math.floor((o.y+e+3)/NC);y++)for(let x=Math.floor((o.x+a-5)/NC);x<=Math.floor((o.x+d+5)/NC);x++)if(x>=0&&y>=0&&x<w&&y<h)b[y*w+x]=1}
 return NAV[M.name]={w,h,b}}
function free(x,y){const n=nav(),a=Math.floor(x/NC),c=Math.floor(y/NC);return a>=1&&c>=1&&a<n.w-1&&c<n.h-1&&!n.b[c*n.w+a]}
function sight(x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/4);for(let i=1;i<=n;i++)if(!free(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n))return false;return true}
function route(x0,y0,x1,y1){if(sight(x0,y0,x1,y1))return [{x:x1,y:y1}];const n=nav(),w=n.w,from=new Int32Array(w*n.h).fill(-1),s=Math.floor(y0/NC)*w+Math.floor(x0/NC),q=[s];from[s]=s;const gx=x1/NC-.5,gy=y1/NC-.5;let best=s,bd=1e9;
 for(let i=0;i<q.length;i++){const c=q[i],cx2=c%w,cy2=(c/w)|0,d=Math.hypot(cx2-gx,cy2-gy);if(d<bd){bd=d;best=c;if(d<.9)break}
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const X=cx2+a,Y=cy2+b,k=Y*w+X;if(X<1||Y<1||X>=w-1||Y>=n.h-1||from[k]>=0||n.b[k]||(a&&b&&(n.b[cy2*w+X]||n.b[Y*w+cx2])))continue;from[k]=c;q.push(k)}}
 const cells=[];for(let c=best;c!==s;c=from[c])cells.push({x:(c%w)*NC+NC/2,y:((c/w)|0)*NC+NC/2});cells.reverse();if(!cells.length)return [];
 if(free(x1,y1)&&bd<1.5)cells.push({x:x1,y:y1});const out=[];let cur={x:x0,y:y0},i=0;while(i<cells.length){let j=cells.length-1;while(j>i&&!sight(cur.x,cur.y,cells[j].x,cells[j].y))j--;out.push(cells[j]);cur=cells[j];i=j+1}return out}

// ───────── 대화
// who: note(할머니 공책) phone(할머니 전화) news(아침 소식) sunja boss kid me
const WHO={note:'할머니 공책',phone:'할머니 전화',news:'아침 소식',sunja:'순자 할머니',boss:'국밥집 사장님',kid:'도윤',me:'나',mom:'도윤이 엄마'};
function say(who,lines,then){if(!DLG.length)dc=0;lines.forEach((t,i)=>DLG.push({who,t,then:i===lines.length-1?then:null}))}
function advance(){const d=DLG[0];if(!d)return;if(dc<d.t.length){dc=d.t.length;return}DLG.shift();dc=0;SND.sfx('ui');if(d.then)d.then()}
let dlgSh=0;
const FACE={mom:'v1'};
function drawDlg(dt){const d=DLG[0];L.dlg=null;if(!d)return;if(dlgSh>0)dlgSh-=dt;dc+=dt*38;if(Math.floor(dc)%3===0&&dc<d.t.length&&Math.random()<.5)SND.sfx('talk');
 const F=L.f,paper=d.who==='note'||d.who==='phone'||d.who==='news',who=FACE[d.who]||d.who,face=!paper&&PEOPLE[who],fw=face?50:14*L.k+4,w=Math.min(L.W-16,E(300)),tx0=fw+18,all=wrap(d.t,F.m,w-tx0-12),h=Math.round(Math.max(face?64:0,12+LH(F.s)+Math.max(2,all.length)*LH(F.m)+6));
 const x=Math.round((L.W-w)/2)+(dlgSh>0?Math.round(Math.sin(clock*70)*3):0),y=L.H-h-8;L.dlg={x,y,w,h};panel(x,y,w,h,paper?'paper':'wood');
 if(face)ART.face(lx,who,x+8,y+7,50);else ART.icon(lx,d.who==='note'?'note':d.who==='phone'?'heart':'sun',x+9,y+8,L.k);
 tx(WHO[d.who]||'',x+tx0,y+7,F.s,paper?P.redD:P.straw,'left',{ol:paper?null:P.ink});
 const lines=wrap(d.t.slice(0,Math.floor(dc)),F.m,w-tx0-12);lines.forEach((ln,i)=>tx(ln,x+tx0,y+8+LH(F.s)+i*LH(F.m),F.m,paper?P.ink:P.white,'left',{ol:paper?null:P.ink}));
 if(dc>=d.t.length&&Math.floor(clock*3)%2)ART.icon(lx,'arrow',x+w-9*L.k-7,y+h-8*L.k-6,L.k);
 hits.push({x:0,y:0,w:L.W,h:L.H,fn:advance,id:'dlg',all:1})}

// ───────── 인물 등장(울타리·길)
const npc={sunja:0,kid:null};
function sunjaShow(sec){npc.sunja=sec||9999}
function kidTo(x,y,then){const k=npc.kid=npc.kid||{x:VIEW.x-20,y:y+6,dir:2};k.tx=x;k.ty=y;k.then=then}

// ───────── 하루 흐름
function startDay(){S.f=0;sunV=0;S.en=ENM();tidyEv();S.today=[];npc.sunja=0;npc.kid=null;mg=null;ball=null;
 for(const p of S.plots){p.cv=0}
 S.scene=MARKET(S.day)?'dawn':'field';backup();save();mirror();
 dayIntro()}
function dayIntro(){const d=S.day;if(S.ev['in'+d])return;S.ev['in'+d]=1;
 if(d===1)say('note',['기어이 온다니 적어 둔다. 의사가 한 달은 무거운 것 들지 말란다.','방은 따뜻하게 해 뒀다. 밥부터 먹고 해라.','저기 반짝이는 시금치부터 뽑아 봐라. 꾹 눌렀다가 놓으면 쑥 나온다.']);
 else if(d===2)say('note',['물은 하루 한 번이면 충분하다. 물뿌리개가 비면 펌프를 눌러라.','안 준 칸은 하루 쉬었다가 물 주면 다시 큰다. 걱정 마라.']);
 else if(MARKET(d))say('note',[d===3?'오늘은 장날! 다 큰 것을 뽑아 바구니에 담아 가자.':'봄 다섯 장 중 둘째다. 다 큰 건 다 뽑아 가자. 쪽파도 오늘이면 될 거다.','준비되면 [장터로 가기]를 눌러요.']);
 else if(d===4)say('note',['장날 고생했다. 열무는 내일쯤 다 큰다.','남은 씨앗도 심어 두면 다음 장날에 팔 수 있다.']);
 else if(d===5)say('note',['볕이 좋다. 상추는 겉잎부터 뜯으면 또 자란다.']);
 else if(d===6)say('note',['오늘 밤이 마지막 추위란다. 어린 싹 잘 덮어 줘라.']);
 else if(d===7)say('note',['내일이 장날이다. 냉이는 들에서 캐 두면 국밥집에서 좋아한다.']);
 save()}
// 마루에 앉으면: 해가 노을까지 내려가고, 그날 못 본 사건을 마저 본 뒤 밤이 된다
let eveT=0;function sitDown(){modal=null;S.ev.eve=S.day;S.f=1;eveT=.9;mg=null;ball=null;SND.sfx('ui');save()}
function eveStep(){if(npc.kid)return;eveT-=STEP;if(eveT>0)return;const d=S.day,ev=S.ev,on=k=>!ev[d+k]&&(ev[d+k]=1);
 if(d===5&&on('k')){kidLettuce();return}if(d===7&&on('s')){sunjaMarket();return}endDay()}
function endDayAsk(){if(modal||S.ev.eve===S.day)return;if(S.scene==='field'&&FROST(S.day)&&!S.ev[S.day+'f']){S.f=Math.max(S.f,.12);return}modal={k:'ask'};SND.sfx('ui')}
function endDay(){modal=null;const d=S.day,fr=FROST(d),mk=MARKET(d);let frosted=0,saved=0;
 for(const p of S.plots){if(p.s!==2)continue;const d2=CR[p.c].d;
  if(!mk){if(p.w){if(p.g<d2)p.g=Math.min(d2,p.g+.66)}else if(p.g<d2&&p.c!=='gamja'){p.th=1;if(!p.tq){p.tq=1;p.q=Math.max(1,p.q-1)}}}
  if(fr&&p.g<d2&&p.c!=='gamja'){if(p.cv){saved++}else{p.fr=1;p.q=Math.max(1,p.q-1);frosted++}}
  p.w=0;if(p.cv){p.cv=0;S.vinyl++}}
 S.night={fr,frosted,saved,tomorrow:tomorrow()};S.scene='night';setTimeout(()=>{if(S&&S.scene==='night')prepFarm(sp(S.day+1))},900);S.f=1;try{if(window.nrPlay)nrPlay('teotbat',d)}catch(e){}
 if(d===1&&window.Bonus){try{Bonus.played('teotbat')}catch(e){}}
 if(d>=LAST())S.night.end=1;
 save();mirror();SND.bgm(!SND.muted,'night');if(fr)SND.sfx('frost')}
function tomorrow(){const out=[];for(const p of S.plots)if(p.s===2&&!mature(p)&&p.c!=='gamja'&&p.g+(MARKET(S.day+1)?0:1)>=CR[p.c].d-0.01&&!out.includes(p.c))out.push(p.c);return out}
// 해는 시계가 아니라 한 일만큼 기운다. 노을에서 멈추고, 마루에 앉아야 하루가 끝난다. 말하기·구경·공책은 해를 움직이지 않는다
let sunV=0;function spend(n){S.en=Math.max(0,S.en-n);S.f=Math.max(S.f,Math.min(1,1-S.en/ENM()))}
function nextDay(){if(S.night&&S.night.end){chapterEnd();return}
 S.day++;S.night=null;startDay();SND.bgm(!SND.muted,'day')}
function chapterEnd(){DLG.length=0;S.scene='end';S.night=null;S.ev.endT=0;const i=S.plots.findIndex(p=>p.s<2);const k=i>=0?i:11;Object.assign(S.plots[k],{s:2,c:'gamja',g:.5,w:0,q:3,fr:0,th:0});
 S.ev.endShown=0;save();mirror();SND.bgm(!SND.muted,'day')}
// 실제 날이 바뀌어 다시 오면 인사 한 줄만(안 온 날은 세지 않는다)
function morning(){const k=KDAY();if(S.rd===k)return false;S.rd=k;if(S.scene==='end'||S.n<=1)return false;say('note',['왔구나. 어제 적어 둔 그대로 있다.']);save();return true}

// ───────── 행동
const HOLD=.42,NEAR=84;let kbd=false;
function walkTo(x,y,act){if(!plyr)return;
 // 붙어 있는 칸(옆 칸까지)은 걷지 않고 바로 한다
 if(act&&(act.k==='plot'||act.k==='ng')&&Math.hypot(x-plyr.x,y-plyr.y)<=NEAR){plyr.tx=null;plyr.path=null;plyr.next=null;plyr.moving=false;snap({x,y});arrive(act);return}
 plyr.path=route(plyr.x,plyr.y,x,y);plyr.tx=x;plyr.ty=y;plyr.next=act||null}
function pressFx(x,y,w,h){FX.push({k:'press',x,y,w,h:h||w,life:.22,max:.22});for(let i=0;i<3;i++)FX.push({x:x+w*.25+Math.random()*w*.5,y:y+(h||w)*.75,vx:(Math.random()-.5)*28,vy:-16-Math.random()*12,life:.35,max:.35,c:P.soilL,s:2,g:80});SND.sfx('step')}
const RCH=ART.REACH||{hoe:27,water:22,pull:14,sow:22},sideX=(cx2,r)=>{const l=!!plyr&&plyr.x>cx2;return cx2+(l?r:-r)};
const standFor=i=>{const c=PLOT(i),p=S.plots[i],x=sideX(c.cx,p.s===0?RCH.hoe:mature(p)?RCH.pull:RCH.water),y=c.y+c.h-1;return {x,y}},standNg=k=>({x:sideX(NG(k).x,RCH.pull),y:NG(k).y+8});   // 일하는 손끝이 칸 가운데에 닿게 옆에 선다
function snap(st){const p=plyr;if(Math.hypot(st.x-p.x,st.y-p.y)>2){p.sl={x:p.x,y:p.y,t:0};p.x=st.x;p.y=st.y}}
const inZ=(z,x,y)=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3];
function busyBlocked(){return DLG.length||modal}
function tapWorld(wx,wy,down){if(busyBlocked())return;const sc=S.scene;
 if(sc==='market'){tapMarket(wx,wy);return}
 const M=FM(),Z=M.zone,sp2=M.spot;
 // 까치·공은 바로(손뼉/던지기)
 if(mg&&mg.st!=='out'&&Math.abs(wx-mg.x)<26&&Math.abs(wy-mg.y)<26){shoo();return}
 if(ball&&ball.rest&&Math.abs(wx-ball.x)<24&&Math.abs(wy-ball.y)<24){throwBall();return}
 if(npc.sunja&&inZ(Z.sunja,wx,wy)){talkSunja();return}
 if(sc==='night')return;const goScare=()=>walkTo(sp2.scare.x-30,sp2.scare.y+3,{k:'scare'});
 if(sc==='end'){if(inZ(Z.scare,wx,wy))goScare();else walkTo(wx,wy+6,null);return}
 const pi=plotAt(wx,wy),ni=ngAt(wx,wy);
 if(pi>=0){const c=PLOT(pi),p=S.plots[pi],st=standFor(pi);pressFx(c.x,c.y,c.w,c.h);if(mature(p)&&down){ptr.hold={k:'plot',i:pi,t:0,arr:false}}walkTo(st.x,st.y,{k:'plot',i:pi,hold:mature(p)});return}
 if(ni>=0){const n=NG(ni),st=standNg(ni);pressFx(n.x-24,n.y-24,48);if(ngReady(ni)&&down)ptr.hold={k:'ng',i:ni,t:0,arr:false};walkTo(st.x,st.y,{k:'ng',i:ni,hold:ngReady(ni)});return}
 // 마루(하루 마치기)
 if(inZ(Z.maru,wx,wy)){pressFx(wx-24,Z.maru[3]-34,48);walkTo(Math.max(Z.maru[0]+20,Math.min(Z.maru[2]-20,wx)),sp2.maru.y,{k:'maru'});return}
 if(inZ(Z.pump,wx,wy)){pressFx(Z.pump[0]+8,Z.pump[1]+12,48);walkTo(sp2.pump.x,sp2.pump.y,{k:'pump'});return}
 if(inZ(Z.scare,wx,wy)){goScare();return}
 FX.push({k:'press',x:wx-9,y:wy-9,w:18,life:.3,max:.3});walkTo(wx,wy+6,null)}
function arrive(a,dx){const p=plyr;if(!a)return;const face=()=>{const c=a.k==='plot'?PLOT(a.i).cx:NG(a.i).x;p.dir=c<p.x?3:2};
 if(a.k==='plot'){face();const pl=S.plots[a.i];if(mature(pl)){if(!(ptr.hold&&ptr.hold.k==='plot'&&ptr.hold.i===a.i)){if(botOn||a.auto){doPull(a.i)}else{pl.wig=.35;pop(p.x,HEAD(p,18),'조금 더 꾹~',P.straw,5);SND.sfx('shake')}}else ptr.hold.arr=true;return}plotAct(a.i);return}
 if(a.k==='ng'){face();if(!ngReady(a.i)){pop(p.x,HEAD(p,18),'냉이가 다시 올라오는 중',P.white,5);return}if(ptr.hold&&ptr.hold.k==='ng'&&ptr.hold.i===a.i){ptr.hold.arr=true;return}if(botOn||a.auto)doDig(a.i);else pop(p.x,HEAD(p,18),'꾹 눌렀다가 떼요',P.straw,5);return}
 const Zp=FM().spot.pump;if(a.k==='pump'){p.dir=2;if(S.scene==='dawn'){pop(p.x,HEAD(p,18),'오늘은 장날!',P.white,5);return}p.pump=.9;p.act=.9;p.actK='pump';[0,.3,.6].forEach(t=>setTimeout(()=>SND.sfx('pump'),t*1000));setTimeout(()=>{S.can=5;puff(Zp.x+34,Zp.y-26,10,[P.blue,P.vinyl,P.white],18,14);SND.sfx('water');pop(Zp.x+24,Zp.y-76,'물 가득!',P.vinyl,6);save()},800);return}
 if(a.k==='maru'){p.dir=1;if(S.scene==='dawn'){goMarket();return}endDayAsk();return}
 if(a.k==='scare'){p.dir=2;S.ev.scw=.6;SND.sfx('bounce');const lines=['허수아비: …(바람에 끄덕)','허수아비가 오늘도 밭을 지킨다.','까치는 이 허수아비를 전혀 안 무서워한다.'];pop(FM().spot.scare.x,FM().spot.scare.y-84,lines[S.day%3].length>12?'끄덕끄덕':'…',P.white,5);if(!S.ev['scl'+S.day]){S.ev['scl'+S.day]=1;say('me',[lines[S.day%3]])}}}
function tired(){pop(plyr.x,HEAD(plyr,18),'배고파…',P.white,6);if(!S.ev['tired'+S.day]){S.ev['tired'+S.day]=1;say('me',['배고파서 더는 못 하겠다. 마루에서 쉬면서 하루를 마치자.'])}}
function plotAct(i){const p=S.plots[i],c=PLOT(i),cx2=c.cx,cy2=c.cy+6,pl=plyr;pl.dir=cx2<pl.x?3:2;
 if(S.scene==='dawn'){pop(cx2,cy2-34,'오늘은 장날이라 밭일은 쉬어요',P.white,5);return}
 if(p.s===0){if(S.en<=0){tired();return}spend(1);p.h++;pl.act=.36;pl.actK='hoe';const done2=p.h>=2;if(done2){p.s=1;p.h=0;if(S.tut===1){S.tut=2;S.tutI=i}}save();
  // 치켜드는 한 박자(약 0.1초) 뒤 내려찍기: 멈칫 + 쿵 + 흙 부스러지는 소리 + 화면이 그쪽으로 살짝
  setTimeout(()=>{pl.sq=.6;SND.sfx('thunk');SND.sfx('hoe');SND.sfx('crumble');shake=.18;impact(cx2,cy2,.06);puff(cx2,cy2,9,[P.soilL,P.soil,P.snowS],22,10);for(let k=0;k<12;k++)FX.push({x:cx2-10+Math.random()*20,y:cy2,vx:(Math.random()-.5)*150,vy:-80-Math.random()*62,life:.6,max:.6,c:k%3?P.soilD:P.soil,s:k%2?5:3,g:350});FX.push({k:'flash',x:c.x,y:c.y,w:c.w,h:c.h,life:.05,max:.05});FX.push({k:'dark',x:c.x,y:c.y,w:c.w,h:c.h,life:.3,max:.3});
   if(done2){pop(cx2,cy2-34,'부슬부슬!',P.straw,6);puff(cx2,cy2,14,[P.soilL,P.soilD],26,8)}else pop(cx2+22,cy2-44,'톡',P.white,12)},botOn?0:100);return}
 if(p.s===1){const t=S.sel&&S.seeds[S.sel]>0?S.sel:SEEDS.find(k=>S.seeds[k]>0);if(!t){pop(cx2,cy2-34,'씨앗이 없어요',P.white,5);if(!S.ev.noseed){S.ev.noseed=1;say('me',['씨앗을 다 심었다. 장날에 장터 가게에서 더 살 수 있겠다.'])}return}
  S.seeds[t]--;spend(1);Object.assign(p,{s:2,c:t,g:0,w:0,q:3,fr:0,th:0,tq:0,cv:0});pl.act=.3;pl.actK='plant';SND.sfx('plant');puff(cx2,cy2+2,6,[P.soilL,P.leafL],12,6);pop(cx2,cy2-34,JO(CR[t].n,'을','를')+' 심었다',P.leafL,5);if(S.tut===2){S.tut=3;S.tutI=i}save();return}
 if(p.s===2){const fe=FROST(S.day)&&S.ev.vin&&S.ev[S.day+'f']&&!mature(p)&&p.c!=='gamja';
  if(fe&&!p.cv&&p.w){if(S.vinyl>0){S.vinyl--;p.cv=1;SND.sfx('plant');pop(cx2,cy2-34,'비닐 덮기',P.vinyl,5);puff(cx2,cy2,6,[P.white,P.vinyl],10,4);save()}else pop(cx2,cy2-34,'비닐이 없어요',P.white,5);return}
  if(fe&&p.cv){p.cv=0;S.vinyl++;pop(cx2,cy2-34,'비닐 걷기',P.white,5);save();return}
  if(p.c==='gamja'){pop(cx2,cy2-34,'씨감자 싹이 났다',P.leafL,5);return}
  if(!p.w){if(S.can<=0){pop(cx2,cy2-34,'물뿌리개가 비었어요',P.white,5);S.ev.pumpHint=1;if(!S.ev.canE){S.ev.canE=1;say('me',['물뿌리개가 비었다. 마당 펌프를 눌러 물을 받자.'])}return}
   S.can--;spend(1);p.w=1;FX.push({k:'dark',x:c.x,y:c.y,w:c.w,h:c.h,life:.9,max:.9,a:.45});for(let k=0;k<12;k++){const sx=pl.x+(pl.dir===3?-34:34),sy=pl.y-26,tt=.35+k*.02;FX.push({x:sx,y:sy,vx:(cx2-12+Math.random()*24-sx)/tt,vy:(cy2-sy)/tt-240*tt/2,life:tt,max:tt,c:k%2?P.blue:P.vinyl,s:2,g:240})}const wasT=p.th||p.fr;p.th=0;p.fr=0;if(p.g<CR[p.c].d)p.g=Math.min(CR[p.c].d,p.g+.34);pl.act=.6;pl.actK='water';SND.sfx('water');impact(cx2,cy2,.02);
   for(let k=0;k<14;k++)FX.push({x:cx2-18+Math.random()*36,y:cy2-32-Math.random()*10,vx:(Math.random()-.5)*16,vy:44+Math.random()*50,life:.45,max:.45,c:k%3?P.blue:P.vinyl,s:2,g:160});
   pop(cx2,cy2-34,wasT?'살아났다!':'촉촉',P.vinyl,6);p.pop=.4;if(S.tut===3){S.tut=4}save();
   if(mature(p))pop(cx2,cy2-56,'다 컸다!',P.coin,6);return}
  const dl=CR[p.c].d-p.g;pop(cx2,cy2-34,fe?'비닐을 덮어 줄까요?':dl<=1?'내일이면 다 커요':'물 줬어요 · 내일 또 커요',P.white,5)}}
function doPull(i){const p=S.plots[i],c=PLOT(i),cx2=c.cx,cy2=c.cy;if(!mature(p))return;const t=p.c,q=p.q;
 addInv(t,q);S.today.push(t);if(S.scene!=='dawn')spend(1);
 if(t==='sangchu'&&(p.lc||0)<1){p.lc=(p.lc||0)+1;p.g=CR[t].d-1;p.w=0}else Object.assign(p,{s:1,c:'',g:0,w:0,q:3,fr:0,th:0,tq:0,cv:0,lc:0});
 plyr.act=.42;plyr.actK='pull';plyr.veg=t;plyr.sq=1;shake=.18;SND.sfx('pull');SND.sfx('crumble');impact(cx2,cy2,.06);puff(cx2,cy2+8,18,[P.soilL,P.soil,P.soilD,P.leafL],34,22);
 pop(cx2,cy2-34,'쑥!',P.coin,9);if(q>=3)setTimeout(()=>pop(cx2,cy2-62,'실하다!',P.leafL,5),180);
 fly(t,cx2,cy2,basketPos().x,basketPos().y,()=>{SND.sfx('ui');basketBump=.25});
 if(S.tut===0){S.tut=1;S.tutI=4}
 if(t==='spinach'&&!S.ev.sunja1&&S.day===1&&countToday('spinach')>=3){S.ev.sunja1=1;setTimeout(()=>{sunjaShow(14);say('sunja',['어머, 시금치 벌써 땄네! 네 할머니가 겨우내 덮어 둔 거야.','나는 옆집 순자 할머니. 모르는 거 있으면 울타리 너머로 불러.'])},500)}
 save()}
function doDig(k){const c=NG(k),cx2=c.x,cy2=c.y;if(!ngReady(k))return;if(S.en<=0&&S.scene!=='dawn'){tired();return}if(S.scene!=='dawn')spend(1);
 S.ng[k]=S.day+2;addInv('naengi',3);S.today.push('naengi');plyr.act=.42;plyr.actK='dig';plyr.veg='naengi';plyr.sq=1;shake=.14;SND.sfx('pull');SND.sfx('crumble');impact(cx2,cy2,.05);puff(cx2,cy2+8,14,[P.soilL,P.white,P.leaf],28,18);pop(cx2,cy2-34,'냉이 쑥!',P.coin,7);
 fly('naengi',cx2,cy2,basketPos().x,basketPos().y,()=>{basketBump=.25});save()}
const countToday=t=>S.today.filter(x=>x===t).length;
let basketBump=0,coinBump=0,hitStop=0;const cam={x:0,y:0};
// 손맛(12/25 라운드 4: 입자만 더하지 말고 방법을 바꿈): 멈칫(hit-stop)·카메라 살짝 끌림
function impact(x,y,hs,k){hitStop=Math.max(hitStop,hs||.05);cam.x=Math.max(-3,Math.min(3,(x-plyr.x)*.07+(k||0)));cam.y=Math.max(-3,Math.min(3,(y-plyr.y)*.07+1))}
function basketPos(){const b=HP.basket||{x:40,y:L.H-30};return {x:b.x+VIEW.x,y:b.y+VIEW.y}}   // 아래 줄 바구니 그림의 세상 좌표

// ───────── 까치·공·인물 사건(하루에 웃음 하나)
function magpieIn(target){const tx2=target.x,ty2=target.y;const lf=tx2<VIEW.x+L.W/2;mg={st:'in',x:lf?VIEW.x-20:VIEW.x+L.W+20,y:ty2-110,tx:tx2,ty:ty2,vx:lf?1:-1,t:0,target,hat:false};SND.sfx('magpie')}
function shoo(){if(!mg)return;SND.sfx('shoo');SND.sfx('magpie');for(let i=0;i<6;i++)FX.push({ic:'feather',x:mg.x,y:mg.y-8,vx:(Math.random()-.5)*64,vy:-24-Math.random()*44,life:1,max:1,g:64});
 pop(mg.x,mg.y-44,mg.hat?'내 모자 내놔!':'훠이!',P.white,7);if(mg.hat){mg.hat=false;S.ev.d5hat='saved';S.ev.hatShoo=1}
 if(!S.ev.shoo1){S.ev.shoo1=1;setTimeout(()=>say('me',['감나무에 까치밥 남겨 뒀는데, 왜 자꾸 밭으로 오냐…']),400)}
 mg.st='out';mg.vx=mg.x<VIEW.x+L.W/2?-1:1;mg.t=0;save()}
function updMagpie(dt){if(!mg)return;mg.t+=dt;const m=mg;
 if(m.st==='in'){const dx=m.tx-m.x,dy=m.ty-m.y,d=Math.hypot(dx,dy);if(d<4){m.st='sit';m.t=0;SND.sfx('magpie')}else{m.x+=dx/d*Math.min(d,240*dt);m.y+=dy/d*Math.min(d,240*dt)}}
 else if(m.st==='sit'){if(m.t>1.2&&m.target.k!=='gift')m.st='peck';if(m.target.k==='gift'&&m.t>.8){m.st='out';m.vx=1;m.t=0;giftDrop()}}
 else if(m.st==='peck'){if(m.target.k==='hat'&&!m.hat&&m.t>1.2){m.hat=true;SND.sfx('magpie')}
  if(m.t>(m.target.k==='hat'?4.5:5.5)){// 놓쳤을 때: 벌은 아주 작게(상추 한 잎) + 웃음
   if(m.target.k==='plot'){const p=S.plots[m.target.i];if(p&&p.s===2&&p.c==='sangchu'&&mature(p)){p.q=Math.max(1,p.q-1);say('me',['까치가 상추 한 잎을 물고 갔다… 맛은 아나 보다.'])}else say('me',['까치가 지렁이만 쏙 빼 먹고 갔다. …고맙다고 해야 하나.'])}
   if(m.target.k==='hat'){S.ev.d5hat='lost';say('me',['까치가 허수아비 모자를 비뚤게 걸어 놓고 갔다. 오늘은 저 모양으로 서 있겠다.'])}
   m.st='out';m.vx=1;m.t=0;m.hat=false;save()}}
 else if(m.st==='out'){m.x+=m.vx*230*dt;m.y-=100*dt;if(m.t>2)mg=null}}
function giftDrop(){const {x,y}=FM().spot.gift;for(let i=0;i<8;i++)FX.push({x,y,vx:(Math.random()-.5)*44,vy:-44-Math.random()*44,life:.6,max:.6,c:P.coin,s:3,g:150});pop(x,y-30,'반짝',P.coin,6);SND.sfx('coin');
 setTimeout(()=>say('me',['…단추? 까치가 반짝이는 단추를 떨어뜨리고 갔다.','까치밥 남겨 준 답례인가 보다. 공책에 붙여 두자.'],()=>{S.ev.button=1;save()}),500)}
function throwBall(){if(!ball)return;SND.sfx('bounce');pop(ball.x,ball.y-36,'휙!',P.white,7);ball.rest=false;ball.vx=-240;ball.vz=144;ball.out=1;
 kidTo(FM().spot.kid.x,FM().spot.kid.y,()=>{say('kid',['죄송해요! 공이 담 넘어갔어요…'],()=>say('me',['괜찮아. 다행히 싹은 안 밟았어.'],()=>say('kid',['저 도윤이에요! 할머니 밭 맨날 지나가요. 또 올게요!'],()=>{npc.kid.tx=VIEW.x+L.W+30;npc.kid.then=()=>{npc.kid=null};save()})))});S.ev.ball=1;save()}
const BDX=270,BDY=-108;   // 공이 던져져 멈출 때까지 가는 거리(멈추는 자리에서 거꾸로 재서 던진다)
function updBall(dt){if(!ball)return;const b=ball;if(!b.rest){b.vz-=384*dt;b.z+=b.vz*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.z<=0){b.z=0;if(Math.abs(b.vz)>60){b.vz=-b.vz*.45;SND.sfx('bounce');puff(b.x,b.y,4,[P.soilL],10,4)}else{b.vz=0;if(!b.out){b.vx*=.6;b.vy*=.6;if(Math.abs(b.vx)<10){b.rest=true;b.vx=b.vy=0}}}}
 if(b.out&&b.x<VIEW.x-30)ball=null}}
function updNpc(dt){if(npc.sunja&&npc.sunja<9000){npc.sunja-=dt;if(npc.sunja<=0&&!DLG.some(d=>d.who==='sunja'))npc.sunja=0;else if(npc.sunja<=0)npc.sunja=.5}
 const k=npc.kid;if(k&&k.tx!=null){const dx=k.tx-k.x,dy=k.ty-k.y,d=Math.hypot(dx,dy);if(d<3){k.x=k.tx;k.y=k.ty;k.moving=false;k.fr=0;k.dir=0;const f=k.then;k.then=null;k.tx=null;if(f)f()}else{k.moving=true;k.x+=dx/d*Math.min(d,150*dt);k.y+=dy/d*Math.min(d,150*dt);k.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?3:2):(dy<0?1:0);k.fr=Math.floor(clock*7)%2?1:2}}}
function talkSunja(){const d=S.day;const L2={1:'겨울 시금치는 추위를 견뎌서 달아. 네 할머니 비법이지.',2:'서리 오는 밤엔 어린 싹만 덮어 주면 돼. 다 큰 건 끄떡없어.',4:'국밥집 사장은 냉이 얘기만 나오면 눈이 반짝해.',5:'상추는 겉잎부터 뜯어야 또 나와.',6:'밤에 서리 온대. 비닐 꼭 챙겨.',7:'내일 장날이지? 나도 일찍 나갈게.'};say('sunja',[L2[d]||'오늘도 수고가 많네.']);sunjaShow(6)}
function kidLettuce(){kidTo(FM().spot.kid.x,FM().spot.kid.y,()=>say('kid',['저기요! 학교에서 상추 키워 오래요. 근데 저희 집엔 흙이 없어서…'],()=>{if(S.seeds.sangchu>0||inv('sangchu')>0){if(S.seeds.sangchu>0)S.seeds.sangchu--;S.kidL=1;say('me',['그럼 이거 가져가. 상추 모종 한 포기.'],()=>say('kid',['우와! 매일 물 줄게요! 고맙습니다!'],()=>{npc.kid.tx=VIEW.x+L.W+30;npc.kid.then=()=>{npc.kid=null};save()}))}else{S.kidL=2;say('me',['지금은 모종이 없네. 다음 장날에 꼭 챙겨 줄게.'],()=>say('kid',['약속이에요!'],()=>{npc.kid.tx=VIEW.x+L.W+30;npc.kid.then=()=>{npc.kid=null};save()}))}}))}
function sunjaMarket(){sunjaShow(10);say('sunja',['내일 장날이다. 냉이 꼭 챙겨 와. 국밥집 사장이 눈 빠지게 기다려.'])}
function events(){if(S.scene!=='field'||DLG.length||modal)return;if(S.ev.eve===S.day){eveStep();return}const d=S.day,f=S.f,ev=S.ev,on=(id,at)=>{if(f>=at&&!ev[d+id]){ev[d+id]=1;save();return true}return false};
 const anyPlot=()=>{let best=-1;for(let i=0;i<12;i++){const p=S.plots[i];if(p.s===2&&p.c!=='spinach')best=i}if(best<0)best=S.plots.findIndex(p=>p.s===2);return best<0?5:best};
 const pp=i=>{const c=PLOT(i);return {x:c.cx,y:c.cy+2,k:'plot',i}},A2=FM().spot,yell=(s,z)=>pop(PLOT(1).cx+28,PLOT(0).y-24,s,P.white,z||6);
 if(d===1&&on('m',.42))magpieIn(pp(anyPlot()));
 if(d===2&&on('m',.28)){magpieIn(pp(anyPlot()));setTimeout(()=>yell('또 왔다!'),300)}
 if(FROST(d)&&on('f',.12)){sunjaShow(16);const first=!ev.vin;say('sunja',d===2?['라디오에서 오늘 밤 서리 온대! 어린 싹엔 비닐 덮어 줘.']:['또 서리야. 이번이 마지막 추위래. 잘 덮어 줘.'],()=>{if(first){ev.vin=1;S.vinyl+=8;say('me',['창고에서 비닐 여덟 장을 꺼냈다. 물 준 어린 싹을 눌러 덮자.'])}save()})}
 if(d===4&&on('b',.33)){ball={x:A2.ball.x-BDX,y:A2.ball.y-BDY,z:14,vx:168,vy:-67,vz:168,rest:false};SND.sfx('bounce')}
 if(d===5&&on('m',.38)){mg=null;magpieIn({x:A2.scare.x,y:A2.scare.y-62,k:'hat'})}
 if(d===5&&on('z',.2)&&SEEDS.reduce((a,k)=>a+S.seeds[k],0)<4){sunjaShow(12);say('sunja',['장에서 열무 씨가 남았어. 빈 칸에 심어 봐. 사흘이면 장날 전에 딱 커.'],()=>{S.seeds.yeolmu+=4;pop(A2.sunja.x-30,A2.sunja.y-70,'열무 씨 받았다',P.leafL,6);SND.sfx('happy');save()})}
 if(d===5&&on('k',.62))kidLettuce();
 if(d===6&&on('m',.3)){magpieIn(pp(anyPlot()));setTimeout(()=>yell('이번엔 친구까지?!'),400);setTimeout(()=>{if(mg)pop(mg.x,mg.y-44,'깍깍',P.white,6)},900)}
 if(d===6&&S.kidL===1&&on('k',.18))kidTo(FM().spot.kid.x,FM().spot.kid.y,()=>say('kid',['제 상추 싹 났어요! 할머니 밭 거랑 똑같아요!'],()=>{npc.kid.tx=VIEW.x+L.W+30;npc.kid.then=()=>{npc.kid=null}}));
 if(d===7&&on('m',.4))magpieIn({x:A2.gift.x,y:A2.gift.y,k:'gift'});
 if(d===7&&on('s',.62))sunjaMarket();
 if(f>=1&&!ev[d+'sun']){ev[d+'sun']=1;say('me',['해가 산에 걸렸다. 남은 일 마저 하고 마루에 앉자.'])}}

// ───────── 장터
const meStall=()=>{if(plyr){const e=mkMap().me;plyr.x=e.x;plyr.y=e.y;plyr.dir=0;plyr.tx=null;plyr.path=null;plyr.next=null}};
function goMarket(){if(S.day===3){const tot=SELL.reduce((a,t)=>a+inv(t),0);for(let k=tot;k<Math.min(9,tot+2);k++)addInv('spinach',3)}// 첫 장 재고 바닥선 9단(1일차 수확 +1~2에 해당)
 S.scene='market';const m=S.mk={ph:'prep',front:[],t:0,inv0:JSON.stringify(S.inv),c0:S.coins,dum0:JSON.stringify(S.dum||{}),pk0:S.ev['pick'+S.day]||'',served:0,earned:0,q:[]};
 const have=SELL.filter(t=>inv(t)>0).sort((a,b)=>inv(b)-inv(a));m.front=have.slice(0,2);cust.length=0;meStall();seedWalkers();save();SND.bgm(!SND.muted,'market');
 if(!S.ev['mk'+S.day]){S.ev['mk'+S.day]=1;say('note',['앞줄 두 바구니는 손님이 바로 집어 가요. 많이 팔 것을 앞에 놓아요.','바구니를 눌러 앞줄을 바꾸고, 준비되면 [장 열기]!'])}}
function openMarket(){const m=S.mk;m.ph='sell';m.t=0;m.len=S.day===8?90:50;m.resv=null;m.magDone=S.day!==3&&S.day!==8;m.q=plan();m.groups={};m.pend=[];m.faces=[];m.dumW=[];m.clapW=[];m.st={sim:0,maxWait:0,served:0,left:0,dum:0,clap:0,groups:0,pick:'',ch:0,empty:0,mag:0,hint:0,so:0};m.cres=null;m.cdone={};m.prevN=0;
 // '누구 줄까' 몫 한 단은 장이 열릴 때부터 맡아 둔다(덤·실수로 먼저 다 나가도 누구 줄까는 꼭 온다). 사장님 냉이 이야기를 지키려고 냉이 말고 다른 것부터
 if(m.q.some(o=>o.pick)){const h=SELL.filter(t=>inv(t)>0&&t!=='naengi');m.resv=h.length?h.reduce((a,b)=>inv(b)<inv(a)?b:a):scarcest()}
 nextPair();
 SND.sfx('happy');save()}
// ── 장날 무리(12/25 장날 다시 기획): 한 명씩이 아니라 2~3명 무리가 한꺼번에 온다. 채소가 모자라게(찾는 양 = 재고 × 1.3)
const GRP3=[{id:'couple',who:['h1','h2'],gift:'hat',line:'산에 가기 전에 들렀어요!'},{id:'sisters',who:['s1','s2','s3'],gift:'cloth',line:'우리 셋이 장 보러 왔지~'},{id:'brothers',who:['b1','b2'],gift:'sign',line:'학원 가는 길이에요!'},{id:'grandpas',who:['g1','g2','g3'],gift:'fan',line:'경로당 점심거리 사러 왔네'}];
const GEN=[['v1','v4'],['v3','v8','v6'],['v2','v7'],['v5','v1','v8'],['v6','v3','v4'],['v7','v2']];
const PICK={3:{s:'sunja',n:'party',sn:'순자 할머니',nn:'잔칫집 아주머니',nl:'내일 손주 돌잔치예요! 이거 다 주세요!'},8:{s:'boss',n:'bride',sn:'국밥집 사장님',nn:'처음 온 새댁',nl:'이사 와서 처음 장 보러 왔어요. 이거 다 주세요!'}};
function scarcest(){const h=SELL.filter(t=>inv(t)>0);if(!h.length)return null;return h.reduce((a,b)=>inv(b)<inv(a)?b:a)}
// '누구 줄까' 몫으로 맡아 둔 한 단(m.resv)은 그 두 손님 말고는 못 산다
function avail(t,c){const m=S.mk;const cr=m&&m.cres;
 // 두 무리 마지막 한 단: 짝이 같이 줄 앞에 설 때까지는 아무도 못 받는다(둘이 함께 기다리는 순간을 꼭 만들기)
 if(c&&c.contest&&!(m.cdone||{})[c.contest]&&(!cr||cr.pid!==c.contest))return 0;/* 앞 짝이 고르는 중이면 차례를 기다림 */
 if(c&&c.contest&&cr&&cr.pid===c.contest&&cr.t===t){const pr=cust.find(x=>x!==c&&x.contest===c.contest&&x.st!=='leave'&&x.st!=='paid');if(pr?pr.st!=='ask'||pr.moving:m.q.some(o=>o.contest===c.contest))return 0}
 // 누구 줄까: 두 손님이 다 줄 앞에 설 때까지는 한 사람에게 먼저 못 준다(고르는 순간을 꼭 만들기)
 if(c&&c.pick&&m&&m.resv===t){const pr=cust.find(x=>x!==c&&x.pick&&x.gid===c.gid&&x.st!=='leave'&&x.st!=='paid');if(pr?pr.st!=='ask'||pr.moving:m.q.some(o=>o.pick&&o.gid===c.gid))return 0}
 return Math.max(0,inv(t)-(m&&m.resv===t&&!(c&&c.pick)?1:0)-(cr&&cr.t===t&&!(c&&c.contest===cr.pid)?1:0))}
// 8일째 두 무리 짝: 다음 짝 몫 한 단을 미리 맡아 둔다(가장 넉넉한 채소, 사장님 냉이 말고 먼저)
function nextPair(){const m=S.mk;if(!m||S.day!==8){if(m)m.cres=null;return}m.cdone=m.cdone||{};const pid=['c1','c2'].find(p=>!m.cdone[p]);if(!pid){m.cres=null;return}m.cres=null;const h=SELL.filter(t=>avail(t)>=1);if(!h.length){m.cdone[pid]=1;return}const mem=cust.find(x=>x.contest===pid&&x.st!=='leave'&&x.st!=='paid'&&inv(x.want)>0);if(mem){m.cres={pid,t:mem.want};cust.forEach(x=>{if(x.contest===pid&&x.st!=='paid')x.want=mem.want});return}const nn=h.filter(t=>t!=='naengi'),hh=nn.length?nn:h;m.cres={pid,t:hh.reduce((a,b)=>avail(b)>avail(a)?b:a)}}
function scarcestA(){const h=SELL.filter(t=>avail(t)>0);if(!h.length)return null;return h.reduce((a,b)=>avail(b)<avail(a)?b:a)}
const totA=()=>SELL.reduce((a,t)=>a+avail(t),0);
const pickPending=()=>{const m=S.mk;return !!m&&!m.st.pick&&(m.q.some(o=>o.pick)||cust.some(x=>x.pick&&x.st!=='leave'))};
function plan(){const d=S.day,q=[],stock={};SELL.forEach(t=>stock[t]=inv(t));
 const story=d===3?[{who:'sunja',want:stock.spinach>0?'spinach':'naengi',at:2,sp:'sunja3'},{who:'boss',want:'naengi',at:18,sp:'boss3'}]:[{who:'boss',want:'naengi',at:2,sp:'boss8'},{who:'kid',want:'sangchu',at:19,sp:'kid8'},{who:'sunja',want:stock.yeolmu>0?'yeolmu':stock.jjokpa>0?'jjokpa':'naengi',at:38,sp:'sunja8'}];
 story.forEach(c=>{if(stock[c.want]>0)stock[c.want]--;q.push(c)});
 const tot=SELL.reduce((a,t)=>a+stock[t],0),demand=Math.min(d===8?20:14,Math.round(tot*1.3));
 const sizes=d===8?[2,3,2,3,3,4,2]:[2,3,2,3,2,2],ats=d===8?[3,9,13,26,30,50,58]:[3,6,9,12,15,18];
 let total=sizes.reduce((a,b)=>a+b,0);/* 손님이 너무 많으면 뒤 무리부터 통째로 빼서 '무리' 모양(2~3명)은 지킨다. 찾는 양은 재고보다 늘 많게 */
 for(let i=sizes.length-1;i>=4&&total-sizes[i]>=Math.max(demand,4);i--){if(d===8&&i===5)continue;total-=sizes[i];sizes[i]=0}
 // 원하는 채소: 재고 비율대로(가장 큰 나머지), 날마다 같은 순서로 섞는다. 무리마다 1명은 나올 때 '가장 적게 남은 채소'로 바뀐다
 const wants=[];if(tot>0){const sh=SELL.map(t=>({t,v:total*stock[t]/tot}));sh.forEach(o=>{for(let k=0;k<Math.floor(o.v);k++)wants.push(o.t)});sh.sort((a,b)=>(b.v%1)-(a.v%1));let r=0;while(wants.length<total&&sh.length){wants.push(sh[r%sh.length].t);r++}
  for(let i=wants.length-1;i>0;i--){const j=Math.floor(hash(i,d,91)*(i+1));[wants[i],wants[j]]=[wants[j],wants[i]]}}
 let w=0;if(tot>0)sizes.forEach((n,g)=>{if(n<=0)return;const back=d===8&&g<4&&S.dum&&S.dum[GRP3[g].id]?GRP3[g]:null,named=d===3&&g<4?GRP3[g]:null,ppl=(back||named)?(back||named).who:GEN[g%GEN.length];
  // 8일 '두 무리 마지막 한 단': 무리 2·3, 4·5 의 마지막 사람이 같은 채소를 같이 기다린다(앞 무리 마지막 사람은 뒤 무리와 함께 도착)
  const pairA=d===8&&(g===1||g===3),pairB=d===8&&(g===2||g===4),pid=d===8?(g<=2?'c1':'c2'):'';
  for(let k=0;k<n;k++){const last=k===n-1&&n>=2&&(pairA||pairB);let at=ats[g]+k*.25;if(last&&pairB)at=ats[g]+k*.25+.2;if(last&&pairA)at=ats[g+1]+(sizes[g+1]-1)*.25+.5;// 앞 무리 마지막 사람은 뒤 무리 마지막 사람 바로 뒤에 와서 둘이 함께 기다린다
   q.push({who:ppl[k%ppl.length],want:wants[w++%wants.length]||SELL.find(t=>stock[t]>0),at,gid:d+'g'+g,gn:n,lead:k===0,gname:(back||named)?(back||named).id:'',regular:back?1:0,doyun:d===8&&g===5?1:0,contest:last?pid:''})}});
 // 마지막 한 단, 누구 줄까(장마다 1번): 이야기 손님과 처음 온 손님이 같은 채소를 동시에
 const pk=PICK[d];if(pk&&tot>0){const at=d===8?40:30;q.push({who:pk.s,want:'',at,gid:d+'pick',gn:2,pick:'s'},{who:pk.n,want:'',at:at+.3,gid:d+'pick',gn:2,pick:'n'})}
 if(d===3)q.push({who:'v2',want:'jjokpa',at:20,preview:1,gid:'pv',gn:1});// 까치는 시각이 아니라 첫 무리를 다 맞은 뒤(updMarket)
 if(d===8)q.push({ev:'doyun',at:48});
 return q.sort((a,b)=>a.at-b.at)}
function custSpawn(c){const m=S.mk;
 if(c.ev==='magpie'){magpieMarket();return}
 if(c.ev==='doyun'){const k={who:'kid',x:MX(102),y:MK.counter.y-4,dir:0,st:'stay',moving:false,pose:'up',pat:99,want:'sangchu',box:1,tleft:9};cust.push(k);say('kid',['여기 할머니 맛 채소 있어요오! 우리 반 일등 상추!']);return}
 if(c.lead||c.pick==='s'){const want=c.pick?(m.resv&&inv(m.resv)>0?m.resv:scarcest()):null;if(c.lead){const sc=scarcestA();if(sc)c.want=sc}if(c.pick){if(!want)return;m.resv=want;m.q.forEach(o=>{if(o.gid===c.gid)o.want=want});c.want=want}}
 if(c.pick==='n'){const s=cust.find(o=>o.gid===c.gid);c.want=s?s.want:scarcest();if(!c.want)return}
 if(c.contest){m.cdone=m.cdone||{};if(m.cdone[c.contest])c.contest='';else if(m.cres&&m.cres.pid===c.contest){if(inv(m.cres.t)<=0){const h=SELL.filter(t=>inv(t)>0);if(h.length){const sib=cust.find(x=>x.contest===c.contest&&x!==c&&x.st!=='leave');m.cres.t=sib&&inv(sib.want)>0?sib.want:h.reduce((a,b)=>inv(b)>inv(a)?b:a)}}if(inv(m.cres.t)>0)c.want=m.cres.t;else c.contest=''}else if(!m.cres){const t=scarcestA();if(t){m.cres={pid:c.contest,t};c.want=t}else c.contest=''}else{const sib=cust.find(x=>x.contest===c.contest&&x!==c&&x.st!=='leave');const h=SELL.filter(t=>avail(t)>=1);if(sib&&inv(sib.want)>0)c.want=sib.want;else if(h.length)c.want=h.reduce((a,b)=>avail(b)>avail(a)?b:a);else c.contest=''}}/* 앞 짝이 아직 고르는 중이면 같은 채소를 바라고 기다림(nextPair 가 그 채소를 맡음) */
 if(c.gid&&!m.groups[c.gid]){m.groups[c.gid]={n:c.gn||1,served:0,gone:0,dum:0,name:c.gname||''};if(!c.preview&&!c.pick)m.st.groups++}
 const P0=c.sp?(c.sp==='sunja3'?99:14):c.pick?14:c.preview?99:c.regular?12:c.doyun?6:7;
 const x0=MX(-12-cust.length*3),gh=GHOST.get(c);GHOST.delete(c);
 cust.push(Object.assign({x:x0,dx:(gh?gh.x:VIEW.x-24)-x0,y:MK.counter.y,dir:2,moving:true,st:'walk',pat:P0,pat0:P0,flip:false},c));
 if(c.lead&&c.gname&&!c.regular&&S.day===3){const g=GRP3.find(o=>o.id===c.gname);if(g)setTimeout(()=>{const cu=cust.find(o=>o.gid===c.gid);if(cu)pop(cu.x+20,OVER(cu),g.line,P.white,5)},1200)}}
function updMarket(dt){const m=S.mk;if(!m||m.ph!=='sell'||DLG.length||modal)return;m.t+=dt;
 for(let i=m.pend.length-1;i>=0;i--){const p=m.pend[i];p.t-=dt;if(p.t<=0){m.pend.splice(i,1);p.fn()}}
 if(m.press)m.press.t+=dt;
 while(m.q.length&&m.q[0].at<=m.t)custSpawn(m.q.shift());
 updMag(dt);
 // 줄: 앞 네 사람은 좌판 앞에 나란히(무리 3명 + 앞 무리 남은 1명), 나머지는 뒤에 선다
 const K=mkMap().k;updGhost(dt);let slot=0;for(const c of cust){if(c.shrug>0)c.shrug-=dt;if(c.shake>0)c.shake-=dt;if(c.hop>0)c.hop-=dt;if(c.st==='leave'){c.x+=40*K*dt;c.dir=2;c.moving=true;continue}
  if(c.box){c.tleft-=dt;if(c.tleft<=0){c.st='leave';c.box=0;c.pose=null}continue}
  if(c.st==='stay'||c.st==='paid')continue;
  const tx2=MX(68-(slot<4?slot*20:62+(slot-3)*12));const front=slot<4;slot++;
  if(c.st==='wait'){continue}
  if(Math.abs(c.x-tx2)>1){c.x+=Math.sign(tx2-c.x)*Math.min(Math.abs(tx2-c.x),46*K*dt);c.moving=true;c.dir=2}
  else{c.moving=false;c.dir=1;if(front){if(c.st==='walk'){c.st='ask';c.askT=0;
     if(c.regular&&c.lead){const g=GRP3.find(o=>o.gid===c.gname||o.id===c.gname);giftFrom(c,g)}
     if(c.pick==='n')pop(c.x,OVER(c),PICK[S.day].nl,P.white,5);
     if(c.sp==='sunja3')m.st.hint=1;
     // 8일째: 순자 할머니가 다시 와서 덤 한 번 더(되는 만큼 있을 때만 손 안내)
     if(c.sp==='sunja8'&&!S.ev.dum8){S.ev.dum8=1;m.st.hint=1;const ok=avail(c.want,c)>=2;if(ok)m.dumHint=1;say('sunja',ok?['나 또 왔다~ 오늘도 꾹 눌러서 한 줌 얹어 줄 거지?']:['나 또 왔다~ 한 단만 주면 돼.'])}if(c.sp==='sunja3'&&!S.ev.dumTut){S.ev.dumTut=1;m.dumHint=1;say('sunja',['시금치 한 단 줄래?','네 할머니는 늘 한 줌 더 얹었어. 바구니를 꾹 누르고 있다가 건네 봐.'])}}
   if(c.st==='ask'){c.askT+=dt;
    if(c.preview){if(c.askT>1.2&&!c.said){c.said=1;c.hop=.5;pop(c.x,OVER(c),'쪽파는 다음 장에 있어요?',P.white,5);setTimeout(()=>{c.st='leave'},1400)}continue}
    if(!(c.contest&&!(m.cdone||{})[c.contest])&&!DLG.length&&!modal)c.pat-=dt;/* 말풍선·고르기 창이 떠 있는 동안은 아무도 조급해하지 않는다 *//* 두 무리 짝 손님은 고를 때까지 기다려 준다 */if(c.pat<=0&&c.saidNo){c.st='leave';c.hop=.3;m.st.so=(m.st.so||0)+1;const g=m.groups[c.gid];if(g)g.gone++;continue}// 다 팔려서 가는 건 웃으며 간다(놓친 손님 아님)
    if(c.pat<=0){c.st='leave';c.shrug=.6;pop(c.x,HEAD(c,16),'…',P.white,6);m.st.left++;if(c.pick&&!cust.some(x=>x!==c&&x.pick&&x.st==='ask'))m.resv=null;if(c.contest&&m.cres&&m.cres.pid===c.contest){(m.cdone=m.cdone||{})[c.contest]=1;nextPair()}const g=m.groups[c.gid];if(g)g.gone++}// 오래 기다리면 어깨 한번 으쓱하고 간다(벌 글자 없음)
    if(c.pat>0&&c.want&&avail(c.want,c)===0&&!c.saidNo&&c.who!=='boss'&&!c.pick&&!(c.contest&&!(m.cdone||{})[c.contest])){c.saidNo=1;c.pat=Math.min(c.pat,2.2);pop(c.x,OVER(c),inv(c.want)>0?'아, 그건 맡아 둔 거구나~':JO(CR[c.want].n,'은','는')+' 다음 장에 살게요',P.white,inv(c.want)>0?7:6)}}}}}
 for(let i=cust.length-1;i>=0;i--)if(cust[i].x>MX(170)){const c=cust[i];if(c.x<VIEW.x+L.W+30)WALK.push({who:c.who,x:c.x,y:c.y,vx:40*K,t:0});cust.splice(i,1)}// 화면 끝까지는 지나가는 사람으로 계속 걸어간다
 // 까치: 첫 무리를 다 맞은 뒤(또는 22초) 맡아 둔 것 말고 두 단 이상 남았을 때 꼭 한 번
 if(!m.magDone&&!DLG.length&&(Object.values(m.groups).some(g=>g.n>=2&&g.served+g.gone>=g.n)||m.t>22)&&totA()>=2){m.magDone=1;m.pend.push({t:1,fn:magpieMarket})}
 if(!m.magDone&&totA()<2&&m.t>4)m.magDone=1;
 // 다 팔리면 빈 장 없이: 아직 안 온 손님은 오지 않고, 남은 손님이 인사하고 가면 장이 끝난다
 if(SELL.reduce((a,t)=>a+inv(t),0)===0&&m.q.length&&!pickPending())m.q.length=0;
 if(m.t>3&&!cust.some(c=>c.st==='ask'||c.st==='walk'||c.st==='wait'||c.st==='stay')){m.st.empty+=dt;m.er=(m.er||0)+dt;
  // 좌판 앞이 1초 남짓 비면 다음 손님을 바로 부른다(남은 차례는 그대로, 시간만 당김)
  if(m.er>1.2&&m.q.length&&m.q[0].at>m.t+.1){const dd=m.q[0].at-m.t;m.q.forEach(o=>o.at-=dd);m.er=0}}else m.er=0;// 좌판 앞에 아무도 없는 시간(비평용)
 // 동시에 두 명 이상 기다리는 순간 세기(비평용)
 const n=cust.filter(c=>(c.st==='ask'||c.st==='walk'||c.st==='wait')&&c.x>MX(-4)&&c.want).length;if(n>=2&&n>(m.prevN||0))m.st.sim++;/* 말풍선이 하나 더 떠서 2개 이상이 된 순간마다 셈(보이는 대로) */m.prevN=n;m.st.maxWait=Math.max(m.st.maxWait,n);
 if((m.t>m.len||(!m.q.length&&!cust.some(c=>c.st!=='leave')&&!m.mag))&&!DLG.length){m.ph='after';afterMarket()}}
function counterCust(){return cust.find(c=>c.st==='ask'&&!c.moving&&!c.preview)}
const asking=()=>cust.filter(c=>c.st==='ask'&&!c.moving&&!c.preview);
// 덤 단골 선물(정해진 꾸미기 1개): 부부 → 밀짚모자, 세 자매 → 꽃무늬 보자기, 형제 → 손글씨 간판, 할아버지들 → 부채
const GIFTN={hat:'밀짚모자',cloth:'꽃무늬 보자기',sign:'손글씨 간판',fan:'부채'};
function giftFrom(c,g){if(!g||(S.gift&&S.gift[g.gift]))return;S.gift=S.gift||{};S.gift[g.gift]=1;if(g.gift==='cloth'){S.own.cflower=1;S.eq.cloth='cflower'}
 c.hop=.6;say(c.who,['지난번 덤 고마워요! 이거 받아요.']);puff(c.x,c.y-ART.PH,12,[P.red,P.coin,P.white],18,12);setTimeout(()=>pop(mkMap().tc,mkMap().ty+40,GIFTN[g.gift]+' 선물!',P.coin,6),700);SND.sfx('happy');save()}
// 장터 까치(3일 약 30초): 냉이 한 단을 물고 감 → 누르면 지나가던 할아버지 모자 위에 '척'
function magpieMarket(){const m=S.mk;const t=avail('naengi')>0?'naengi':scarcestA();if(!t)return;m.st.mag=1;const b=MK.front[m.front.indexOf(t)]||MK.back;m.mag={st:'in',x:Math.min(VIEW.x+L.W+20,MX(150)),y:mkMap().ty-40,tx:b.x,ty:b.y-34,t:0,want:t};SND.sfx('magpie')}
function updMag(dt){const m=S.mk,g=m&&m.mag;if(!g)return;g.t+=dt;
 if(g.st==='in'){g.x+=(g.tx-g.x)*Math.min(1,dt*3);g.y+=(g.ty-g.y)*Math.min(1,dt*3);if(Math.hypot(g.tx-g.x,g.ty-g.y)<2*mkMap().k){if(avail(g.want)<=0){g.st='out';return}takeInv(g.want);g.st='hold';g.t=0;pop(g.x,g.y-40,'깍!',P.white,6);
   cust.push({who:'g3',x:MX(-10),dx:VIEW.x-24-MX(-10),y:MK.counter.y+22,dir:2,st:'stay',moving:true,pat:99,want:'',walker:1})}}
 else if(g.st==='hold'){g.x+=(MX(70)-g.x)*dt*1.2;g.y+=(mkMap().ty+70-g.y)*dt*1.2;const gp=cust.find(c=>c.walker);if(gp&&gp.x<MX(60)){gp.x+=24*mkMap().k*dt;gp.moving=true}if(g.t>3.5)dropMag()}
 else if(g.st==='drop'){g.t2-=dt;if(g.t2<=0){g.st='out';g.t=0}}
 else if(g.st==='out'){g.x+=90*mkMap().k*dt;g.y-=40*mkMap().k*dt;if(g.t>2)m.mag=null}}
function dropMag(){const m=S.mk,g=m.mag;if(!g||g.st!=='hold')return;g.st='drop';g.t2=.6;const gp=cust.find(c=>c.walker);SND.sfx('shake');
 if(gp){fly(g.want,g.x,g.y+14,gp.x,gp.y-ART.PH-6,()=>{gp.hatB=g.want;gp.hop=.5;SND.sfx('happy');gp.moving=false;say('g3',S.day===8?['또 내 모자 위야? 허허, 그 까치 단골이네.','이번 '+CR[g.want].n+'도 내가 사지!']:['하늘에서 '+JO(CR[g.want].n,'이','가')+' 오네… 이거 내가 사지!'],()=>{const val=CR[g.want].pr;for(let i=0;i<val;i++)setTimeout(()=>fly('coin',gp.x,gp.y-30,MK.coin.x,MK.coin.y-20,()=>{S.coins++;m.earned++;SND.sfx('coin');coinBump=.18;save()}),200+i*120);m.faces.push('g3');gp.st='leave';gp.walker=0;save()})})}}
function tapMarket(wx,wy,down){const m=S.mk;if(!m)return;
 const on=f=>Math.abs(wx-f.x)<=26&&wy>=f.y-48&&wy<f.y+18,hitF=k=>on(MK.front[k]),hitB=on(MK.back);
 if(m.ph==='prep'){for(let k=0;k<2;k++)if(hitF(k)){modal={k:'pick',slot:k};SND.sfx('ui');return}return}
 if(m.ph!=='sell')return;
 if(m.mag&&m.mag.st==='hold'&&Math.abs(wx-m.mag.x)<32&&Math.abs(wy-m.mag.y-6)<34){dropMag();return}
 for(let k=0;k<2;k++)if(hitF(k)){if(!asking().length){if(S.day!==3){modal={k:'pick',slot:k};SND.sfx('ui')}return}// 손님이 없을 때 앞줄 바구니 = 앞줄 바꾸기
  m.press={k,t:0};return}// 누르기 시작: 떼면 건넴, 0.4초 넘게 꾹 = 덤
 if(hitB){modal={k:'back'};SND.sfx('ui')}}
function marketRelease(){const m=S.mk;if(!m||!m.press)return;const p=m.press;m.press=null;if(m.ph!=='sell')return;give(m.front[p.k],MK.front[p.k],{dum:p.t>=.4})}
function give(t,from,o){o=o||{};const m=S.mk,as=asking();if(!t||inv(t)===0){SND.sfx('nope');return}if(!as.length){pop(mkMap().tc,mkMap().ty+150,'손님을 기다려요',P.white,5);return}
 const cand=as.filter(x=>x.want===t&&avail(t,x)>0);if(!cand.length&&as.some(x=>x.want===t&&(x.contest||x.pick))){const w2=as.find(x=>x.want===t&&(x.contest||x.pick));pop(w2.x,OVER(w2),'이건 맡아 둔 거예요~',P.coin,7);return}if(!cand.length){SND.sfx('nope');const f=as[0];pop(f.x,OVER(f),JO(CR[t].n,'은','는')+' 말고~',P.white,5);f.shake=.4;return}
 // 마지막 한 단: 이야기 손님과 처음 온 손님이 둘 다 이걸 원하면 누구 줄지 고른다
 const pa=cand.find(x=>x.pick==='s'),pb=cand.find(x=>x.pick==='n');if(pa&&pb&&!o.to){modal={k:'who',t,from,dum:o.dum,a:pa,b:pb};SND.sfx('ui');return}
 const c=o.to||cand[0];
 if(from&&from.x===MK.back.x&&from.y===MK.back.y&&!o.now){c.st='wait';plyr&&(plyr.dir=1);m.pend.push({t:.8,fn:()=>{if(plyr)plyr.dir=0;if(inv(t)>0){c.st='ask';give(t,from,Object.assign({},o,{now:1,to:c}))}else c.st='ask'}});return}// 뒤 바구니: 몸 돌려 뒤지는 0.8초
 const pickWait=pickPending()&&!c.pick,totInv=SELL.reduce((a2,x)=>a2+inv(x),0);const dum=o.dum&&avail(t,c)>=2&&totInv-2>=(pickWait?1:0);if(o.dum&&!dum)setTimeout(()=>pop(c.x,OVER(c),'괜찮아요~',P.white,5),120);// 마지막 한 단 몫은 덤으로 쓰지 않는다
 const q=takeInv(t);if(dum)takeInv(t);const val=CR[t].pr+(q>=3?1:0);c.hop=.5;
 m.faces.push(c.who);if(dum){m.dumW.push(c.who);m.st.dum++;const g=m.groups[c.gid];if(g){g.dum=1;if(g.name&&S.day===3){S.dum=S.dum||{};S.dum[g.name]=1}}m.dumHint=0;
  setTimeout(()=>{pop(c.x,OVER(c),'아이고, 손도 크네!',P.coin,6);puff(c.x,c.y-ART.PH-6,10,[P.red,P.white],14,12)},150)}
 const fx=from?from.x:mkMap().tc,fy=(from?from.y:mkMap().ty+92)-26;fly(t,fx,fy,c.x,c.y-24,()=>{SND.sfx('happy')});if(dum)setTimeout(()=>fly(t,fx,fy,c.x+5,c.y-30,()=>SND.sfx('happy')),140);
 c.st='paid';m.served++;m.st.served++;
 // 두 무리 마지막 한 단: 준 쪽 무리는 박수, 다른 쪽은 다른 채소로 바꿔 산다(실패 아님)
 if(c.contest&&m.cres&&m.cres.pid===c.contest&&m.cres.t===t){const pid=c.contest,o2=cust.find(x=>x!==c&&x.contest===pid&&x.st!=='leave'&&x.st!=='paid');(m.cdone=m.cdone||{})[pid]=1;nextPair();
  if(o2){if(o2.st==='ask')m.st.ch++;o2.contest='';const g2=m.groups[o2.gid];if(g2)g2.sw=1;const alt=SELL.filter(v=>v!==t&&avail(v,o2)>0).sort((a,b)=>avail(b,o2)-avail(a,o2))[0];
   if(alt){o2.want=alt;o2.switched=1;o2.pat=Math.max(o2.pat,6);o2.hop=.5;setTimeout(()=>pop(o2.x,L.mode==='P'?o2.y+34:OVER(o2),'그럼 '+JO(CR[alt].n,'으로','로')+' 할게요~',P.white,5),300)}else{o2.saidNo=1;o2.pat=Math.min(o2.pat,2);setTimeout(()=>pop(o2.x,OVER(o2),'다음 장에 또 올게요~',P.white,5),300)}}}
 // 마지막 한 단이 남으면 그때 '누구 줄까' 두 손님이 온다(정한 시각보다 먼저)
 if(SELL.reduce((a,x)=>a+inv(x),0)<=2&&m.q.some(o=>o.pick)){if(!m.resv)m.resv=scarcest();m.q.forEach(o=>{if(o.pick)o.at=Math.min(o.at,m.t+1.2+(o.pick==='n'?.3:0))});m.q.sort((a,b)=>a.at-b.at)}
 for(let i=0;i<val;i++)setTimeout(()=>{fly('coin',c.x,c.y-30,MK.coin.x,MK.coin.y-20,()=>{S.coins++;m.earned++;SND.sfx('coin');basketBump=.2;coinBump=.18;puff(MK.coin.x,MK.coin.y-24,3,[P.coin,P.white],10,8);save()})},250+i*120);
 const lines={spinach:'시금치 달다~',naengi:'냉이 향 좋네!',yeolmu:'열무김치 담가야지',sangchu:'상추 싱싱하다!',jjokpa:'쪽파 파전 해야겠다'};if(!dum)pop(c.x,HEAD(c,20),q>=3?'실하네!':lines[t],P.coin,5);
 if(c.regular&&c.lead===false)pop(c.x,OVER(c),'또 왔어요!',P.white,5);
 // 무리 전원에게 다 건네면 '한 번에 다 샀다!' — 박수·동전 1닢 더·장 사진에 웃는 얼굴
 const g=m.groups[c.gid];if(g&&!c.pick&&!c.sp){g.served++;(g.ws=g.ws||[]).push(c.who);if(g.served>=g.n&&!g.gone&&!g.sw&&g.n>=2){g.ws.forEach(w=>m.clapW.push(w));m.st.clap++;cust.filter(x=>x.gid===c.gid).forEach(x=>x.hop=.8);setTimeout(()=>{pop(c.x,OVER(c,12),'한 번에 다 샀다!',P.coin,6);puff(c.x,c.y-ART.PH-6,14,[P.coin,P.white,P.red],20,14);SND.sfx('happy');fly('coin',c.x,c.y-30,MK.coin.x,MK.coin.y-20,()=>{S.coins++;m.earned++;SND.sfx('coin');coinBump=.18;save()})},450)}}
 const sp2=c.sp;c.st='leave';c.pose=null;
 if(c.pick){const other=cust.find(x=>x.gid===c.gid&&x!==c&&x.st==='ask');const pk=PICK[S.day];S.ev['pick'+S.day]=c.pick==='s'?'story':'new';m.st.pick=S.ev['pick'+S.day];m.resv=null;
  if(other){other.st='stay';other.hop=.4;m.st.ch++}
  const done=()=>{if(other){other.st='leave'}save()};
  if(c.pick==='s')say(pk.s,S.day===3?['그래, 고맙다.','네 할머니랑 새벽마다 이 길로 장 보러 다녔지. 보따리 이고, 수다 떨면서.']:['역시! 이걸로 된장국 한 솥 끓인다.','다 끓으면 너도 한 그릇 먹고 가. 꼭이다!'],()=>{if(other)pop(other.x,OVER(other),'괜찮아요, 다음 장에 또 올게요!',P.white,5);done()});
  else say(pk.s,['잘했다. 처음 온 사람 먼저 챙겨야 또 온다.'],()=>say(pk.n,S.day===3?['고마워요! 돌잔치 떡 나오면 꼭 한 접시 갖다줄게요!']:['고맙습니다! 집에 가서 쪽지라도 써 둘게요.'],done))}
 if(sp2==='sunja3'){c.st='stay';say('sunja',dum?['(한 줌 더 얹은 걸 보고 웃는다)','…네 할머니 손이네. 그 사람도 꼭 이렇게 줬어.']:['(시금치 한 잎을 씹어 본다)','…네 할머니 맛이다.','그 사람, 장에 나오면 꼭 시금치부터 팔았지. 나는 그 옆에서 냉이 팔고.'],()=>{c.st='leave';S.ev.taste=1;save()})}
 if(sp2==='boss3'||sp2==='boss8'){c.pose='up';c.st='stay';say('boss',sp2==='boss3'?['냉이! 냉이 있었어?! 이거지!! 이 향이야!','오늘 국밥집 냉이된장국 개시다! 고마워!']:['왔다 왔어, 냉이! 기다렸다고!','잠깐만 있어 봐. 오늘은 내가 한 그릇 쏜다!'],()=>{c.st='leave';c.pose=null;if(sp2==='boss8')S.ev.treat=1;save()})}
 if(sp2==='kid8'){c.st='stay';say('kid',S.kidL===2?['약속한 상추! 엄마가 사 오래요. 학교 숙제는 제가 다시 해 볼게요!']:['엄마 심부름이에요! 제 상추는 벌써 손바닥만 해요!'],()=>{c.st='leave';save()})}
 if(sp2==='sunja8'){c.st='stay';say('sunja',(dum?['(얹어 준 한 줌을 보고 웃는다) 그래, 이 손이야.']:[]).concat(['네 할머니한테 전화해야겠다. 이 맛 그대로라고.']),()=>{c.st='leave';save()})}
 save()}
function bossMiss(){const m=S.mk;if(!m||S.ev['bm'+S.day])return;S.ev['bm'+S.day]=1;say('boss',['냉이… 없어…?','(털썩) …다음 장엔 꼭… 꼭 부탁해…'],()=>say('me',['다음 장 냉이, 꼭 맡아 둘게요!']))}
function afterMarket(){const m=S.mk;cust.length=0;m.press=null;
 // 오늘 장 사진: 건넨 얼굴, 덤 받은 사람은 손 흔듦, '한 번에 다 샀다' 무리는 박수. 공책에 붙고 1장 끝에 두 장 나란히
 S.photo=S.photo||{};const fa=[];(m.faces||[]).forEach(w=>{if(!fa.includes(w))fa.push(w)});S.photo[S.day]={f:fa.slice(0,12),w:[...new Set(m.dumW||[])],c:[...new Set(m.clapW||[])],pk:S.ev['pick'+S.day]||''};
 if(m.st){m.st.photo=S.photo&&S.photo[S.day]?1:0;m.st.empty=Math.round(m.st.empty*10)/10;m.st.len=Math.round(m.t);const st=Object.assign({day:S.day},m.st);(window.__tbStats=window.__tbStats||[]).push(st);try{console.log('[teotbat-market]',JSON.stringify(st))}catch(e){}}
 const go=()=>{m.ph='photo';m.pt=3;m.phB=0;SND.sfx('happy');save()};// 가게 전에 '오늘 장 사진'을 2초 남짓 보여 준다
 const left=SELL.reduce((a,t)=>a+inv(t),0);
 if(S.day===8&&S.ev.treat){say('boss',['자, 냉이된장국 한 그릇! 뜨거우니까 후후 불어 먹어.'],()=>{S.ev.bowl=1;say('me',['(후루룩) …봄 맛이다.'],()=>{S.ev.bowl=0;shareScene(go)})})}
 else if(S.day===8)shareScene(go)
 else{const end=()=>say('me',[m.earned>0?'장 보러 온 사람들 덕에 바구니가 가벼워졌다. 동전 바구니는 묵직하다.':'오늘은 조용한 장이었다. 다음 장엔 바구니를 더 채워 오자.'],go);
  if(left){cust.push({who:'sunja',x:SH(0).x,y:SH(0).y,dir:0,st:'stay',moving:false,pat:99,want:'spinach'});say('sunja',['남은 건 내가 경로당 가져갈게. 어르신들 저녁 반찬 하면 딱이다.'],()=>{flyBundles(99,SH(0).x,SH(0).y-30);setTimeout(()=>{cust.length=0;save();end()},600)})}else end()}}
// 마지막 장 뒤: 남은 채소는 사람에게 건넨다(순자 할머니·도윤·할머니께 상자)
const SH=i=>mkMap().share[i];                                      // 장 끝나고 남은 것을 받으러 온 두 사람 자리
function flyBundles(n,tx2,ty2){const b=MK.back;let k=0;for(const t of SELL){while(inv(t)>0&&k<n){takeInv(t);const d=k*140;setTimeout(()=>{fly(t,b.x,b.y-20,tx2,ty2,()=>{SND.sfx('happy');puff(tx2,ty2,5,[P.coin,P.white],12,6)})},d);k++}}return k}
function shareScene(done){const n=SELL.reduce((a,t)=>a+inv(t),0);if(!n){done();return}
 if(S.ev.shared){/* 이미 나눈 날(다시 연 장 등): 남은 건 말없이 사라지지 않고 순자 할머니가 경로당으로 */cust.length=0;cust.push({who:'sunja',x:SH(0).x,y:SH(0).y,dir:0,st:'stay',moving:false,pat:99,want:'spinach'});say('sunja',['남은 건 내가 경로당 가져갈게. 어르신들 봄 반찬 하면 딱이다.'],()=>{flyBundles(99,SH(0).x,SH(0).y-30);setTimeout(()=>{cust.length=0;save();done()},600)});return}
 cust.length=0;cust.push({who:'sunja',x:SH(0).x,y:SH(0).y,dir:0,st:'stay',moving:false,pat:99,want:'spinach'},{who:'kid',x:SH(1).x,y:SH(1).y,dir:0,st:'stay',moving:false,pat:99,want:'sangchu'});
 const a=Math.max(1,Math.ceil(n/3)),b=Math.max(0,Math.min(n-a,Math.ceil(n/3)));
 say('me',['장을 접고 보니 바구니에 채소가 좀 남았다.','남은 건 팔지 말고… 고마운 사람들한테 건네자.'],()=>{flyBundles(a,SH(0).x,SH(0).y-30);
  say('sunja',['어머, 나 주는 거야? 네 할머니도 장 끝나면 꼭 이렇게 싸 줬어.'],()=>{if(b)flyBundles(b,SH(1).x,SH(1).y-30);
   say('kid',['우와! 엄마가 좋아하겠다! 다음엔 제 상추 갖다 드릴게요!'],()=>{const r=flyBundles(99,mkMap().me.x,mkMap().me.y-20);
    say('me',[r?'나머지는 상자에 담아 할머니께 부치자. 「할머니, 제가 키웠어요.」':'할머니께는 전화로 자랑해야지.'],()=>{S.ev.shared={s:a,k:b,g:r};cust.length=0;save();done()})})})})}
function shopBuy(it){if(it.k==='seed'||it.k==='tool'){if(S.coins<it.p){SND.sfx('nope');return}S.coins-=it.p;it.give(S);SND.sfx('coin');pop(VIEW.x+L.W/2,VIEW.y+L.H/2-20,it.n+' 샀다',P.coin,6);save();mirror();return}
 if(ownIt(it.id)){S.eq[it.k]=S.eq[it.k]===it.id?'':it.id;SND.sfx('ui');save();return}
 if(S.coins<it.p){SND.sfx('nope');return}S.coins-=it.p;S.own[it.id]=1;S.eq[it.k]=it.id;SND.sfx('happy');pop(VIEW.x+L.W/2,VIEW.y+L.H/2-20,it.n+'!',P.coin,6);save();mirror()}
const homePos=()=>{const h=FM().spot.home;if(plyr){plyr.x=h.x;plyr.y=h.y;plyr.dir=0;plyr.tx=null;plyr.path=null;plyr.next=null}};
function endMarket(){modal=null;S.mk=null;cust.length=0;S.scene='field';homePos();endDay()}

// ───────── 업데이트
function update(dt){clock+=dt;if(stale)return;if(shake>0)shake-=dt;cam.x*=.86;cam.y*=.86;if(basketBump>0)basketBump-=dt;if(coinBump>0)coinBump-=dt;if(S.ev.scw>0)S.ev.scw-=dt;
 const paused=DLG.length||modal;
 if(plyr)updPlayer(dt,paused);
 updNpc(dt);updBall(dt);updMagpie(dt);updWalkers(dt);
 sunV+=(S.f-sunV)*Math.min(1,dt*2.2);
 if(S.scene==='field')events();
 if(S.scene==='field'&&S.day===1&&S.tut>=4&&!S.ev.tipDone&&!paused)S.ev.tipT=(S.ev.tipT||0)+dt;
 if(S.scene==='market'){if(S.mk&&S.mk.ph==='photo'&&!DLG.length){S.mk.pt-=dt;if(S.mk.pt<=0){S.mk.ph='shop';modal={k:'shop',t0:clock};save()}}updMarket(dt);const m=S.mk;if(m&&m.ph==='sell'){const c=counterCust();if(c&&c.who==='boss'&&c.want==='naengi'&&avail('naengi',c)===0&&!S.ev['bm'+S.day]){bossMiss();c.st='leave'}}}
 if(ptr.hold){const h=ptr.hold;if(h.arr){h.t+=dt;if(Math.floor(h.t*12)!==Math.floor((h.t-dt)*12))SND.sfx('shake');if(h.t>=HOLD&&!h.ready){h.ready=true;pop(plyr.x,HEAD(plyr,18),'놓아요!',P.coin,5)}}}
 if(botOn)bot(dt);
 if(Math.floor(clock*2)!==Math.floor((clock-dt)*2)&&S.scene==='field')saveTick()}
let lastAuto=0;function saveTick(){if(!document.hidden&&Date.now()-lastAuto>8000){lastAuto=Date.now();save()}}
function updPlayer(dt,paused){const p=plyr;if(p.sl&&(p.sl.t+=dt/.12)>=1)p.sl=null;if(p.act>0)p.act-=dt;if(p.sq>0)p.sq-=dt*4;if(p.pump>0)p.pump-=dt;
 let kx=0,ky=0;if(!paused){if(keys.ArrowLeft||keys.KeyA)kx--;if(keys.ArrowRight||keys.KeyD)kx++;if(keys.ArrowUp||keys.KeyW)ky--;if(keys.ArrowDown||keys.KeyS)ky++}
 if(S.scene==='market'){const M=mkMap();p.tx=null;p.next=null;if(kx){p.x=Math.max(M.tc-84,Math.min(M.tc+84,p.x+kx*120*dt));p.moving=true;p.wt+=dt}else p.moving=false;p.y=M.me.y;return}// 장터에서는 좌판 뒤에서만 움직인다
 if(kx||ky){p.tx=null;p.path=null;p.next=null;const v=190*dt/(kx&&ky?1.414:1),nx=p.x+kx*v,ny=p.y+ky*v;if(free(nx,p.y))p.x=nx;if(free(p.x,ny))p.y=ny;p.dir=Math.abs(kx)>=Math.abs(ky)?(kx<0?3:2):(ky<0?1:0);p.moving=true;p.wt+=dt}
 else if(p.tx!=null&&!paused){const q=p.path&&p.path[0];if(!q){p.tx=null;p.moving=false;const a=p.next;p.next=null;arrive(a)}
  else{const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy),v=(botOn?420:230)*dt;if(d<=v){p.x=q.x;p.y=q.y;p.path.shift()}else{p.x+=dx/d*v;p.y+=dy/d*v}if(d>1)p.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?3:2):(dy<0?1:0);p.moving=true;p.wt+=dt}}
 else p.moving=false;
 if(p.moving&&clock-lastStep>.28){lastStep=clock;SND.sfx('step')}}

// ───────── 그리기 순서: 바닥 → 두둑 → 물건·사람 → 효과 → 시간 빛깔 → UI
function render(dt){hits=[];uiA=0;camera(dt);const shk=shake>0?Math.round((Math.random()-.5)*3):0,farm=S.scene!=='market',dusk=ending();
 lx.fillStyle=P.ink;lx.fillRect(0,0,L.W,L.H);lx.save();lx.translate(shk+Math.round(cam.x),Math.round(cam.y));if(!farm)lx.drawImage(ground(),VIEW.x,VIEW.y,L.W,L.H,0,0,L.W,L.H);
 lx.translate(-VIEW.x,-VIEW.y);
 drawScene();if(farm&&S.scene!=='title'&&!dusk)hintsWorld();if(S.scene!=='title')ambient(dt);
 drawFX(dt);lx.restore();grade(dusk);
 lx.save();lx.translate(-VIEW.x,-VIEW.y);if(S.scene==='night'&&!dusk)nightGlow();if(!farm){signText();if(S.mk&&S.mk.ph==='sell')marketWorldUI()}lx.restore();
 vignette();if(S.scene==='title'){titleUI();return}
 if(S.ev.bowl)gukbap();hudUI(dusk);
 if(S.scene==='night')nightUI();else if(S.scene==='end')endUI();
 else if(S.scene==='dawn')dawnUI();else if(S.scene==='market')marketUI();
 if(modal)modalUI();
 drawDlg(dt);L.uiShare=uiA/(L.W*L.H);if(stale)staleUI()}
// 가운데 창 틀: 크기를 넘으면 화면에 맞춘다
function frame(w,h,st,dy){w=Math.min(L.W-16,Math.round(w));h=Math.min(L.H-12,Math.round(h));const x=Math.round((L.W-w)/2),y=Math.round((L.H-h)/2+(dy||0));panel(x,y,w,h,st||'paper');return {x,y,w,h,cx:x+w/2}}
// 다른 창에서 더 앞선 기록을 쓰는 중: 이 창은 저장을 멈추고 부드럽게 알린다(기록이 뒤로 가지 않게)
function staleUI(){texts.length=0;hits=[];tint(.93,P.ink);const F=L.f,b=frame(E(180),E(64));ART.icon(lx,'note',b.x+8,b.y+9,L.k);
 const X=b.x+14+13*L.k;tx('다른 창에서 이어 하고 있어요',X,b.y+9,F.m,P.redD);tx('기록은 그대로 지켜져요',X,b.y+9+LH(F.m),F.s,P.soil);btn(b.cx-E(50),b.y+b.h-E(24),E(100),E(18),'여기서 이어 하기',()=>{SND.sfx('ui');resumeHere()},{st:'green',id:'resume'});cornerBtns(false)}
function grade(dusk){const sc=S.scene,f=sunV;if(dusk){lx.globalAlpha=.42;ART.sunset(lx,L.W,Math.round(L.H*.62));lx.globalAlpha=1;tint(.2,P.orange);tint(.1,P.purple);return}
 if(sc==='title')tint(.12,'#1d2747');else if(sc==='field'){if(f<.26)tint((.26-f)/.26*.16,P.coin);if(f>.55)tint(Math.min(.3,(f-.55)*.95),P.orange);if(f>.82)tint(Math.min(.16,(f-.82)*.9),P.purple)}
 else if(sc==='market')tint(.05,P.coin);
 else if(sc==='dawn'){tint(.14,P.purple);tint(.06,P.coin)}
 else if(sc==='night')tint(.58,'#1d2747')}
// 밤: 창호지 문에서 새어 나오는 따뜻한 불빛
function nightGlow(){const h=FM().house;ART.glow(lx,h.x-74,h.y-34,56,'rgba(255,214,110,.6)');ART.glow(lx,h.x+74,h.y-34,56,'rgba(255,214,110,.6)');ART.glow(lx,h.x-18,h.y-38,34,'rgba(255,214,110,.4)');ART.glow(lx,h.x,h.y+14,120,'rgba(242,166,67,.2)')}
// 가장자리를 살짝 어둡게(한 번 만들어 두고 씀)
let vigC=null,vigK='';function vignette(){const k=L.W+'x'+L.H;if(vigK!==k){vigK=k;vigC=document.createElement('canvas');vigC.width=L.W;vigC.height=L.H;const g=vigC.getContext('2d'),r=Math.hypot(L.W,L.H)/2,gr=g.createRadialGradient(L.W/2,L.H/2,r*.5,L.W/2,L.H/2,r);gr.addColorStop(0,'rgba(42,28,22,0)');gr.addColorStop(1,'rgba(42,28,22,0.34)');g.fillStyle=gr;g.fillRect(0,0,L.W,L.H)}lx.drawImage(vigC,0,0)}
function tint(a,c){lx.globalAlpha=a;lx.fillStyle=c;lx.fillRect(0,0,L.W,L.H);lx.globalAlpha=1}
function hintsWorld(){if(S.scene==='night'||S.scene==='end')return;const bob=Math.round(Math.sin(clock*5)*3),M=FM();
 const mark=(x,y,w,h)=>{ART.mark(lx,x,y,w,h||w,.6+.35*Math.sin(clock*6));ART.icon(lx,'arrow',x+w/2-9,y-20+bob,2)};
 if(S.scene==='field'&&S.tut<4){const i=S.tut===0?0:S.tutI,c=i!=null?PLOT(i):null;if(S.tut===0&&!mature(S.plots[0])){const j=S.plots.findIndex(mature);if(j>=0){const c2=PLOT(j);mark(c2.x,c2.y,c2.w,c2.h)}}else if(c)mark(c.x,c.y,c.w,c.h)}
 else if(S.ev.pumpHint&&S.can===0){const z=M.zone.pump;mark(z[0]+8,z[1]+12,48)}
 // 키보드로 걸을 때: 앞에 있는 칸 귀퉁이
 if(plyr&&kbd&&!plyr.moving){const f=facing(),i=plotAt(f.x,f.y);if(i>=0){const c=PLOT(i);ART.mark(lx,c.x,c.y,c.w,c.h,.7)}}
 // 반짝이: 다 큰 작물·냉이, 물 필요한 칸엔 물방울
 for(let i=0;i<12;i++){const p=S.plots[i],c=PLOT(i);if(mature(p)&&Math.floor(clock*4+i)%5===0)ART.dot(lx,c.x+10+(i*15)%28,c.y+4,3,P.white);
  if(S.scene==='field'&&p.s===2&&!p.w&&!mature(p)&&p.c!=='gamja')ART.icon(lx,'drop',c.x+c.w-14,c.y-10+bob,2);
  if(S.scene==='field'&&FROST(S.day)&&S.ev[S.day+'f']&&p.s===2&&!mature(p)&&!p.cv&&p.c!=='gamja'&&Math.floor(clock*2)%2)ART.mark(lx,c.x,c.y,c.w,c.h,.8)}
 for(let k=0;k<3;k++)if(ngReady(k)&&Math.floor(clock*4+k*2)%6===0){const n=NG(k);ART.dot(lx,n.x+12,n.y-18,3,P.white)}}
const HP={};   // 상태 그림 위치(첫날 손가락 안내용, 화면 좌표)
function toMarket(){const d=[3,8,13,18,23].find(x=>x>=S.day&&x<=LAST());return d==null?-1:d-S.day}
const KN=['','하루','이틀','사흘','나흘','닷새','엿새','이레'];
function marketLine(){const n=toMarket();return n===0?'오늘 장날':n===1?'내일 장날':n===2?'모레 장날':n>0?'장날까지 '+(KN[n]||'며칠'):'봄이 온다'}// 숫자 글자 없이
function todo(){const dots=n=>' '+'●'.repeat(Math.min(5,n));if(S.scene==='night')return [['moon','푹 쉬어요']];const out=[],F=S.plots;const young=F.filter(p=>p.s===2&&!mature(p)&&p.c!=='gamja');
 if(S.scene==='dawn')return [['basket','다 큰 것 뽑기'],['arrow','장터로 가기']];
 if(FROST(S.day)&&S.ev[S.day+'f']&&S.vinyl>0){const n=young.filter(p=>p.w&&!p.cv).length;if(n)out.push(['vinyl','비닐 덮기'+dots(n)])}
 const m=F.filter(mature).length;if(m)out.push(['hand','뽑기'+dots(m)]);
 const w=young.filter(p=>!p.w).length;if(w)out.push(['drop','물 주기'+dots(w)]);
 const t=F.filter(p=>p.s===1).length;if(t&&SEEDS.some(k=>S.seeds[k]>0))out.push(['seed','심기'+dots(t)]);
 if([0,1,2].some(ngReady))out.push(['@naengi','냉이 캐기']);
 if(F.some(p=>p.s===0)&&S.en>3)out.push(['hoe','흙 고르기']);
 out.push(['moon','마루에서 쉬기']);return out.slice(0,3)}
// ── 늘 보이는 UI: 왼쪽 위 날 배지(+할 일 쪽지) · 오른쪽 위 단추 · 아래 얇은 줄
function hudUI(dusk){const sc=S.scene;if(dusk){cornerBtns(false);return}cornerBtns(true);dayBadge();const busy=DLG.length||modal,hide=!!DLG.length;
 if(sc==='end'){if(!hide)dockField();return}
 if(sc==='market'){if(!hide&&!(S.mk&&S.mk.ph==='photo'))dockMarket();return}
 if((sc==='field'||sc==='dawn')&&!busy)todoUI();if(!hide)dockField();
 const h=hintText();if(h&&!busy)hintLine(h);
 tips()}
function hintLine(h){const F=L.f,w=Math.min(L.W-16,tw(h,F.s)+16),H2=Math.round(F.s+9),R=L.W-8-(S.scene==='market'?L.ui.guests[2]+8:0),in1=R-dockR-8>=w,cx1=in1?Math.max(L.W/2,dockR+8+w/2):L.W/2,y=in1?L.H-8-H2:L.H-8-dockH()-H2-6;panel(cx1-w/2,y,w,H2,'dark');tx(h,cx1,y+4.6,F.s,P.white,'center')}
function dayBadge(){const F=L.f,k=L.k,a=DAYN[S.day],b=marketLine(),[x,y]=L.ui.day,w=Math.round(Math.max(118,tw(a,F.m)+tw(b,F.s)+26)),h=44,mk=S.scene==='market'&&S.mk,night=S.scene==='night',f=mk?(mk.ph==='prep'?0:mk.ph==='sell'?Math.min(1,mk.t/80):1):night?1:Math.min(1,sunV);
 panel(x,y,w,h,'paper');tx(a,x+8,y+6,F.m,P.ink);tx(b,x+w-8,y+6+(F.m-F.s)*.7,F.s,MARKET(S.day)?P.red:P.redD,'right');const by=y+h-(k===2?23:19);ART.sunBar(lx,x+8,by,w-16,f,night,k);HP.sun={x:x+8+Math.round((w-16-11*k)*f)+5*k,y:by+10};L.badge={x,y,w,h}}
function cornerBtns(note){const B=L.ui.btn,p=B.w+B.gap,by=B.y,x0=L.W-B.r-B.w,o={px:B.gap/2,corner:1};btn(x0,by,B.w,B.h,'',close,{...o,icon:'x',st:'red',id:'x'});btn(x0-p,by,B.w,B.h,'',toggleMute,{...o,icon:'spk',off2:SND.muted,st:'cream',id:'mute'});
 if(note){btn(x0-p*2,by,B.w,B.h,'',()=>{modal={k:'note'};SND.sfx('ui')},{...o,icon:'note',st:'cream',id:'note'});HP.note={x:x0-p*2+B.w/2,y:by+B.h/2}}}
// 할 일 쪽지: 누르면 접히고 펴진다(PC는 펴진 채, 휴대폰은 첫 줄만 보이게 시작)
function todoUI(){const F=L.f,k=L.k,all=todo(),open=!!todoOpen,list=open?all:all.slice(0,1),lh=Math.round(Math.max(LH(F.s),k===2?26:13)),hd=open?LH(F.s)+3:0,w=Math.round(Math.max(open?tw('오늘 할 일',F.s)+24:0,...list.map(a=>tw(a[1],F.s)))+16*k+(open?16:28)),h=Math.round(hd+list.length*lh+(open?8:7)),x=L.badge.x,y=L.badge.y+L.badge.h+5;
 panel(x,y,w,h,'paper');if(open)tx('오늘 할 일',x+7,y+5,F.s,P.redD);list.forEach(([ic,t],i)=>{const Y=y+hd+4+i*lh;if(ic[0]==='@')ART.bundle(lx,ic.slice(1),x+6,Y-(k===2?3:2),k);else{const [iw,ih]=ART.iconSize(ic,k);ART.icon(lx,ic,x+6+(14*k-iw)/2,Y+(lh-ih)/2-1,k)}tx(t,x+9+15*k,Y+(lh-F.s)/2,F.s,P.ink)});
 const s=k*2;for(let i=0;i<3;i++)ART.dot(lx,x+w-7-s*3+i*s,y+(open?8:h/2-2)+(open?(2-Math.abs(i-1)*2):(Math.abs(i-1)*-2+2)),s,P.wood);
 hits.push({x,y,w,h:Math.max(h,L.phone?44:h),fn:()=>{todoOpen=!open;SND.sfx('ui')},id:'todo'})}
let dockR=0;const dockH=()=>S.scene==='market'?47:44;
// 밭 아래 줄: 밥그릇(기운)·물뿌리개·바구니·동전, 그 옆에 씨앗·비닐 칸. 숫자 없이 그림과 눈금
function dockField(){const k=L.k,h=dockH(),x=L.ui.dock[0],y=L.H-h+L.ui.dock[1],field=S.scene==='field',list=field?SEEDS.filter(t=>S.seeds[t]>0||t===S.sel):[],sw=44,vin=field&&S.vinyl>0?1:0,free2=L.W-16-(list.length+vin)*(sw+3);
 let cols=Math.max(1,Math.min(5,Math.ceil(S.coins/5)));while(cols>1&&6+(14+4+20/k*1+4+16+6)*k+cols*7*k>free2)cols--;const cw=20,w=6*k+14*k+4*k+cw*(k===2?1.5:1)+4*k+16*k+5*k+cols*7*k+3*k;let X=x+5*k;panel(x,y,w,h,'paper');const my=y+h/2;
 ART.bowl(lx,X,my-4*k,Math.max(0,S.en)/ENM(),k,S.en<=4&&Math.floor(clock*3)%2);HP.bowl={x:X+7*k,y:my};X+=18*k;
 ART.icon(lx,S.can>0?'can':'canE',X,y+(k===2?3:2),k);ART.pips(lx,X,y+h-(k===2?12:9),S.can,5,'blue','snowS',1);HP.can={x:X+7*k,y:my};X+=(k===2?30:20)+4*k;
 basketArt(X,y+h-4,k);X+=21*k;ART.coins(lx,X,y+h-4-7*k,S.coins,cols,k);HP.coin={x:X+4,y:my};
 let sx=x+w+4;dockR=x+w;if(!field)return;if(!S.sel||!S.seeds[S.sel])S.sel=list.find(t=>S.seeds[t]>0)||'';
 for(const t of list){const on=S.sel===t,X2=sx;area(sw,h);dockR=X2+sw;ART.slot(lx,X2,y,sw,h,on);ART.icon(lx,'seed',X2+3,y+3,1);ART.bundle(lx,t,X2+(k===2?10:16),y+(k===2?4:3),k);const n=Math.min(8,S.seeds[t]);ART.pips(lx,X2+Math.floor((sw-n*4+1)/2),y+h-9,n,n,'soil','wall',1);
  hits.push({x:sx-1,y,w:sw+3,h,fn:()=>{S.sel=t;SND.sfx('ui');pop(X2+sw/2+VIEW.x,y-16+VIEW.y,JO(CR[t].n+(t==='sangchu'?' 모종':' 씨'),'을','를')+' 골랐어요',P.white,5)},id:'seed-'+t});sx+=sw+3}
 if(vin){area(sw,h);dockR=sx+sw;ART.slot(lx,sx,y,sw,h,false);ART.icon(lx,'vinyl',sx+(sw-14*k)/2,y+(k===2?6:5),k);const n=Math.min(8,S.vinyl);ART.pips(lx,sx+Math.floor((sw-n*4+1)/2),y+h-9,n,n,'blue','wall',1)}}
function basketArt(x,by,k){// 바구니 안에 실제 채소 묶음 그림을 쌓는다(by = 바닥 선)
 const up2=basketBump>0?2*k:0;let j=0;for(const t of SELL)for(let q=0;q<Math.min(2,inv(t))&&j<3;q++,j++)ART.bundle(lx,t,x-1*k+(j%3)*3*k,by-(19+(j%2)*2)*k-up2,k);ART.icon(lx,'basket',x,by-12*k-up2,k);HP.basket={x:x+8*k,y:by-12*k}}
// 장터 아래 줄: 왼쪽 = 남은 채소(단 수는 눈금)와 동전, 오른쪽 = 오늘 온 손님 얼굴
function dockMarket(){const F=L.f,k=L.k,x=L.ui.dock[0],h=dockH(),y=L.H-h+L.ui.dock[1],ks=SELL.filter(t=>inv(t)>0),[gx,,gw]=L.ui.guests,dw=k===2?30:24,room=L.W-gw-16-6;let cols=Math.max(2,Math.min(5,Math.ceil(S.coins/5)));while(cols>1&&12+Math.max(1,ks.length)*dw+16*k+cols*7*k>room)cols--;
 const bw=ks.length?ks.length*dw:Math.round(tw('다 건넸어요',F.s)+4),w=Math.round(Math.max(k===1?118:0,12+bw+6+cols*7*k));dockR=x+w;panel(x,y,w,h,'paper');if(!ks.length)tx('다 건넸어요',x+7,y+(h-F.s)/2,F.s,P.soilL);
 ks.forEach((t,i)=>{const X=x+6+i*dw;ART.bundle(lx,t,X,y+(k===2?3:9)-(basketBump>0?1:0),k);ART.pips(lx,X+(14*k-20)/2+1,y+h-(k===2?12:15),Math.min(5,inv(t)),Math.min(5,inv(t)),'leaf','wall',1)});HP.basket={x:x+6+bw/2,y:y+10};
 ART.coins(lx,x+w-5-cols*7*k,y+h-6-7*k,S.coins,cols,k);HP.coin={x:x+w-12*k,y:y+h/2};
 const m=S.mk||{},f=(m.faces||[]).filter((w2,i,a)=>a.lastIndexOf(w2)===i).slice(-L.ui.guests[4]),n=L.ui.guests[4],X0=L.W+gx-gw,fw=k===2?26:24;panel(X0,y,gw,h,'paper');tx('오늘 온 손님',X0+7,y+4,F.s,P.redD);for(let i=0;i<n;i++){const X=X0+Math.round((gw-n*(fw+1))/2)+i*(fw+1);if(f[i])ART.face(lx,f[i],X,y+h-fw-3,fw);else ART.slot(lx,X,y+h-fw-3,fw,fw,false)}}
const TIPS=[['bowl','밥그릇 — 오늘 기운. 일할 때마다 줄어요'],['can','물뿌리개 — 비면 펌프로'],['basket','바구니 — 딴 채소가 모여요'],['sun','해 — 일한 만큼 기울어요. 끝내는 건 마루에서']];
function tips(){if(S.day!==1||S.ev.tipDone||S.tut<4||S.scene!=='field'||DLG.length||modal)return;const i=Math.floor((S.ev.tipT||0)/3.2);if(i>=TIPS.length){S.ev.tipDone=1;save();return}
 const [k,t]=TIPS[i],p=HP[k];if(!p)return;const F=L.f,bob=Math.round(Math.sin(clock*7)*3),up=p.y>L.H/2,hy=up?L.H-8-dockH()-22+bob:p.y+14+bob;ART.icon(lx,up?'hand':'arrow',p.x-9,up?hy:p.y+12+bob,2);
 const w=Math.min(L.W-12,tw(t,F.s)+16),H2=Math.round(F.s+9),bx=Math.max(6,Math.min(L.W-w-6,p.x-w/2)),by=up?L.H-8-dockH()-46-H2:p.y+36;panel(bx,by,w,H2,'dark');tx(t,bx+w/2,by+4.6,F.s,P.white,'center')}
function hintText(){if(S.scene==='dawn')return '다 큰 것을 뽑고 [장터로 가기]';if(S.scene!=='field')return '';
 if(S.tut===0)return '반짝이는 시금치를 꾹 눌렀다가 떼요';if(S.tut===1)return '반짝이는 칸을 눌러 흙을 골라요(세 번)';if(S.tut===2)return '고른 흙을 누르면 씨를 심어요';if(S.tut===3)return '심은 칸을 한 번 더 누르면 물을 줘요';
 if(FROST(S.day)&&S.ev[S.day+'f']&&S.plots.some(p=>p.s===2&&!mature(p)&&!p.cv&&p.c!=='gamja')&&S.vinyl>0)return '서리 예보! 어린 싹을 눌러 비닐을 덮어요';
 if(mg&&mg.st!=='out')return '까치를 눌러 쫓아요';if(ball&&ball.rest)return '공을 눌러 던져 줘요';
 if(S.plots.some(mature))return '다 큰 작물은 꾹 눌렀다가 떼면 쑥!';if(S.can===0&&S.plots.some(p=>p.s===2&&!p.w&&!mature(p)))return '펌프를 눌러 물을 받아요';
 if(S.plots.some(p=>p.s===2&&!p.w&&!mature(p)&&p.c!=='gamja'))return '물방울 칸에 물을 줘요';if(S.plots.some(p=>p.s===1)&&SEEDS.some(k=>S.seeds[k]>0))return '고른 흙에 씨를 심어요';
 if(S.en>3&&S.plots.some(p=>p.s===0))return '굳은 흙을 골라 둘 수 있어요';return '마루를 누르면 하루를 마쳐요'}
function signText(){const M=mkMap(),g=M.obj.find(o=>o.n==='gukbap');if(!g)return;const x=g.x+ART.gukbapSign.dx-VIEW.x,y=g.y+ART.gukbapSign.dy-VIEW.y;tx('국밥',x,y-12,18,P.white,'center',{ol:P.ink})}
function marketWorldUI(){const m=S.mk,M=mkMap(),c=counterCust();
 // 줄 선 손님 머리 위 말풍선: 찾는 채소 그림(값·숫자 없음). 테두리 색 = 기다린 정도(초록→노랑→주황)
 const as=cust.filter(c=>(c.st==='ask'||c.st==='walk'||c.st==='wait')&&c.x>MX(-4)&&c.want);as.slice(0,6).forEach(cu=>{const pat=cu.st==='ask'?Math.max(0,cu.pat/(cu.pat0||9)):1,bob=Math.round(Math.sin(clock*4+cu.x*.13)*2);
  const edge=cu.contest&&m.cres&&cu.contest===m.cres.pid&&cu.st==='ask'?'coin':cu.st!=='ask'?'snowS':cu.preview?'blue':pat>.5?'leaf':pat>.25?'coin':'orange',x=cu.x+(cu.dx||0),y=HEAD(cu)+bob-(cu.hop>0?4:0);
  const r=ART.bubble(lx,x,y,cu.want,edge,cu.pick==='n'?3:1,{regular:cu.regular,wait:cu.st==='wait',urge:cu.st==='ask'&&pat<.25,clock});if(cu.preview&&r)tx('?',r.x+r.w-6-VIEW.x,r.y-2-VIEW.y,L.f.l,P.blue,'center',{ol:P.white})});
 // 두 무리 마지막 한 단: 같은 채소를 기다리는 두 사람 말풍선 위를 금빛 끈으로 잇고 가운데 한 단 그림
 {const cs=cust.filter(c=>c.contest&&m.cres&&c.contest===m.cres.pid&&c.st==='ask'&&!c.moving);if(cs.length===2)ART.tie(lx,Math.min(cs[0].x,cs[1].x),Math.max(cs[0].x,cs[1].x),OVER(cs[0],2),m.cres.t,Math.round(Math.abs(Math.sin(clock*5))*6))}
 const above=b=>b.y-46;
 // 노란 화살표는 첫 장날 처음 두 손님에게만(그다음은 말풍선을 보고 고른다)
 if(S.day===3&&m.served<2&&c&&!m.dumHint){const f=m.front.indexOf(c.want);if(f>=0&&inv(c.want)>0&&Math.floor(clock*4)%2){const b=M.front[f];ART.icon(lx,'arrow',b.x-9,above(b)-18,2)}}
 // 덤 알려 주기(순자 할머니가 한 번): 꾹 누르는 손 + 차오르는 고리
 if(m.dumHint&&c&&(c.sp==='sunja3'||c.sp==='sunja8')){const f=Math.max(0,m.front.indexOf(c.want)),b=M.front[f],ph=(clock%1.4)/1.4;ART.ring(lx,b.x,b.y-16,25,Math.min(1,ph/.8));ART.icon(lx,'hand',b.x-9,above(b)-10+(ph<.3?0:5),2)}
 // 누르는 중: 0.4초 넘으면 고리가 다 차고 하트 = 덤
 if(m.press){const b=M.front[m.press.k],r=Math.min(1,m.press.t/.4);ART.ring(lx,b.x,b.y-16,25,r,r>=1);if(r>=1)ART.icon(lx,'heart',b.x-9,above(b)-14,2)}
 // 장터 까치
 const g=m.mag;if(g){ART.magpie(lx,g.x,g.y+8,Math.floor(clock*8)%2?'fly0':'fly1',!(g.st==='out'||g.x<g.tx));if(g.st==='hold'){ART.bundle(lx,g.want,g.x-14,g.y+2,2);ART.ring(lx,g.x,g.y,26,.5+.5*Math.sin(clock*5))}}}
function gukbap(){// 냉이된장국 한 그릇: 둥근 뚝배기 그림을 가운데 크게
 const F=L.f,b=frame(E(150),150+LH(F.m),'paper',-24);tx('냉이된장국',b.cx,b.y+9,F.m,P.redD,'center');ART.stew(lx,b.cx,b.y+b.h-72,clock)}
function dawnUI(){if(DLG.length||modal)return;const w=E(96),h=E(22),y=L.H-8-dockH()-(L.f.s+9)-12-h;btn((L.W-w)/2,y,w,h,'장터로 가기',()=>{SND.sfx('ui');goMarket()},{st:'red',size:L.f.l,id:'gomarket'})}
function marketUI(){const m=S.mk,F=L.f;if(!m)return;
 if(m.ph==='photo'){if(S.photo&&S.photo[S.day]&&!DLG.length)photoCard(m);return}
 if(DLG.length||modal)return;
 if(m.ph==='prep'){const w=E(150),h=E(56),y=L.H-8-dockH()-8-h,x=(L.W-w)/2;panel(x,y,w,h,'dark');tx('앞줄 바구니',L.W/2,y+E(5),F.s,P.white,'center');tx(m.front.map(t=>t?CR[t].n:'빈칸').join(' · '),L.W/2,y+E(5)+LH(F.s),F.m,P.coin,'center');btn(L.W/2-E(38),y+h-E(24),E(76),E(19),'장 열기',openMarket,{st:'red',size:F.l,id:'open'})}
 else if(m.ph==='sell'){const t=(m.served?'판 묶음 '+'●'.repeat(Math.min(10,m.served)):'손님이 와요')+'  ·  꾹 누르면 덤';hintLine(t)}}
// 오늘 장 사진: 주인공 둘을 크게, 아래에 오늘 온 얼굴 줄 → 공책 단추로 쏙 들어간다
function photoCard(m){const F=L.f,ph=S.photo[S.day],T=3-m.pt,pk=PICK[S.day]||{},pw=ph.pk==='story'?pk.s:ph.pk==='new'?pk.n:'',feat=[];
 (ph.w||[]).slice(0,1).concat(pw?[pw]:[]).forEach(w=>{if(w&&PEOPLE[w]&&!feat.includes(w))feat.push(w)});(ph.w||[]).concat(ph.c||[]).forEach(w=>{if(feat.length<2&&w&&PEOPLE[w]&&!feat.includes(w))feat.push(w)});if(!feat.length&&ph.f&&ph.f[0]&&PEOPLE[ph.f[0]])feat.push(ph.f[0]);
 const W2=Math.min(L.W-16,290),fw=74,H2=Math.round(LH(F.m)+fw+22+54),x=(L.W-W2)/2,y=(L.H-H2)/2-10,cx2=L.W/2,cy=y+H2/2;
 if(m.pt<.45){const e=(1-m.pt/.45)**2,tg=HP.note||{x:L.W-20,y:8},sc=1-e*.92,w=Math.max(8,W2*sc),h=Math.max(8,H2*sc);ART.photo(lx,cx2+(tg.x-cx2)*e-w/2,cy+(tg.y-cy)*e-h/2,w,h,w>120?ph:null,clock);return}
 const y1=Math.round(y+(1-Math.min(1,T/.25))*16);panel(x,y1,W2,H2,'paper');tx('오늘 장 사진',cx2,y1+7,F.m,P.redD,'center');const fy=y1+9+LH(F.m),x0=Math.round(cx2-(feat.length*(fw+16)-16)/2);
 feat.forEach((w,i)=>{const hop=T>.3&&T<1.1?Math.round(Math.abs(Math.sin((T-.3)*9+i))*6):0;ART.face(lx,w,x0+i*(fw+16),fy-hop,fw);ART.icon(lx,'heart',x0+i*(fw+16)+fw-12,fy-6-(Math.floor(clock*3+i)%2)*2,2)});
 if(!m.phB&&T>.3){m.phB=1;puff(cx2+VIEW.x,fy+30+VIEW.y,18,[P.red,P.coin,P.white,P.orange],30,18);SND.sfx('happy')}
 ART.photo(lx,x+14,fy+fw+8,W2-28,46,ph,clock)}
function nightUI(){const n=S.night||{},F=L.f;if(DLG.length)return;
 if(n.fr&&Math.random()<.5)FX.push({x:VIEW.x+Math.random()*L.W,y:VIEW.y-4,vx:-5,vy:26,life:14,max:14,c:P.snow,s:2,g:0,k:'amb'});
 const cnt={};(S.today||[]).forEach(t=>cnt[t]=(cnt[t]||0)+1);const ks=Object.keys(cnt),fl=!!(n.fr&&(n.frosted||n.saved)),ph=MARKET(S.day)&&S.photo&&S.photo[S.day],W2=Math.min(L.W-16,E(210)),mid=ph?50:46,H2=Math.round(LH(F.l)+LH(F.s)+mid+LH(F.m)*2.2+(fl?LH(F.s):0)+LH(F.s)+E(26)+18),b=frame(W2,H2);
 ART.icon(lx,'note',b.x+9,b.y+8,L.k);tx(DAYN[S.day]+' · 할머니 공책',b.x+14+13*L.k,b.y+9,F.m,P.redD);let y=b.y+12+LH(F.l);const st=20*2;ART.icon(lx,'stamp',b.x+b.w-st-10,y,2);
 if(ph&&ph.pk==='story')ART.icon(lx,'heart',b.x+b.w-st/2-19,y+13,2);else if(ph&&ph.pk==='new')ART.flower(lx,b.x+b.w-st/2-10,y+20);else tx('잘했다',b.x+b.w-st/2-10,y+20-F.s*.5,Math.min(F.s,11),P.red,'center');
 tx(ph?'오늘 장 사진':'오늘 바구니',b.x+10,y,F.s,P.soil);y+=LH(F.s)+2;
 if(ph)ART.photo(lx,b.x+10,y,b.w-st-32,46,ph,clock);else{ks.forEach((t,i)=>{const X=b.x+10+i*40;ART.bundle(lx,t,X,y,2);const q=Math.min(8,cnt[t]);ART.pips(lx,X,y+32,q,q,'leaf','wall',1)});if(!ks.length)tx(MARKET(S.day)?'장터에서 다 건넸어요':'(오늘은 쉬엄쉬엄)',b.x+10,y+8,F.s,P.soilL)}
 y+=mid+4;const line=n.end?'마지막 장날까지 다 해냈다.':n.tomorrow&&n.tomorrow.length?'내일은 '+JO(n.tomorrow.map(t=>CR[t].n).join('·'),'이','가')+' 다 커요':MARKET(S.day+1)?'내일은 장날! 다 큰 걸 챙겨 가요':'내일은 냉이가 다시 올라와요';
 wrap(line,F.m,b.w-20).slice(0,2).forEach((l2,i)=>tx(l2,b.x+10,y+i*LH(F.m),F.m,P.ink));if(S.ev.button)ART.icon(lx,'coin',b.x+b.w-28,b.y+8,L.k);
 let by=b.y+b.h-E(26)-LH(F.s);if(fl)tx(n.frosted?'서리 맞은 칸이 있어요 — 물 주면 살아나요':'비닐 덕에 서리를 피했어요',b.x+10,by-LH(F.s)-2,F.s,n.frosted?P.blue:P.leafD);
 tx('여기까지 적어 뒀다. 쉬어도 그대로 있다.',b.cx,by-1,F.s,P.redD,'center');by+=LH(F.s);
 btn(b.cx-E(50),by,E(100),E(20),n.end?'할머니 전화 받기':'다음 날 아침',()=>{SND.sfx('ui');if(n.end){say('phone',['순자가 그러더라. 내 맛이랑 똑같다고.','허리는 많이 나았다. 봄 오면 같이 감자 심자.','…네가 해낼 줄 알았다.'],()=>nextDay())}else nextDay()},{st:'green',id:'next'})}
// 1장 끝: 같은 텃밭 위에 노을. 마루에 앉은 나, 고른 손님이 들고 온 접시, 씨감자 싹, 아래쪽에 도장 여덟·장 사진·두 줄 이야기
function endUI(){if(DLG.length)return;const F=L.f;
 if(S.ev.endShown){if(!modal)hintLine('첫째 이야기 끝 · 다음 이야기는 곧 열려요');return}
 if(endC0==null||clock<endC0)endC0=clock-(S.ev.endT||0);S.ev.endT=clock-endC0;/* 화면 그리는 빠르기와 상관없이 같은 시각에 */
 const n8=Math.max(0,Math.min(8,Math.floor((S.ev.endT-.5)/.15)));if(n8>(S.ev.endN||0)){S.ev.endN=n8;SND.sfx(n8===8?'happy':'plant');shake=.06}
 const phs=[3,8].map(d=>S.photo&&S.photo[d]).filter(Boolean),sh=S.ev.shared,W2=Math.min(L.W-16,E(290)),cw=Math.min(38,Math.floor((W2-20)/8)),pw=Math.floor((W2-26)/2),two=L.mode==='P',t1=wrap('씨감자 싹이 올라왔어요. 다음 이야기 「감자 심는 봄」은 곧!',F.m,W2-20),t2=sh&&sh.g?'할머니께 상자도 부쳤어요 · 동전과 꾸미기는 그대로':'모은 동전과 꾸미기는 그대로 남아요.',bh=E(20);
 const H2=Math.round(cw+(phs.length?54:0)+t1.length*LH(F.m)+LH(F.s)+bh+24),x=Math.round((L.W-W2)/2),y=L.H-H2-8;panel(x,y,W2,H2,'dark');let Y=y+8;
 for(let d=1;d<=8;d++)ART.stampRing(lx,x+Math.round((W2-cw*8)/2)+(d-1)*cw,Y,cw-4,d<=n8,MARKET(d),d===n8&&(S.ev.endT-.5)/.15-n8<.6);Y+=cw+2;
 if(phs.length){const x0=x+Math.round((W2-pw*phs.length-6*(phs.length-1))/2);phs.forEach((p,i)=>ART.photo(lx,x0+i*(pw+6),Y,pw,46,p,clock));Y+=54}
 t1.forEach(t=>{tx(t,L.W/2,Y,F.m,P.white,'center');Y+=LH(F.m)});tx(t2,L.W/2,Y,F.s,P.straw,'center');Y+=LH(F.s)+5;
 tx('첫째 이야기 끝 · 겨울 끝 텃밭',L.W/2,L.phone?E(34):14,F.l,P.coin,'center',{ol:P.ink});
 if(n8>=8)btn(L.W/2-E(50),Y,E(100),bh,'텃밭 둘러보기',()=>{S.ev.endShown=1;save()},{st:'green',id:'endok'})}
function duskGuests(){const h=FM().spot.seat,a=(who,x,k)=>{person(who,x,h.y+18,0,0,null);ent(h.y+19,()=>ART.plate(lx,x+(x<h.x?18:-18),h.y+4,k))};if(S.ev.pick3==='new'&&PEOPLE.party)a('party',h.x-46,'cake');if(S.ev.pick8==='new'&&PEOPLE.bride)a('bride',h.x+46,'')}
function modalUI(){const m=modal,F=L.f;
 if(m.k==='ask'){const b=frame(E(190),E(62));tx('마루에 앉아 하루를 마칠까요?',b.cx,b.y+E(10),F.l,P.ink,'center');const w=(b.w-E(18))/2;btn(b.x+E(6),b.y+b.h-E(28),w,E(20),'마치기',sitDown,{st:'green',id:'yes'});btn(b.x+b.w-E(6)-w,b.y+b.h-E(28),w,E(20),'더 하기',()=>{modal=null},{st:'wood',id:'no'});return}
 if(m.k==='note'){const lines=['겨울 시금치: 할미가 심어 둔 것, 바로 뽑으면 된다.','냉이: 들에서 캔다. 캔 자리는 이틀 뒤 또 난다.','상추는 겉잎만 뜯으면 또 난다. 쪽파가 제일 더디다.','물 준 날만 큰다. 하루 안 줘도 안 죽는다.','장날은 날짜 끝이 셋·여덟인 날. 앞줄 바구니가 잘 나간다.','해는 일한 만큼만 기운다. 쉬어도 그대로 있다.'],W2=Math.min(L.W-16,L.mode==='P'?L.W:E(L.phone?330:250)),rows=[];lines.forEach(t=>rows.push(...wrap(t,F.s,W2-28)));
  const m0=S.mk||{},fa=(m0.faces||(S.photo&&(S.photo[8]||S.photo[3])||{}).f||[]).filter((w,i,a)=>a.indexOf(w)===i),fw=26,fc=Math.floor((W2-24)/(fw+2)),t=tomorrow(),field=S.scene==='field'&&S.day<LAST();
  const H2=Math.round(LH(F.l)+14+rows.length*LH(F.s)+(field?20+LH(F.s)*.6:0)+(fa.length?LH(F.s)+fw+6:0)+E(26)),b=frame(W2,H2);tx('할머니 공책',b.x+12,b.y+8,F.l,P.redD);ART.days(lx,b.x+b.w-8*E(10)-(S.ev.button?30:12),b.y+12,E(10),S.day,S.scene==='night',MARKET);if(S.ev.button)ART.icon(lx,'coin',b.x+b.w-24,b.y+9,2);
  let y=b.y+12+LH(F.l);for(const r of rows){tx(r,b.x+14,y,F.s,P.ink);y+=LH(F.s)}y+=4;
  if(field){const s=MARKET(S.day+1)?'내일은 장날':t.length?'내일 다 커요':'물 주면 쑥쑥 커요';tx(s,b.x+14,y+7,F.s,P.redD);let X=b.x+20+tw(s,F.s);(MARKET(S.day+1)?[]:t.length?t:['naengi']).slice(0,3).forEach(c=>{ART.bundle(lx,c,X,y-2,2);X+=32});y+=20+LH(F.s)*.6}
  if(fa.length){tx(m0.faces?'오늘 온 손님':'지난 장 손님',b.x+14,y,F.s,P.redD);y+=LH(F.s);fa.slice(0,fc).forEach((w,i)=>ART.face(lx,w,b.x+12+i*(fw+2),y,fw))}
  btn(b.cx-E(32),b.y+b.h-E(24),E(64),E(18),'닫기',()=>{modal=null},{st:'wood',id:'close'});return}
 if(m.k==='who'){const pk=PICK[S.day]||{sn:'',nn:''},b=frame(E(212),LH(F.l)+E(50)+44),cw=(b.w-26)/2,ch=b.h-LH(F.l)-52;tx(S.day===8?'두 분 중 누구 줄까?':(inv(m.t)<=1?'마지막 한 단, 누구 줄까?':'이 한 단, 누구 줄까?'),b.cx,b.y+9,F.l,P.redD,'center');ART.bundle(lx,m.t,b.cx-14,b.y+11+LH(F.l),2);
  [[m.a,pk.sn],[m.b,pk.nn]].forEach(([cu,nm],i)=>{const X=Math.round(b.x+9+i*(cw+8)),y=b.y+b.h-ch-9,fw=50;panel(X,y,cw,ch,'wood');ART.face(lx,cu.who,X+7,y+Math.round((ch-fw)/2),fw);const tx0=X+fw+14,ns=wrap(nm,F.s,cw-fw-18);ns.slice(0,2).forEach((t,j)=>tx(t,tx0,y+9+j*LH(F.s),F.s,P.white,'left',{ol:P.ink}));tx('주기',tx0,y+ch-LH(F.m)-6,F.m,P.coin,'left',{ol:P.ink});
   hits.push({x:X,y,w:cw,h:ch,fn:()=>{const mm=modal;if(!mm||mm.k!=='who')return;modal=null;give(mm.t,mm.from,{dum:mm.dum,to:cu})},id:'who'+i})});return}
 if(m.k==='pick'||m.k==='back'){const have=SELL.filter(t=>inv(t)>0&&(m.k==='pick'||!S.mk.front.includes(t))),sz=L.phone?56:46,g=6,ti=m.k==='pick'?'앞줄에 놓을 것':'뒤 바구니에서 꺼내기',b=frame(Math.max(have.length*(sz+g)+18,tw(ti,F.m)+84),LH(F.m)+sz+30);tx(ti,b.x+12,b.y+11,F.m,P.ink);
  if(!have.length)tx('남은 게 없어요',b.cx,b.y+b.h/2,F.m,P.soil,'center');const x0=b.cx-(have.length*(sz+g)-g)/2;
  have.forEach((t,i)=>{const X=Math.round(x0+i*(sz+g)),Y=b.y+b.h-sz-10;ART.slot(lx,X,Y,sz,sz,m.k==='pick'&&S.mk.front[m.slot]===t);ART.bundle(lx,t,X+(sz-28)/2,Y+(sz-28)/2-4,2);const q=Math.min(8,inv(t));ART.pips(lx,X+Math.floor((sz-q*4)/2),Y+sz-10,q,q,'leaf','wall',1);hits.push({x:X-3,y:Y,w:sz+g,h:sz,fn:()=>{if(m.k==='pick'){const o=S.mk.front;const j=o.indexOf(t);if(j>=0&&j!==m.slot)o[j]=o[m.slot];o[m.slot]=t;modal=null;SND.sfx('ui');save()}else{modal=null;give(t,{x:MK.back.x,y:MK.back.y})}},id:'pick-'+t})});
  btn(b.x+b.w-L.ui.btn.w-6,b.y+6,L.ui.btn.w,L.phone?30:22,'',()=>{modal=null},{icon:'x',st:'red',id:'pickx'});return}
 if(m.k==='shop'){const cols=L.mode==='P'?3:L.phone?6:4,W2=Math.min(L.W-16,L.mode==='P'?L.W:E(L.phone?400:330)),cw=Math.floor((W2-14)/cols),per=Math.floor((cw-14)/(L.k===2?9:7)),cr=Math.ceil(14/per),ck=L.k,ch=Math.round(46+cr*(ck===2?10:6)+(ck===2?6:4)),rows=Math.ceil(SHOP.length/cols),b=frame(W2,LH(F.l)+16+rows*(ch+4)+E(26));
  tx('장터 가게',b.x+12,b.y+9,F.l,P.redD);ART.coins(lx,b.x+b.w-12-7*7*ck,b.y+10+LH(F.l)-7*ck,S.coins,7,ck);
  SHOP.forEach((it,i)=>{const X=b.x+7+(i%cols)*cw,Y=Math.round(b.y+14+LH(F.l)+Math.floor(i/cols)*(ch+4)),own=it.k!=='seed'&&it.k!=='tool'&&ownIt(it.id),eq=own&&S.eq[it.k]===it.id,can=S.coins>=it.p;panel(X,Y,cw-4,ch,eq?'green':own?'wood':can?'paper':'dim');ART.shopItem(lx,it,X+5,Y+5);
   wrap(it.n,F.s,cw-56).slice(0,3).forEach((ln,j)=>tx(ln,X+48,Y+6+j*LH(F.s)*.95,F.s,eq||own?P.white:can?P.ink:P.snowS,'left',{ol:eq||own?P.ink:null}));
   if(own)tx(eq?'입는 중':'눌러서 입기',X+cw/2-2,Y+ch-LH(F.s)-2,F.s,P.coin,'center',{ol:P.ink});else for(let q=0;q<it.p;q++)ART.icon(lx,'coinS',X+6+(q%per)*(ck===2?9:7),Y+ch-7*ck-4-(cr-1-Math.floor(q/per)-(cr-Math.ceil(it.p/per)))*(ck===2?10:6),ck);
   hits.push({x:X,y:Y,w:cw-4,h:ch,fn:()=>shopBuy(it),id:'shop-'+it.id})});
  btn(b.cx-E(46),b.y+b.h-E(24),E(92),E(19),'장 마치기',endMarket,{st:'red',id:'shopdone'})}}
function titleUI(){const F=L.f,P2=L.mode==='P',cx2=L.W/2,y=Math.round(P2?L.H*.075+30:12);tx('할머니 텃밭',cx2,y,F.x,P.coin,'center',{ol:P.ink,olw:.24});tx('봄 장날까지만 밭 좀 봐 다오',cx2,y+F.x*1.25,F.l,P.white,'center',{ol:P.ink});
 const has=!!(S&&S._has),bw=E(110),bh=E(28),by=Math.round(P2?L.H*.68:L.H*.66);btn(cx2-bw/2,by,bw,bh,has?'이어 하기':'시작하기',startGame,{st:'red',size:F.l*1.15,id:'start'});
 tx(has?DAYN[S.day]+' · 기록이 이 기기'+(opts.restored==='profile'?'(프로필에서 되살림)':'')+'에 있어요':opts.restored==='v1'?'새 이야기는 첫째 날부터 · 모은 동전과 꾸미기는 그대로':'첫째 이야기 · 겨울 끝 텃밭',cx2,by+bh+8,F.s,P.white,'center',{ol:P.ink});
 tx(L.phone?'꾹 눌러 뽑고, 톡 눌러 심어요':'마우스로 누르기 · 방향키+스페이스',cx2,L.H-F.s-12,F.s,P.snowS,'center',{ol:P.ink});cornerBtns(false)}

// ───────── 시작·닫기
let G0=null;const HB=[64,44];                                     // 저장의 px·py 는 집 앞이 (64,44)인 값(옛 저장도 집 근처에서 시작)
function startGame(){if(diskNewer())resumeHere();SND.resume();SND.sfx('happy');const had=S._has;delete S._has;delete S._title;S.scene=S._scene||S.scene;delete S._scene;if(S.scene==='title')S.scene='field';
 const sc0=S.scene;S.scene='field';const hm=FM().spot.home,rx=hm.x+(+S.px-HB[0]),ry=hm.y+(+S.py-HB[1]),okp=isN(S.px)&&isN(S.py)&&free(rx,ry);S.scene=sc0;plyr={x:okp?rx:hm.x,y:okp?ry:hm.y,tx:null,path:null,dir:0,wt:0,act:0,sq:0,pump:0,moving:false};if(!lsg(BAK))backup();
 if(S.scene==='market'&&S.mk){const ph=S.mk.ph;
  if(ph==='after'||ph==='shop'||ph==='photo'){// 장을 다 판 뒤(가게)에 닫았으면 되돌리지 않고 가게부터 다시 연다(산 물건·동전 그대로)
   meStall();cust.length=0;S.mk.ph='shop';modal={k:'shop'}}
  else{// 파는 도중에 닫았으면 장 시작 때 바구니로 돌려 처음부터(이때는 아직 아무것도 못 샀다)
   try{S.inv=JSON.parse(S.mk.inv0);S.coins=S.mk.c0;if(S.mk.dum0!=null)S.dum=JSON.parse(S.mk.dum0);if(S.mk.pk0!=null){if(S.mk.pk0)S.ev['pick'+S.day]=S.mk.pk0;else delete S.ev['pick'+S.day]}}catch(e){}S.mk.earned=0;S.mk.served=0;goMarketRestore(ph)}}// 장 도중 새로고침: 바구니·동전과 함께 그 판의 덤 기록·누구 줄까·판 수도 장 시작으로
 if(!had||S.n<=1)dayIntro();morning();sunV=S.f;
 SND.bgm(!SND.muted,S.scene==='night'?'night':S.scene==='market'?'market':'day');
 save()}
function goMarketRestore(){meStall();S.scene='market';seedWalkers();S.mk.ph='prep';S.mk.t=0;cust.length=0;S.mk.front=SELL.filter(t=>inv(t)>0).sort((a,b)=>inv(b)-inv(a)).slice(0,2)}
function toggleMute(){SND.resume();SND.setMute(!SND.muted);lss(MUTE,SND.muted?'1':'0');if(!SND.muted)SND.bgm(true,SND.mode);else SND.bgm(false);SND.sfx('ui')}
function storePos(){if(S&&plyr&&L&&S.scene!=='market'){const h=FM().spot.home;S.px=Math.round(plyr.x-h.x)+HB[0];S.py=Math.round(plyr.y-h.y)+HB[1]}}
function close(){if(!ov)return;storePos();if(S&&!S._title)save();mirror();running=false;cancelAnimationFrame(raf);SND.bgm(false);try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}
 ov.remove();ov=null;document.documentElement.style.overflow='';if(opts.onExit)opts.onExit({day:S&&S.day})}
function loop(t){if(!running)return;raf=requestAnimationFrame(loop);const now=t/1000;let dt=Math.min(.1,now-(last||now));last=now;acc+=dt*speed;let n=0;while(acc>=STEP&&n<240){if(hitStop>0){hitStop-=STEP;acc-=STEP;n++;continue}if(S.scene!=='title')update(STEP);else clock+=STEP;acc-=STEP;n++}
 cx.fillStyle=P.ink;cx.fillRect(0,0,L.Wd,L.Hd);render(dt*speed);cx.drawImage(lo,0,0,L.W,L.H,L.offX,L.offY,L.W*L.s,L.H*L.s);flushText()}
function toInt(e){const r=cv.getBoundingClientRect();return {x:((e.clientX-r.left)*dpr-L.offX)/L.s,y:((e.clientY-r.top)*dpr-L.offY)/L.s}}
function onDown(e){SND.resume();e.preventDefault();const q=toInt(e);kbd=false;ptr.down=true;ptr.dc=clock;if(clock-(ptr.ld??-9)>.5)ptr.s0=clock;ptr.ld=clock;/* 연타 묶음이 시작된 때 */ptr.x=q.x;ptr.y=q.y;ptr.sx=q.x;ptr.sy=q.y;ptr.id=e.pointerId;ptr.hit=findHit(q.x,q.y);
 if(!ptr.hit&&S.scene!=='title'&&!DLG.length&&!modal)tapWorld(q.x+VIEW.x,q.y+VIEW.y,true);
 // 이야기 중 밭·장터를 눌러도 반응: 이야기 상자가 살짝 흔들리고 손을 떼면 다음 말로(누른 채 기다려도 막힌 느낌 없게)
 if(DLG.length&&ptr.hit&&ptr.hit.id==='dlg'){const b=L.dlg;if(b&&!(q.x>=b.x&&q.x<b.x+b.w&&q.y>=b.y&&q.y<b.y+b.h)){dlgSh=.22;SND.sfx('shake')}}}
function onMove(e){if(!ptr.down)return;const q=toInt(e);ptr.x=q.x;ptr.y=q.y}
function onUp(e){if(!ptr.down)return;const q=toInt(e);ptr.down=false;
 // 장 끝 대사를 빠르게 넘기던 손가락이 가게 물건을 사 버리지 않게: 가게가 뜬 뒤 0.6초, 그리고 대사 때부터 이어진 연타는 한 번 멈출(0.5초) 때까지 무시
 if(modal&&modal.k==='shop'&&modal.t0!=null&&(clock-modal.t0<.6||(ptr.s0??0)<modal.t0)){releaseHold();return}if(S&&S.mk&&S.mk.press){marketRelease();return}const h=findHit(q.x,q.y);if(h&&(h===ptr.hit||h.all||(ptr.hit&&h.id===ptr.hit.id)))h.fn();releaseHold()}
function findHit(x,y){for(const h of hits)if((h.id==='x'||h.id==='mute')&&x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h)return h;for(let i=hits.length-1;i>=0;i--){const h=hits[i];if(x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h)return h}return null}
function releaseHold(){const h=ptr.hold;if(!h)return;ptr.hold=null;if(!h.arr){// 걸어가는 중에 손을 뗐으면, 도착해서 '꾹' 안내
  if(plyr.next&&(plyr.next.k==='plot'||plyr.next.k==='ng'))plyr.next.auto=false;return}
 if(h.t>=HOLD){if(h.k==='plot')doPull(h.i);else doDig(h.i)}else{if(h.k==='plot')S.plots[h.i].wig=.35;pop(plyr.x,HEAD(plyr,18),'조금 더 꾹~',P.straw,5);SND.sfx('shake')}}
// 키보드: 방향키·WASD 이동, 스페이스/E 앞 칸 행동(다 큰 것은 누르고 있다가 떼기), 1~3 씨앗, Enter 대화 넘기기, M 소리, N 공책, Esc 닫기
const prepFarm=v=>{if(ART.farm)ART.farm.prep(FM(),v)};                // 밭 바탕은 계절(sp)마다 한 번 굽는다(1초 안팎) → 여는 순간·밤 화면에서 미리
function bakePeople(){if(!ART.farm)return;const q=['me','sunja','kid','boss','v1','v2','v3','v4','v5','v6','v7','v8','h1','h2','b1','b2','g1','g2','g3','s1','s2','s3','mom','party','bride'],go=()=>{const k=q.shift();if(!k||!ov)return;const c=document.createElement('canvas').getContext('2d');ART.who(c,k,0,0,0,0,null);ART.who(c,k,0,0,0,0,'up');setTimeout(go,60)};setTimeout(go,300)}
function facing(){const p=plyr;if(S.scene==='market')return {x:p.x,y:mkMap().front[0].y-4};return {x:p.x+(p.dir===2?40:p.dir===3?-40:0),y:p.dir===0?p.y+34:p.dir===1?p.y-28:p.y-14}}
// 창이 가로 ↔ 세로로 바뀌면 밭 지도도 바뀐다: 집 앞에서 잰 거리로 옮기고, 막힌 곳이면 집 앞으로
function farmTurn(a){const b=FM(),A2=a.spot,B2=b.spot;FX.length=POP.length=WALK.length=0;if(ball){ball.x+=B2.ball.x-A2.ball.x;ball.y+=B2.ball.y-A2.ball.y}
 if(plyr){plyr.x+=B2.home.x-A2.home.x;plyr.y+=B2.home.y-A2.home.y;if(!free(plyr.x,plyr.y)){plyr.x=B2.home.x;plyr.y=B2.home.y}plyr.tx=plyr.path=plyr.next=plyr.sl=null;ptr.hold=null}
 if(npc.kid){const k=npc.kid;k.x=B2.kid.x;k.y=B2.kid.y;if(k.tx!=null&&k.then&&Math.abs(k.tx-A2.kid.x)<2){k.tx=k.x;k.ty=k.y}else if(k.tx!=null)k.tx=VIEW.x+L.W+400}
 if(mg){const t=mg.target||{};if(t.k==='plot'){const c=PLOT(t.i);t.x=c.cx;t.y=c.cy+2}else if(t.k==='hat'){t.x=B2.scare.x;t.y=B2.scare.y-62}else if(t.k==='gift'){t.x=B2.gift.x;t.y=B2.gift.y}if(t.x!=null){mg.x=t.x;mg.y=t.y}}}
function onKey(e,down){if(!ov)return;const k=e.code;if(down&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(k))e.preventDefault();if(stale){if(down&&(k==='Enter'||k==='Space'))resumeHere();return}keys[k]=down;if(down&&/^(Arrow|Key[WASDE]$|Space)/.test(k))kbd=true;
 if(!down){if(S&&S.mk&&S.mk.press&&(k==='Space'||k==='KeyE'||k==='Digit1'||k==='Digit2')){marketRelease();return}if((k==='Space'||k==='KeyE')&&ptr.hold)releaseHold();return}
 if(e.repeat)return;SND.resume();
 if(k==='Escape'){if(modal)modal=null;else close();return}
 if(k==='KeyM')return toggleMute();
 if(S.scene==='title'){if(k==='Enter'||k==='Space')startGame();return}
 if(DLG.length&&(k==='Enter'||k==='Space'||k==='KeyE')){advance();return}
 if(k==='KeyN'){modal=modal&&modal.k==='note'?null:{k:'note'};return}
 if(modal){if(modal.k==='shop'&&modal.t0!=null&&clock-modal.t0<.6)return;if(k==='Enter'){const h=hits.find(x=>['yes','close','shopdone','next','endok'].includes(x.id));if(h)h.fn()}return}
 if(k==='Enter'){const h=hits.find(x=>['next','gomarket','open','endok'].includes(x.id));if(h){h.fn();return}}
 if(S.scene==='market'&&S.mk&&S.mk.ph==='sell'&&(k==='Digit1'||k==='Digit2'||k==='Digit3')){if(k==='Digit3')modal={k:'back'};else{const j=+k.slice(5)-1;if(!asking().length){if(S.day!==3)modal={k:'pick',slot:j}}else S.mk.press={k:j,t:0}}return}
 if(k==='Digit1'||k==='Digit2'||k==='Digit3'){const t=SEEDS[+k.slice(5)-1];if(S.seeds[t]>0){S.sel=t;SND.sfx('ui')}return}
 if(k==='Space'||k==='KeyE'){const f=facing();if(S.scene==='market'){tapMarket(f.x,f.y);return}
  const pi=plotAt(f.x,f.y),ni=ngAt(f.x,f.y);
  if(pi>=0&&mature(S.plots[pi])){snap(standFor(pi));plyr.dir=PLOT(pi).cx<plyr.x?3:2;ptr.hold={k:'plot',i:pi,t:0,arr:true};return}if(ni>=0&&ngReady(ni)){snap(standNg(ni));plyr.dir=NG(ni).x<plyr.x?3:2;ptr.hold={k:'ng',i:ni,t:0,arr:true};return}
  if(pi>=0){snap(standFor(pi));plotAct(pi);return}tapWorld(f.x,f.y,false)}}

function boot(o){opts=o||{};if(!G0){A.build();G0=1}SND.muted=lsg(MUTE)==='1';return {open}}
async function open(){if(ov)return;ov=document.createElement('div');ov.id='tb-ov';ov.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#2a1c16;touch-action:none;user-select:none;-webkit-user-select:none';
 cv=document.createElement('canvas');cv.style.cssText='position:absolute;left:0;top:0;display:block;touch-action:none';cv.setAttribute('aria-label','할머니 텃밭 게임 화면');ov.appendChild(cv);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 cx=cv.getContext('2d');lo=document.createElement('canvas');lx=lo.getContext('2d');
 if(matchMedia('(pointer: coarse)').matches){try{if(ov.requestFullscreen)ov.requestFullscreen({navigationUI:'hide'}).catch(()=>{});else if(ov.webkitRequestFullscreen)ov.webkitRequestFullscreen()}catch(e){}}
 layout();
 try{await Promise.race([document.fonts.load('20px Jua'),new Promise(r=>setTimeout(r,1500))])}catch(e){}
 if(!S){const r=loadSave();lastT=(parse(lsg(KEY))||{}).t||0;if(r.s){S=r.s;S._has=r.why!=='v1';opts.restored=r.why}else S=fresh();S._scene=S.scene;S._title=1;S.scene='title'}
 else{S._scene=S.scene;S._title=1;S._has=true;S.scene='title'}
 cv.addEventListener('pointerdown',onDown);addEventListener('pointermove',onMove);addEventListener('pointerup',onUp);addEventListener('pointercancel',onUp);
 cx.fillStyle=P.wall;cx.font=(L.f.l*L.s)+'px '+FONT;cx.textAlign='center';cx.fillText('밭으로 가는 길…',L.Wd/2,L.Hd/2);await new Promise(r=>setTimeout(r,30));prepFarm(sp());bakePeople();
 running=true;last=0;raf=requestAnimationFrame(loop);
 if(DEBUG)expose()}
addEventListener('resize',()=>{if(!ov)return;const a=S&&S.scene==='market'?mkMap():null,f0=FM();layout();if(!a&&S&&FM()!==f0)farmTurn(f0);if(a){const b=mkMap();if(b!==a){const dx=b.tc-a.tc,dy=b.ty-a.ty;cust.forEach(c=>{c.x+=dx;c.y+=dy});const g=S.mk&&S.mk.mag;if(g){for(const k of ['x','tx'])g[k]+=dx;for(const k of ['y','ty'])g[k]+=dy}GHOST.clear();WALK.length=0;if(plyr){plyr.x+=dx;plyr.y+=dy}}}});   // 세상 좌표라 창 크기가 바뀌어도 자리는 그대로. 장터만 가로·세로 배치 표가 다르다
addEventListener('keydown',e=>onKey(e,true));addEventListener('keyup',e=>onKey(e,false));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ov&&S&&!S._title){storePos();save();mirror()}});
addEventListener('pagehide',()=>{if(ov&&S&&!S._title){storePos();save();mirror()}});

// ───────── 디버그(비평·시험용): #teotbatdebug
// 사람처럼 장 보기(비평용): 손님이 말풍선을 띄우면 0.7초 뒤 맞는 바구니를 누른다. 앞줄에 없으면 뒤 바구니. 이름 있는 무리 첫 손님에겐 덤
let botHuman=false,botSlow=false,botPend=null;
function botMarket(dt){const m=S.mk;if(!m||m.ph!=='sell'||DLG.length)return false;if(modal){if(modal.k==='who'){const mm=modal;modal=null;give(mm.t,mm.from,{dum:false,to:S.day===3?mm.a:mm.b})}else if(modal.k==='back'&&botPend&&botPend.back){const t=botPend.c.want;modal=null;botPend=null;give(t,MK.back)}else if(modal.k==='pick')modal=null;return true}
 if(m.mag&&m.mag.st==='hold'&&m.mag.t>1.2){dropMag();return true}
 if(botPend){botPend.t-=dt;if(botPend.t>0)return true;const c=botPend.c;if(c.st!=='ask'||avail(c.want,c)<=0){botPend=null;return true}const f=m.front.indexOf(c.want);
  if(f>=0){const dum=botDum||!!(c.gname&&c.lead&&S.day===3&&inv(c.want)>=3)||c.sp==='sunja3'||c.sp==='sunja8';botPend=null;
   // 실수 섞기(시험용): 가끔 다른 채소를 먼저 건넨다
   if(botMiss>0&&Math.random()<.35){const w=m.front.find(t=>t&&t!==c.want&&inv(t)>0);if(w){botMiss--;give(w,MK.front[m.front.indexOf(w)],{dum});botPend={t:.5,c};return true}}
   give(c.want,MK.front[f],{dum});return true}botPend.back=1;modal={k:'back'};return true}
 const ok=asking().filter(x=>x.want&&avail(x.want,x)>0);const c=ok.length>1&&Math.random()<.3?ok[1]:ok[0];if(c)botPend={t:botSlow?1.2+Math.random()*1.3:.7+Math.random()*.8,c};return true}// 사람처럼: 0.7~1.5초, 30%는 맨 앞 아닌 손님 먼저
function bot(dt){if(botHuman&&S.scene==='market'&&S.mk&&S.mk.ph==='sell'&&!DLG.length){botMarket(dt);return}botT-=dt;if(botT>0)return;botT=.22;
 if(DLG.length){advance();return}
 if(modal){if(modal.k==='who'){const mm=modal;modal=null;give(mm.t,mm.from,{to:mm.a});return}if(modal.k==='ask')sitDown();else if(modal.k==='shop'){const it=SHOP.find(x=>x.id==='jjokpa');if(S.day===3&&S.coins>=3&&S.seeds.jjokpa<4){shopBuy(it);return}const c=SHOP.find(x=>x.k!=='seed'&&x.k!=='tool'&&!ownIt(x.id)&&S.coins>=x.p+2);if(c){shopBuy(c);return}endMarket()}else modal=null;return}
 const sc=S.scene;
 if(sc==='night'){const n=S.night||{};if(n.end){say('phone',['…'],()=>nextDay())}else nextDay();return}
 if(sc==='end'){S.ev.endShown=1;botOn=false;return}
 if(sc==='market'){const m=S.mk;if(m.ph==='prep'){openMarket();return}if(m.ph==='sell'){const c=counterCust();if(c&&inv(c.want)>0){const f=m.front.indexOf(c.want);give(c.want,f>=0?MK.front[f]:{x:MK.back.x,y:MK.back.y})}}return}
 if(plyr.tx!=null||ptr.hold)return;
 if(mg&&mg.st!=='out'){shoo();return}if(ball&&ball.rest){throwBall();return}
 const go=(i,k)=>{const st=k==='ng'?standNg(i):standFor(i);walkTo(st.x,st.y,{k:k||'plot',i,auto:true})};
 const mi=S.plots.findIndex(mature);if(mi>=0)return go(mi);
 const ni=[0,1,2].find(ngReady);if(ni!=null&&(S.en>0||sc==='dawn'))return go(ni,'ng');
 if(sc==='dawn'){goMarket();return}
 if(FROST(S.day)&&S.ev[S.day+'f']&&S.vinyl>0){const ci=S.plots.findIndex(p=>p.s===2&&!mature(p)&&!p.cv&&p.w&&p.c!=='gamja');if(ci>=0)return go(ci)}
 const needW=S.plots.findIndex(p=>p.s===2&&!p.w&&!mature(p)&&p.c!=='gamja');if(needW>=0){if(S.can<=0){walkTo(FM().spot.pump.x,FM().spot.pump.y,{k:'pump'});return}return go(needW)}
 const ti=S.plots.findIndex(p=>p.s===1);if(ti>=0&&SEEDS.some(k=>S.seeds[k]>0))return go(ti);
 const hi=S.plots.findIndex(p=>p.s===0);if(hi>=0&&S.en>4)return go(hi);
 if(FROST(S.day)&&!S.ev[S.day+'f']){return}
 endDayAsk()}
function simDay(){// fast(): 그날 할 일을 바로 끝낸 것으로(물·심기·뽑기·냉이·장 팔기)
 const d=S.day;S.ev['in'+d]=1;
 if(MARKET(d)){for(let i=0;i<12;i++){const p=S.plots[i];if(mature(p)){addInv(p.c,p.q);if(p.c==='sangchu'){p.g=CR.sangchu.d-1}else Object.assign(p,{s:1,c:'',g:0,w:0,q:3,fr:0,th:0,tq:0})}}
  for(const t of SELL){while(inv(t)>0){const q=takeInv(t);S.coins+=CR[t].pr+(q>=3?1:0)}}if(d===3&&S.coins>=3){S.coins-=3;S.seeds.jjokpa+=4}if(d===3)S.ev.taste=1;if(d===8){S.ev.treat=1;S.ev.shared={s:0,k:0,g:0}}
  const c=SHOP.find(x=>x.k==='cloth'&&!S.own[x.id]&&S.coins>=x.p);if(c){S.coins-=c.p;S.own[c.id]=1;S.eq.cloth=c.id}S.mk=null;S.scene='field';endDay();return}
 if(d===5&&SEEDS.reduce((a,k)=>a+S.seeds[k],0)<4){S.seeds.yeolmu+=4;S.ev['5z']=1}
 for(let i=0;i<12;i++){const p=S.plots[i];if(mature(p)){addInv(p.c,p.q);S.today.push(p.c);if(p.c==='sangchu'&&(p.lc||0)<1){p.lc=(p.lc||0)+1;p.g=CR.sangchu.d-1}else Object.assign(p,{s:1,c:'',g:0,w:0,q:3,fr:0,th:0,tq:0,lc:0})}}
 for(let k=0;k<3;k++)if(ngReady(k)){S.ng[k]=d+2;addInv('naengi',3);S.today.push('naengi')}
 let hoes=2;for(const p of S.plots){if(p.s===0&&hoes>0){p.s=1;hoes--}}
 for(const p of S.plots){if(p.s===1){const t=SEEDS.find(k=>S.seeds[k]>0);if(t){S.seeds[t]--;Object.assign(p,{s:2,c:t,g:0,w:0,q:3,fr:0,th:0,tq:0})}}}
 for(const p of S.plots){if(p.s===2&&!mature(p)&&p.c!=='gamja'){p.w=1;p.th=0;p.fr=0;p.g=Math.min(CR[p.c].d,p.g+.34);if(FROST(d)){p.cv=1}}}
 if(FROST(d)&&!S.ev.vin){S.ev.vin=1;S.vinyl+=8}if(d===4)S.ev.ball=1;if(d===5){S.kidL=1;if(S.seeds.sangchu>0)S.seeds.sangchu--}if(d===7)S.ev.button=1;S.tut=4;S.ev.sunja1=1;
 for(const k of ['m','f','b','k','s','sun'])S.ev[d+k]=1;endDay()}
// 비평용: 빨리 감은 날의 마음 장면 대사(그날 실제로 나오는 말 그대로)
const TALK={1:[['sunja',['어머, 시금치 벌써 땄네! 네 할머니가 겨우내 덮어 둔 거야.','나는 옆집 순자 할머니. 모르는 거 있으면 울타리 너머로 불러.']]],
 2:[['sunja',['라디오에서 오늘 밤 서리 온대! 어린 싹엔 비닐 덮어 줘.']]],
 3:[['sunja',['(시금치 한 잎을 씹어 본다)','…네 할머니 맛이다.','그 사람, 장에 나오면 꼭 시금치부터 팔았지. 나는 그 옆에서 냉이 팔고.']]],
 4:[['kid',['죄송해요! 공이 담 넘어갔어요…','저 도윤이에요! 할머니 밭 맨날 지나가요. 또 올게요!']]],
 5:[['kid',['저기요! 학교에서 상추 키워 오래요. 근데 저희 집엔 흙이 없어서…']],['me',['그럼 이거 가져가. 상추 모종 한 포기.']]],
 6:[['kid',['제 상추 싹 났어요! 할머니 밭 거랑 똑같아요!']]],
 7:[['me',['…단추? 까치가 반짝이는 단추를 떨어뜨리고 갔다.','까치밥 남겨 준 답례인가 보다. 공책에 붙여 두자.']]],
 8:[['boss',['자, 냉이된장국 한 그릇! 뜨거우니까 후후 불어 먹어.']],['me',['(후루룩) …봄 맛이다.']],['sunja',['어머, 나 주는 거야? 네 할머니도 장 끝나면 꼭 이렇게 싸 줬어.']],['phone',['순자가 그러더라. 내 맛이랑 똑같다고.','허리는 많이 나았다. 봄 오면 같이 감자 심자.','…네가 해낼 줄 알았다.']]]};
function expose(){window.__tb={G:()=>S,ready:()=>!!(S&&running&&L),L:()=>L,view:()=>({x:VIEW.x,y:VIEW.y,w:L.W,h:L.H}),ui:()=>L.uiShare,hits:()=>hits.map(h=>({id:h.id,x:h.x,y:h.y,w:h.w,h:h.h})),
 // 시험용: 이름 → 누를 화면 좌표(CSS 픽셀)
 css:(x,y)=>({x:x*L.s/dpr,y:y*L.s/dpr}),at(k,i){const M=mapNow(),q=k==='plot'?{x:PLOT(i).cx,y:PLOT(i).cy}:k==='ng'?NG(i):k==='front'?{x:M.front[i].x,y:M.front[i].y-14}:k==='back'?{x:M.back.x,y:M.back.y-14}:k==='mag'?S.mk.mag:k==='zone'?{x:(M.zone[i][0]+M.zone[i][2])/2,y:(M.zone[i][1]+M.zone[i][3])/2}:k==='me'?plyr:null;if(k==='hit'){const h=hits.find(h=>h.id===i);return h&&this.css(h.x+h.w/2,h.y+h.h/2)}return q&&this.css(q.x-VIEW.x,q.y-VIEW.y)},
 start(){if(S&&S.scene==='title')startGame()},bot(on,o){botOn=on!==false;botHuman=!!(o&&o.human);botSlow=!!(o&&o.slow);botDum=!!(o&&o.dum);botMiss=o&&o.miss?o.miss:0;if(S&&S.scene==='title')startGame()},speed(k){speed=k||1},nocap(){},
 fast(n,o){if(S.scene==='title')startGame();DLG.length=0;modal=null;let last=0;for(let k=0;k<(n||1);k++){if(S.scene==='end')break;last=S.day;if(S.scene!=='night')simDay();DLG.length=0;nextDay();DLG.length=0}save();
  if(o&&o.talk&&TALK[last]){for(const [w,l] of TALK[last])say(w,l);if(last===1||last===2||last===7)sunjaShow(12)}},
 time(f){S.f=f;sunV=f},say:()=>DLG.map(d=>d.t),clearDlg(){DLG.length=0;modal=null},modal:()=>modal,
 hold(i){const p=S.plots[i];if(!p)return;const st=standFor(i);plyr.x=st.x;plyr.y=st.y;plyr.dir=1;ptr.hold={k:'plot',i,t:.3,arr:true}},
 set(o){Object.assign(S,o)},market(o){if(S.scene==='title')startGame();DLG.length=0;if(!(o&&o.raw)){for(let k=0;k<3;k++)if(ngReady(k)){S.ng[k]=S.day+2;addInv('naengi',3)}for(const p of S.plots)if(mature(p)&&p.c!=='gamja'){addInv(p.c,p.q);if(p.c==='sangchu'){p.g=CR.sangchu.d-1}else Object.assign(p,{s:1,c:'',g:0,w:0,q:3,fr:0,th:0,tq:0})}}goMarket();DLG.length=0},// 실제 판처럼 새벽에 다 큰 것·냉이를 챙겨서 간다({raw:1}이면 그대로)
 open:openMarket,cust:()=>cust,give:(t,to)=>give(t,null,to?{to}:undefined),get stats(){return window.__tbStats||[]},live:()=>S.mk&&S.mk.st,
 poster(){if(S.scene==='title')startGame();DLG.length=0;modal=null;const pl=S.plots;
  Object.assign(S,{day:5,f:.3,scene:'field',tut:4,en:17,can:3,coins:9,vinyl:4,eq:{cloth:'',hat:'hknit',fence:'fflower'},own:{hknit:1,fflower:1}});S.ev.in5=1;S.ev['5m']=1;S.ev['5k']=1;
  const set=(i,c,g,w)=>Object.assign(pl[i],{s:2,c,g,w:w?1:0,q:3,fr:0,th:0,cv:0});set(0,'yeolmu',3,0);set(1,'yeolmu',3,0);set(2,'sangchu',3,0);set(3,'sangchu',2.4,1);set(4,'jjokpa',1.4,1);set(5,'jjokpa',1.3,1);set(6,'yeolmu',3,0);Object.assign(pl[7],{s:1});set(8,'sangchu',1,0);Object.assign(pl[9],{s:0,h:1});Object.assign(pl[10],{s:0,h:0});set(11,'jjokpa',.5,1);
  S.inv={spinach:[0,0,1,3],naengi:[0,0,0,2]};sunjaShow(9999);const st=standFor(1);plyr.x=st.x;plyr.y=st.y;plyr.dir=1;ptr.hold={k:'plot',i:1,t:.36,arr:true};
  const ps=FM().spot.persimmon;magpieIn({x:ps.x,y:ps.y-96,k:'gift'});mg.st='sit';mg.x=ps.x;mg.y=ps.y-96;mg.t=-999;mg.target={k:'none'};setInterval(()=>{if(ptr.hold)ptr.hold.t=.36;puff(st.x,st.y-14,3,[P.soilL,P.soil],16,10)},300)}}}

window.TeotbatGame={boot,_test:{fresh,valid,parse,prog,loadSave,save,mirror,oldSave,carry,ser,tidyEv,spend,startDay,set:o=>{S=o;stale=false},get:()=>S,lastT:v=>{if(v!==undefined)lastT=v;return lastT},stale:()=>stale}};
})();