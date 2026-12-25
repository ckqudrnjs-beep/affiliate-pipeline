/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 1장 「겨울 끝 텃밭」 — 위에서 본 넓은 텃밭 마을(카메라가 따라감) + 3·8 오일장.
   파일 넷: teotbat-art.js(작은 그림·소리) → teotbat-draw.js(그리기 표 ART) → teotbat-map.js(지도·자리 표) → 이 파일(규칙·대사·카메라·UI). 그림은 ART.* 로만 그린다.
   1장 = 삼월 1~24일, 장날은 3·8·13·18·23일. 하루는 스스로 마칠 때 끝나고, 안 와도 벌 없음.
   저장: 행동마다 localStorage(tb_save_v2, 판 번호 v), 하루 시작마다 백업(tb_bak_v2), 깨지면 백업으로. 5락실 프로필(nr_bonus.tb)에도 사본 → 복구 코드로 다른 기기에서 이어 함.
   디버그: 주소 끝 #teotbatdebug → window.__tb (bot, fast, poster, go, speed). */
(function(){
'use strict';
const A=window.TBArt,{P,PEOPLE,SND,hash}=A,ART=window.TBDraw||{},MAPS=window.TBMap||{},NK=window.TBMk||{pt:(x,y)=>[x,y]};   // NK 장날 장면 연결층(teotbat-mkskin.js)

const KEY='tb_save_v2',BAK='tb_bak_v2',OLD='tb_save_v1',OLDB='tb_bak_v1',MUTE='tb_mute',V=2,SV=2,STEP=1/60;   // OLD = 8일판(v1) 기록: 읽기만 하고 지우지 않는다
const LAST=()=>window.TBStory?24:8,ENM=d=>(d||S.day)===1?32:24;   // 이번 장 마지막 날 · 하루 기운(첫날은 넉넉히)
const DEBUG=/teotbatdebug/.test(location.hash);
const KDAY=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const CR={spinach:{n:'시금치',d:0,pr:2},naengi:{n:'냉이',d:0,pr:2},yeolmu:{n:'열무',d:3,pr:3},sangchu:{n:'상추',d:3,pr:2},jjokpa:{n:'쪽파',d:4,pr:3},gamja:{n:'씨감자',d:99,pr:0},dallae:{n:'달래',d:0,pr:2},bomdong:{n:'봄동',d:0,pr:2},ssuk:{n:'쑥',d:0,pr:2}};
const SELL=['spinach','naengi','yeolmu','sangchu','jjokpa','dallae','bomdong','ssuk'],SEEDS=['yeolmu','sangchu','jjokpa'];
const DAYN=['','첫째 날','둘째 날','셋째 날','넷째 날','다섯째 날','여섯째 날','일곱째 날','여덟째 날','아홉째 날','열째 날','열하루째 날','열이틀째 날','열사흘째 날','열나흘째 날','보름째 날','열엿새째 날','열이레째 날','열여드레째 날','열아흐레째 날','스무째 날','스무하루째 날','스무이틀째 날','스무사흘째 날','스무나흘째 날'];
const MARKET=d=>d%5===3,FROST=d=>d===2||d===6;
const PLOT=i=>{const M=FM(),b=M.beds[i<12?0:1],k=i<12?i:i-12,w=M.cell.w,h=M.cell.h,x=b.x+k%b.cols*w,y=b.y+Math.floor(k/b.cols)*h;return {x,y,w,h,cx:x+w/2,cy:y+h/2}},NGS=()=>herbSpots(),NG=k=>NGS()[k];   // 밭 칸(0~11 큰 밭, 12~17 셋째 고랑)·냉이 자리는 지도 표에서
const plotAt=(x,y)=>{const M=FM();for(let q=0;q<2;q++){const b=M.beds[q],c=Math.floor((x-b.x)/M.cell.w),r=Math.floor((y-b.y)/M.cell.h);if(c>=0&&c<b.cols&&r>=0&&r<b.n/b.cols&&(!q||S.plots.length>12))return q*12+r*b.cols+c}return -1},ngAt=(x,y)=>NGS().findIndex(n=>Math.hypot((x-n.x),(y-n.y+8)*1.2)<26);
const JO=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-44032;return w+(c>=0&&c<11172&&c%28?a:b)};
// 장터 가게: 씨앗·비닐(쓸 것) + 꾸미기(겉모습만 — 좌판 천·허수아비 모자·울타리). 값은 동전 하나 + 숫자(숫자는 가게 창에서만)
const SHOP=[
 {id:'jjokpa',k:'seed',n:'쪽파 씨',p:3,give:s=>{s.seeds.jjokpa+=4}},
 {id:'yeolmu',k:'seed',n:'열무 씨',p:2,give:s=>{s.seeds.yeolmu+=4}},
 {id:'sangchu',k:'seed',n:'상추 모종',p:2,give:s=>{s.seeds.sangchu+=2}},
 {id:'vinyl',k:'tool',n:'비닐 두 장',p:1,give:s=>{s.vinyl+=2}},
 {id:'cred',k:'cloth',n:'빨간 줄 좌판 천',p:5},{id:'cblue',k:'cloth',n:'파란 줄 좌판 천',p:8},{id:'cflower',k:'cloth',n:'꽃무늬 좌판 천',p:11},
 {id:'hknit',k:'hat',n:'허수아비 털모자',p:3},{id:'hred',k:'hat',n:'허수아비 챙모자',p:6},
 {id:'fpaint',k:'fence',n:'색칠한 울타리',p:9},{id:'fflower',k:'fence',n:'꽃 넝쿨 울타리',p:14}];

// ───────── 저장(기록 보호 최우선)
const PLOT0={s:0,c:'',g:0,w:0,q:3,fr:0,cv:0,h:0,th:0,tq:0,lc:0};
// 저장 글: 밭 칸은 기본값과 다른 것만, 자람은 셋째 자리까지, 화면용 값(pop·wig)은 뺀다 → 24일째 18칸도 짧게(프로필 사본 6,000자 한도)
function ser(o){return JSON.stringify(Object.assign({},o,{plots:o.plots.map(p=>{const q={s:p.s,c:p.c,g:Math.round(p.g*1000)/1000};for(const k of ['w','q','fr','cv','h','th','tq','lc'])if((p[k]||0)!==PLOT0[k])q[k]=p[k]||0;return q})}))}
// 지난날의 '오늘 한 번' 표시는 새날에 지운다(고른 것·이야기 표시는 남김)
function tidyEv(){const d=S.day;for(const k of Object.keys(S.ev)){const m=/^(?:(\d+)[a-z]+|(?:in|mk|tired|scl|bm)(\d+))$/.exec(k);if(m&&+(m[1]||m[2])<d)delete S.ev[k]}}
function fresh(){const plots=[];for(let i=0;i<12;i++)plots.push({s:0,c:'',g:0,w:0,q:3,fr:0,cv:0,h:0,th:0,tq:0});
 for(const i of [0,1,2,3])Object.assign(plots[i],{s:2,c:'spinach',g:1});
 return {v:V,sv:SV,gid:newGid(),n:0,t:Date.now(),ch:1,day:1,f:0,scene:'field',en:32,can:5,plots,ng:[1,1,1],inv:{},seeds:{yeolmu:4,sangchu:4,jjokpa:0},vinyl:0,coins:0,own:{},eq:{cloth:'',hat:'',fence:''},
  ev:{sc:[]},tut:0,rd:KDAY(),today:[],px:64,py:44,mk:null,kidL:0,hatT:0,
  pick:{},rel:{},memo:[],cook:{},seat:{},sign:0,due:[]}}
const prog=s=>s.day*1000+Math.min(999,s.n||0)+(s.scene==='end'?500:0);
// 장터 단계는 이 목록 하나로만(저장·검사·불러오기 모두 이것을 본다): 새 단계를 넣으면 여기에도 넣어야 저장이 안 깨진다
const MK_PH=['prep','sell','after','photo','shop'];
const SCENES=['field','dawn','market','night','end','title'],isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x),isN=x=>typeof x==='number'&&isFinite(x);
// 모양까지 깊게 본다: 깨진 저장을 불러와 매 프레임 오류 나는 일이 없게(깨졌으면 백업 → 프로필 사본 → 새 판)
function valid(o){try{if(!(isO(o)&&o.v===V&&Number.isInteger(o.day)&&o.day>=1&&o.day<=24&&Array.isArray(o.plots)&&(o.plots.length===12||o.plots.length===18)))return false;
 if(!(isO(o.pick)&&isO(o.rel)&&isO(o.cook)&&isO(o.seat)&&Array.isArray(o.memo)&&Array.isArray(o.due)&&isN(o.sign)))return false;
 if(!o.plots.every(p=>isO(p)&&isN(p.s)&&isN(p.g)&&typeof p.c==='string'&&(p.s===2?!!CR[p.c]:!p.c||!!CR[p.c])))return false;if(!(Array.isArray(o.ng)&&o.ng.length===3&&o.ng.every(isN)))return false;
 if(!(isO(o.inv)&&isO(o.seeds)&&isO(o.eq)&&isO(o.ev)&&isO(o.own)&&isN(o.coins)&&o.coins>=0&&isN(o.en)&&isN(o.can)))return false;
 if(!Object.values(o.inv).every(a=>Array.isArray(a)&&a.length===4&&a.every(isN)))return false;
 if(typeof o.scene!=='string'||!SCENES.includes(o.scene))return false;
 if(o.scene==='market'&&!(isO(o.mk)&&MK_PH.includes(o.mk.ph)&&Array.isArray(o.mk.front)))return false;
 if(o.mk!=null&&!isO(o.mk))return false;if(o.night!=null&&!isO(o.night))return false;if(o.today!=null&&!Array.isArray(o.today))return false;
 if(window.TBBuy&&!TBBuy.valid(o.buy))return false;   // 동전 쓸 곳(산 것·맡아 둔 것)
 if(o.sv!==SV||window.TBStory&&!window.TBStory.valid(o))return false;   // 이야기 칸(고른 것·공책·나중 일)은 자료 쪽 검사로
 return true}catch(e){return false}}
// 열 수 있는 것은 고쳐서 연다: 모르는 작물이 심긴 칸은 고른 흙으로, 들나물 칸(ng)이 없거나 이상하면 오늘 다 난 것으로. 다른 칸은 그대로
function mend(o){if(!isO(o)||o.v!==V)return o;if(Array.isArray(o.plots))for(const p of o.plots)if(isO(p)){if(p.s===2&&!CR[p.c])Object.assign(p,{s:1,c:'',g:0});else if(p.s!==2&&p.c&&!CR[p.c])p.c=''}if(!(Array.isArray(o.ng)&&o.ng.length===3&&o.ng.every(isN)))o.ng=[0,1,2].map(i=>isN((o.ng||[])[i])?o.ng[i]:1);return o}
function parse(str){try{const o=mend(JSON.parse(str));if(isO(o)&&isO(o.mk)&&o.mk.ph==='photo'){o.mk.ph='after';o.mk.a2=1}if(isO(o)&&o.v===V&&Array.isArray(o.plots))o.plots=o.plots.map(p=>isO(p)?Object.assign({},PLOT0,p):p);/* 사진 3초 사이에 닫힌 저장은 가게부터(동전·날 그대로) */return valid(o)?o:null}catch(e){return null}}
const lsg=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lss=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
// ── 저장의 주인(2026-12-25 시험관: 다른 사람 복구 코드를 불러오면 이 기기의 텃밭이 그 사람 기록을 덮던 것) ──
// tb_own = 이 기기 저장이 누구 것인지(복구 코드를 짧게 줄인 표. 코드 자체는 적지 않음, '' = 프로필 없음). S.gid = 농장마다 다른 이름표: 프로필 사본의 이름표가 같으면 같은 사람.
// 주인이 바뀌면 앞사람 저장은 지우지 않고 tb_keep_<표> 로 옮겨 두고, 그 사람 코드를 다시 불러오면 도로 꺼낸다. tagOf 는 build.py PROFILE_JS 의 TBT·TBC 와 같아야 한다
const OWN='tb_own',newGid=()=>(Date.now().toString(36)+Math.random().toString(36).slice(2,8)),tagS=c=>{let h=5381;for(const x of String(c))h=(Math.imul(h,33)^x.charCodeAt(0))>>>0;return h.toString(36)},tagOf=c=>tagS(String(c).toUpperCase().replace(/[^A-Z0-9]/g,'')),owner=()=>{const c=lsg('nr_pcode');return c?tagOf(c):''};
const PARK=[KEY,BAK,OLD,OLDB,'tb_log'],hasLocal=()=>PARK.slice(0,4).some(k=>lsg(k));let sess=null,mark=null,lock=0,apart=0;   // sess 이 창이 본 코드, mark 이 창이 연 저장의 주인, lock 옮겨 둘 자리가 없어 이번엔 덮지 않음
function lsd(k){try{localStorage.removeItem(k)}catch(e){}}
function keepS(str){const k='tb_keep_'+tagS(str);return lsg(k)===str||lss(k,str)}
function park(tag){const o={};for(const k of PARK){const v=lsg(k);if(v)o[k]=v}const k='tb_keep_'+(tag||'x'),old=lsg(k),str=JSON.stringify(o);if(old&&old!==str&&!keepS(old))return false;if(!lss(k,str)||lsg(k)!==str)return false;for(const q in o)lsd(q);return true}
function unpark(tag){const k='tb_keep_'+tag;let o=null;try{o=JSON.parse(lsg(k))}catch(e){}if(!isO(o)||hasLocal())return;for(const q of PARK)if(typeof o[q]==='string'&&!lss(q,o[q])){for(const z of PARK)lsd(z);return}lsd(k)}
// 이 저장(loc)이 지금 코드의 사람 것인가. 프로필이 없던 저장은 에잇섬 기록처럼 처음 만든·불러온 프로필에 붙는다. 주인 표시가 없던 옛 저장은 프로필에 다른 농장이 있으면 섞지 않는다
function mine(loc,m){const cur=owner(),pt=profTb(),pr=profCopy(),g=loc&&loc.gid;if(m===cur||(m===null&&!cur)||(pt&&lsg(KEY)&&lsg(KEY)===pt.s))return true;if(pr&&g&&pr.gid===g)return true;
 if(!cur)return m==='x'||(!!pr&&(!g||!pr.gid));if(!m)return !pr;return false}   // 프로필 없이 하던 텃밭도 불러온 프로필에 다른 텃밭이 있으면 섞지 않고 비켜 둔다(서버 기록을 따름, 12/25 2판-2)
function settle(){lock=0;apart=0;const cur=owner(),m=lsg(OWN);if(hasLocal()&&!mine(parse(lsg(KEY))||parse(lsg(BAK)),m)&&!park(m))lock=1;
 if(!lock){if(cur&&!hasLocal())unpark(cur);if(cur||!m||!hasLocal())lss(OWN,cur)}sess=cur;mark=lsg(OWN)}
// 창이 열려 있는 동안 다른 창에서 코드가 바뀌었나: 같은 사람이면 이어 가고, 아니면 이 창은 저장을 멈춘다
function guard(){if(!S)return true;const c=owner(),dm=lsg(OWN);if(sess===null||(c===sess&&dm===mark))return true;if(dm!==mark){const d=parse(lsg(KEY));if(!(d&&d.gid&&d.gid===S.gid))return false}if(!mine(S,dm))return false;
 if(c)lss(OWN,c);sess=c;mark=lsg(OWN);return true}
// 이 기기에 있던 텃밭(tb_keep_x: 프로필 없이 하다가 다른 코드를 불러와 비켜 둔 것)과 지금 것을 맞바꾼다. 어느 쪽도 지우지 않는다.
// 바꿔 온 텃밭은 주인 표시 'x'(어느 프로필 것도 아님)로 두고 프로필로 올리지 않는다(apart). 게임을 다시 열면 프로필 텃밭이 도로 오고 이 텃밭은 다시 tb_keep_x 로 간다
let kxS=null,kxO=null;function keptX(){const a=lsg('tb_keep_x');if(a===kxS)return kxO;let o=null;try{o=JSON.parse(a)}catch(e){}kxS=a;return kxO=isO(o)&&(parse(o[KEY])||parse(o[BAK]))?o:null}
function swapKept(){const K='tb_keep_x',a=lsg(K),o=keptX();if(!o||lock||stale)return false;const m=lsg(OWN),kb='tb_keep_'+(m||'x'),B={};for(const k of PARK){const v=lsg(k);if(v)B[k]=v}
 const bs=JSON.stringify(B),has=Object.keys(B).length>0,old=kb===K?null:lsg(kb);if(has){if(old&&old!==bs&&!keepS(old))return false;if(!lss(kb,bs)||lsg(kb)!==bs)return false}   // 지금 것을 먼저 보관
 if(kb!==K||!has)lsd(K);for(const k of PARK)lsd(k);
 for(const k of PARK)if(typeof o[k]==='string'&&!lss(k,o[k])){for(const z of PARK)lsd(z);for(const z in B)lss(z,B[z]);if(has&&kb!==K)lsd(kb);lss(K,a);return false}   // 못 옮기면 그대로 되돌림
 lss(OWN,'x');sess=owner();mark=lsg(OWN);apart=1;S=parse(lsg(KEY))||parse(lsg(BAK));lastT=(parse(lsg(KEY))||{}).t||0;return true}
function profTb(){try{const b=JSON.parse(lsg('nr_bonus')||'{}');return b&&isO(b.tb)?b.tb:null}catch(e){return null}}
function profCopy(){const t=profTb();return t&&typeof t.s==='string'?parse(t.s):null}
// 8일판(v1) 기록: 새 이야기는 첫째 날부터 새로 하고, 모은 동전과 산·받은 꾸미기만 옮긴다. 옛 기록 자체는 그대로 둔다
function parse1(str){try{const o=JSON.parse(str);return isO(o)&&o.v===1&&isN(o.coins)&&o.coins>=0&&isO(o.own)&&Number.isInteger(o.day)?o:null}catch(e){return null}}
function oldSave(){const t=profTb(),a=[lsg(OLD),lsg(OLDB),t&&t.s,t&&t.o&&t.o.s].map(x=>typeof x==='string'?parse1(x):null).filter(Boolean);return a.length?a.reduce((x,y)=>prog(y)>prog(x)?y:x):null}
function carry(o){const s=fresh(),ids=SHOP.map(i=>i.id);s.coins=Math.min(999,Math.floor(o.coins));for(const k in o.own)if(ids.includes(k)&&o.own[k])s.own[k]=1;if(isO(o.eq))for(const k of ['cloth','hat','fence'])if(s.own[o.eq[k]])s.eq[k]=o.eq[k];if(isO(o.gift))s.gift=Object.assign({},o.gift);s.ev.v1=1;return s}
// 이 기기 저장·하루 시작 백업·프로필 사본 중에서 고른다: 이 기기 것이 멀쩡하면 그것과 프로필 사본 중 더 진행한 쪽, 깨졌으면 백업과 프로필 사본 중 더 진행한 쪽
function loadSave(){settle();const no=lock,main=no?null:parse(lsg(KEY)),bak=no?null:parse(lsg(BAK)),pc=profCopy();let pick=main||bak,why=main?'':bak?'bak':'';
 if(pc&&(!pick||prog(pc)>prog(pick)||(prog(pc)===prog(pick)&&(pc.t||0)>(pick.t||0)+5000))){if(main){const a=lsg(KEY);if(main.gid&&main.gid===pc.gid)lss('tb_was_'+(sess||'x'),a);else if(!keepS(a))lock=1}pick=pc;why='profile'}   // 덮기 전에 이 기기 것도 남긴다
 if(!pick&&!no){const o=oldSave();if(o){pick=carry(o);why='v1'}}
 if(!main&&!no&&lsg(KEY))lss('tb_broken_'+Date.now().toString(36),lsg(KEY));   // 깨진 원본은 지우지 않고 따로 남김
 if(pick&&!pick.gid)pick.gid=newGid();return {s:pick,why}}
let noSv=0;   // 저장이 막힘: 0 괜찮음 · 1 한 번 알릴 것 · 2 알렸음(다시 되면 0)
let saveErr=0,lastT=0,stale=false;
// 다른 창(탭)이 이 창보다 앞선 기록을 써 두었으면 그 기록(아니면 null). 기록은 절대 뒤로 가지 않는다(BK 12/24)
function diskNewer(){const d=parse(lsg(KEY));return d&&d.t!==lastT&&S&&prog(d)>=prog(S)?d:null}
function goStale(){if(stale)return;stale=true;modal=null}
function save(){if(!S||S._title||stale)return;if(!guard()){goStale();return}if(lock){saveErr++;if(!noSv)noSv=1;return}if(diskNewer()){goStale();return}S.t=Date.now();S.n=(S.n||0)+1;const str=ser(S);if(lss(KEY,str)){lastT=S.t;saveErr=0;noSv=0}else{saveErr++;if(!noSv)noSv=1}}
// 다른 창에서 이어 하던 기록을 이 창으로 불러온다(제목 화면부터)
function resumeHere(){const g=guard()&&S,r=loadSave();S=r.s||g||fresh();lastT=(parse(lsg(KEY))||{}).t||0;stale=false;modal=null;DLG.length=0;cust.length=0;S._scene=S.scene;S._title=1;S._has=!!(r.s||g);S.scene='title'}
addEventListener('storage',e=>{if(!ov||!S||stale)return;if(e.key===KEY&&e.newValue){const d=parse(e.newValue);if(d&&d.t!==lastT&&prog(d)>(S._title?prog(Object.assign({},S,{scene:S._scene||S.scene})):prog(S))){if(S._title)resumeHere();else goStale()}}});
function backup(){if(S&&!stale&&!lock&&guard()){const b=parse(lsg(BAK));if(!b||prog(b)<=prog(S))lss(BAK,ser(S))}}
// 5락실 프로필로 사본 보내기(nr_bonus.tb → 'bonus-save' → 복구 코드 서버). 하루가 바뀔 때·장 마칠 때·살 때·닫을 때만(서버 부담)
function mirror(){if(!S||S._title||apart)return;if(!guard()){goStale();return}try{const b=JSON.parse(lsg('nr_bonus')||'{}')||{};const str=ser(S);if(str.length>6000)return;
 const old=b.tb;if(stale||(old&&old.s===str))return;if(old&&old.v===V&&typeof old.p==='number'&&old.p>prog(S))return;   // 프로필 사본은 절대 줄이지 않는다
 if(old&&old.v===V&&typeof old.s==='string'){const q=parse(old.s);if(q&&q.gid!==S.gid&&!keepS(JSON.stringify(old)))return}   // 다른 농장 사본을 밀어낼 때는 먼저 남긴다
 const o1=old?old.v===1?{p:old.p,t:old.t,s:old.s}:old.o:null;b.tb={v:V,p:prog(S),t:S.t||Date.now(),s:str};if(o1)b.tb.o=o1;   // 8일판 사본은 o 칸에 따로 남긴다
 lss('nr_bonus',JSON.stringify(b));dispatchEvent(new Event('bonus-save'))}catch(e){}}
const ownIt=id=>{if(S.own[id])return true;try{const it=SHOP.find(x=>x.id===id);return !!(it&&window.Bonus&&Bonus.state().own['g:teotbat:'+it.k+':'+id])}catch(e){return false}};
const inv=t=>{const a=S.inv[t]||[0,0,0,0];return a[1]+a[2]+a[3]};
function addInv(t,q){const a=S.inv[t]=S.inv[t]||[0,0,0,0];a[q]++}
function takeInv(t){const a=S.inv[t];if(!a)return 0;for(let q=3;q>=1;q--)if(a[q]>0){a[q]--;return q}return 0}
const stage=p=>{if(p.s!==2)return -1;const d=CR[p.c].d;if(p.g>=d)return 3;if(p.g<.3)return 0;return p.g<d*.5?1:2};
const mature=p=>p.s===2&&p.c!=='gamja'&&p.g>=CR[p.c].d;
// 들나물 자리: 냉이는 밭가, 달래는 물가, 봄동·쑥은 볕 드는 풀밭. 날마다 옮겨 난다(어제 그 자리엔 안 난다)
const HERBP={farmPc:[[[214,252],[206,342],[212,300],[196,272]],[[690,330],[674,318],[672,344],[688,352]],[[110,318],[176,330],[118,296],[140,300]]],
 farmPhone:[[[64,698],[190,712],[262,700],[120,716]],[[330,738],[104,722],[236,720],[176,724]],[[332,562],[318,690],[350,560],[366,684]]]};
// 들나물 그림과 누르는 자리(둘레 24, 위로 34)가 밭 칸·펌프·허수아비 자리에 걸치면 그 자리는 안 쓴다(꾹 누르면 옆 칸 채소가 뽑히던 것)
const herbClear=(M,x,y)=>{const a=[x-24,y-34,x+24,y+12],hit=r=>a[0]<r[2]&&a[2]>r[0]&&a[1]<r[3]&&a[3]>r[1];for(let q=0;q<2;q++){const b=M.beds[q];if(hit([b.x,b.y,b.x+b.cols*M.cell.w,b.y+b.n/b.cols*M.cell.h]))return false}return !Object.values(M.zone).some(hit)};
let hsK='',hsV=null;function herbSpots(){const M=FM(),k=M.name+S.day+(S.plots.length>12);if(hsK===k)return hsV;hsK=k;return hsV=(HERBP[M.name==='farmP'?'farmPhone':'farmPc']).map((a,i)=>{for(let j=0;j<a.length;j++){const q=a[(S.day+i+j)%a.length];if((free(q[0]-20,q[1]+8)||free(q[0]+20,q[1]+8))&&herbClear(M,q[0],q[1])&&!(S.day===1&&M.name!=='farmP'&&q[1]>320))return {x:q[0],y:q[1]}}/* 첫날 넓은 화면: 아래 판·도움말 띠 바로 위 자리는 안 쓴다 */return M.naengi[i]})}
const ngReady=k=>S.ng[k]<=S.day,ngCrop=k=>k===1&&S.day>=5?'dallae':k===2&&S.day>=6?(S.day<16?'bomdong':'ssuk'):'naengi',WILD=k=>ngCrop(k)!=='naengi',PV=t=>['dallae','bomdong','ssuk'].includes(t)?'naengi':t;   // 들나물 자리 셋: 첫 자리는 늘 냉이, 5일부터 달래, 6일부터 봄동, 16일부터 쑥

// ───────── 화면: 세상(지도 픽셀) 위를 카메라가 본다. 한 화면 = PC 640×360(1080p 3배·1440p 4배), 휴대폰 세로 약 390×844(3배). 창 크기가 어중간하면 검은 여백 대신 세상을 더 보여 준다
let botDum=false,botMiss=0;let ov=null,cv,cx,lo,lx,L=null,S=null,running=false,raf=0,last=0,acc=0,hits=[],texts=[],dpr=1,speed=1,shake=0,opts={};
const ptr={down:false,x:0,y:0,id:null,hold:null};
const FX=[],POP=[],DLG=[];let modal=null,mg=null,cust=[],keys={},plyr=null,botOn=false,botT=0,lastStep=0,clock=0,endC0=null,todoOpen=null;

function layout(){const w=innerWidth,h=innerHeight,phone=Math.min(w,h)<540;dpr=Math.min(3,devicePixelRatio||1);const Wd=Math.round(w*dpr),Hd=Math.round(h*dpr),FMp=Hd>Wd?MAPS.farmPhone:MAPS.farmPc,WW=FMp.W,WH=FMp.H;   // 화면이 밭 지도보다 커지지 않는 배율
 let s=phone?Math.max(1,Math.round(dpr)):Math.max(1,Math.floor(Math.min(Wd/640,Hd/360)+.45));while(Wd/s>WW||Hd/s>WH)s++;
 const c=dpr/s,min=13*c;// c = CSS 1픽셀이 화면 틀 몇 픽셀인가. 글자는 어느 기기든 13 CSS픽셀 이상
 const f=phone?{s:13*c,m:15*c,l:19*c,x:38*c}:{s:Math.max(7.2,min),m:Math.max(8.6,min*1.1),l:Math.max(11.5,min*1.4),x:Math.max(32,min*2.4)};if(ART.fonts)ART.fonts(s,c,phone,f);   // 새 화면 틀 글꼴 크기(teotbat-ui.js)
 L={s,W:Math.ceil(Wd/s),H:Math.ceil(Hd/s),Wd,Hd,offX:0,offY:0,phone,mode:Hd>Wd?'P':'L',c,f,u:phone?1.75*c:f.s/7.2,k:2,ui:(MAPS.UI||{})[phone?'phone':'pc'],dlg:null};
 cv.width=Wd;cv.height=Hd;cv.style.width=w+'px';cv.style.height=h+'px';lo.width=L.W;lo.height=L.H;lx.imageSmoothingEnabled=false;cx.imageSmoothingEnabled=false;VIEW.k=''}
const E=n=>Math.round(n*L.u);                                      // 창 크기 단위: PC 1 = 휴대폰 약 1.75(글자 크기에 맞춤)

// ── 카메라: 세상 좌표 → 화면 = 세상 - VIEW
const VIEW={x:0,y:0,fx:0,fy:0,k:''};
const mkMap=()=>L&&L.mode==='P'?MAPS.marketPhone:MAPS.marketPc,FM=()=>L&&L.mode==='P'?MAPS.farmPhone:MAPS.farmPc,mapNow=()=>S.scene==='market'||viewMk()?mkMap():FM(),MW=M=>M.W||MAPS.W*MAPS.T,MH=M=>M.H||MAPS.H*MAPS.T;
const ending=()=>S.scene==='end'&&!S.ev.endShown;
function camera(dt){const M=mapNow(),P2=L.mode==='P',F=M.focus.pc?M.focus[P2?'phone':'pc']:M.focus;let x=F.x,y=M.beds&&L.H<330?255:F.y;
 if(ending()){const h=M.spot.seat;x=h.x+(P2?40:0);y=h.y+(P2?80:-20)}
 else if(M.beds&&plyr&&S.scene!=='title'&&S.scene!=='night'){// 가운데 넓은 구역 안에서는 화면이 가만히 있고, 벗어나면 따라간다
  const dx=L.W*(P2?.2:.3),dy=L.H*(P2?.2:.18);if(plyr.x>x+dx)x=plyr.x-dx;else if(plyr.x<x-dx)x=plyr.x+dx;if(plyr.y>y+dy)y=plyr.y-dy;else if(plyr.y<y-dy)y=plyr.y+dy;
  if(RUN||DLG.length){const a=NP.filter(p=>p.call&&!p.dead).map(p=>p.path&&p.path.length?p.path[p.path.length-1].x:p.x);if(a.length)x=(plyr.x+a.reduce((u,v)=>u+v,0)/a.length)/2;y=plyr.y+L.H*(P2?.1:.12)}}
 if(!M.beds&&!P2&&(RUN||DLG.length))y+=L.H*.2;   // 대사창이 사람을 가리지 않게
 const k=M.name+L.W+(ending()?'e':'');if(VIEW.k!==k){VIEW.k=k;VIEW.fx=x;VIEW.fy=y}else{const q=Math.min(1,dt*4);VIEW.fx+=(x-VIEW.fx)*q;VIEW.fy+=(y-VIEW.fy)*q}
 VIEW.x=Math.round(Math.max(0,Math.min(MW(M)-L.W,VIEW.fx-L.W/2)));VIEW.y=Math.round(Math.max(0,Math.min(MH(M)-L.H,VIEW.fy-L.H/2)))}

// ── 글자: 픽셀 화면 위에 실제 해상도로 쓴다(한글이 깨지지 않게). x·y 는 화면 좌표
const FONT=ART.FONT||'Jua, "Noto Sans KR", sans-serif';
function tx(str,x,y,size,col,al,o){texts.push({str:String(str),x,y,size:size||L.f.m,col:col||P.ink,al:al||'left',o:o||{}})}
function tw(str,size){cx.font=((size||L.f.m)*L.s)+'px '+FONT;return cx.measureText(str).width/L.s}
function wrap(str,size,maxW){const out=[];for(const para of String(str).split('\n')){let line='';for(const ch of para){const t=line+ch;if(tw(t,size)>maxW&&line){let k=line.lastIndexOf(' ');if(k>0&&line.length-k<8){out.push(line.slice(0,k));line=line.slice(k+1)+ch}else{out.push(line);line=ch}}else line=t}out.push(line)}return out}
const LH=size=>size*1.32;                                          // 줄 간격
function flushText(){const s=L.s;cx.textBaseline='top';for(const t of texts){if(ART.drawText){ART.drawText(cx,t,s,FONT);continue}cx.font=(t.size*s)+'px '+FONT;cx.textAlign=t.al;const X=t.x*s,Y=t.y*s;cx.globalAlpha=t.o.a==null?1:t.o.a;
  if(t.o.ol){cx.lineJoin='round';cx.lineWidth=Math.max(2,t.size*s*(t.o.olw||.2));cx.strokeStyle=t.o.ol;cx.strokeText(t.str,X,Y)}cx.fillStyle=t.col;cx.fillText(t.str,X,Y)}cx.globalAlpha=1;texts=[]}

// ── 판·단추
function occlude(x,y,w,h){if(texts.length)texts=texts.filter(t=>{const cy=t.y+t.size/2,hw=t.w??(t.w=tw(t.str,t.size)),a=t.al==='center'?t.x-hw/2:t.al==='right'?t.x-hw:t.x;return !(a<x+w&&a+hw>x&&cy>=y&&cy<=y+h)})}
let uiA=0;const area=(w,h)=>{uiA+=w*h};                            // 화면에 얹힌 UI 넓이 재기(시험용)
function panel(x,y,w,h,st){x|=0;y|=0;w|=0;h|=0;occlude(x,y,w,h);area(w,h);ART.panel(lx,x,y,w,h,st||'paper')}
function btn(x,y,w,h,label,fn,o){o=o||{};x|=0;y|=0;w|=0;h|=0;const hot=ptr.down&&!o.off&&ptr.x>=x&&ptr.x<x+w&&ptr.y>=y&&ptr.y<y+h,d=hot?1:0,sz=o.size||L.f.m;panel(x,y+d,w,h,o.off?'dim':o.st||'green');
 if(o.icon&&ART.cornerIcon&&o.corner){ART.cornerIcon(lx,o.icon,x+(w-17)/2,y+(h-18)/2+d,o.off2)}else if(o.icon){const [iw,ih]=ART.iconSize(o.icon,L.k);ART.icon(lx,o.icon,x+(w-iw)/2,y+(h-ih)/2+d,L.k)}
 if(label)tx(label,x+w/2,y+(h-sz)/2+d+sz*.04,sz,o.off?P.snowS:o.col||P.white,'center',{ol:o.off||o.col===P.ink?null:P.ink,b:1});
 const py=L.phone?Math.max(0,Math.ceil((44*L.c-h)/2)):0,px=L.phone?(o.px??3):0;if(!o.off)hits.push({x:x-px,y:y-py,w:w+px*2,h:h+py*2,fn,id:o.id||label})}   // 휴대폰 누르는 곳은 44 CSS픽셀 이상

// ───────── 세상 그리기: 바닥(지도마다 한 장) → 두둑 → 서 있는 것들(발 높이 차례로)
// 땅의 계절(0 늦눈 → 1 봄꽃): 눈 1~8일, 젖은 땅 9~14, 새싹 15~22, 꽃 23~
function sp(d){d=d||S.day;if(LAST()===8)return Math.min(1,Math.max(0,(d-1)/7));const a=[[1,0],[8,.36],[14,.6],[22,.86],[23,1],[24,1]];for(let i=1;i<a.length;i++)if(d<=a[i][0]){const [x,y]=a[i-1],[u,v]=a[i];return y+(v-y)*(d-x)/(u-x)}return 1}
const GND={};
function ground(){const M=mapNow(),k=S.day,c=GND[M.name];if(c&&c.k===k)return c.c;const n=ART.ground(M,{sp:sp()});GND[M.name]={k,c:n};return n}
const ENT=[],ent=(y,draw)=>ENT.push({y,draw});
const seen=(x,y,mx,mt)=>x>VIEW.x-mx&&x<VIEW.x+L.W+mx&&y>VIEW.y-20&&y<VIEW.y+L.H+(mt||180);
const CARRY={mikyung:'carry_rglove',junho:'carry_tag',jiyoung:'carry_tub',mom:'carry_tub'};
function person(k,x,y,dir,fr,pose,flip){if(S&&S.day===18&&S.scene==='market'&&CARRY[k]&&ST()&&(ST().OPT||{}).lost)ent(y+.2,()=>ART.fit(lx,CARRY[k],x+(k==='junho'?2:11),y-(k==='junho'?20:16),k==='junho'?12:20,k==='junho'?12:20));ent(y,()=>ART.who(lx,k,x,y,dir,fr,pose,{flip}))}
// 파 옆자리(10일부터): 쪽파와 바로 옆(같은 줄 왼쪽·오른쪽) 열무·상추가 짝. 자람·값은 그대로, 잎이 서로 기울고 다 컸으면 함께 뽑힌다. 저장하는 것 없이 밭에서 바로 읽는다
const PAIRW={yeolmu:1,sangchu:1},colsAt=i=>FM().beds[i<12?0:1].cols;
function pairs(P,day,cols){const m={};if(day<10)return m;const ok=j=>P[j]&&P[j].s===2&&m[j]==null,row=j=>(j<12?0:100)+Math.floor((j<12?j:j-12)/cols(j));
 for(let i=0;i<P.length;i++)if(P[i].s===2&&P[i].c==='jjokpa')for(const j of [i-1,i+1])if(j>=0&&ok(j)&&m[i]==null&&PAIRW[P[j].c]&&(i<12)===(j<12)&&row(i)===row(j)){m[i]=j;m[j]=i}
 return m}
const mateOf=i=>pairs(S.plots,S.day,colsAt)[i];
// 밭: 칸 상태를 그림 모듈이 받는 모양으로(st 자람 0~3, mode 1 목마름 2 서리, dx·lift 꾹 누를 때 흔들림)
function plotView(p,i){if(p.pop>0)p.pop-=STEP;if(p.s!==2)return {s:p.s,h:p.h};const mt=mateOf(i),hi=ptr.hold&&ptr.hold.k==='plot'?ptr.hold.i:-1,h=hi===i||hi>=0&&hi===mt&&mature(p)?ptr.hold:null;let ox=0,sq=0;
 if(h&&h.t>0){const a=Math.min(1,h.t/HOLD);ox=Math.sin(clock*40)*a*2.5;sq=a}
 if(p.wig>0){ox+=Math.sin(p.wig*30)*2.2;p.wig-=STEP}
 else if(!h&&mature(p)&&p.c!=='gamja'){const ph=(clock*.45+i*.37)%1;if(ph<.16)ox+=Math.round(Math.sin(ph/.16*Math.PI*3)*2)}// 다 큰 작물은 가끔 살랑: 눌러 보고 싶게
 return {s:2,c:p.c,st:stage(p),wet:p.w,mode:p.fr?2:p.th&&!p.w?1:0,cover:p.cv,sparkle:mature(p),lean:mt==null?0:mt>i?1:-1,dx:Math.round(ox),lift:Math.round(sq*4)}}
function ngView(){return [0,1,2].map(k=>{const h=ptr.hold&&ptr.hold.k==='ng'&&ptr.hold.i===k?ptr.hold:null,a=h?Math.min(1,h.t/HOLD):0;return a?[Math.round(Math.sin(clock*40)*a*2.5),Math.round(a*4)]:[0,0]})}
function drawScene(){ENT.length=0;const M=mapNow(),v=sp(),dusk=ending();return drawFarm(M,v,dusk)}
// 짝 심은 두 칸 사이를 도는 작은 나비 하나(낮에만). 잎이 서로 기운 것과 함께, 짝이 된 것을 밭에서 알아본다
const FLYC=[['#ffffff','#f7d774'],['#ffe08a','#f2a643'],['#d9ecff','#7fb0ea']],FLYP=[['.kkk.....kkk.','kaaakk.kkaaak','kaaaaakaaaaak','kaabbakabbaak','.kabbakabbak.','..kkkbkbkkk..','.kabbbkbbbak.','.kaabkkkbaak.','..kkk.k.kkk..'],['...kk...kk...','..kaak.kaak..','..kaaakaaak..','..kabakabak..','..kabakabak..','...kkbkbkk...','..kabbkbbak..','..kabkkkbak..','...kk.k.kk...'],['.....k.k.....','....kakak....','....kakak....','....kakak....','....kbkbk....','.....kkk.....','....kbkbk....','....kbkbk....','.....kkk.....']],FLYS={};
function flyPic(n,f){const k=n*3+f;if(FLYS[k])return FLYS[k];const c=document.createElement('canvas');c.width=13;c.height=9;const g=c.getContext('2d'),C={k:'#2b1b2c',a:FLYC[n][0],b:FLYC[n][1]};FLYP[f].forEach((r,y)=>[...r].forEach((q,x)=>{if(C[q]){g.fillStyle=C[q];g.fillRect(x,y,1,1)}}));return FLYS[k]=c}
function pairFly(){if(S.scene!=='field')return;const m=pairs(S.plots,S.day,colsAt);for(const k in m){const i=+k,j=m[k];if(j<i)continue;const a=PLOT(i),b=PLOT(j),u=clock*.9+i*1.7,x=Math.round((a.cx+b.cx)/2+Math.sin(u)*15),y=Math.round((a.cy+b.cy)/2-14+Math.sin(u*2.3)*6),f=[0,1,2,1][Math.floor(clock*8+i)%4];
  ent(Math.max(a.cy,b.cy)+40,()=>{lx.globalAlpha=.25;lx.fillStyle='#2b1b2c';lx.fillRect(x-4,Math.round((a.cy+b.cy)/2)+12,8,2);lx.globalAlpha=1;lx.drawImage(flyPic(i%3,f),0,0,13,9,x-13,y-9,26,18)})}}
function drawMag(){ent(mg.y+50,()=>{const fl=mg.st==='fly'||mg.st==='out'||mg.st==='in';ART.magpie(lx,mg.x,mg.y,fl?(Math.floor(clock*12)%2?'fly0':'fly1'):(mg.st==='peck'&&Math.floor(clock*6)%2?'sit1':'sit0'),mg.vx<0);if(mg.hat)ART.hat(lx,mg.x+(mg.vx<0?-8:8),mg.y-6,S.eq.hat,false)})}
// ───────── 어제의 흔적: 고른 것과 받은 것이 다음 날부터 집과 밭에 남는다(그림만, 누르면 이름)
const KEEP=['button','glove','photo','slips','dish','bojagi','pencil','invite','strawberry'];
function traces(M){const d=S.day,p=S.pick||{},it=S.it||{},ph=M.name==='farmP',O=[],add=(id,x,y,k,o)=>O.push(Object.assign({id,x,y,k},o)),Z=M.zone.maru,ly=ph?270:160;
 const has={dish:d>=9,bojagi:d>=9&&d<24,photo:d>=14,pencil:p[19]===2&&d>=20,invite:d===21||d===22,slips:it.slips&&d>=17};let n=0;const pr=PR();if(pr.twig&&pr.twig.at==='cup'){add('twig_cup',Z[0]+(ph?20:24),ly+2,.55,{h:1,pp:pr.twig.stage});n=1+(ph?0:.2)}if(pr.magpie){const f=M.fence[0];add('magpie_fence',f[0]+30,f[1],.45,{pp:0,mg:1})}const lo=lostNow();if(lo)for(const id of lo.left)add(id,Z[0]+(ph?14:12)+n++*27,ly,.5,{h:1,lo:1});for(const id of KEEP)if((has[id]!==undefined?has[id]:it[id])&&n<7)add(id,Z[0]+(ph?14:12)+n++*(ph?27:27),ly,.5,{h:1});
 if(p[2]&&d>=3)add('hoe',p[2]===1?M.beds[0].x-14:Z[2]-6,p[2]===1?M.beds[0].y+30:ly-18,.62,{h:p[2]===2});
 if(p[5]&&d>=6&&d<24)add('ball',p[5]===1?(ph?110:300):(ph?330:470),p[5]===1?(ph?330:212):(ph?336:216),.5);
 if(p[7]===2&&d>=8&&d<16)add('sheet',M.fence[0][0]+M.fence[0][2]-18,M.fence[0][1]-8,.6);
 const st=ST();if(st&&st._.HOOK){const g=[];for(const w in st._.HOOK.homes)for(const x of st._.HOOK.homes[w])if(it[x])g.push(x);for(const a of ['candy','pop','marble','mint'])if(it[a])g.push(a);const F0=M.fence[0];g.slice(0,10).forEach((x,i)=>add(x,F0[0]+10+i*(F0[2]-20)/9,F0[1]-15,.42))}
 if(p[12]&&d>=13&&S.plots.length>12)add('row',M.beds[1].x-9,M.beds[1].y+16,1,{f:['me','doyun','junho'][p[12]-1]});
 return O}
// 밭의 작은 발견(10~22일): 두둑 아래 빈 땅에 날마다 하나. 들나물 자리와 떨어뜨려 놓는다
function findAt(M){if(!BY()||!BY().find(S.day)||!['field','dawn'].includes(S.scene))return null;const ph=M.name==='farmP',b=M.beds[0],y=b.y-4,C=ph?[b.x+86,b.x+150,b.x+250]:[b.x+96,b.x+140,b.x+196],T=tracesNow(),bn=ownB('bench')&&!MARKET(S.day)&&BY().spot(ph?'phone':'pc','bench');for(let k=0;k<3;k++){const x=C[(S.day+k)%3];if(bn&&Math.abs(bn[0]-x)<52)continue;if(!T.some(o=>Math.abs(o.x-x)<30&&Math.abs(o.y-y)<26)&&!NGS().some(n=>Math.abs(n.x-x)<44&&Math.abs(n.y-y)<44))return {x,y}}return null}
function drawFind(M){ent(1e5,wowDraw);const a=findAt(M);if(a)ent(a.y,()=>BY().findDraw(lx,S.day,a.x,a.y,clock,findSeen===S.day))}
let findSeen=0;function tapFind(wx,wy){const a=findAt(FM());if(!a)return false;const f=BY().find(S.day);if(Math.abs(wx-a.x)>f.w/2+8||wy<a.y-f.h-12||wy>a.y+3)return false;if(findD!==S.day){findD=S.day;findN=0}const more=FIND2[S.day]||[],ls=[f.t,...more],t=ls[Math.min(findN,ls.length-1)];if(clock-findT<.7)return true;findT=clock;for(const p of POP)if(ls.includes(p.str))p.life=Math.min(p.life,.3);findN++;if(findN>=ls.length)findSeen=S.day;SND.sfx(findN>1?'catch':'ui');if(findN>1)SND.sfx('note',2+findN);puff(a.x,a.y-8,findN>1?14:8,[P.white,P.leafL,P.coin],findN>1?24:16,findN>1?16:10);pop(a.x,a.y-f.h-20,t,P.white,6);const p=POP[POP.length-1];if(p&&p.str===t)p.life=2.8;return true}
// 할 일이 적은 날의 작은 발견은 한 번 더, 또 한 번 더 눌러 볼 수 있다(저장하지 않는다)
const FIND2={16:['후 불었더니 한 뼘 날아가 다시 내려앉는다.','볕에 비추니 파란 데가 반짝인다.'],17:['손끝으로 톡 건드리니 꽃이 까딱한다.','가만히 보니 벌 한 마리가 먼저 와 있다.']};let findD=0,findN=0,findT=-9;
// 산 것이 마당에 처음 놓인 아침(산 다음 날): 반짝임과 한 줄. 저장된 산 날에서 셈한다
let firstK='',firstT=0;function firstBuy(M){if(!BY()||S.scene!=='field'||DLG.length||RUN||modal)return;const k=farmK(M),id=['seat','bench'].find(id=>BY().of(S)[id]===S.day-1&&(id!=='bench'||!MARKET(S.day)));if(!id)return;const a=BY().spot(k,id==='seat'?'seat':'bench')||(id==='seat'?[M.spot.seat.x,M.spot.seat.y]:null);if(!a)return;const key=id+S.day;if(firstK!==key){firstK=key;firstT=clock+1;setTimeout(()=>{if(S&&firstK===key&&S.scene==='field'){SND.sfx('happy');pop(a[0],a[1]-46,BY().FIRST[id],P.coin,6);const p=POP[POP.length-1];if(p)p.life=3}},1000)}const u=(clock-firstT)/2.6;if(u>0&&u<1)ent(9998,()=>BY().twinkle(lx,a[0],a[1]-12,34,u,clock))}
let trK='',trV=[];const tracesNow=()=>{const k=FM().name+S.day+'|'+Object.keys(S.it||{}).join()+'|'+JSON.stringify(S.pick)+JSON.stringify(S.ex||0)+S.ev.sc.length+ART.ready3();if(k!==trK){trK=k;trV=traces(FM())}return trV};
function drawTraces(M){for(const o of tracesNow())ent(o.h?M.house.y+3:o.y+2,()=>{if(o.f){lx.fillStyle=P.ink;lx.fillRect(o.x-2,o.y-14,4,18);lx.fillStyle=P.soilL;lx.fillRect(o.x-1,o.y-13,2,16);ART.panel(lx,o.x-13,o.y-36,26,25,'paper');const c=window.Portraits&&window.Portraits.tile(o.f,'smile',0);if(c){lx.save();lx.imageSmoothingEnabled=true;lx.drawImage(c,14,6,76,76,o.x-10,o.y-34,20,20);lx.restore()}return}if(o.pp!==undefined){ART.prop(lx,o.id,o.mg?(Math.floor(clock*1.5)%5===0?1:Math.floor(clock*3)%7===0?2:0):o.pp,o.x,o.y,o.k);return}if(o.id==='hoe'&&PR().hoe){const nl=S.pick[2]===2;ART.prop(lx,'hoe_shine',{p:nl?'nail':'hand',f:[0,1,2,3][Math.floor(clock*7)%28]||0},o.x,o.y+(nl?6:2),nl?.5:.42);return}if(o.lo){ART.fit(lx,o.id+'_f',o.x,o.y-8,24,24);return}ART.item(lx,o.id,o.x,o.y-6,o.k)})}
function tapTrace(wx,wy){const o=tracesNow().find(o=>!o.f&&o.pp===undefined&&Math.abs(wx-o.x)<13&&Math.abs(wy-o.y+6)<13);if(!o)return false;if(o.lo)return lostOpen(o.id);if(!(ST().ITEM||{})[o.id])return false;const h=ST()._.HOOK.homes,w=Object.keys(h).find(w=>h[w].includes(o.id));giftCard(o.id,w||'',null);return true}
// ───────── 한산한 날의 작은 답: 고른 것·준 것이 찾아온다. 글도 숫자도 없고, 안 눌러도 그만이다(그날 저녁이면 그냥 간다)
// 6일 심은 말(4일)을 들은 사람들이 담 너머로 시금치를 들여다본다 · 12일 도윤이한테 준 상추 모종(6일)이 화분째 물 마시러 온다 · 17일 쑥 자리(16일)를 안 아이들이 쑥을 나눠 주러 온다
let rt={d:0};
function retNow(){const d=S&&S.day,p=S&&S.pick||{};if(!S||S.scene!=='field'||S.f<.2||S.f>=1||!(d===6&&p[4]||d===12&&p[6]||d===17&&p[16])||d===17&&S.due.some(x=>x[1]<1700))return null;if(rt.d!==d)rt={d,n:0,t:clock,hit:-9,done:S.ev.rt===d?clock-99:0,q:[-9,-9,-9]};if((RUN||modal||DLG.length)&&!rt.n&&!rt.done)rt.t=clock;return rt}
const PEEK={1:['h1','g1','h2'],2:['v3','uncle','v6']};let pkC=null;
function peekAt(M,i){const f=M.fence[0];return [f[0]+f[2]*(.2+i*.3),f[1]-(M.name==='farmP'?16:18)]}
const potAt=M=>[M.spot.pump.x+(M.name==='farmP'?46:44),M.spot.pump.y+16];
function kidsAt(M,q){const all=S.pick[16]===1,n=all?4:1,u=q.done?q.at+(clock-q.done)*.16:Math.min(.5,(clock-q.t)*(all?.09:.05)),ph=M.name==='farmP',x0=ph?60:210,w=ph?300:420,y=M.spot.home.y+(ph?30:26);return [...Array(n)].map((_,i)=>{const g=u-i*.09;return {k:['kid','b1','b2','s2'][i],x:x0+w*(q.done?g:Math.max(-.1,g)),y:y+(i%2)*4,go:q.done||u<.5,on:g>-.05&&g<1.05}})}
function drawRet(M){const q=retNow();if(!q)return;const T=clock-q.t,gone=q.done?clock-q.done:0;
 if(q.d===6){if(gone>3)return;(PEEK[S.pick[4]]||PEEK[1]).forEach((w,i)=>{const [x,y]=peekAt(M,i),dk=clock-q.q[i],up=q.done?(gone<2.2?1:Math.max(0,1-(gone-2.2)*2)):dk<1.3?(dk<.1?1-dk*10:0):Math.min(1,(dk-1.3)*5)*Math.min(1,Math.max(0,T-i*.7)*3),bob=q.done&&gone<2.2?Math.abs(Math.sin(gone*8+i))*8:Math.sin(clock*1.6+i*2)>.4?3:0,h=Math.round(30*up+bob);if(h<2)return;ent(M.fence[0][1]-1,()=>{if(!pkC){pkC=document.createElement('canvas');pkC.width=48;pkC.height=64}const g=pkC.getContext('2d');g.clearRect(0,0,48,64);ART.who(g,w,24,58,0,0,null,{noShadow:1});lx.drawImage(pkC,0,4,48,h,Math.round(x-24),Math.round(y-h),48,h)})});return}
 if(q.d===12){const c=ART.pot&&ART.pot(Math.min(3,q.n)),[x,y]=potAt(M);if(!c)return;ent(y,()=>{const a=clock-q.hit,sq=a<.3?Math.round(Math.sin(a/.3*Math.PI)*4):0;lx.fillStyle=P.ink;lx.fillRect(x+15,y-20,3,20);ART.panel(lx,x+6,y-40,22,22,'paper');const f=window.Portraits&&window.Portraits.tile('doyun',q.n>2?'glad':'normal',0);if(f)lx.drawImage(f,14,6,76,76,x+8,y-38,18,18);lx.drawImage(c,Math.round(x-26),Math.round(y-46+sq),44,46-sq);if(q.n>2){const b=clock*1.3,X=Math.round(x-4+Math.cos(b)*16),Y=Math.round(y-48+Math.sin(b*2)*5),o=Math.floor(clock*8)%2;lx.fillStyle=P.white;lx.fillRect(X-(o?3:2),Y-2,o?3:2,4);lx.fillRect(X+1,Y-2,o?3:2,4);lx.fillStyle=P.ink;lx.fillRect(X,Y-2,1,4)}});return}
 for(const p of kidsAt(M,q))if(p.on)ent(p.y,()=>{const hop=q.done&&gone<.9?Math.abs(Math.sin(gone*10))*6:0,c=ART.herb('ssuk');ART.who(lx,p.k,p.x,p.y-hop,p.go?2:0,p.go?Math.floor(clock*6)%2:0,null,{});if(c&&(!q.done||S.pick[16]===1&&p.k!=='kid'))lx.drawImage(c,Math.round(p.x-c.width/2),Math.round(p.y-52-c.height/2-hop))})}
function retHint(M){const q=retNow();if(!q||q.done||RUN||modal||clock-q.t<1.5)return;let a=null;if(q.d===6)a=clock-q.q[1]>2?peekAt(M,1).map((v,i)=>i?v-30:v):null;else if(q.d===12){a=potAt(M);a=[a[0]-4,a[1]-52]}else{const p=kidsAt(M,q)[0];if(!p.go)a=[p.x+16,p.y-58]}if(a)ART.icon(lx,'hand',Math.round(a[0]),Math.round(a[1])-Math.round(Math.abs(Math.sin(clock*3))*4),1)}
function retEnd(q){q.done=clock;S.ev.rt=S.day;save()}
function tapRet(wx,wy){const q=retNow(),M=FM(),R=L.phone?26:20;if(!q||q.done)return false;
 if(q.d===6){const i=[0,1,2].find(i=>{const [x,y]=peekAt(M,i);return clock-q.q[i]>1.3&&Math.abs(wx-x)<R&&Math.abs(wy-y+12)<R});if(i==null)return false;q.q[i]=clock;q.n++;const [x,y]=peekAt(M,i);puff(x,y-6,6,[P.leaf,P.lime],14,10);SND.sfx('plant');if(q.n>2){retEnd(q);SND.sfx('happy')}return true}
 if(q.d===12){const [x,y]=potAt(M);if(Math.abs(wx-x)>R+4||Math.abs(wy-y+22)>R+8)return false;q.n++;q.hit=clock;puff(x-4,y-30,10,[P.sky||'#8fd0f0',P.white],16,14);SND.sfx('water');if(q.n>2){retEnd(q);SND.sfx('happy')}return true}
 const k=kidsAt(M,q),p=k.find(p=>Math.abs(wx-p.x)<R&&wy>p.y-70&&wy<p.y+12);if(!p||clock-q.t<1)return false;q.at=Math.min(.5,(clock-q.t)*(S.pick[16]===1?.09:.05));addInv('ssuk',3);puff(p.x,p.y-44,10,[P.leaf,P.lime,P.white],20,16);retEnd(q);SND.sfx('happy');return true}
// 장날 새벽: 캄캄한 마당에 손전등 빛 동그라미(나, 마중 온 사람). 빛은 바라보는 쪽 발 앞에 떨어진다
function torches(){const o=[],put=(x,y,d,q)=>{const w=Math.sin(clock*2.3+q)*4,X=x+(d===3?-22:d===2?22:w*2),Y=y+(d===1?-26:d===0?14:2)+w;o.push([x,y-22,40,4],[X,Y,64,6.4])};if(plyr)put(plyr.x,plyr.y,plyr.dir,0);for(const p of NP)put(p.x,p.y,p.dir,p.x);return o}
function drawFarm(M,v,dusk){const sp2=M.spot;if(S.scene!=='title'){drawTraces(M);drawRet(M);drawBuys(M);drawFind(M);firstBuy(M)}if(useP&&clock-useP.t<2&&clock>=useP.t)ent(9999,useBubble);
 for(const [x,y,n] of M.fence)ent(y,()=>ART.fence(lx,x,y,n,S.eq.fence||''));
 ent(sp2.scare.y,()=>ART.scare(lx,sp2.scare.x,sp2.scare.y,{t:clock,wob:S.ev.scw>0,hat:(mg&&mg.hat)||S.ev.d5hat==='lost'?'none':S.eq.hat||''}));
 if(S.scene!=='title'&&S.scene!=='end')drawNP();
 if(RUN&&RUN.sc&&/_ball$/.test(RUN.sc.id))ent(sp2.ball.y+4,()=>ART.ball(lx,sp2.ball.x,sp2.ball.y,0));
 if(dusk&&S.scene==='end')duskGuests();
 for(const w of WALK){const h=w.hold>0,a=h?(w.pal?w.pal.act:w.act):'';person(w.who,w.x,w.y,h&&a!=='eat'?1:w.vx<0?3:2,h?0:1,h&&a==='deal'&&Math.sin(w.t*5)>0?'up':null);if(h&&a==='eat'&&!w.pal){const X=Math.round(w.x+(w.vx<0?-7:5)),Y=Math.round(w.y-17-Math.max(0,Math.sin(w.t*6))*3);ent(w.y+.1,()=>{lx.fillStyle='#7a5230';lx.fillRect(X+1,Y+4,1,5);lx.fillStyle='#fff6e4';lx.fillRect(X,Y,3,3);lx.fillStyle='#f2a7b8';lx.fillRect(X,Y+3,3,2)})}}
 if(plyr||S.scene==='title')drawPlayer(M);
 pairFly();if(mg)drawMag();
 const g3=NGS();for(let k=0;k<3;k++)if(WILD(k)&&ngReady(k)){const n=g3[k],v2=ngView()[k];ent(n.y+6,()=>{ART.wild(lx,ngCrop(k),n.x-9,n.y+4,v2[0],v2[1]);ART.wild(lx,ngCrop(k),n.x+9,n.y+7,v2[0],v2[1])})}
 return ART.farm.draw(lx,M,{t:clock,w:L.W,h:L.H,sp:v,plots:S.plots.map(plotView),ng:[0,1,2].map(k=>ngReady(k)&&!WILD(k)),ngp:g3.map(n=>[n.x,n.y+6]),ngm:ngView(),ents:ENT.slice(),day:S.day,f:sunV,scene:dusk?'end':S.scene,lamp:S.scene==='dawn'?null:sp2.seat&&[sp2.seat.x,sp2.seat.y],glow:S.scene==='dawn'?torches():null,swap:g=>{const o=lx;lx=g;return o}})}
const ACT={hoe:['hoe',.36],water:['water',.6],plant:['sow',.3],pull:['pull',.42],dig:['pull',.42]};
function drawPlayer(M){if(S.scene==='night'||S.scene==='title'||ending()){const h=M.spot&&M.spot.seat;if(h)ent(M.house.y+2,()=>ART.sitMe(lx,h.x,h.y));return}
 const p=plyr,q=p.sl?Math.min(1,p.sl.t):1,x=p.sl?p.sl.x+(p.x-p.sl.x)*q:p.x,y=p.sl?p.sl.y+(p.y-p.sl.y)*q:p.y,h=ptr.hold&&ptr.hold.arr?ptr.hold:null,a=p.act>0?ACT[p.actK]:null;
 ent(y+.5,()=>{if(h&&ART.meAct){ART.meAct(lx,x,y,'pull',.05+(Math.floor(clock*9)%2)*.17,p.dir===3,h.k==='ng'?PV(ngCrop(h.i)):(S.plots[h.i]||{}).c);return}   // 꾹: 잡고 버티기
  if(a&&ART.meAct){const e=1-p.act/a[1];ART.meAct(lx,x,y,a[0],a[0]==='pull'?.5+e*.5:e,p.dir===3,p.veg);return}
  ART.who(lx,'me',x,y,p.dir,p.moving||q<1?1:0,null,{sq:p.sq})})}

// ───────── 장터 물체
const MK={get front(){return mkMap().front},get back(){return mkMap().back},get coin(){return mkMap().coin},get counter(){return mkMap().counter}};
const MX=v=>{const m=mkMap();return m.counter.x+(v-68)*m.k};       // 옛 한 화면 장터의 가로 자리 v(0~128) → 지금 세상 좌표. 거리·빠르기를 모두 k배 하므로 걷는 시간은 그대로다
const HEAD=(o,n)=>o.y-ART.PH-(n||4);                               // 머리 위(말풍선 꼬리)

// ───────── 효과(세상 좌표). 글자는 POP, 나머지는 FX
function puff(x,y,n,cols,sp2,up){[x,y]=NK.pt(x,y);for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(sp2||20)*2*(.4+Math.random());FX.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.6-(up||12)*2,life:.5+Math.random()*.3,max:.8,c:cols[i%cols.length],s:Math.random()<.4?4:2,g:120})}}
function pop(x,y,str,col,size){[x,y]=NK.pt(x,y);const g=L.f.m*1.3;if(POP.some(p=>p.str===str&&p.life>.5&&Math.abs(p.x-x)<44))return;for(let k=0;k<4&&POP.some(p=>p.life>.45&&Math.abs(p.x-x)<44&&Math.abs((p.y-(1-p.life/1.1)*22)-y)<g);k++){y-=12;y-=Math.max(0,g-12)}/* 같은 자리 글자는 겹치지 않게 차례로 위로 */POP.push({x,y,str,col:col||P.white,life:1.1,size:(size||6)/6*L.f.m})}
function fly(it,x,y,tx2,ty2,done,big){[x,y]=NK.pt(x,y);[tx2,ty2]=NK.pt(tx2,ty2);FX.push({k:'fly',it,x,y,sx:x,sy:y,tx:tx2,ty:ty2,t:0,life:big?1.1:.6,max:big?1.1:.6,big,done})}// it = 채소 이름 또는 'coin'
function drawFX(dt){for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.life-=dt;if(f.life<=0){FX.splice(i,1);if(f.done)f.done();continue}
 if(f.k==='press'||f.k==='flash'||f.k==='dark'){ART.press(lx,f.x,f.y,f.w||48,f.h||f.w||48,f.k,(f.a||(f.k==='dark'?.35:1))*f.life/f.max);continue}
 if(f.k==='fly'){f.t+=dt/f.max;const t=Math.min(1,f.t),e=t*t*(3-2*t),x=f.sx+(f.tx-f.sx)*e,y=f.sy+(f.ty-f.sy)*e-Math.sin(t*Math.PI)*40;if(Math.random()<.7)FX.push({x:x+(Math.random()-.5)*8,y:y+(Math.random()-.5)*8,vx:0,vy:8,life:.3,max:.3,c:f.it==='coin'?P.coin:P.leafL,s:2,g:0});if(f.it==='coin')ART.icon(lx,'coin',x-9,y-9,2);else if(f.big){lx.save();lx.translate(Math.round(x)-28,Math.round(y)-34);lx.scale(2,2);ART.bundle(lx,f.it,0,0,2);lx.restore()}else ART.bundle(lx,f.it,x-14,y-14,2);continue}
 f.vy+=(f.g||0)*dt;f.x+=f.vx*dt+(f.k==='petal'?Math.sin(clock*3+f.y*.08)*26*dt:0);f.y+=f.vy*dt;lx.globalAlpha=f.k==='steam'?Math.min(.55,f.life/f.max):Math.min(1,f.life*3);if(f.ic)ART.icon(lx,f.ic,f.x,f.y,2);else ART.dot(lx,f.x,f.y,f.s,f.c);lx.globalAlpha=1}
 for(let i=POP.length-1;i>=0;i--){const p=POP[i];p.life-=dt;if(p.life<=0){POP.splice(i,1);continue}const k=Math.max(0,1-p.life/1.1),sc=k<.12?.6+k*3.5:1,hw=tw(p.str,p.size)/2+4,px=Math.max(hw,Math.min(L.W-hw,p.x-VIEW.x));tx(p.str,px,Math.max(4,p.y-VIEW.y-k*22),p.size*sc,p.col,'center',{ol:P.ink,a:Math.min(1,p.life*2.5)})}}// 글자가 화면 밖으로 안 나가게
function ambient(dt){if(S.scene==='field'&&S.day>=19&&!placeNow()){/* 봄이 다 온 밭: 나비 */const n=S.day>=23?4:2,C=['#fff6c8','#ffffff','#ffc3cf','#f2c14e'];for(let i=0;i<n;i++){const x=Math.round(VIEW.x+L.W*(.12+hash(i,4,S.day)*.76)+Math.sin(clock*.45+i*2.1)*70+Math.sin(clock*1.7+i)*9),y=Math.round(VIEW.y+L.H*(.34+hash(i,6,S.day)*.42)+Math.sin(clock*.8+i*1.3)*26),w=OPT.calm?2:Math.sin(clock*15+i*2)>0?3:1;lx.fillStyle=C[i%4];lx.fillRect(x-w,y-(w>1?2:1),w,3);lx.fillRect(x+1,y-(w>1?2:1),w,3);lx.fillStyle='#4c3040';lx.fillRect(x,y-1,1,3)}}if(!ART.mkWeather&&ST()&&(S.scene==='market'||S.scene==='dawn'||viewMk())&&ST().day(S).sky==='rain'){tint2('#34467f',.16);lx.fillStyle='rgba(219,232,244,.6)';for(let i=0;i<70;i++){const h=hash(i,3,7),q=(clock*(1.5+h*.5)+hash(i,5,2))%1;lx.fillRect(Math.round(VIEW.x+((hash(i,1,9)*1.2-.1)*L.W-q*26)),Math.round(VIEW.y+q*(L.H+30)-20),1,7+Math.round(h*5))}}
// 햇살 먼지·눈송이·꽃잎(뒤쪽 날) + 굴뚝 연기
 const vx0=VIEW.x,vy0=VIEW.y;
 if(S.scene!=='market')return;/* 밭의 연기·눈송이·꽃잎은 그림 모듈이 그린다 */
 if(S.scene!=='night'&&sp()>.6&&Math.random()<dt*4)FX.push({x:vx0+Math.random()*L.W,y:vy0-4,vx:12+Math.random()*8,vy:20+Math.random()*10,life:14,max:14,c:Math.random()<.7?P.wall:P.white,s:2+Math.floor(Math.random()*2),g:0,k:'petal'});
 const n=S.scene==='night'?0:sp()<.4?1:.4;if(Math.random()<dt*14*n){const sn=sp()<.45;FX.push({x:vx0+Math.random()*(L.W+60),y:sn?vy0-4:vy0+Math.random()*L.H,vx:sn?-8+Math.random()*5:4+Math.random()*6,vy:sn?22+Math.random()*16:-2-Math.random()*4,life:sn?16:3,max:sn?16:3,c:sn?P.snow:P.straw,s:sn&&Math.random()<.5?2:1,g:0,k:'amb'})}}

// ───────── 지나가는 동네 사람(누르지 않음): 밭 앞 길, 장날엔 장터 길. 볼일 마친 손님도 여기로 넘어와 화면 밖까지 걸어간다
const WALK=[];let walkT=2;
function lanes(){const M=mapNow();return M.back_lanes?M.lanes.concat(M.back_lanes):M.lanes}
function updWalkers(dt){const mk=S.scene==='market',on=mk,busy=mk&&S.mk&&S.mk.kind==='order'&&S.mk.ph==='sell',max=(L.mode==='P'?7:8)+(busy?4:0);/* 18일은 좌판 앞에 서는 손님이 없어 한산해 보인다: 지나가는 사람을 더 자주, 더 많이 */   // 밭에는 이름 모를 사람이 지나다니지 않는다

 for(let i=WALK.length-1;i>=0;i--){const w=WALK[i];w.t+=dt;if(w.hold>0){w.hold-=dt;continue}if(w.sx!=null&&(w.vx>0?w.x>=w.sx:w.x<=w.sx)){w.sx=null;w.hold=1.5+Math.random()*1.6;for(const q of WALK)if(q.pal===w)q.hold=w.hold;continue}w.x+=w.vx*dt;if(w.x<VIEW.x-60||w.x>VIEW.x+L.W+60)WALK.splice(i,1)}
 if(!on){WALK.length=0;return}walkT-=dt;if(walkT<=0&&WALK.length<max){walkT=mk?(.8+Math.random()*1.4)*(busy?.5:1):4+Math.random()*6;const ln=lanes(),y=ln[Math.floor(Math.random()*ln.length)],r=Math.random()<.5;
  const w={who:'v'+(1+Math.floor(Math.random()*8)),x:r?VIEW.x-24:VIEW.x+L.W+24,y:y+Math.floor(Math.random()*4),vx:(r?1:-1)*(34+Math.random()*22),t:Math.random()};WALK.push(w);
  /* 지나가는 사람마다 다른 몸짓: 가게 앞에서 멈춰 구경·흥정·떡 먹기, 아이 손 잡고 걷기. 내 좌판 앞에서는 멈추지 않는다(손님과 헷갈리지 않게) */
  if(mk){const k=Math.random(),fx=mkMap().focus.x,sx=VIEW.x+L.W*(.12+Math.random()*.76);if(k<.6&&Math.abs(sx-fx)>(L.mode==='P'?70:120)){w.sx=sx;w.act=k<.2?'look':k<.4?'deal':'eat'}if(Math.random()<.3&&WALK.length<max)WALK.push({who:'s'+(1+Math.floor(Math.random()*3)),x:w.x-(r?15:-15),y:w.y+2,vx:w.vx,t:w.t+.3,pal:w})}}}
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

// ───────── 이야기 붙이기. 글은 전부 teotbat-story.js(TBStory) 것이고 여기엔 보여 주는 법만 있다
const ST=()=>window.TBStory||null,SKEY=['ch','day','pick','rel','memo','cook','seat','sign','due','know','hand','hook','ex'];
function adopt(r){const q=r&&r.S;if(!q||q===S)return;for(const k of SKEY)S[k]=q[k];S.ev.sc=q.ev.sc.slice()}   // 이야기 칸만 옮긴다(밭·바구니·좌판은 이 화면 것 그대로)
let RUN=null,pumpT=0,fade=0,banner=0;const NP=[];          // RUN 지금 장면 · NP 밭·장터에 나와 있는 사람
const LOG=[];                                              // 오늘 나눈 말
// ── 이 기기 설정(글자 두 크기·흔들림)과 본 줄 기억: 기록과 따로 둔다
const OPT=Object.assign({big:0,calm:0},(()=>{try{return JSON.parse(lsg('tb_opt')||'{}')}catch(e){return {}}})()),SEEN=new Set((lsg('tb_seen')||'').split(' ').filter(Boolean));
const h32=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)},isSeen=d=>!!d.t&&SEEN.has(h32(d.t));
let seenN=SEEN.size;const keepSeen=()=>{if(SEEN.size!==seenN){seenN=SEEN.size;lss('tb_seen',[...SEEN].slice(-1600).join(' '))}},setOpt=(k,v)=>{OPT[k]=v;lss('tb_opt',JSON.stringify(OPT));SND.vox=OPT.vox|0;SND.sfx('ui');if(k==='vox')setTimeout(()=>voice('sunja'),160)};
function logLine(d){if(!d.t)return;SEEN.add(h32(d.t));LOG.push({w:d.who,t:d.t,k:d.k||'say',tel:d.tel});if(LOG.length>140)LOG.shift();lss('tb_log',JSON.stringify({d:S.day,l:LOG.slice(-80)}))}
function loadLog(){LOG.length=0;try{const o=JSON.parse(lsg('tb_log')||'null');if(o&&o.d===S.day&&Array.isArray(o.l))LOG.push(...o.l)}catch(e){}}
// 배경음 고르기에 쓰는 지금 형편(teotbat-sound.js 가 물어본다): 밤·장터·날씨·때, 그리고 이야기의 정적
let skyD=-1,skyV='';SND.vox=OPT.vox|0;SND.scene=()=>{if(!S)return null;if(skyD!==S.day){skyD=S.day;skyV=ST()?ST().day(S).sky:''}return {mode:S.scene==='night'||S.scene==='market'?S.scene:'field',sky:skyV,f:S.f||0,hush:!!(RUN&&RUN.bgm),day:S.day,end:S.scene==='end',sc:RUN&&RUN.sc?RUN.sc.id:''}};
// ── 사람: 이름·얼굴·말소리(낮고 둥글게 ~ 빠르고 높게)
const OLDN={note:'할머니 공책',boss:'만석 아저씨',kid:'도윤',mom:'지영'},NM=w=>(ST()&&ST().NAME[w])||OLDN[w]||'손님';
const GF={twig:'party',d3_magpie:'hatgp',d3_who:'party',d8_elder:'hatgp',d8_baker:'uncle',d8_who:'bride',d8_late:'hatgp',d8_hen:'uncle',d13_elder:'hatgp',d13_baker:'uncle',d21_elders:'hatgp',d23_walk:'party',elder:'hatgp',baker:'uncle',mom:'bride',gramps:'janggi',jeon:'party',d23_elders:'hatgp',d23_town:'party',spring:'yawn',kid:'doyun',daughter:'party',father:'unclehat',cough:'scarf',guest:'junho',next:'jiyoung',stand:'mikyung'};   // '손님'의 얼굴: 장면·손님 이름 → 얼굴
const hasFace=w=>{const Q=window.Portraits;return !!Q&&!!(Q.WHO[w]||Q.ALIAS[w])},OLDF={yawn:'sweet',scarf:'doyun',unclehat:'uncle'},gface=id=>{const f=GF[id];return OLDF[f]&&!hasFace(f)?OLDF[f]:f};   // 새로 그린 얼굴(하품하는 청년·목도리 아이·모자 벗은 아저씨)이 오기 전에는 옛 얼굴
// 표정 번호: 이야기 글은 0~2, 나머지는 화면이 고른다(24일 할머니, 내밀 때)
const MOOD=['normal','smile','sad','laugh','wow','teary','hold','gruff','wait','near','glad','shy'],MN=Object.fromEntries(MOOD.map((m,i)=>[m,i])),mdOf=f=>typeof f==='string'?f:MOOD[f]||'normal';
// 전화기 든 얼굴은 전화로 하는 말에서만
const onTel=()=>{const d=DLG[0];return d&&d.k==='say'?!!d.tel:!!(RUN&&RUN.tl)};
// 24일: 할머니 표정(대사 앞머리로 찾고, 글이 바뀌어 못 찾으면 이야기 글의 표정 그대로)
const HM24=[['아이고, 내 시금치','wow'],['잘했다','laugh'],['그날은 못','gruff'],['그걸 여태','wow'],['어제?','wow'],['아이고. 안 보고도','hold'],['그럼 됐다','hold'],['심지도 않고','gruff'],['거기 말고','gruff'],['…감자는 유월','hold'],['이게 왜 여기서','wow'],['삼 년을','laugh'],['싱겁네','gruff']];
// 장면별 표정: 글에 적힌 것보다 먼저 본다. [말하는 사람, 대사 앞머리, 표정]
const SCF={d19_upside:[['sunja','마침 잘','shy'],['me','네. …네','shy'],['sunja','눈이 침침','shy'],['me','…할머니','sad'],['sunja','네 할머니가','teary'],['sunja','남들 들을까','hold'],['sunja','할… 이게','wow'],['sunja','…야, 나 이거','teary'],['me','여기 첫 글자','smile'],['sunja','밤에 일하는','sad'],['sunja','나는 걔가','sad'],['sunja','…그럼 그게','wow'],['sunja','내가?','gruff'],['me','무서워서','shy'],['me','조금요','shy']],
 d23_cloth:[['sunja','저 간판','shy'],['sunja','…나중에','teary']],d18_night:[['sunja','…근데','shy']]};
const toneOf=d=>{const F1=RUN&&RUN.sc&&SCF[RUN.sc.id],h=F1&&d.t&&F1.find(q=>q[0]===d.who&&d.t.startsWith(q[1]));if(h)return MN[h[2]];if(d.who==='halmae'&&S&&S.day>=24&&d.t){const q=HM24.find(q=>d.t.startsWith(q[0]));if(q)return MN[q[1]]}return d.f||0};
const faceOf=(w,id)=>w==='halmae'&&onTel()&&window.Portraits&&window.Portraits.WHO.halmae_phone?'halmae_phone':w==='guest'||!w?gface(id)||gface(RUN&&(RUN.gid||RUN.sc&&RUN.sc.id))||'uncle':({boss:'manseok',kid:'doyun',mom:'jiyoung',g3:'hatgp'}[w]||w);
const SPR={hatgp:'g1',janggi:'g2',party:'party',bride:'bride',sweet:'sweet',yawn:'yawn',uncle:'uncle',scarf:'scarf',unclehat:'unclehat',doyun:'doyun'},spriteOf=w=>w==='guest'?(faceOf('guest')==='jiyoung'?'v1':SPR[faceOf('guest')]||'v3'):w;
const VOICE={sunja:[196,'triangle',.11],halmae:[233,'triangle',.1],manseok:[131,'triangle',.17],mikyung:[330,'triangle',.12],bonggu:[156,'sawtooth',.035],doyun:[587,'triangle',.08],jiyoung:[392,'sine',.09],junho:[277,'triangle',.09],jeongho:[185,'sine',.13],me:[330,'sine',.08],guest:[262,'triangle',.08]};
const voice=(w,far,ch)=>{if(SND.voice)return SND.voice(w,far,ch);const v=VOICE[w]||VOICE.guest;if(!SND.muted)SND.tone(v[0]*(.93+Math.random()*.15),w==='doyun'?.035:.055,v[1],v[2]*(far?.4:1),v[0]*.9)};
function tale(n){if(SND.muted||!SND.ctx||SND.cue&&SND.cue(n))return;const T=SND.tone,N=SND.noise;if(n==='slipper')for(let i=0;i<6;i++){N(.09,.12,700,'lowpass',i*.42);T(120,.05,'sine',.05,90,i*.42+.05)}
 else if(n==='frog')for(let i=0;i<5;i++){T(260,.09,'sawtooth',.05,340,i*.3);T(240,.1,'sawtooth',.05,320,i*.3+.1)}else if(n==='knock')for(let i=0;i<3;i++){T(150,.08,'sine',.3,90,i*.2);N(.04,.2,500,'lowpass',i*.2)}
 else if(n==='slam'){T(80,.25,'sine',.4,40);N(.2,.4,500,'lowpass')}else if(n==='ballkick')for(let i=0;i<3;i++)T(170,.12,'sine',.25,90,i*.6);else if(n==='pop'){T(70,.4,'sine',.5,34);N(.35,.6,1800,'lowpass')}
 else if(n==='rain')N(.6,.12,2400,'highpass');else if(n==='lid')for(let i=0;i<4;i++)T(900,.04,'square',.04,700,i*.11);else if(n==='bus'){T(70,.9,'sawtooth',.08,55);N(.8,.1,300,'lowpass')}else SND.sfx(n)}

// ───────── 대화 줄. DLG 의 앞엣것 하나가 지금 화면: {k:'say'|'act'|'note'|'beat'|'cue', who, t, f 표정, far, tel, sp, auto, then}
let da=0;                                                  // 지금 줄이 뜬 뒤 흐른 때
function say(who,lines,then){if(!DLG.length)da=0;lines.forEach((t,i)=>DLG.push({k:who==='note'?'note':'say',who:who==='note'?'halmae':who,t,then:i===lines.length-1?then:null}))}
const push=(s,then)=>{if(!DLG.length)da=0;DLG.push(Object.assign({},s,{who:s.w||'',then}))};
const CPS=d=>d.sp===1?11:d.sp===2?46:28,WAIT=d=>.2+(/^…/.test(d.t||'')?.6:0),shownN=d=>d.fold?0:d.full?1e4:Math.max(0,Math.floor((da-WAIT(d))*CPS(d))),done1=d=>!d.t||shownN(d)>=d.t.length;
function advance(){const d=DLG[0];if(!d)return;if(d.fold){if(da<.25)return;d.fold=0;da=0;SND.sfx('catch');return}/* 접힌 쪽지는 먼저 펴 본다 */if(d.k==='beat'){if(da<.3)return}else if(d.k==='cue'){if(da<(d.id==='slip_fit'?2.4:d.id==='bg'?1.6:.5))return}else if(!done1(d)){d.full=1;return}
 DLG.shift();da=0;logLine(d);if(d.k!=='beat'&&d.k!=='cue')SND.sfx('ui');if(d.then)d.then()}
function updDlg(dt){const d=DLG[0];if(!d||(modal&&modal.k==='note'))return;const n0=shownN(d);da+=dt;
 if(d.t&&!done1(d)){const n=shownN(d);if(n>n0&&n%(d.sp===2?3:2)===0&&d.k==='say'&&/\S/.test(d.t[n-1]||''))voice(d.who==='boss'?'manseok':d.who==='kid'?'doyun':d.who,d.far,d.t[n-1])}else if(d.t&&!d.end)d.end=da;
 if(d.k==='beat'&&da>d.n*.6||d.k==='cue'&&da>d.dur||d.auto&&d.end&&da>d.end+2.2){if(d.t)d.full=1;DLG.shift();da=0;logLine(d);if(d.then)d.then();return}
 // 본 줄만 꾹 눌러 빨리: 처음 보는 줄·고르기 앞에서는 멈춘다
 if(ptr.down&&ptr.hit&&ptr.hit.id==='dlg'&&clock-ptr.dc>.45&&(d.k==='beat'||d.k==='cue'||isSeen(d))){ptr.ff=1;if(clock-(ptr.fft||0)>.07){ptr.fft=clock;d.full=1;da=Math.max(da,9);advance()}}}
let dlgSh=0;
const TF=()=>(L.f.d||(L.phone?16*L.c:L.f.m))*(OPT.big?1.24:1);   // 대사 글자: 휴대폰 16 CSS픽셀부터
function tag(x,y,s,st){const F=L.f,w=Math.round(tw(s,F.s)+14),h=Math.round(F.s+9);ART.panel(lx,x,y,w,h,st||'red');tx(s,x+w/2,y+4.4,F.s,P.white,'center');return w}
// 묻는 말·안내 한 줄: 그림 위에서도 읽히게 어두운 판 위에
function fadeOver(){if(!(fade>0))return;const q=1-Math.min(1,fade);tint(1-q,P.ink);for(const t of texts)t.o={...t.o,a:(t.o&&t.o.a!=null?t.o.a:1)*q}}   // 화면이 어두워질 때 글씨도 같이
function strip1(s,cx,y,sz){const w=Math.round(tw(s,sz)+20),h=Math.round(sz+11);y=Math.max(2,Math.min(L.H-h-2,Math.round(y-5)));panel(Math.round(cx-w/2),y,w,h,'dark');tx(s,cx,y+5,sz,P.wall,'center')}
const BUST=(who,f,t)=>{const Q=window.Portraits;if(!Q||!Q.bust)return null;try{return Q.bust(who,mdOf(f),{blink:clock%3.7<.13,talk:!!t})}catch(e){return null}};
const tile=(who,f,x,y,o)=>{o=o||{};if(!hasFace(who)){ART.face(lx,who,x,y,104);return}const per=3.4+((who.charCodeAt(0)*13)%16)/10;if(o.a)lx.globalAlpha=o.a;lx.drawImage(window.Portraits.tile(who,mdOf(f),f!==1&&(clock+per)%per<.13),Math.round(x),Math.round(y));lx.globalAlpha=1};
// 간판 이야기를 하는 동안: 내가 건 간판이 줄에 매달려 화면 가운데로 내려온다
const FI=(k,...a)=>{const I=window.FarmArt&&window.FarmArt.Items;return I&&I[k]?I[k](...a).cv():null};let sgAt=0,sgR=null,sgC=null,sgK=0;
function signShow(){const R=RUN;if(!(R&&R.sc&&S.sign&&R.sc.id==='d23_cloth'&&S.pick['19']===1)){sgR=null;return}if(sgR!==R){sgR=R;sgAt=clock}if(sgK!==S.sign||!sgC){sgC=FI('sign',S.sign-1);sgK=S.sign}const c=sgC;if(!c||L.dlg===undefined)return;
 const top=placeNow()&&DLG[0]&&DLG[0].k==='say'?(L.mode==='P'?L.ui.btn.y+L.ui.btn.h+134:104):L.mode==='P'?L.ui.btn.y+L.ui.btn.h+24:46,k=Math.min(2,(L.W-16)/c.width),e=Math.min(1,(clock-sgAt)/.45),x=Math.round(L.W/2-c.width*k/2),y=Math.round(top-(1-e)*(1-e)*150+Math.sin((clock-sgAt)*2)*1.4);
 lx.fillStyle='#e8c36a';for(const q of [14,c.width-20])lx.fillRect(Math.round(x+q*k),0,2,Math.max(0,y+2));lx.drawImage(c,x,y,Math.round(c.width*k),Math.round(c.height*k))}
// 19일: 순자 할머니 손에 거꾸로 들린 쪽지
let slC=null;const slipC=()=>{const A=window.FarmArt;if(slC||!A||!A.TXT)return slC;const q=document.createElement('canvas');q.width=66;q.height=52;const g=q.getContext('2d'),R=(c,a,b,w,h)=>{g.fillStyle=c;g.fillRect(a,b,w,h)};R('#3d2027',0,0,66,52);R('#fff7e2',1,1,64,50);R('#e8d6b4',1,47,64,4);R('#e8d6b4',33,1,1,50);
 const t=A.TXT('할머니',A.P.navy.l,1).cv();g.drawImage(t,6,4);for(let r=0;r<3;r++)for(let x=7,k=r*5+3;x<58-r*9;k++){const w=3+k*7%5;R('#5a6aa0',x,25+r*8,w,2);R('#5a6aa0',x+(k%3),23+r*8,1,3);x+=w+2+k%3}return slC=q},
 slip=(cx,cy,k)=>{const c=slipC();if(!c)return;lx.save();lx.translate(Math.round(cx),Math.round(cy));lx.rotate(Math.PI);lx.drawImage(c,-33*k,-26*k,66*k,52*k);lx.restore()};   // 거꾸로
const slipOn=()=>RUN&&RUN.sc&&RUN.sc.id==='d19_upside'&&S.pick['19']==null;
// 사람이 이미 그려져 있는 큰 그림 앞에서는 허리 그림을 띄우지 않는다(같은 사람이 둘이 되니까): 말·쪽지·고르기 모두 글판 안 작은 얼굴 칸으로
const BIGSC=/^d(23_night|24_bus|24_button)$/;   // 큰 상반신은 이 장면들에만(그 밖의 대화는 모두 테두리 있는 얼굴 칸)
const PICWHO=/^(feast|kitchen|room|maru|deck|shed|shedlap|across)$/,inPic=()=>PICWHO.test((placeNow()||{}).id||'');
// 그림 속에서 지금 말하는 사람 머리 위에 통통 튀는 점 셋. 자리를 모르는 그림에서는 그리지 않는다
const PICN={manseok:'boss',halmae:'halmoni',guest:''};
function talkDots(who,bx,by,bw,bh){const pl=placeNow();if(!pl||!ART.placeWho||pl.dy||(ART.placeA||0)<1)return;const n=who in PICN?PICN[who]:who,l=n?ART.placeWho(pl.id,pl.o,L.W,L.H+(pl.h||0),L.mode==='P').filter(p=>p[0]===n):[];if(l.length!==1)return;const X=Math.round(l[0][1]),Y=Math.round(l[0][2])-12;if(Y<14||X>bx-12&&X<bx+bw+12&&Y>by-14&&Y<by+bh+6)return;
 lx.fillStyle=P.ink;lx.fillRect(X-13,Y-7,26,13);lx.fillRect(X-11,Y-9,22,17);lx.fillRect(X-3,Y+8,6,3);lx.fillRect(X-1,Y+11,2,2);lx.fillStyle=P.white||'#fff';lx.fillRect(X-11,Y-7,22,13);lx.fillRect(X-2,Y+6,4,3);lx.fillStyle=P.ink;for(let i=0;i<3;i++){const u=OPT.calm?0:Math.max(0,Math.sin(clock*7-i*.9));lx.fillRect(X-8+i*6,Y-1-Math.round(u*3),4,4)}}
function drawDlg(dt){const d=DLG[0];L.dlg=null;const T=ART.talk;if(T)T.prep([...DLG.slice(0,4),...(RUN&&RUN.q||[]).slice(0,8)].filter(s=>s.k==='say').map(s=>[(s.who||s.w)==='halmae'?s.tel?'halmae_phone':'halmae':faceOf(s.who||s.w),toneOf({who:s.who||s.w,t:s.t,f:s.f})]));if(!d)return;if(dlgSh>0)dlgSh-=dt;const F=L.f,P2=L.mode==='P',n=shownN(d),sh=dlgSh>0?Math.round(Math.sin(clock*70)*3):0,more=()=>Math.floor(clock*3)%2&&done1(d);
 hits.push({x:0,y:0,w:L.W,h:L.H,fn:advance,id:'dlg',all:1});
 if(d.k==='cue'){if(!ART.cueCard(lx,d.id,L.W/2,L.H*(d.id==='slip_fit'?.46:.44),d.id==='slip_fit'?da+.4:da,{sign:S.sign})&&d.cap)tx(d.cap,L.W/2,L.H*.6,F.l,P.white,'center',{ol:P.ink});return}
 if(d.k==='act'){const fit=RUN&&RUN.q[0]&&RUN.q[0].id==='slip_fit';if(fit)ART.cueCard(lx,'slip_fit',L.W/2,L.H*.46,Math.min(.7,da));if(slipOn()){const k=1-(1-Math.min(1,da*3))**2;lx.globalAlpha=k;slip(L.W/2,L.H*.45+(1-k)*20,2);lx.globalAlpha=1}if(RUN&&RUN.win)drawWin(RUN.win);if(RUN&&RUN.door)drawDoor(RUN.door);const sz=TF(),w0=Math.min(L.W-24,P2?L.W:430),ls=wrap(d.t,sz,w0-24),w=Math.round(Math.max(...ls.map(s=>tw(s,sz)))+28),h=Math.round(ls.length*LH(sz)+13),x=Math.round((L.W-w)/2)+sh,pn=placeNow(),y=pn&&!(RUN&&RUN.door)?(P2?L.ui.btn.y+L.ui.btn.h+12:pn.id==='room'?Math.max(12,Math.round(L.H*60/450-h/2)):12):L.H-h-(P2?70:26);if(RUN&&RUN.kn&&hasFace(RUN.kn))stunned(RUN.kn,y);L.dlg={x,y,w,h};if(n>0)panel(x,y,w,h,'dark');/* 글자가 나올 때 띠도 같이(빈 띠만 먼저 보이지 않게) */let k=n;ls.forEach((s,i)=>{const q=s.slice(0,Math.max(0,k));k-=s.length;if(q)tx(q,x+14,y+7+i*LH(sz),sz,P.wall)});if(more())ART.dot(lx,L.W/2-2,y+h+3,4,P.straw);return}
 if(d.k==='note'&&d.fold){/* 접힌 쪽지: 뒤를 어둡게 하고 가운데 크게. 눌러야 펴진다 */const w=P2?190:150,h=P2?118:94,x=Math.round((L.W-w)/2)+sh,y=Math.round(L.H*(P2?.44:.42)-h/2)+Math.round(Math.sin(clock*3)*2),mx=x+w/2,fy=y+Math.round(h*.62);lx.fillStyle='rgba(30,18,34,.42)';lx.fillRect(0,0,L.W,L.H);L.dlg={x,y,w,h:h+28};occlude(x,y,w,h);area(w,h);lx.fillStyle='rgba(20,10,24,.35)';lx.fillRect(x+4,y+h,w,4);ART.panel(lx,x,y,w,h,'paper');
  lx.fillStyle='#efdcbc';lx.fillRect(x+4,fy,w-8,y+h-4-fy);for(let i=0;i<w/2-6;i++){const q=Math.round(i*(h*.5)/(w/2-6));for(const X of [x+5+i,x+w-6-i]){lx.fillStyle='#fff6e2';lx.fillRect(X,y+5,1,q);lx.fillStyle='#c9a77c';lx.fillRect(X,y+5+q,1,2);lx.fillStyle='#e3cba6';lx.fillRect(X,y+7+q,1,3)}}
  const sy=y+5+Math.round(h*.5);lx.fillStyle='#7c241c';lx.fillRect(mx-9,sy-6,18,14);lx.fillRect(mx-7,sy-8,14,18);lx.fillStyle='#c8402f';lx.fillRect(mx-7,sy-6,14,13);lx.fillStyle='#ee7a62';lx.fillRect(mx-5,sy-5,6,2);lx.fillStyle='#7fbf55';lx.fillRect(mx-4,sy-1,4,3);lx.fillRect(mx,sy-1,4,3);lx.fillStyle='#4f963f';lx.fillRect(mx-1,sy+1,2,5);
  if(BY())BY().twinkle(lx,mx,y+h/2,w*.62,(clock*.7)%1,clock);const T='눌러서 펴 보기',TW=tw(T);ART.panel(lx,Math.round(mx-TW/2-10),y+h+8,TW+20,22,'dark');tx(T,mx,y+h+12,F.m,P.white,'center');return}
 if(d.k==='note'){const sz=TF(),w=Math.min(L.W-24,P2?L.W:330),ls=wrap(d.t,sz,w-44),h=Math.round(Math.max(P2?96:76,ls.length*LH(sz)+38)),x=Math.round((L.W-w)/2)+sh,rd0=T&&RUN&&RUN.sc&&RUN.sc.id==='d23_night'&&T.has('me'),rd=rd0&&!inPic(),rf=/^바쁘/.test(d.t)?MN.teary:MN.sad,y=rd?L.H-h-(P2?70:26):Math.round(L.H*(P2?.42:.4)-h/2);L.dlg={x,y,w,h};occlude(x,y,w,h);area(w,h);if(rd)T.draw(lx,'me',rf,clock,x,y,w,{right:true,talking:false,calm:OPT.calm});else if(rd0)ART.face(lx,'me',x+w-64,y-46,54,mdOf(rf));ART.panel(lx,x,y,w,h,'paper');lx.fillStyle='#dcc4a4';for(let i=0;i<Math.floor((h-24)/LH(sz));i++)lx.fillRect(x+16,Math.round(y+15+(i+1)*LH(sz)),w-32,1);
  let k=n;ls.forEach((s,i)=>{const q=s.slice(0,Math.max(0,k));k-=s.length;if(q)tx(q,x+20,y+16+i*LH(sz),sz,P.blueD||'#34467f')});if(more())ART.icon(lx,'arrow',x+w-24,y+h-22,1);return}
 // 말: 얼굴 96×96(틀까지 104). 휴대폰은 창 위 왼쪽, 넓은 화면은 창 안 왼쪽. 얼굴이 글보다 0.2초 먼저 바뀐다
 const beat=d.k==='beat',R=RUN,who=beat?(R&&R.last)||'me':d.who,fw=faceOf(who),nm=beat?NM(who):(R&&R.nm&&who==='guest'?R.nm:NM(who))+(d.tel?' · 전화':''),sz=TF()*(d.far?.9:1),ff=beat?(R&&R.lf)||0:toneOf(d);if(!beat&&R){R.last=who;R.lf=ff;R.tl=d.tel?1:0}
 const solo=T&&R&&R.place&&/^(bus|potato|sibs)$/.test(R.place.id),big=!!T,fld=!solo&&!inPic()&&hasFace(fw)&&!(R&&R.sc&&BIGSC.test(R.sc.id)),/* 밭에 서 있는 사람이 말할 때: 큰 상반신 대신 테두리 있는 얼굴 칸(사람이 둘로 보이지 않게) */crowd=!solo&&(inPic()&&hasFace(fw)||fld),bs=!solo&&!crowd&&T&&T.has(fw);
 if(big){const top1=crowd&&!fld&&(placeNow().id==='feast'||!P2&&L.H<330&&!/^shed/.test(placeNow().id)),cs=fld?(P2?96:88):P2||L.H>330?70:54,B1=L.ui.btn,w=Math.min(L.W-12-(top1&&!P2?B1.r+2*(B1.w+B1.gap)+B1.w+8:0),OPT.big?540:480),ls=beat?[]:wrap(d.t,sz,w-(crowd?cs+46:40)),lh=LH(sz),h=Math.round(Math.max(crowd?(fld?cs-16:cs+14):0,Math.max(2,ls.length)*lh+30)),x=Math.round(Math.min((L.W-w)/2,top1&&!P2?L.W-w-B1.r-2*(B1.w+B1.gap)-B1.w-8:L.W))+sh,y=top1?(P2?B1.y+B1.h+16:12):L.H-h-(P2?14:8),rt=who==='me';L.dlg={x,y,w,h};
  if(!solo&&!bs&&!crowd){const X=rt?x+w-110:x+6;tile(fw,ff,X,y-96,{a:d.far?.6:0});hits.push({x:X,y:y-96,w:104,h:96,fn:()=>openNote('log'),id:'face'})}else if(!solo&&!crowd){const X=T.draw(lx,fw,ff,clock,x,y,w,{right:rt,talking:!beat&&!done1(d)&&n>0,calm:OPT.calm,a:d.far?.6:0});if(slipOn()&&who==='sunja'&&(!Portraits.bustHas||Portraits.bustHas(fw,mdOf(ff))||Portraits.bustHas(fw,'normal')))slip(X+86,y-42,1);hits.push({x:X+20,y:y-150,w:130,h:150,fn:()=>openNote('log'),id:'face'})}
  if(!beat&&!d.tel&&!d.far)talkDots(who,x,y,w,h);
  panel(x,y,w,h,'paper');const tx1=x+(crowd?cs+22:20);if(crowd){const fy=fld?y+h-cs-7:y+Math.round((h-cs)/2);if(fld){lx.fillStyle='rgba(40,24,20,.35)';lx.fillRect(x+10,fy+3,cs,cs)}ART.face(lx,fw,x+8,fy,cs,mdOf(ff));if(fld&&(d.tel||d.far)){/* 전화는 줄무늬, 먼 목소리는 밤빛 */if(d.tel){lx.fillStyle='#34467f';lx.fillRect(x+8,fy,cs,3);lx.fillRect(x+8,fy+cs-3,cs,3);lx.fillRect(x+8,fy,3,cs);lx.fillRect(x+5+cs,fy,3,cs);lx.fillStyle='rgba(52,70,127,.55)';for(let i=cs-15;i<cs-3;i+=4)lx.fillRect(x+11,fy+i,cs-6,2)}else{lx.fillStyle='rgba(40,50,110,.34)';lx.fillRect(x+10,fy+2,cs-4,cs-4)}}hits.push({x:x+6,y:Math.min(y,fy),w:cs+6,h:h+Math.max(0,y-fy),fn:()=>openNote('log'),id:'face'})}const tg=Math.round(tw(nm,F.s)+14);tag(crowd?x+cs+20:rt&&!solo?x+w-14-tg:!solo&&!bs?x+116:x+14,y-9,nm,rt?'green':'red');let k=n;const Y=Math.round(y+(h-Math.max(2,ls.length)*lh)/2+3);ls.forEach((s,i)=>{const q=s.slice(0,Math.max(0,k));k-=s.length;if(q)tx(q,tx1,Y+i*lh,sz,d.far?P.soil:P.ink)});
  if(beat)tx('……'.slice(0,1+Math.floor(da*3)%3),tx1,Y,sz,P.soil);else if(done1(d))T.next(lx,x+w-26,y+h-21+Math.floor(clock*3)%2);return}
 const w=P2?L.W-12:Math.min(L.W-20,OPT.big?540:480),ls=beat?[]:wrap(d.t,sz,P2?w-28:w-138),h=Math.round(P2?Math.max(84,24+Math.max(OPT.big?2:3,ls.length)*LH(sz)):Math.max(112,30+ls.length*LH(sz))),x=Math.round((L.W-w)/2)+sh,y=L.H-h-(P2?10:8);L.dlg={x,y,w,h};
 panel(x,y,w,h,'paper');const fx=P2?x+6:x+4,fy=P2?y-96:y+4,bu=BUST(fw,ff,n<d.t?.length);if(bu){lx.globalAlpha=d.far?.6:1;lx.drawImage(bu,fx,Math.round(P2?y+3-bu.height:y+h-4-bu.height));lx.globalAlpha=1}else tile(fw,ff,fx,fy,{a:d.far?.6:0});if(S.scene==='market'&&who!=='me'&&R&&R.sc&&/^d23_(elders|kids|town)$/.test(R.sc.id)){const hd=(ST().market(S)||{}).holds;if(hd)ART.bundle(lx,hd,fx+74,fy+66,2)}tag(P2?fx+108:x+114,P2?y-10:y-9,nm,who==='me'?'green':'red');
 let k=n;const X=P2?x+14:x+116,Y=y+(P2?18:19);ls.forEach((s,i)=>{const q=s.slice(0,Math.max(0,k));k-=s.length;if(q)tx(q,X,Y+i*LH(sz),sz,d.far?P.soil:P.ink)});
 if(beat)tx('……'.slice(0,1+Math.floor(da*3)%3),X,Y,sz,P.soil);else if(more())ART.icon(lx,'arrow',x+w-22,y+h-19,1);
 hits.push({x:fx,y:fy,w:104,h:104,fn:()=>openNote('log'),id:'face'})}

// 말하기 전에 내밀어 맞혔을 때: 벌린 입이 멈춘 얼굴이 크게
function stunned(who,by){if(ART.talk&&ART.talk.has(who)){/* 좌판 앞에 허리부터: 글판이 아래를 가린다 */const cx=L.W/2,cy=by-104;for(let i=0;i<12;i++){const a=i*.5236+.26,r2=66+(i%2?10:18)*Math.min(1,da*4);lx.fillStyle=i%2?P.white:P.coin;for(let q=66;q<r2;q+=4)lx.fillRect(Math.round(cx+Math.cos(a)*q)-2,Math.round(cy+Math.sin(a)*q)-2,4,4)}ART.talk.draw(lx,who,1,clock,Math.round(cx-86),by+2,172,{calm:1});return}const k=L.mode==='P'?2:1,fs=104*k,x=Math.round((L.W-fs)/2),y=Math.round(L.H*(k===2?.2:.17)-(da<.18?(1-da/.18)*12:0)),Q=window.Portraits,c=BUST(who,1,1)||Q&&Q.tile(who,'smile',0);if(!c)return;occlude(x-20,y-20,fs+40,fs+40);const cx=x+fs/2,cy=y+fs/2;for(let i=0;i<12;i++){const a=i*.5236+.26,r1=fs*.62,r2=r1+(i%2?10:18)*Math.min(1,da*4);lx.fillStyle=i%2?P.white:P.coin;for(let q=r1;q<r2;q+=4)lx.fillRect(Math.round(cx+Math.cos(a)*q)-2,Math.round(cy+Math.sin(a)*q)-2,4,4)}lx.drawImage(c,x,y,fs,fs)}

// ───────── 장면 돌리기: 자료의 step 을 하나씩. 모르는 것은 그냥 넘긴다
const CUE={tear:2.6,bojagi:1.8,photo_old:3.2,slip_fall:1.6,slip_fit:5,sign_up:2.6,cushions:2.4,two_shadow:3,lights:3.4,foot_marks:2.6};
const CAP={slipper:'(찰박, 찰박)',frog:'(개굴, 개굴)',knock:'(똑똑)',slam:'(쾅)',ballkick:'(통, 통)',rain:'(쏴아)',lid:'(달그락)',bus:'(부르릉)'};   // 소리 신호는 그림글도 같이(소리를 꺼도 알게)
const inMk=()=>S.scene==='market',viewMk=()=>!!(RUN&&RUN.mk&&!inMk());
// 23일 마당: 빈 상(문 앞) → 다 모인 상 → 첫 숟갈 뒤. 앉은 자리는 21일에 정한 대로
/* 23일 잔치에 누가 왔나(그림 속 사람 수): 1 경로당 어르신이나 버스 손님, 2 아이들. 문 앞에서는 0(빈 방석 몇 자리) */
const crowd23=sc=>{const c=sc||RUN&&RUN.sc,id=c&&c.id||'',was=n=>(S.ev.sc||[]).includes(n),due=n=>was(n)||(S.due||[]).some(x=>x[1]===n);if(id==='d23_gate')return 0;if(id==='d23_elders'||id==='d23_town')return 1|(was(2312)?2:0);if(!id)return (was(2311)||was(2313)?1:0)|(was(2312)?2:0);return ((due(2311)||due(2313)?1:0)|(due(2312)?2:0))||1};
const yardNow=sc=>{const m=S.mk||{},sib=S.seat&&S.seat.m===2?'across':'side',fe=m.fe||(sc&&/^d23_(elders|kids|town|side|face|cloth|spoon)$/.test(sc.id)?1:0),y={id:'feast',o:feastO(fe>=2?{v:'eat',sib}:fe===1?{v:'before',sib}:{v:'before',n:-1})};if(fe>=1){const k=crowd23(sc);if(k!==3)y.o.crowd=k}return y};
// 밤의 내 방: 밤 이야기가 끝나고 공책을 쓰는 동안(sit), 하루를 접으면 이불 속(bed). 날이 갈수록 물건이 찬다
let zz=0,rmD=0,rmK=0,rmT=0;const roomAt=(v,td)=>({id:'room',o:Object.assign({day:S.day,v},td)}),roomOn=()=>{if(S.scene!=='night'||S.ev.ni!==S.day||!ART.placeReady())return false;if(rmD===S.day)return true;if(rmK!==S.day){rmK=S.day;rmT=clock}
 if(!ART.placeHot('room',roomAt('sit').o,L.mode==='P')&&clock-rmT<5)return false;rmD=S.day;fade=1;VIEW.k='';return true};   // 방 그림이 올 때까지는 밤 밭을 그대로 보여 준다
const ALO={},ALLEY=()=>!!(ART.hasPlace&&ART.hasPlace('alley'));
const placeNow=()=>modal&&(modal.k==='hook'||modal.k==='lost'&&modal.go)&&ALLEY()||RUN&&RUN.door&&ALLEY()?{id:'alley',o:ALO,dy:alleyDy()+alleyX(),h:alleyX()*2}:RUN&&(RUN.place||RUN.pw&&HOLDP&&HOLDP.p)||(!RUN&&HOLDP&&clock<HOLDP.t&&S.ev.mo!==S.day?HOLDP.p:roomOn()?roomAt(zz?'bed':'sit'):S.scene==='market'&&S.mk&&S.mk.fe?yardNow():S.scene==='end'&&!S.ev.endShown?{id:'sunset',o:{},h:L.mode!=='P'&&L.H<330?56:0}:null);   // h: 눕힌 휴대폰 끝판은 그림을 조금 내려 새끼줄이 얼굴을 덜 가리게
// 그 장면에서 말하는 사람 모두(고른 뒤에 말하는 사람도). 배경 그림에 미리 앉혀 둔다
function whoAll(sc){const Q=ST(),e=Q&&Q._&&Q._.BY[sc.id];if(!e)return sc.who;const a=e.pre.concat(e.post||[],...((e.pick&&e.pick.opts)||[]).map(o=>o.body||[])).filter(s=>s.k==='say'&&s.w!=='me'&&!s.far&&!s.tel&&(!Q._.ok||Q._.ok(s.if,S))).map(s=>s.w);return [...new Set(sc.who.concat(a))]}
const NEWPL={d1_box:['shed',{v:'stuck'}],d23_side:['sibs',{v:'day'}],d23_face:['across',{v:'day'}],d24_button:['deck',{v:'button'}],d24_lunch:['deck',{v:'meal'}]};   // 큰 장면 그림
// 처음 굽는 데 0.3~3초: 바로 앞 장면이 어둡게 넘어가는 동안 미리
const AHEAD={d1_box:['shedlap',{}],d23_face:['across',{v:'near'}],d1_bus:['shed',{v:'stuck'}],d23_side:['sibs',{v:'near'}],d23_elders:['sibs',{v:'day'}],d23_night:['bus',{}],d24_bus:['deck',{v:'button'}],d24_button:['potato',{}],d24_plant:['deck',{v:'meal'}],d24_lunch:['sunset',{}]};
const bgOf=id=>({window:['mywindow',{},2.6],stare:['stare',{},8.2],photo_old:['oldphoto',{v:S.day===21?'jeogori':'feast'},3.6],two_shadow:['two_shadow',{},3.6]})[id];
const BOXOUT='봄에 누구랑';   // 1일: 이 말부터 꺼낸 상자를 무릎에 올린 그림
// 이야기 도중에 큰 그림을 바꾼다. 새 그림이 아직 안 구워졌으면 올 때까지 앞 그림을 둔다
function turnTo(R,a,f){if(!ART.hasPlace||!ART.hasPlace(a[0]))return;R.np={id:a[0],o:a[1],f}}
function turnNow(R){const q=R.np;if(!q||!R.place||!ART.placeHot(q.id,q.o,L.mode==='P'))return;R.np=0;R.place={id:q.id,o:q.o};if(q.f){fade=1;VIEW.k=''}}
function ahead(a){if(a&&a[0]==='potato')a=['potato',seatO()];if(a&&ART.placePrep)setTimeout(()=>{if(S&&ART.hasPlace(a[0]))ART.placePrep(a[0],a[1],L.mode==='P')},40)}
// 오늘 남은 이야기에 나올 곳·요리·놀이 바탕을 가까운 것부터 한가할 때 굽게 하고, 한낮이 지나면 내일 밭도 시킨다
let fsK='',fsT=0,fsD=0;function foresee(){const n=performance.now();if(n-fsT<700||!S||!ART.placeSoon||!ART.placeReady())return;fsT=n;const Q=ST();if(!Q||!Q._)return;const sc=S.scene==='title'?S._scene||'field':S.scene,d=S.day,ph=L.mode==='P';
 if(S.scene!=='title'&&fsD!==d&&d<LAST()&&(sc==='field'&&S.f>=.4||sc==='market'&&S.mk&&S.mk.ph!=='prep')&&!cover){fsD=d;prepFarm(sp(d+1),d+1)}
 const k=d+sc+L.mode+L.W+'x'+L.H+(S.ev.sc||[]).length;if(k===fsK||RUN)return;fsK=k;const sl=Q._.SLOTS(d),seen=S.ev.sc||[],out=[],has=new Set(),add=a=>{if(!a||!a[0]||!ART.hasPlace(a[0]))return;const j=a[0]+JSON.stringify(a[1]);if(!has.has(j)){has.add(j);out.push([a[0],a[1]])}};
 for(const e of Q._.SC.filter(e=>e.d===d&&!seen.includes(e.n)&&(!e.due||(S.due||[]).some(x=>x[1]===e.n))).sort((a,b)=>sl.indexOf(a.s)-sl.indexOf(b.s)||a.f-b.f||a.n-b.n)){const v=Q.scene(S,e.id);if(!v)continue;const all=v.steps.concat(...((e.pick&&e.pick.opts)||[]).map(o=>o.body||[]),e.post||[]),p=placeOf(v);
  if(p)add([p.id,p.o]);for(const s of all){if((s.k==='cook'||s.k==='play')&&window.TBPlay&&TBPlay.bg)add(TBPlay.bg(s.id,s.k==='cook',{snow:d<9}));if(s.k==='cue')add(bgOf(s.id))}add(AHEAD[e.id])}
 if(d<LAST()){add(['room',roomAt('sit').o]);if(d>=10&&d<=21)add(['alley',ALO]);add(['room',roomAt('bed').o])}
 if(ART.warmItems)ART.warmItems(Object.keys(Q.ITEM).concat('bojagi_knot','bojagi_lid','twig_0'));
 ART.placeSoon(out.slice(0,(window.TBBake&&TBBake.CAP||5)-2),ph)}
// 말하는 자리의 때(아침·낮·노을·밤·비). 장면의 때와 하루 흐름으로 정하고, 다른 것만 여기 적는다
const ATX={d14_fish:{fish:1},d2_bonggu:{truck:1},d5_pop:{truck:1},d12_night:{truck:1},d12_table:{meal:1},d12_busy:{meal:1},d12_bowl:{meal:1},d16_plate:{meal:1},d3_dawn:{tod:'night',torch:1},d3_hoe:{tod:'night',torch:1},d23_dawn:{tod:'night',torch:1},d7_junho:{at:'road',tod:'day',vinyl:0},d12_own:{at:'road',tod:'day'},d12_back:{at:'road',tod:'day'}};
function todOf(sc){const A=window.FarmArt3,e=(ST()._.BY||{})[sc.id]||{},s=e.s==='day'?'':e.s||'';return A&&A.todAt?A.todAt(s,s!=='night'&&ST().day(S).sky==='rain'?'rain':'',e.f||0):{}}
function atPlace(sc){const x=Object.assign({},ATX[sc.id]),at=x.at||sc.at;delete x.at;if(!/^(gate|porch|road)$/.test(at)||!ART.hasPlace||!ART.hasPlace(at))return null;return {id:at,o:Object.assign({day:S.day},todOf(sc),x)}}
// 방에 들어온 뒤에는 내일 아침 첫 자리도(오늘 것은 foresee 가 한다)
let lkD=0;function lookDawn(){const Q=ST();if(lkD===S.day||!Q||S.scene!=='night'||rmD!==S.day||RUN||S.day>=LAST()||!ART.placeSoon||!ART.placeReady())return;lkD=S.day;const S0=S;try{S=Q.nextDay(S).S;S.scene='field';const s=Q.next(S,{slot:'morning'}),p=s&&placeOf(s);if(p)ART.placeSoon([[p.id,p.o]],L.mode==='P')}finally{S=S0}}
// 아침 장면이 같은 자리에서 이어지면 사이에 밭으로 돌아가지 않는다
let HOLDP=null;const samePl=(a,b)=>!!a&&!!b&&a.id===b.id&&JSON.stringify(a.o)===JSON.stringify(b.o);
function holdPlace(R){HOLDP=null;if(!R.place||!R.sc||!/^(gate|porch|road)$/.test(R.place.id)||S.ev.mo===S.day||S.scene==='night'||S.scene==='market')return;const s=nx({slot:'morning'},k=>k!=='K');if(s&&atPlace(s))HOLDP={p:R.place,t:clock+1.5}}
const niSc=sc=>{const e=(ST()._.BY||{})[sc.id];return e?e.s==='night':S.scene==='night'};
function placeOf(sc){const np=NEWPL[sc.id];if(np&&ART.hasPlace&&ART.hasPlace(np[0]))return {id:np[0],o:np[1]};const at=sc.at,ph=L.mode==='P',w=whoAll(sc).filter(k=>k!=='guest'&&k!=='halmae');if(at==='bus')return {id:'bus',o:sc.id==='d1_bus'?{snow:1,v:'ride'}:{snow:S.day<9?1:0}};if(at==='kitchen')return {id:'kitchen',o:Object.assign({who:w.map(k=>({manseok:'boss'}[k]||k)),day:S.day},todOf(sc))};if(at==='room'&&S.day<23)return roomAt(niSc(sc)?'sit':'empty',niSc(sc)?null:todOf(sc));
 if(at==='window')return {id:'mywindow',o:{cold:1,sn:/_s$|c$/.test(sc.id)?6:2,key:sc.id}};if(at==='jihouse')return {id:'mywindow',o:{cold:1,sn:0,key:'j'}};
 if(at==='room'&&S.day===23)return {id:'feast',o:{v:'evening'}};if(at==='yard'&&S.day===23)return yardNow(sc);if(sc.id==='d24_bus')return {id:'bus',o:{}};if(sc.id==='d24_plant')return {id:'potato',o:seatO()};
 if(at==='porch'&&niSc(sc)&&sc.id!=='d20_night'&&(sc.who.includes('halmae')||/call|fit/.test(sc.id)))return {id:'maru',o:{}};return atPlace(sc)}
const postOf=id=>{const e=ST()._&&ST()._.BY&&ST()._.BY[id];return e&&e.pick?e.post:[]};   // 고른 뒤에 나오는 손놀이도 미리 굽는다
function runScene(sc,o){o=o||{};if(window.TBPlay&&TBPlay.prep)for(const q of sc.steps.concat(postOf(sc.id)))if(q.k==='cook'||q.k==='play')TBPlay.prep(q.id,q.k==='cook',L,{snow:S.day<9});RUN={sc,q:sc.steps.slice(),then:o.then,onPick:o.onPick,place:placeOf(sc),mk:['market','soupshop','fishshop'].includes(sc.at),t:0,last:null};if(plyr){plyr.tx=null;plyr.path=null;plyr.next=null}ptr.hold=null;{const c=sc.steps.find(q=>q.k==='cue'&&bgOf(q.id));if(c)ahead(bgOf(c.id));ahead(AHEAD[sc.id]);if(sc.id==='d1_bus')ahead(['bus',{snow:1}]);if(/_night$/.test(sc.id)&&ALLEY())ahead(['alley',ALO])};
 if(sc.id==='d23_night'&&RUN.place&&RUN.place.id==='feast'&&!botOn){/* 한 사람씩 돌아가고 방석만 남는다 */const ev=RUN.place,sib=yardNow().o.sib,g=n=>['feast',feastO({v:'eat',sib,gone:n})];RUN.place={id:'feast',o:g(1)[1]};RUN.lv=[g(2),['feast',ev.o]];ahead(g(2));ahead(['feast',ev.o]);RUN.q.unshift({k:'cue',id:'leave'})}
 const pw=RUN.place;/* 그림이 아직이면 보던 화면을 그대로 둔다. 2.5초가 지나면 그 위에서 말을 시작하고, 그림은 오는 대로 바꾼다 */if(pw&&/^(gate|porch|road|kitchen|room)$/.test(pw.id)&&!samePl(pw,HOLDP&&HOLDP.p)&&ART.placeReady()&&!ART.placeHot(pw.id,pw.o,L.mode==='P')&&!botOn){RUN.place=null;RUN.pw=pw;RUN.pt=clock;modal={k:'hush'};return}
 if(RUN.place||viewMk()){if(!samePl(RUN.place,HOLDP&&HOLDP.p))fade=1;VIEW.k=''}HOLDP=null;modal={k:'hush'};if(!RUN.place)bringActors(sc);RUN.wait=RUN.place?.35:NP.some(p=>p.call&&p.path)?1.5:.12;if(botOn)RUN.wait=Math.min(RUN.wait,.1)}
function runSteps(steps,then,nm,gid){RUN={sc:null,gid,q:steps.slice(),then,t:0,last:null,nm};feed()}
function updRun(dt){const R=RUN;if(modal&&['guest','order','hand','hook','lost'].includes(modal.k)&&(modal.sel||modal.w))modal.ft+=dt;/* 이야기 밖에서 연 손님 창에서도 얼굴이 바뀌게 */if(!R)return;R.t+=dt;if(R.pw){const hot=ART.placeHot(R.pw.id,R.pw.o,L.mode==='P');if(!hot&&clock-R.pt<2.5)return;if(hot){R.place=R.pw;R.pw=0;HOLDP=null;fade=1;VIEW.k=''}if(!R.pgo){R.pgo=1;R.wait=.35}}if(R.np){turnNow(R);R.lt=R.t}else if(R.lv&&R.lv.length&&R.t-(R.lt||0)>1.6){turnTo(R,R.lv.shift(),1);R.lt=R.t}if(R.wait>0){R.wait-=dt;if(R.wait<=0||(!R.place&&!NP.some(p=>p.call&&p.path&&p.path.length))){R.wait=0;feed()}}
 if(modal&&modal.k==='play'){const q=modal.P;q.upd(dt);if(q.snd){tale(q.snd);q.snd=''}if(q.done){modal={k:'hush'};feed()}}
 if(modal&&modal.k==='choose'){const m=modal;if(m.sel>=0)m.ft+=dt;if(m.go){m.go.t+=dt;if(m.go.t>1.15)pickDone(m.go.i)}if(m.hw){m.hw.t+=dt;if(!m.hw.s&&m.hw.t>.34){m.hw.s=1;SND.sfx('catch');SND.sfx('note',m.hw.h==='tap'?5:3)}if(m.hw.t>.95)pickDone(m.hw.i)}}}
function feed(){const R=RUN;if(!R)return;modal=null;if(R.kn&&R.last0)R.kn=0;R.last0=1;const s=R.q.shift();if(R.sc&&R.place&&s){const id=R.sc.id;if((id==='d23_side'&&R.place.id==='sibs'||id==='d23_face'&&R.place.id==='across')&&!R.q.length&&s.k!=='say')turnTo(R,AHEAD[id]);else if(id==='d1_bus'&&R.place.id==='bus'&&R.place.o.v==='ride'&&!R.q.length)turnTo(R,['bus',{snow:1}],1);/* 마지막 말: 차가 서고 정류장 */else if(id==='d1_box'&&R.place.id==='shed'&&s.k==='say'&&s.t.startsWith(BOXOUT))turnTo(R,AHEAD[id],1);turnNow(R)}if(SND.story)SND.story(s);if(!s){endRun();return}
 if(s.k==='pick'){keepSeen();if(R.onPick){R.onPick(s);return}modal={k:'choose',s,t0:clock,sel:-1,ft:0,who:R.last&&R.last!=='me'?R.last:(R.sc&&R.sc.who[0])||'me'};if(s.ui==='hand'&&R.sc)handWho(modal,R.sc.id);return}
 if(s.k==='cook'||s.k==='play'){const Q=ST();if(s.k==='cook'&&s.lend&&!s.lent&&Object.keys(s.need||{}).some(c=>inv(c)<=0)){s.lent=1;R.q.unshift(s);push(s.lend,feed);return}
  const G=window.TBPlay&&window.TBPlay.open(s.id,s.k==='cook',s.k==='cook'?Q.COOK[s.id].tip:Q.PLAY[s.id],L,{snow:S.day<9,day:S.day});if(!G){feed();return}modal={k:'play',P:G};return}
 if(s.k==='cue'){if(s.id==='bgm_off'||s.id==='bgm_on'){R.bgm=s.id==='bgm_off'?1:0;if(SND.tick)SND.tick();else SND.bgm(!R.bgm&&!SND.muted,SND.mode);feed();return}const BG=bgOf(s.id);
  if(s.id==='bojagi_turn'){modal={k:'turn',sd:0,fl:-9,t0:clock,then:feed};return}
  if(s.id==='chapter_end'){S.ev.chEnd=1;feed();return}
  if(BG){R.bg0=R.bg0===undefined&&s.id==='photo_old'?R.place||null:R.bg0;R.place={id:BG[0],o:BG[1],t0:clock};fade=1;tale(s.id);push({k:'cue',id:'bg',dur:BG[2]},()=>{if(R.bg0!==undefined&&s.id==='photo_old'){R.place=R.bg0;delete R.bg0;fade=1;VIEW.k=''}feed()});return}
  if(s.id==='flower_road'){flowerRoad();tale(s.id);push({k:'cue',id:'bg',dur:4},feed);return}
  if(s.id==='leave'){push({k:'cue',id:'bg',dur:R.lv?4.2:.1},feed);return}
  if(s.id==='gate_open'){tale(s.id);if(S.mk)S.mk.fe=1;R.place=yardNow();fade=1;push({k:'cue',id:'bg',dur:2.2},feed);return}
  tale(s.id);if(CUE[s.id]||CAP[s.id])push({k:'cue',id:s.id,dur:CUE[s.id]||1.3,cap:CAP[s.id]},feed);else feed();return}
 if(s.k==='say'||s.k==='act'||s.k==='note'||s.k==='beat'){const fold=s.k==='note'&&R.pk!=='note';R.pk=s.k;push(fold?Object.assign({},s,{fold:1}):s,feed)}else feed()}
function pickDone(i){if(modal&&modal.cb){const f=modal.cb;modal=null;SND.sfx('happy');f(i);return}const R=RUN;if(!R||!R.sc)return;if(R.sc.id==='d23_spoon'&&R.place&&R.place.id==='feast'&&i>0){/* 첫 숟갈을 받은 사람이 그림에서도 받는다 */turnTo(R,['feast',Object.assign({},R.place.o,{got:i})])}{const s=R.sc.steps[R.sc.steps.length-1]||{},o=(s.opts||[]).find(o=>o.i===i)||{},w=o.to&&o.to!=='me'?o.to:R.sc.who.find(w=>w!=='me')||'me';S.ev.pic={d:S.day,w:faceOf(w,R.sc.id),it:o.item||(R.sc.steps.some(q=>q.k==='cook')?'dish':'')}}   // 오늘의 그림 = 오늘 고른 일
 const r=ST().choose(S,R.sc.id,i);adopt(r);save();R.q=r.steps.slice();R.onPick=null;SND.sfx('happy');modal={k:'hush'};feed()}
function endRun(){const R=RUN;RUN=null;modal=null;keepSeen();if(R.bgm&&!SND.tick)SND.bgm(!SND.muted,SND.mode);if(R.place||R.mk&&S.scene!=='market'){fade=1;VIEW.k=''}
 if(R.sc&&!(S.ev.pic&&S.ev.pic.d===S.day)&&R.last&&R.last!=='me'&&S.scene!=='night')S.ev.pw={d:S.day,w:faceOf(R.last,R.sc.id)};
 if(R.sc){const r=ST().finish(S,R.sc.id);adopt(r);applyFx(r.fx);holdPlace(R);if(HOLDP)fade=0;if(/_frost$/.test(R.sc.id))frostTold();save()}
 if(R.sc&&/_win_/.test(R.sc.id)&&knockAsk(R))return;
 if(R.sc)syncHere(1);for(const p of NP)if(p.call){p.call=0;p.say=0;if(p.temp)goTo(p,VIEW.x+(p.x<VIEW.x+L.W*.3?-60:L.W+60),p.y,()=>{p.dead=1});else goTo(p,p.hx,p.hy)}
 pumpT=.45;if(R.then)R.then()}
// 심은 말에 물 주기: 불 켜진 창을 본 밤에만. 두드리면 손이 쑥 나오고, 하나 쥐여 주면 답을 쥐고 나온다. 그냥 가도 된다
function knockAsk(R){const Q=ST(),k=Q&&Q.knock&&Q.knock(S);if(!k||!SELL.some(t=>inv(t)>0))return false;const back=()=>{RUN=null;modal=null;fade=1;VIEW.k='';syncHere(1);pumpT=.45;if(R.then)R.then()},run=(st,then)=>{RUN={sc:null,gid:'win',q:st.slice(),then,t:0,last:null,place:R.place,win:k};feed()};
 RUN={sc:null,q:[],t:0,last:null,place:R.place};modal={k:'choose',s:{opts:[{i:1,t:'창문을 똑똑 두드린다'},{i:2,t:'그냥 지나간다'}]},t0:clock,sel:-1,ft:0,who:'me',cb:i=>{if(i!==1){back();return}tale('knock');run(k.steps,()=>{RUN={sc:null,q:[],t:0,last:null,place:R.place,win:k};modal={k:'hand',sel:'',ft:0,t0:clock,cb:t=>{if(!t){back();return}const g=Q.give(S,t);adopt(g);applyFx(g.fx);SND.sfx('happy');save();k.hold=k.gift;k.t0=0;run(g.steps,()=>{RUN={sc:null,q:[],t:0,last:null,place:R.place};fade=0;giftCard(k.gift,'',back)})}}})}};return true}
function drawWin(k,near){const P2=L.mode==='P',z=P2?1.6:1.15,w=164*z,h=112*z,x=Math.round((L.W-w)/2),y=Math.round(L.H*(P2?.312:.255)),c=ART.itemC('litwin'),a=ART.itemC('arm_'+k.at);if(!c||!a)return;occlude(x,y,w,h);tint(.35,P.ink);lx.drawImage(c,x,y,w,h);const T=near?1:Math.min(1,Math.max(0,(clock-(k.t0||(k.t0=clock))-.5)/.35)),ax=x+w*.42,ay=y+h*.42+Math.round(Math.sin(clock*2.2)*1.5);lx.save();lx.beginPath();lx.rect(ax+12*z,0,L.W,L.H);lx.clip();lx.drawImage(a,Math.round(ax-(1-T)*92*z),ay,92*z,56*z);lx.restore();k.px=ax+66*z;k.py=ay+34*z;if(k.hold&&T>=1)ART.item(lx,k.hold,k.px,k.py-8,1)}
function handUI2(m){const F=L.f,P2=L.mode==='P',lock=clock-m.t0<.3,k=RUN&&RUN.win;if(k)drawWin(k,1);if(m.sel&&!lock)hits.push({x:0,y:0,w:L.W,h:L.H,fn:()=>{m.sel='';SND.sfx('ui')},id:'out'});if(m.sel&&k&&k.px)ART.bundle(lx,m.sel,k.px-14,k.py-26,2);cropRow(m,lock,t=>m.cb(t));const bw=L.phone?Math.ceil(84*L.c):70;btn(L.W-bw-8,L.H-(P2?250:158),bw,BH(),'그냥 가기',()=>m.cb(''),{st:'cream',col:P.ink,size:F.s,id:'skip'});strip1(m.sel?'한 번 더 누르면 쥐여 줘요':'손에 무엇을 쥐여 줄까',L.W/2,L.H-F.s-(P2?34:10),F.s)}
// 받은 것 하나: 그림이 크게, 이름 한 줄. 누르면 닫힌다
function giftCard(id,w,then){modal={k:'gift',id,w,t0:clock,then};SND.sfx('coin')}
function giftUI(m){const F=L.f,P2=L.mode==='P',e=Math.min(1,(clock-m.t0)/.25),c=ART.itemC(m.id),z=P2?3:2.4,W=P2?230:190,H=Math.round(P2?200:150),x=Math.round((L.W-W)/2),y=Math.round(L.H*(P2?.34:.24)+(1-e)*14),cy=y+(H-LH(F.m))/2;tint(.3,P.ink);panel(x,y,W,H,'paper');for(let i=0;i<8;i++){const a=i*.785+clock*.3;lx.fillStyle='#f3d98f';for(let q=52;q<66;q+=5)lx.fillRect(Math.round(x+W/2+Math.cos(a)*q)-2,Math.round(cy+Math.sin(a)*q*.75)-2,4,4)}if(c)ART.item(lx,m.id,x+W/2,cy+Math.round(Math.sin(clock*2.4)*2),Math.min(z,(W-40)/c.width));tx((ST().ITEM||{})[m.id]||'',x+W/2,y+H-LH(F.m)-8,F.m,P.ink,'center');if(m.w){ART.face(lx,m.w,x+8,y+8,40)}if(clock-m.t0>.4)hits.push({x:0,y:0,w:L.W,h:L.H,fn:()=>{const f=m.then;modal=null;SND.sfx('ui');if(f)f()},id:'giftok'})}
// 문고리에 걸어 두기: 저녁에 하나. 답은 다음 날 울타리에 온다. 안 걸어도 아무 말이 없다
const hooksNow=()=>{const Q=ST();return S.scene==='night'&&S.ev.ni===S.day&&Q&&Q.hooks&&(SELL.some(t=>inv(t)>0)||lostNow())?Q.hooks(S):null};
// 누구 거지: 비에 떠내려온 물건 셋. 톡 누르면 뒤집힌다. 저녁엔 어느 집 문고리에 걸지 고른다. 맞고 틀림은 말하지 않는다
const lostNow=()=>{const Q=ST();return Q&&Q.lost&&S?Q.lost(S):null};
function lostOpen(i,h){const l=lostNow();if(!l)return false;modal={k:'lost',ids:l.left,i:Math.max(0,typeof i==='string'?l.left.indexOf(i):i||0),sd:0,fl:-9,h:h||null,w:'',done:0,t0:clock};SND.sfx('ui');return true}
function flipDraw(m,ids,cx,cy,w,h){const q=Math.min(1,(clock-m.fl)/.28),sd=q<.5?1-m.sd:m.sd,sx=Math.max(.06,Math.abs(Math.cos(q*Math.PI)));lx.save();lx.translate(cx,cy+Math.round(Math.sin(clock*2)*2));lx.scale(sx,1);ART.fit(lx,ids[sd],0,0,w,h);lx.restore()}
function flip(m){if(clock-m.fl<.28)return;m.sd=1-m.sd;m.fl=clock;m.sn=1;SND.sfx('plant')}
function lostUI(m){const F=L.f,P2=L.mode==='P',cx2=L.W/2,lock=clock-m.t0<.35,id=m.ids[m.i],bh=BH();
 if(m.go){gateUI(m,m.h.homes,lock,(x,y)=>ART.fit(lx,id+'_f',x,y+24,50,50),w=>{if(m.w===w){const r=ST().hang(S,w,id);adopt(r);applyFx(r.fx);save();SND.sfx('happy');m.done=clock}else{m.w=w;m.ft=0;SND.sfx('plant')}});
  if(m.done){if(clock-m.done>1.5){modal=null;fade=.5}return}
  const z=P2?72:56,x=L.W-z-8,y=L.H-z-(P2?80:8);if(!m.w){ART.slot(lx,x,y,z,z,false);ART.fit(lx,id+'_f',x+z/2,y+z/2,z-14,z-14)}
  btn(8,8,E(66),bh,'다시 보기',()=>{m.go=0;m.w='';m.t0=clock;SND.sfx('ui')},{st:'cream',col:P.ink,size:F.s,id:'lob'});strip1(m.w?'한 번 더 누르면 걸어요':'어느 집 문고리에 걸어 둘까',cx2,L.H-F.s-(P2?34:10),F.s);return}
 tint(.5,P.ink);const n3=m.ids.length>1,bw=P2?Math.min(L.W-32,264):Math.min(250,L.W*.4),hh=P2?Math.min(230,L.H*.29):Math.min(176,L.H-150),bx=Math.round(cx2-bw/2),by=Math.round(P2?L.H*.2:10),mx=cx2;occlude(bx,by,bw,hh);area(bw,hh);panel(bx,by,bw,hh,'paper');
 flipDraw(m,[id+'_f',id+'_b'],mx,by+hh/2,bw-54,hh-40);if(!m.sn)ART.icon(lx,'hand',mx+bw*.2,by+hh*.62+Math.round(Math.abs(Math.sin(clock*3))*-5),2);
 if(!lock)hits.push({x:bx,y:by,w:bw,h:hh,fn:()=>flip(m),id:'flip'});const z=P2?60:Math.max(46,Math.min(56,bh+4)),ya=by+hh+8;
 if(n3){const g=8,W=m.ids.length*(z+g)-g;m.ids.forEach((d,i)=>{const x=Math.round(mx-W/2+i*(z+g));ART.slot(lx,x,ya,z,z,i===m.i);ART.fit(lx,d+'_f',x+z/2,ya+z/2,z-16,z-16);if(!lock)hits.push({x:x-3,y:ya-3,w:z+6,h:z+6,fn:()=>{m.i=i;m.sd=0;m.fl=-9;SND.sfx('ui')},id:'lo'+i})})}
 const bs=[];if(m.h&&ALLEY())bs.push(['문고리로',()=>{m.go=1;m.w='';m.ft=0;m.t0=clock;fade=.6;SND.sfx('ui')},'lgo','green']);if(m.h&&SELL.some(t=>inv(t)>0))bs.push(['채소 걸기',()=>{modal={k:'hook',h:m.h,w:'',sel:'',ft:0,t0:clock};fade=.6;SND.sfx('ui')},'lveg']);bs.push([m.h?'그냥 두기':'내려놓기',()=>{modal=null;SND.sfx('ui')},m.h?'hkx':'lox']);
 const w1=Math.min(E(74),Math.floor((L.W-16)/bs.length)-10),yb=ya+(n3?z+(P2?16:10):4);bs.forEach(([t,f,d,st],i)=>btn(Math.round(mx+(i-(bs.length-1)/2)*(w1+10)-w1/2),yb,w1,bh,t,f,{st:st||'cream',col:st?undefined:P.ink,size:F.s,id:d}));
 strip1('누르면 뒤집어 봐요',cx2,L.H-F.s-(P2?34:10),F.s)}
// 바꾸러 온 손님(3일 → 23일)과 안 파는 것 하나(8일). 손님·귀퉁이는 장터 그림 위에 얹는다
const PR=()=>{const Q=ST();return Q&&Q.props&&S&&S.day?Q.props(S):{}};
const CORN=()=>{const M=mkMap();return [M.tc-92,M.ty+140]};
function swapNow(m){const Q=ST(),w=Q.swap&&Q.swap(S);if(!w)return false;m.sw=1;SND.sfx('ui');runSteps(w.steps,()=>{m.sw=2},w.look,'twig');RUN.onPick=s=>{s.big=['guest_twig',{p:'give'}];modal={k:'choose',s,t0:clock,sel:-1,ft:0,who:'guest',cb:i=>{const r=Q.swapPick(S,i);adopt(r);applyFx(r.fx);save();feed()}}};return true}
function swapBackNow(m){const Q=ST(),b=Q.swapBack&&Q.swapBack(S);if(!b)return false;adopt(b);save();m.sw=1;runSteps(b.steps,()=>{m.sw=2},b.look,'twig');return true}
// 23일 한 상 가운데(저녁엔 빈 상 위)에 개나리
// 12일에 뿌리에 딸려 나온 옛 숟가락: 23일 상 위에 말없이 놓여 있다
// 13일 밤의 사진은 아직 젖어 있다: 다 온 그림을 한 번 뭉개 두었다가 얼굴 줄에 덮는다(누구인지는 14일에 말려야 보인다)
const WETC={};
function wetPhoto(){const P2=L.mode==='P',q=ART.placeQ||1,w=Math.round((P2?324:446)*q),h=Math.round((P2?344:238)*q),x=Math.round((L.W-w)/2),y=Math.round((L.H-h)/2),k=w+'_'+h,mk=(a,b)=>{const m=document.createElement('canvas');m.width=a;m.height=b;return m};let C=WETC[k];
 if(!C){const m=mk(w,h),g=m.getContext('2d'),n=P2?9:10,B=[];for(let i=0;i<n;i++){const u=(i+.5)/n,bx=w*(P2?.18+.32*(i%3)+.05*Math.sin(i*2):.07+.86*u),by=h*(P2?.26+.25*Math.floor(i/3)+.03*Math.sin(i*4):.5+.15*Math.sin(i*2.4)),rx=w*(P2?.135:.052)+(i*7%5)*2,ry=h*(P2?.105:.27)+(i*5%4)*3;B.push([bx,by,rx,ry])}/* 만석·미경 자리는 꼭 젖어 있다(그날 밤에 처음 보인다) */B.push([w*.265,h*.24,w*(P2?.085:.06),h*(P2?.1:.21)],[w*.382,h*.24,w*(P2?.085:.06),h*(P2?.1:.21)]);for(let i=0;i<B.length;i++){const [bx,by,rx,ry]=B[i];for(let v=-ry;v<ry;v+=2){const z=1-Math.pow(Math.abs(v)/ry,3),l=rx*Math.pow(Math.max(0,z),.4)+3*Math.sin(v*.13+i);g.fillRect(Math.round(bx-l),Math.round(by+v),Math.round(l*2),2)}}C=WETC[k]={m,s:mk(Math.ceil(w/13),Math.ceil(h/13)),c:mk(w,h)}}
 const {m,s,c}=C,g=c.getContext('2d');s.getContext('2d').drawImage(lx.canvas,x,y,w,h,0,0,s.width,s.height);g.globalCompositeOperation='copy';g.drawImage(m,0,0);g.globalCompositeOperation='source-in';g.imageSmoothingEnabled=true;g.drawImage(s,0,0,w,h);g.globalCompositeOperation='source-atop';g.fillStyle='rgba(206,190,160,.3)';g.fillRect(0,0,w,h);lx.drawImage(c,x,y)}
function feastSpoon(pl){if(S.day!==23||pl.o.v==='evening')return;const c=window.TBFeel&&TBFeel.spoon&&TBFeel.spoon();if(!c)return;const P2=L.mode==='P',q=ART.placeQ||1,[x,y]=P2?[238,650]:[262,237],w=Math.round(c.width*.5*q),h=Math.round(c.height*.5*q);lx.drawImage(c,Math.round(L.W/2+(x-(P2?195:320))*q-w/2),Math.round(L.H/2+(y-(P2?422:180))*q-h/2),w,h)}
function feastTwig(pl){const t=PR().twig;if(!t||t.at!=='table')return;const P2=L.mode==='P',q=ART.placeQ||1,[x,y]=pl.o.v==='evening'?(P2?[128,506]:[150,242]):(P2?[244,580]:[368,236]);ART.prop(lx,'twig_table',{st:t.stage},L.W/2+(x-(P2?195:320))*q,L.H/2+(y-(P2?422:180))*q,.47*q)}
const cornerNow=()=>{const Q=ST();return Q&&Q.corner&&S.mk&&!S.mk.kind?Q.corner(S):null};
function cornerVisit(m){const Q=ST(),v=m.vs!==2&&Q&&Q.visit&&Q.visit(S);if(!v)return;m.vs=1;m.vt=clock;runSteps(v.steps,()=>{m.vs=2;m.vt=clock;if(v.id==='hoe'){SND.sfx('coin')}else SND.sfx('happy')})}
function mkExtras(){const m=S.mk;if(!m||S.scene!=='market'||m.kind==='feast')return;drawBench();const M=mkMap(),[x,y]=CORN(),pr=PR(),ck=clock,md=ST()&&ST().market(S)||{},sh=md.corner,tw=pr.twig&&pr.twig.at==='stall'?pr.twig.stage:-1;
 if(m.sw===1&&RUN&&BIG!=='guest')ART.who(lx,'twiglady',M.tc+12,M.ty+198,0,0,null,{});
 if(S.day===8&&(sh||m.ph==='prep'&&m.k0||tw>=0)){if(!sh)ART.prop(lx,'corner_empty','',x,y,.5);else if(sh==='button')m.vs?ART.prop(lx,'magpie_corner',Math.floor(ck*1.5)%5===0?1:Math.floor(ck*3)%7===0?2:0,x,y,.5):ART.prop(lx,'corner_button','',x,y,.5);else if(m.vs===1)ART.prop(lx,'corner_empty','',x,y,.5);else{ART.prop(lx,'corner_hoe','',x,y,.5);if(m.vs===2&&ck%2.6<.5)ART.spark(lx,x+9,y-24,3)}
  if(tw>=0)ART.prop(lx,'twig_stall',{st:tw,bare:1},x+15,y-10,.42)}
 else if(tw>=0)ART.prop(lx,'twig_stall',{st:tw},x,y,.5);
 if(m.vs===1&&sh==='hoe')ART.who(lx,'grinder',x+6,M.ty+186,1,0,null,{});if(m.vs&&sh==='button'&&(m.vs===1||ck-m.vt<14))ART.prop(lx,'kids_crowd','',x+8,M.ty+190,.42);
 if(m.ph==='prep'&&m.k0&&!modal&&!RUN&&cornerNow())ART.icon(lx,'hand',x-6,y-46+Math.round(Math.abs(Math.sin(ck*3))*-5),2)}
function cornerUI(m){const F=L.f,P2=L.mode==='P',cx2=L.W/2,lock=clock-m.t0<.35,bh=BH(),z=P2?132:112,g=14,y=Math.round(L.H*(P2?.36:.24)),n=m.items.length;tint(.45,P.ink);
 m.items.forEach((d,i)=>{const x=Math.round(cx2+(i-(n-1)/2)*(z+g)-z/2),on=m.sel===d;panel(x,y-(on?6:0),z,z,on?'gold':'paper');ART.fit(lx,d==='hoe'?'hoe':d,x+z/2,y+z/2-(on?6:0)+(on?Math.round(Math.sin(clock*4)*2):0),z-50,z-50);if(!lock)hits.push({x:x-4,y:y-8,w:z+8,h:z+14,fn:()=>{if(m.sel!==d){m.sel=d;SND.sfx('plant');return}const q=ST().cornerPut(S,d);adopt({S:q});save();SND.sfx('happy');modal=null},id:'cn-'+d})});
 btn(Math.round(cx2-E(37)),y+z+16,E(74),bh,'비워 두기',()=>{modal=null;SND.sfx('ui')},{st:'cream',col:P.ink,size:F.s,id:'cnx'});strip1(m.sel?'한 번 더 누르면 올려 둬요':'안 파는 내 물건 하나를 올려 둘까',cx2,L.H-F.s-(P2?34:10),F.s)}
function cornerOpen(){const c=cornerNow();if(c){modal={k:'corner',items:c.items,sel:'',t0:clock};SND.sfx('ui')}}
// 18일: 셋이 제 물건을 끼고, 꽂고, 들고 나왔다. 글 없이 그림만 한 번
function carryNow(m){const c=(ST().market(S)||{}).carry;if(!c||m.cy)return false;m.cy=1;save();modal={k:'carry',t0:clock};return true}
function carryUI(m){const P2=L.mode==='P',W=Math.min(L.W-12,P2?380:450),H=P2?210:238,x=Math.round((L.W-W)/2),y=Math.round((L.H-H)/2),T=clock-m.t0;tint(.35,P.ink);occlude(x,y,W,H);panel(x,y,W,H,'paper');['carry_rglove','carry_tag','carry_tub'].forEach((id,i)=>{const e=Math.min(1,Math.max(0,(T-i*.35)/.3));if(e>0){lx.globalAlpha=e;ART.fit(lx,id,x+W*(i+.5)/3,y+H/2+(1-e)*12+Math.round(Math.sin(clock*2+i)*1.5),W/3-6,H-24);lx.globalAlpha=1}});tx('돌아온 물건을 들고 장에 나왔다',L.W/2,y+E(6),L.f.m,P.ink,'center');if(T>1.3){hits.push({x:0,y:0,w:L.W,h:L.H,fn:()=>{modal=null;SND.sfx('ui')},id:'cy'});if(clock%1.2<.8)tx('누르면 이어져요',L.W/2,y+H-E(6)-LH(L.f.s),L.f.s,P.ink,'center')}}
// 9일 보자기: 돌려서 매듭을 보고, 뚜껑을 본 다음에 말이 이어진다
function turnUI(m){const F=L.f,P2=L.mode==='P',cx2=L.W/2,z=P2?Math.min(L.W-40,300):Math.min(250,L.H-90),y=Math.round(L.H*(P2?.36:.44));tint(.5,P.ink);flipDraw(m,['bojagi_knot','bojagi_lid'],cx2,y,z,z);if(clock-m.t0>.5&&clock-m.fl>.5)ART.icon(lx,'hand',cx2+z*.26,y+z*.2-Math.round(Math.abs(Math.sin(clock*3))*5),2);
 if(clock-m.t0>.4)hits.push({x:0,y:0,w:L.W,h:L.H,fn:()=>{if(clock-m.fl<.45)return;if(m.sd){SND.sfx('happy');modal={k:'hush'};m.then()}else flip(m)},id:'turn'});strip1(m.sd?'눌러서 풀어요':'눌러서 돌려 봐요',cx2,L.H-F.s-(P2?40:12),F.s)}
// 14일 낮: 물이 빠진 자리에서 처음 본다. 저녁에는 한 줄만. 둘 다 한 번씩
function lostFind(){if(S.ev.lo1)return false;const l=lostNow();if(!l)return false;S.ev.lo1=1;save();if(!l.steps.length)return false;runSteps(l.steps,()=>lostOpen(0));return true}
function lostEve(){if(S.ev.lo2)return false;const l=lostNow();if(!l||!l.eve.length)return false;S.ev.lo2=1;runSteps(l.eve);return true}
// 다른 집에 건 물건은 이웃이 옮겨 놓았다(그림: 임자 집 문고리)
function movedNow(){const Q=ST();if(!Q||!Q.moved||S.ev.mv===S.day)return false;const a=Q.moved(S);if(!a)return false;S.ev.mv=S.day;save();runSteps(a.steps);if(RUN)RUN.door=a;return true}
// ── 밤 골목의 세 집 대문. 고리 자리는 그림이 알려 준다(FarmArt.GATES). 휴대폰은 고른 집이 가운데 오게 골목이 올라간다
const ALY={y:0};
function gates(){const A=window.FarmArt,P2=L.mode==='P',[W,H]=P2?[440,940]:[800,450],q=Math.max(1,L.W/W,L.H/H);return (A.GATES&&A.GATES[P2?'phone':'pc']||[]).map(g=>({w:g.home,x:L.W/2+(g.x-W/2)*q,y:L.H/2+(g.y-H/2)*q-ALY.y,q}))}
const alleyX=()=>{const [W,H]=L.mode==='P'?[440,940]:[800,450];return Math.max(0,Math.floor((H*Math.max(1,L.W/W,L.H/H)-L.H)/2))};   // 골목 그림이 화면 위아래로 넘치는 만큼(이만큼까지만 밀어야 아래가 비지 않는다)
function alleyDy(){const w=modal?modal.w:RUN&&RUN.door&&RUN.door.to;let to=0;if(w&&!(modal&&modal.k==='lost')){if(L.mode==='P'){const g=gates().find(g=>g.w===w);if(g)to=Math.max(0,Math.min(150,g.y+ALY.y-L.H*.46))}else if(modal&&!modal.done)to=40}to=Math.min(to,alleyX());ALY.y=Math.min(ALY.y,alleyX());ALY.y+=(to-ALY.y)*.16;if(Math.abs(to-ALY.y)<1)ALY.y=to;return ALY.y}
const gateRing=(x,y,q)=>{const r=(19+Math.sin(clock*5)*1.6)*q;lx.fillStyle='#fff3d6';for(let u=0;u<40;u++){if(u%10>6)continue;const a=(u/40+.02)*6.283;lx.fillRect(Math.round(x+Math.cos(a)*r)-1,Math.round(y-2+Math.sin(a)*r)-1,3,3)}};
// 고른 집에 물건을 건다: draw(x,y) 는 고리 아래에 그리는 일
function gateUI(m,homes,lock,draw,tap){for(const g of gates()){if(!homes.includes(g.w))continue;const on=m.w===g.w,nm=NM(g.w),w=tw(nm,L.f.s)+14;tag(Math.round(g.x-12*g.q-w/2),Math.round(g.y+(L.mode==='P'?50:-88)*g.q),nm,on?'green':'red');if(on){if(!m.done)gateRing(g.x,g.y,g.q);const e=m.done?1:Math.min(1,m.ft/.3),sw=m.done?Math.sin(Math.min(3,clock-m.done)*6)*Math.max(0,3-(clock-m.done)*2):0;draw(g.x+sw,g.y+(1-e)*30)}
  if(!lock&&!m.done){const r=Math.min(104*g.q,L.W/2);hits.push({x:Math.max(0,g.x-10-r*.72),y:g.y-90*g.q,w:r*1.44,h:166*g.q,fn:()=>tap(g.w),id:'hk-'+g.w})}}}
function drawDoor(a){tint(.14,'#f2c9a0');const g=gates().find(g=>g.w===a.to);if(!g)return;ART.fit(lx,a.id+'_f',g.x+Math.sin(clock*2)*1.5,g.y+24,54,54);gateRing(g.x,g.y,g.q)}
function hookUI(m){const F=L.f,P2=L.mode==='P',cx2=L.W/2,lock=clock-m.t0<.35,done=m.done;
 if(m.sel&&!lock&&!done)hits.push({x:0,y:0,w:L.W,h:L.H,fn:()=>{m.sel='';m.ft=0;SND.sfx('ui')},id:'out'});
 gateUI(m,m.h.homes,lock,(x,y)=>{const t=done?m.hung:m.sel;if(t)ART.bundle(lx,t,x-14,y,2)},w=>{m.w=w;m.sel='';SND.sfx('plant')});
 if(done){if(clock-done>1.5){modal=null;fade=.5}return}
 if(m.w)cropRow(m,lock,t=>{const r=ST().hang(S,m.w,t);adopt(r);applyFx(r.fx);save();SND.sfx('happy');m.done=clock;m.hung=t});
 const bw=L.phone?Math.ceil(84*L.c):70;btn(8,8,bw,BH(),'그냥 두기',()=>{modal=null;fade=.5;SND.sfx('ui')},{st:'cream',col:P.ink,size:F.s,id:'hkx'});
 strip1(!m.w?'어느 집 문고리에 걸어 둘까':m.sel?'한 번 더 누르면 걸어요':'무엇을 걸어 둘까',cx2,L.H-F.s-(P2?34:10),F.s)}
// 아침 울타리에 걸린 답
// 씨가 똑 떨어졌는데 밭이 비면, 아침 마루에 씨앗 봉지 하나(빈 밭만 보다 끝나는 날이 없게)
const seedN=()=>SEEDS.reduce((a,k)=>a+S.seeds[k],0),bareN=()=>S.plots.filter(p=>p.s<2).length;
function seedBag(){const d=S.day;if(banner>0||d<4||d>21||S.ev.sb===d||seedN()>0||bareN()<4)return;S.ev.sb=d;if(d%2)S.seeds.yeolmu+=4;else{S.seeds.sangchu+=2;S.seeds.jjokpa+=2}const h=FM().spot.maru;SND.sfx('coin');puff(h.x,h.y-6,10,[P.coin,P.white],16,12);pop(h.x,h.y-30,'씨앗 봉지',P.coin,6);save()}
function fenceReply(){const Q=ST();if(!Q||!Q.reply||S.ev.rp===S.day)return false;S.ev.rp=S.day;const a=Q.reply(S);if(!a)return false;adopt(a);applyFx(a.fx);save();const go=()=>giftCard(a.item,a.w,null);if(a.steps.length)runSteps(a.steps,go);else go();return true}
function toast(s){const x=plyr&&S.scene!=='night'?plyr.x:VIEW.x+L.W/2,y=plyr&&S.scene!=='night'?HEAD(plyr,22):VIEW.y+L.H*.4;pop(x,y,s,P.coin,6)}
function applyFx(fx){for(const f of fx||[]){if(f.k==='open'){S.ev['o_'+f.id]=1;if(f.id==='row3'&&S.plots.length===12)for(let i=0;i<6;i++)S.plots.push(Object.assign({},PLOT0));if(f.id==='kitchen')toast('부엌이 열렸다')}
 else if(f.k==='item'){S.it=S.it||{};S.it[f.id]=f.n||1}else if(f.k==='gave'){if(S.it)delete S.it[f.id]}
 else if(f.k==='take'){for(let i=0;i<(f.n||1);i++)takeInv(f.c)}
 else if(f.k==='memo'){noteGlow=clock+5;S.ev.memoN=f.id;setTimeout(()=>{if(ov&&S)toast('공책에 적었다')},300)}
 else if(f.k==='rel'){const p=NP.find(q=>q.w===f.w);if(p)p.sp=clock}}}
let noteGlow=0;
// 서리 이야기를 들으면 비닐을 꺼내 주고, 덮을 틈을 준다(덮고 나서 다시 마루에 앉으면 밤)
function frostTold(){const d=S.day;S.ev[d+'f']=1;if(!S.ev.vin){S.ev.vin=1;S.vinyl+=8}else if(d===6)S.vinyl=Math.max(S.vinyl,6);if(S.plots.some(p=>p.s===2&&p.c!=='gamja'&&!mature(p)&&!p.cv)){S.ev.eve=S.ev.sd=0;setTimeout(()=>{if(ov&&S)toast('어린 싹을 눌러 비닐을 덮자')},200)}}
// 때마다 다음 장면을 묻는다. 말하기·구경은 해를 움직이지 않는다
const idle=()=>!DLG.length&&!modal&&!RUN;
// 지금 그 자리에 가면 시작하는 장면(부엌). 없으면 null
const waitScene=()=>{if(!ST()||S.scene!=='field'||S.ev.eve===S.day)return null;const s=nx({slot:'day',f:S.f,at:'kitchen'},k=>k!=='K'&&(S.f<1||k==='D'));return s&&s.wait?s:null};
// ───────── 저녁은 장면 둘까지. 낮 장면은 셋으로 나뉜다: E 마루에 앉은 뒤에 봐도 됨 · C 못 봤으면 다음 날 낮으로 · D 나머지, 그날 낮에 꼭(부엌일 포함) · K 어제서 넘어온 것(아침에 저절로 틀지 않고 그 사람 머리 위 표시. 오늘은 D 처럼 꼭)
const EVE={4:['seed'],7:['knee'],10:['paper'],12:['radio'],14:['photo'],15:['relay'],16:['ssuk'],19:['upside'],21:['seat'],22:['dish'],24:['plant']},
 CAR={5:['egg','tteok'],6:['bomdong'],9:['jjokpa'],10:['bento','doyun'],11:['yeolmu','nose'],14:['mine','class','half'],16:['friends','alone'],21:['beomuri','sign']};   // 다음 날로 넘어갈 수 있는 장면(CAR)의 글에는 '어제'를 쓰지 않는다
const kOf=e=>{if(e.d<S.day)return MARKET(S.day)?'D':'K';const n=e.id.slice(e.id.indexOf('_')+1);return e.s!=='day'?'D':(EVE[e.d]||[]).includes(n)?'E':(CAR[e.d]||[]).includes(n)?'C':'D'},satD=()=>S.ev.sd===S.day||S.ev.eve===S.day;
// 고른 갈래만 남기고 이야기 편에 다음 장면을 묻는다
function nx(ctx,keep){const Q=ST(),sc=S.ev.sc||[],B=Q._.SC.filter(e=>e.d===S.day||S.due.some(x=>x[1]===e.n)).filter(e=>!sc.includes(e.n)&&!keep(kOf(e),e)).map(e=>e.n),s=Q.next(B.length?Object.assign({},S,{ev:Object.assign({},S.ev,{sc:sc.concat(B)})}):S,ctx);return s}
// 마치기 전에 꼭 볼 장면(없으면 null). 있으면 마치기 자리에 그 사람 얼굴이 뜬다
const mustNow=()=>!ST()||S.scene!=='field'||S.ev.mo!==S.day||satD()?null:nx({slot:'day',f:1,at:'kitchen'},k=>k==='D'||k==='K');
const askW=s=>s.who.find(w=>!['halmae','guest'].includes(w)&&s.steps.some(q=>q.k==='say'&&q.w===w&&!q.far&&!q.tel));
// 머리 위 표시: 넘어온 장면은 아침부터, 오늘 것은 해가 다 기운 뒤에
let MARKS=[];function marksUp(){const o=[];if(ST()&&S.scene==='field'&&S.ev.mo===S.day&&!satD()&&!callNow()){const got=[];for(let i=0;i<7;i++){const s=nx({slot:'day',f:1},(k,e)=>!got.includes(e.id)&&!e.wait&&(k==='K'||S.f>=1&&k!=='E'));if(!s)break;got.push(s.id);const w=askW(s);if(!o.some(m=>m.w?m.w===w:!w&&m.at===s.at))o.push({id:s.id,w,at:s.at})}}
 for(const p of NP)if(p.wait&&!o.some(m=>m.w===p.w)&&!(CALL&&CALL.w===p.w))p.wait=0;MARKS=o;for(const m of o)m.p=m.w?callNP(m):Object.assign({ph:1},spotOf(m.at,0))}
function markGo(m){const p=m.w?callNP(m):spotOf(m.at,0),x=p.path&&p.hx!=null?p.hx:p.x,go=()=>{const s=ST().scene(S,m.id);CALL=null;MARKS=[];BU.n=1;for(const q of NP)q.wait=0;if(s)runScene(s)};walkTo(x+(plyr.x<x?-34:34),p.y+2,{k:'talk',go});return true}
function mustGo(s){modal=null;SND.sfx('ui');if(s.wait){const k=KDOOR();walkTo((k[0]+k[2])/2,FM().spot.maru.y,{k:'talk',go:()=>{plyr.dir=1;runScene(ST().scene(S,s.id))}});return}markGo({id:s.id,w:askW(s),at:s.at})}
// 장 끝 장면: 좌판을 걷으며 만나는 것이 먼저, 국밥집에 들르는 것은 그 뒤. 비 오는 장의 반가운 둘은 손님 사이에
const mkEnd=()=>nx({slot:'mk2'},(k,e)=>e.s!=='mk2'||e.at!=='soupshop')||ST().next(S,{slot:'mk2'}),mkMid=then=>{const s=nx({slot:'mk2'},(k,e)=>e.d===13&&e.s==='mk2'&&e.id!=='d13_bonggu');if(!s)return false;runScene(s,{then});return true};
function pump(dt){const Q=ST();if(!Q||zz||!idle())return;pumpT-=dt;if(pumpT>0)return;pumpT=.2;if(noSv===1&&S.scene!=='title'){noSv=2;modal={k:'nosave',t0:clock};SND.sfx('nope');return}lampSet();const sc=S.scene,d=S.day,ev=S.ev;let s=null;
 if(sc==='field'||sc==='dawn'){if(ev.mo!==d){s=nx({slot:'morning'},(k,e)=>k!=='K'&&!(sc==='dawn'&&e.at==='road'));const nw=ev.nw!==d?Q.day(S).news:null;if(nw)ev.nw=d;if(s){if(nw)s.steps.unshift(nw)}else{ev.mo=d;save();if(d===24)syncHere(1);if(nw){runSteps([nw]);return}}}
  else if(d>=10&&d<=20&&!ev.pa&&sc==='field'){ev.pa=1;save();runSteps(['>할 쪽파는 혼자 두지 말 것.','나: 쪽파를 왜 혼자 두지 말래요?','순: 말이 많거든. 옆에 열무나 상추를 심어 줘 봐.'].map(t=>Q._.line(t)));return}
  else if(sc==='field'&&d>=22&&d<LAST()&&!MARKET(d)&&ownB('lamp')&&!ev.by_lamp){ev.by_lamp=1;save();runSteps([Q._.line('*간밤에 골목 등이 환했다. 막차 타러 뛰던 지영 씨가 어제는 걸어갔다고 한다.')]);return}
  else if(sc==='field'&&d>=11&&d<=22&&!ev.lw){ev.lw=1;save();runSteps(['순: 이거 네 할머니 긴 물뿌리개다. 창고에 처박혀 있더라.','순: 한 번 기울이면 한 줄이 다 젖어. 허리 좀 펴고 살아.'].map(t=>Q._.line(t)));return}
  else if(fenceReply()||movedNow())return;
  else if(sc==='field'){seedBag();if(!ptr.hold&&!ptr.down&&(!plyr||plyr.tx==null&&!(plyr.act>0))&&lostFind())return;if(callNow()){callNP();return}marksUp();if(satD()||S.f>=1){if(ptr.hold||ptr.down)return;if(plyr&&(plyr.act>0||plyr.tx!=null))return;if(!satD())return;s=nx({slot:'eve'},k=>k!=='C');if(!s&&(ev.eve===d||ev.sd===d)){ev.eve=d;eveT-=.2;if(eveT<=0)endDay();return}}
   else{if(ptr.hold||ptr.down||S.tut<4&&d===1&&S.f<.2||plyr&&(plyr.act>0||plyr.tx!=null))return;if(mg&&mg.st!=='out')return;if(d===24&&!ev.sq&&(ev.sc||[]).includes(2404)&&BY()){ev.sq=1;save();if(buySay('seat'))return}s=nx({slot:'day',f:S.f},k=>k!=='K');const w=s&&waitScene();if(w&&w.id!==s.id)s=null;if(!s)magpieDay()}}}
 else if(sc==='night'){if(ev.ni!==d){if(lampShow()&&buySay('lamp',null,null,{id:'alley',o:{lamp:3},t0:clock}))return;s=nx({slot:'night'},k=>k!=='C');if(!s){ev.ni=d;setTimeout(()=>{if(S&&S.scene==='night'&&!zz)ART.placePrep('room',roomAt('bed').o,L.mode==='P')},1500)}}else if(lostEve())return;else if(!ev.hkl){const h=hooksNow();if(h&&h.steps.length){ev.hkl=1;runSteps(h.steps);return}}}
 else if(sc==='market'&&S.mk){const m=S.mk;if(m.ph==='prep'){if(!m.k0||m.kind==='feast'){s=Q.next(S,{slot:'mk0'});if(!s){if(swapBackNow(m)||carryNow(m))return;m.k0=1;save();if(m.kind==='feast'){feastGo();return}}}}else if(m.ph==='after'&&m.a2){if(swapNow(m))return;s=mkEnd();if(!s){if(m.kind==='feast'){endMarket();return}m.ph='shop';if(!shopWait())modal=shopM();save()}}else if(m.ph==='shop'&&!shopWait())modal=shopM()}
 if(s&&sc==='field'&&ev.mo===d&&ev.eve!==d&&callOut(s))return;
 if(s){if(s.id==='d7_button')magpieIn({x:FM().spot.gift.x,y:FM().spot.gift.y,k:'gift'});runScene(s)}}
// 일을 빨리 끝내도 장면이 몰리지 않게: 손 쓴 일 없이 이어지는 장면은 둘까지. 그다음은 그 사람이 손짓하며 기다린다(누르면 시작, 놓치지 않음)
let BU={d:0,n:0,f:0},CALL=null;const callNow=()=>CALL&&S.scene==='field'&&CALL.d===S.day?CALL:(CALL=null);
function callOut(s){if(BU.d!==S.day||S.f>BU.f+.05&&S.f<1)BU={d:S.day,n:0,f:S.f};if(++BU.n<=2)return false;const w=askW(s);if(!w)return false;CALL={d:S.day,id:s.id,w,at:s.at};callNP();return true}
function callNP(c){c=c||CALL;let p=NP.find(p=>p.w===c.w&&!p.dead);if(!p){const q=spotOf(c.at==='kitchen'?'yard':c.at,0),lf=q.x<VIEW.x+L.W*.35;p={w:c.w,x:q.x+(lf?-150:150),y:q.y,hx:q.x,hy:q.y,temp:1,wait:1,dir:2};NP.push(p);goTo(p,q.x,q.y)}p.wait=1;return p}
function callGo(){const c=callNow();return c?markGo(c):false}
// 까치 밭 장난은 첫 이틀만(그 뒤 울음은 '심은 말이 손님이 되어 온다'는 뜻으로만)
function magpieDay(){const d=S.day;if(d>2||S.f<(d===1?.42:.3)||S.ev[d+'m'])return;S.ev[d+'m']=1;let b=-1;for(let i=0;i<S.plots.length;i++){const p=S.plots[i];if(p.s===2&&p.c!=='spinach')b=i}if(b<0)b=S.plots.findIndex(p=>p.s===2);const c=PLOT(b<0?5:b);magpieIn({x:c.cx,y:c.cy+2,k:'plot',i:b<0?5:b});save()}
// 장날 그 순간의 장면. 끝나면(없으면 바로) then
function mk1(on,then,o){const Q=ST(),s=Q&&Q.next(S,{slot:'mk1',on});if(!s){if(then)then();return false}runScene(s,Object.assign({},o,{then:()=>mk1(on,then,o)}));return true}

// ───────── 사람 자리: 오늘 나와 있는 사람 + 장면에 불려 온 사람
function spotOf(at,i){const p=FM().spot,P2=L.mode==='P',q=P2?{fence:[p.sunja.x,p.sunja.y],gate:[p.sunja.x+44,p.sunja.y+2],field:[p.kid.x+6,p.kid.y],yard:[p.home.x-34,p.home.y+4]}:{fence:[p.sunja.x,p.sunja.y],gate:[p.kid.x+18,p.kid.y+2],field:[p.kid.x-22,p.kid.y+4],yard:[p.home.x+16,p.home.y+4]},a=at==='yard'&&P2&&S&&ownB('bench')?[p.home.x-98,p.home.y+4]:q[at]||q[at==='porch'||at==='room'?'yard':at==='wild'?'fence':'gate'];return {x:a[0]+(i||0)*(P2?-34:36),y:a[1]+(i||0)%2*3}}
// keep: 장면이 끝날 때마다 다시 묻는다(처음 만난 사람이 새로 나온다). 있던 사람은 그 자리에 둔다
function syncHere(keep){if(!keep)NP.length=0;const Q=ST();if(!Q||S.scene==='market')return;let n={};const H=Q.here(S).slice(),bk24=S.day===24&&S.scene==='field'&&S.ev.mo===24;if(bk24){/* 돌아온 날: 버스와 마루 장면이 끝나면 할머니가 늘 마당 한가운데, 다른 사람은 그 곁 */const i=H.findIndex(h=>h.w==='halmae');if(i>0)H.unshift(H.splice(i,1)[0]);else if(i<0)H.unshift({w:'halmae',at:'yard'})}H.forEach(h=>{if(bk24)h=Object.assign({},h,{at:'yard'});if(['kitchen','market','fishshop','soupshop'].includes(h.at)){return}const q=spotOf(h.at,n[h.at]||0),o=NP.find(p=>p.w===h.w);n[h.at]=(n[h.at]||0)+1;if(o){if(o.temp){o.temp=0;o.dead=0;o.at=h.at}o.hx=q.x;o.hy=q.y;if(bk24){o.x=q.x;o.y=q.y}return}NP.push({w:h.w,x:q.x,y:q.y,hx:q.x,hy:q.y,at:h.at,dir:0})});if(errNow0()&&!NP.some(p=>p.w==='jeongho')){const q=spotOf('gate',n.gate||0);NP.push({w:'jeongho',x:q.x,y:q.y,hx:q.x,hy:q.y,at:'gate',dir:0})}}
function goTo(p,x,y,then){p.path=inMk()||viewMk()?[{x,y}]:x<VIEW.x-10||x>VIEW.x+L.W+10?[{x,y}]:route(p.x,p.y,x,y);p.then=then||null}
function bringActors(sc){const mk=inMk()||RUN.mk,M=mk?mkMap():FM();if(S.scene==='night'&&!mk&&sc.id!=='d2_night'&&!sc.who.some(w=>w!=='halmae'&&w!=='guest'))return;let i=0;
 for(const w of sc.who){if(w==='halmae'&&S.day<24)continue;if(mk&&(w==='manseok'||inMk()&&cust.some(c=>c.who===spriteOf(w)||w==='guest'&&(c.pick||c.walker||c.hg))))continue;if(sc.steps.every(s=>s.w!==w||s.far||s.tel))continue;
  let p=NP.find(q=>q.w===w&&!q.dead);const nt=S.scene==='night'&&!mk,h=M.spot,bx=mk?SH(i%2).x:nt?h.seat.x+56+i*34:plyr?plyr.x+(plyr.x>M.W*.6?-1:1)*(40+i*34):0,by=mk?SH(i%2).y:nt?h.maru.y+14:plyr?plyr.y+2+i*3:0,ok=mk||nt||free(bx,by),q=ok?{x:bx,y:by}:spotOf(sc.at,i);
  if(!p){const lf=!mk&&q.x<VIEW.x+L.W*.35;p={w,x:lf?VIEW.x-24:VIEW.x+L.W+24,y:mk?q.y:h.kid.y,hx:0,hy:0,temp:1,dir:2};if(Math.abs(p.x-q.x)>330)p.x=q.x+(lf?-300:300);NP.push(p)}
  p.dead=0;p.call=1;goTo(p,q.x,q.y);i++}}
function updNpc(dt){for(let i=NP.length-1;i>=0;i--){const k=NP[i];if(k.dead){NP.splice(i,1);continue}const q=k.path&&k.path[0];if(!q){if(k.path){k.path=null;k.fr=0;const f=k.then;k.then=null;const cx2=k.call?(S.scene==='night'&&!inMk()?FM().spot.seat.x:plyr?plyr.x:k.x):null;k.dir=cx2==null||Math.abs(cx2-k.x)<14?0:cx2<k.x?3:2;if(f)f()}continue}
 const dx=q.x-k.x,dy=q.y-k.y,d=Math.hypot(dx,dy),v=(botOn?420:k.w==='doyun'?170:142)*dt;if(d<=v){k.x=q.x;k.y=q.y;k.path.shift()}else{k.x+=dx/d*v;k.y+=dy/d*v;k.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?3:2):(dy<0?1:0)}k.fr=Math.floor(clock*7)%2?1:2}}
const talkN=w=>((S.ev.tk||{})[w])||0,talkOf=w=>{const a=ST()?ST().talk(S,w,talkN(w)):[];return a.length?a:null},hasWord=w=>{const a=talkOf(w);return !!a&&!a.some(s=>s.end)};   // end:1 = 오늘 할 말이 떨어짐(장면을 보면 새 말이 생기니 들은 마디 수는 올리지 않는다)
// 할 말이 남은 사람은 가끔 손을 흔든다(느낌표 대신). 다 들었으면 가만히 있다
// 둘만의 자리: 19일 순자 할머니의 부탁, 24일 재회에는 그 장면 사람만 남는다
const alone=()=>RUN&&RUN.sc&&!inMk()&&(S.day===LAST()||RUN.sc.id==='d19_upside');
function callBub(p){ent(9998,()=>{const y=Math.round(p.y-(p.ph?30:ART.PH+24)+Math.sin(clock*4)*2),x=Math.round(p.x);ART.panel(lx,x-17,y-10,34,22,'cream');ART.dot(lx,x-3,y+12,6,P.wall);for(let i=0;i<3;i++)ART.dot(lx,x-10+i*8,y-1-(Math.floor(clock*5)%4===i?2:0),4,P.redD)})}
// 큰 인물로 나와 말하는 사람은 뒤 그림에서 스르르 비운다. 내가 대답하는 동안은 그대로, 움직임·풍경 줄이 나오면 다시 선다
let BIG='';const bigIs=w=>!!BIG&&(w===BIG||w===spriteOf(BIG)||faceOf(w)===faceOf(BIG));
function bigNow(dt){const d=DLG[0],c=modal&&modal.k==='choose'?modal.who:'',k=d&&d.k==='say'&&ART.talk&&!d.tel&&!d.far?d.who:'';if(!RUN)BIG='';else if(c&&c!=='me')BIG=c;/* 고르기 창의 큰 얼굴도 */else if(!d){}else if(d.k==='act'&&RUN.kn)BIG='guest';else if(d.k==='say'){if(d.who!=='me')BIG=k}else if(d.k!=='beat')BIG='';for(const p of NP){const v=bigIs(p.w)?0:1,a=p.al==null?1:p.al;p.al=v>a?Math.min(1,a+dt*5):Math.max(v,a-dt*5)}}
function drawNP(){const al=alone();if(!RUN)for(const m of MARKS)if(!m.w)callBub(m.p);for(const p of NP){if(al&&!RUN.sc.who.includes(p.w)||p.al<.05)continue;if(p.w==='halmae'&&sat24()){const a=BY().spot(farmK(FM()),'day24');p.path=null;p.x=p.hx=a[0];p.y=p.hy=a[1];continue}const cl=p.wait&&(CALL&&CALL.w===p.w||MARKS.some(m=>m.w===p.w)),wv=!p.path&&(cl?clock%1.6<.9:!p.call&&!p.temp&&idle()&&hasWord(p.w)&&(clock+p.x*.013)%3.4<1.1);if(cl&&!RUN)callBub(p);else if(p.w==='jeongho'&&!RUN&&!modal&&!p.path&&errNow())ent(9997,()=>{const y=Math.round(p.y-ART.PH-26+Math.sin(clock*3)*2),x=Math.round(p.x);ART.panel(lx,x-17,y-12,34,30,'cream');ART.icon(lx,'basket',x-8,y-5,1)});{const n0=ENT.length;person(spriteOf(p.w),p.x,p.y,p.dir,p.path&&p.path.length?p.fr||1:0,wv?'up':null);if(p.al<1)for(let i=n0;i<ENT.length;i++){const f=ENT[i].draw;ENT[i].draw=()=>{lx.globalAlpha=p.al;f();lx.globalAlpha=1}}}if(p.sp&&clock-p.sp<2)ent(p.y+1,()=>ART.sprout(lx,p.x,p.y-ART.PH-2,Math.min(1,(clock-p.sp)*1.5)))}}
function talkTo(p){const Q=ST();if(!Q)return;const go=()=>{const ls=talkOf(p.w);if(p.w==='jeongho'&&errNow()&&(!ls||ls.some(s=>s.end))){SND.sfx('ui');modal={k:'errand',t0:clock};return}if(!ls)return;S.ev.tk=S.ev.tk||{};if(!ls.some(s=>s.end))S.ev.tk[p.w]=talkN(p.w)+1;p.dir=plyr&&plyr.x<p.x-14?3:plyr&&plyr.x>p.x+14?2:0;runSteps(ls,p.w==='jeongho'&&errNow()?()=>{modal={k:'errand',t0:clock}}:null);save()};walkTo(p.x+(plyr.x<p.x?-34:34),p.y+2,{k:'talk',go})}

// ───────── 고르기 창(글 줄·손으로 건네기·말 심기·요리 셋). 뜬 뒤 0.5초는 안 받고, 손을 떼야 정해진다
const BH=()=>L.phone?Math.ceil(46*L.c):30;
function chooseUI(m){const s=m.s,F=L.f,P2=L.mode==='P',lock=clock-m.t0<.5,sz=TF(),hit=(x,y,w,h,fn,id)=>{if(!lock)hits.push({x,y,w,h,fn,id})},cx2=L.W/2;tint(.22,P.ink);m.lock=lock;
 if(s.ui==='hand'){handUI(m,hit);return}if(s.ui==='seed'){seedUI(m,hit);return}if(s.ui==='multi'){multiUI(m,hit);return}
 const pic=inPic(),w=P2?L.W-24:Math.min(L.W-40,pic?(P2?320:250):380),rows=s.opts.map(o=>wrap(o.t,sz,w-44)),hs=rows.map(r=>Math.max(BH(),Math.round(r.length*LH(sz)+14))),H=hs.reduce((a,b)=>a+b+8,0);let y=L.H-H-(P2?26:14);const x=pic&&!P2?14:Math.round((L.W-w)/2);/* 사람이 있는 큰 그림 앞(넓은 화면)에서는 왼쪽 아래로 비켜 그림 가운데를 가리지 않는다 */
 const wf=faceOf(m.who),fb=m.who!=='me'&&!pic&&hasFace(wf)&&!(RUN&&RUN.sc&&BIGSC.test(RUN.sc.id)),fc=P2?80:76,/* 고르기 창도 대화와 같은 얼굴 칸 */bs=!fb&&m.who!=='me'&&!pic&&ART.talk&&ART.talk.has(wf),chip=pic&&m.who!=='me'&&hasFace(wf);if(fb){lx.fillStyle='rgba(40,24,20,.35)';lx.fillRect(x+2,y-fc-3,fc,fc);ART.face(lx,wf,x,y-fc-6,fc,'normal')}else if(bs)ART.talk.draw(lx,wf,0,clock,x,y,w,{calm:1});else if(chip)ART.face(lx,wf,x,y-62,54,'normal');else if(hasFace(wf)&&m.who!=='me')tile(wf,0,P2?x:x-2,y-112);if(s.q){const qs=wrap(s.q,F.m,w-(fb?fc+30:bs?170:130)),qw=Math.round(Math.max(...qs.map(t=>tw(t,F.m)))+22),qh=Math.round(qs.length*LH(F.m)+12),qx=m.who!=='me'?x+(fb?fc+8:chip?62:bs?150:112):pic&&!P2?x:Math.round(cx2-qw/2);panel(qx,y-qh-8,qw,qh,'dark');qs.forEach((t,i)=>tx(t,qx+11,y-qh-1+i*LH(F.m),F.m,P.wall))}
 s.opts.forEach((o,i)=>{const h=hs[i],hot=ptr.down&&!lock&&ptr.hit&&ptr.hit.id==='c'+o.i;panel(x,y+(hot?1:0),w,h,hot?'cream':'paper');if(hot||(kbd&&m.sel===i))ART.icon(lx,'arrow',x+8,y+h/2-7,1);rows[i].forEach((t,j)=>tx(t,x+26,y+(h-rows[i].length*LH(sz))/2+2+j*LH(sz),sz,P.ink));/* 글씨는 처음부터 또렷하게(연타 막기는 hit 쪽에서) */hit(x,y,w,h,()=>pickDone(o.i),'c'+o.i);y+=h+8})}
// 손으로 건네기: 누르면 내민다 → 얼굴이 0.3초 뒤 바뀐다 → 한 번 더 누르면 건넨다. 바깥을 누르면 거둔다(잃는 것 없음)
// 상대는 그 고르기 뒤에 말하는 사람. 고르기마다 받는 이가 다르면(천막 끈) 내민 쪽 얼굴로 바뀐다
function handWho(m,id){const Q=ST(),e=Q&&Q._&&Q._.BY[id];if(!e||!e.pick)return;m.whos=e.pick.opts.map(o=>{const q=(o.body||[]).find(q=>q.k==='say'&&!['me','guest'].includes(q.w));return q?q.w:null});const u=[...new Set(m.whos.filter(Boolean))];if(u.length===1)m.who=u[0]}
// 물건을 끌어 얼굴 가까이 대면 0.3초 뒤 표정이 바뀐다. 멀리 물리면 거둔 것(잃는 것 없음), 가까이서 놓으면 내민 채로 선다
const dragOf=m=>{const h=ptr.down&&!m.lock&&ptr.hit&&ptr.hit.id||'',i=/^h\d$/.test(h)?+h[1]:h==='how'?9:-1;return i>=0&&ptr.mv?i:-1};
const nearFace=m=>!!m.fc&&Math.abs(ptr.x-m.fc[0])<m.fc[2]*.75&&Math.abs(ptr.y-m.fc[1])<m.fc[2]*.8;
function offer(m,i){if(m.sel===i){pickDone(m.s.opts[i].i);return}m.sel=i;m.ft=0;SND.sfx('plant')}
function handUI(m,hit){const s=m.s,F=L.f,P2=L.mode==='P',cx2=L.W/2,n0=s.opts.length,how=s.opts.some(o=>o.how),dg=dragOf(m),nr=dg>=0&&nearFace(m);if(nr){if(m.nr!==dg){m.nr=dg;m.nt=clock;SND.sfx('ui')}}else if(m.nr!=null&&dg>=0)m.nr=null;
 const si=m.sel>=0?m.sel:-1,ai=dg>=0&&dg<9?(nr?dg:-1):dg===9?-1:si,sel=ai>=0?s.opts[ai]:null,ft=nr?clock-m.nt:sel?m.ft:0,who=faceOf(m.whos&&ai>=0&&m.whos[ai]||m.who),nmw=m.whos&&ai>=0&&m.whos[ai]||m.who,big=P2?2:1,fs=104*big,fy=Math.round(P2?L.H*.17:16),gy=s.big?L.H-(P2?108+70:86+30):0;m.fc=s.big?[cx2,gy-96,120]:[cx2,fy+fs/2,fs];/* 큰 손님(s.big)은 좌판 앞에 서서 고를 것 뒤로 다리가 가려진다: gy = 카드 윗선 */
 if(m.sel>=0&&dg<0)hit(0,0,L.W,L.H,()=>{m.sel=-1;m.ft=0;SND.sfx('ui')},'out');
 const hold=how&&ptr.down&&ptr.hit&&ptr.hit.id==='how'?clock-ptr.dc:0,ok=how?(nr&&ft>.3||hold>.5&&dg<0):!!sel&&ft>.3,sf=sel&&sel.f||0,ex=how&&m.hw?(m.hw.t<.34?MN.near:m.hw.h==='tap'?MN.glad:MN.shy):how&&hold>.05&&hold<=.5?MN.wait:ok?(how||sf===1?MN.glad:sf===2&&who==='halmae'?MN.hold:MN.shy):nr||sel||dg>=0||hold>0?MN.near:slipOn()?MN.hold:MN.wait,lean=nr||sel?Math.round(Math.min(1,ft/.3)*4):0;lx.save();if(big===2&&!s.big&&hasFace(who)){const c=window.Portraits.tile(who,mdOf(ex),ex!==MN.glad&&clock%4.1<.13);lx.drawImage(c,Math.round(cx2-104),fy+lean,208,208)}else if(!s.big)tile(who,ex,cx2-52,fy+lean);lx.restore();if(s.big){const bs=ptr.down||sel?0:Math.round(Math.sin(clock*1.6));lx.save();lx.beginPath();lx.rect(0,0,L.W,gy+3);lx.clip();ART.prop(lx,s.big[0],s.big[1],cx2-20,gy+62+lean+bs,2);lx.restore()}tag(Math.round(cx2-tw(NM(nmw),F.s)/2-7),s.big?gy-22:fy+fs-6,NM(nmw));
 if((sel||nr)&&ft>.3)tx(ex===MN.glad?'!':'……',cx2+fs/2+8,s.big?gy-130:fy+fs*.3,F.l,P.white,'left',{ol:P.ink});
 const n=how?1:n0,sw=Math.min(P2?116:104,Math.floor((L.W-24)/n)-8),sh=P2?108:86,y0=L.H-sh-(P2?70:30),q=s.q;if(q)strip1(q,P2?cx2:cx2+fs/2+18+tw(q,F.m)/2,P2?fy+fs+LH(F.s)+4:fy+fs-F.m-14,F.m);
 if(how){const HW=(i,h)=>{if(m.hw)return;m.hw={i,h,t:0,x:cx2,y:y0+(P2?-3:11)};SND.sfx(h==='tap'?'bounce':'give')};const dn=hold>0,held=dn&&dg<0?hold:0,by=y0+(P2?-6:8),fnd=h=>s.opts.find(o=>o.how===h)||s.opts[0];ART.slot(lx,cx2-44,by-34,88,76,dn);if(m.hw){const u=Math.min(1,m.hw.t/.34),ty=fy+fs*.88,t2=Math.max(0,m.hw.t-.34),tap=m.hw.h==='tap',X=cx2+(tap?Math.sin(u*3.14)*46:0),Y=m.hw.y+(ty-m.hw.y)*(tap?u:1-(1-u)*(1-u))-(tap?Math.sin(u*3.14)*30+Math.abs(Math.sin(t2*9))*16*Math.max(0,1-t2*1.6):0);ART.item(lx,s.opts[0].item,X,Y,1.4);if(t2>0&&t2<.3)ART.ring(lx,cx2,ty,24+t2*90,1,true)}else if(dg===9)ART.item(lx,s.opts[0].item,ptr.x,nr?Math.max(ptr.y,fy+fs*.86):ptr.y,1.4);else{const q=dn?Math.min(1,hold/.5):0,c=ART.itemC(s.opts[0].item);if(c&&dn){const w=c.width*1.4*(1+.22*q),h=c.height*1.4*(1-.2*q);lx.drawImage(c,Math.round(cx2-w/2+(OPT.calm?0:Math.sin(clock*34)*q*1.4)),Math.round(by+3+c.height*.7-h),Math.round(w),Math.round(h))}else ART.item(lx,s.opts[0].item,cx2,by+3-Math.abs(Math.sin(clock*3))*3,1.4)}if(held>.08)ART.ring(lx,cx2,by+3,38,Math.min(1,held/.5),held>=.5);
  hit(cx2-50,by-40,100,88,()=>{const h=clock-ptr.dc>=.5?'hold':'tap';HW(fnd(h).i,h)},'how');const bw=Math.min(150,L.W/2-14),bh=BH();[['tap','톡'],['hold','꾹']].forEach(([h,t],i)=>{const o=fnd(h),bx=Math.round(i?cx2+6:cx2-6-bw),y=by+52;panel(bx,y,bw,bh,'paper');tx(t+' · '+o.t,bx+bw/2,y+(bh-F.s)/2,F.s,P.ink,'center');hit(bx,y,bw,bh,()=>HW(o.i,h),'c'+o.i)});return}
 s.opts.forEach((o,i)=>{const X=Math.round(cx2-(n*(sw+8)-8)/2+i*(sw+8)),on=m.sel===i&&dg<0;ART.slot(lx,X,y0,sw,sh,on||dg===i);if(!on&&dg!==i)ART.item(lx,o.item||'word',X+sw/2,y0+(P2?34:28),1);const ls=wrap(o.t,F.s,sw-10).slice(0,2);ls.forEach((t,j)=>tx(t,X+sw/2,y0+sh-ls.length*LH(F.s)-5+j*LH(F.s),F.s,P.ink,'center'));hit(X-4,y0,sw+8,sh,()=>offer(m,i),'h'+i);
  if(on){const e=Math.min(1,ft/.25),yy=y0-(P2?46:26)*e;ART.item(lx,o.item||'word',cx2+(X+sw/2-cx2)*(1-e),yy,1.3);ART.icon(lx,'hand',cx2+(X+sw/2-cx2)*(1-e)+12,yy+6,2)}});if(dg>=0&&dg<9){const Y=nr?Math.max(ptr.y-10,fy+fs*.86):ptr.y-10;ART.item(lx,s.opts[dg].item||'word',ptr.x,Y,1.4);ART.icon(lx,'hand',ptr.x+10,Y+10,2)}
 strip1(m.sel>=0?'한 번 더 누르면 건네고, 바깥을 누르면 거둬요':'누르거나 끌어서 내밀어 봐요',cx2,L.H-F.s-(P2?30:10),F.s)}
// 말 심기: 접시와 씨앗 말풍선을 한 사람에게 꾹 → 건너가고 머리 위에 싹이 톡
function seedUI(m,hit){const s=m.s,F=L.f,P2=L.mode==='P',cx2=L.W/2,n=s.opts.length,gap=Math.min(P2?124:150,Math.floor((L.W-8)/n)),fy=Math.round(P2?L.H*.2:44),dy=Math.round(P2?L.H*.62:L.H*.74),ls=wrap(s.seed||'',F.m,P2?230:260),bw=Math.round(Math.max(...ls.map(t=>tw(t,F.m)))+40),bh=Math.round(ls.length*LH(F.m)+14);if(s.q)strip1(s.q,cx2,fy-LH(F.m)-6,F.m);
 let ox=cx2,oy=dy,sc=1;const at=i=>Math.round(cx2+(i-(n-1)/2)*gap),dn=ptr.down&&ptr.hit&&/^s\d/.test(ptr.hit.id||'')?+ptr.hit.id.slice(1):-1,held=dn>=0?clock-ptr.dc:0;if(dn>=0&&held>.45&&!m.go){const j=s.opts.findIndex(o=>o.i===dn);m.go={i:dn,j,t:0};SND.sfx('happy')}
 s.opts.forEach((o,i)=>{const X=at(i),w=o.to||'me',on=m.go&&m.go.j===i;tile(faceOf(w),on&&m.go.t>.5?1:0,X-52,fy);tag(Math.round(X-Math.min(gap-6,tw(o.t,F.s)+14)/2),fy+100,o.t,w==='me'?'green':'red');if(dn===o.i&&!m.go)ART.ring(lx,X,fy+52,60,Math.min(1,held/.45),held>.4);if(on&&m.go.t>.55){lx.save();lx.translate(X,fy+4);lx.scale(2,2);ART.sprout(lx,0,0,(m.go.t-.55)*2);lx.restore()}hit(X-gap/2+2,fy,gap-4,128,()=>{if(!m.go){m.msg=clock;SND.sfx('shake')}},'s'+o.i)});
 if(m.go){const e=Math.min(1,m.go.t/.5),X=at(m.go.j);ox=cx2+(X-cx2)*e;oy=dy+(fy+60-dy)*e-Math.sin(e*3.14)*24;sc=1-e*.6}
 if(!m.go||m.go.t<.55){ART.item(lx,s.opts[0].item||'word',ox,oy,sc*1.5);if(!m.go){const bx=Math.round(ox-bw/2),by=Math.round(oy-46-bh+Math.sin(clock*2.4)*2);panel(bx,by,bw,bh,'cream');ART.dot(lx,ox-3,by+bh+2,6,P.wall);ART.dot(lx,ox-2,by+bh+9,4,P.wall);ART.sprout(lx,bx+17,by+bh-7,1);ls.forEach((t,j)=>tx(t,bx+31,by+8+j*LH(F.m),F.m,P.ink))}}
 strip1(m.msg&&clock-m.msg<1.6?'조금 더 꾹 누르고 있어요':'건넬 사람을 꾹 눌러요',cx2,L.H-F.s-(P2?40:10),F.s)}
function multiUI(m,hit){const s=m.s,F=L.f,P2=L.mode==='P',cols=!P2&&L.phone?6:3,sw=Math.min(116,Math.floor((L.W-40-cols*6)/cols)),sh=P2?104:92,w=cols*(sw+6)+14,rows=Math.ceil(s.opts.length/cols),b=frame(w,LH(F.l)+rows*(sh+6)+BH()+34);m.a=m.a||[];tx(s.q||'셋을 골라요',b.cx,b.y+9,F.l,P.redD,'center');
 s.opts.forEach((o,i)=>{const X=b.x+10+(i%cols)*(sw+6),Y=Math.round(b.y+14+LH(F.l)+Math.floor(i/cols)*(sh+6)),on=m.a.includes(o.i),c=ART.dishC(ST().DISH[o.i]);ART.slot(lx,X,Y,sw,sh,on);if(c)lx.drawImage(c,Math.round(X+(sw-c.width)/2),Y+8);wrap(o.t,F.s,sw-8).slice(0,2).forEach((t,j)=>tx(t,X+sw/2,Y+52+j*LH(F.s),F.s,P.ink,'center'));hit(X,Y,sw,sh,()=>{const k=m.a.indexOf(o.i);if(k>=0)m.a.splice(k,1);else if(m.a.length<3)m.a.push(o.i);SND.sfx('ui')},'m'+o.i)});
 btn(b.cx-60,b.y+b.h-BH()-10,120,BH(),'이대로 차린다',()=>{if(m.a.length===3)pickDone(m.a.slice())},{off:m.a.length!==3,id:'mok'})}

// ───────── 사정 말하는 손님: 채소 그림 없이 큰 얼굴과 말 한 줄, 옷차림 단서. 참을성이 없다(기다려 준다)
// 말하기 전에 내밀기: 손님은 먼저 말이 없다. 들어 봐도 되고, 바구니에서 바로 내밀어도 된다(맞으면 벌린 입이 그대로 멈춘다)
function guestCard(g,then,op){const M=ST().market(S)||{},e=M.early&&!op;modal={k:'guest',g,sel:'',ft:0,t0:clock,then,open:e?0:1,chin:e&&M.hint==='chin'?1:0}}
const chinOf=g=>g.good.find(t=>inv(t)>0);
// 순자 할머니가 턱으로 바구니를 가리킨다(아직 한 번도 못 알아봤을 때만, 글 없음)
function chinHint(m,X,y0,sw,k=52){const u=Math.floor(clock*2.4)%2*4,c=window.Portraits&&window.Portraits.tile('sunja','normal',0),x=X+sw/2-k/2,y=y0-k-16;if(c){ART.slot(lx,x-3,y-3,k+6,k+6,false);lx.drawImage(c,x,y+u/2,k,k)}lx.fillStyle=P.ink;lx.fillRect(X+sw/2-4,y0-11+u/2,8,6);lx.fillRect(X+sw/2-2,y0-5+u/2,4,3);lx.fillStyle=P.coin;lx.fillRect(X+sw/2-3,y0-10+u/2,6,4)}
// 좌판 너머로 마주 선 손님(그림은 FarmArt.Win.guest). 고르면 두 손으로 내밀고, 얼굴이 잠깐 들여다본 뒤 바뀐다. 글자는 게임 글꼴로 쓴다
const GVEG={yeolmu:'radish'},HM=['normal','smile','sad'];
function guestUI(m){const W3=window.FarmArt3&&window.FarmArt3.Win,g=m.g,F=L.f,P2=L.mode==='P';if(!W3||!W3.guest){if(ART.loadPlaces)ART.loadPlaces();tint(.4,P.ink);return}
 const lock=clock-m.t0<.5,have=SELL.filter(t=>inv(t)>0),si=have.indexOf(m.sel),good=si>=0&&g.good.includes(m.sel),mood=si>=0?(m.ft<.4?'near':good?'glad':'shy'):m.open?HM[g.say[0].f||0]:'wait',hq=m.hint&&ST().heard(g.id),B=[];
 if(m.md!==mood){m.md=mood;m.mt=clock}if(si<0){if(!m.open)B.push('들어 보기');if(g.heard)B.push('들은 말')}
 const sz=L.phone?Math.max(TF(),16*L.c):Math.max(F.m,TF()),bt=(q,x,y,w,i)=>btn(x,y,w,34,q,q==='들어 보기'?()=>guestTalk(m):()=>{m.hint=m.hint?0:1;SND.sfx('ui')},{st:q==='들은 말'&&!m.hint&&Math.floor(clock*2.5)%2?'green':'cream',col:q==='들은 말'&&!m.hint&&Math.floor(clock*2.5)%2?P.white:P.ink,size:sz,id:q==='들어 보기'?'listen':'heard'});
 occlude(0,56,L.W,L.H);if(si>=0&&!lock)hits.push({x:0,y:0,w:L.W,h:L.H,fn:()=>{m.sel='';m.ft=0;SND.sfx('ui')},id:'out'});
 const H=W3.guest(lx,clock,L.W,L.H,{who:gface(g.id)||'uncle',name:g.look||'손님',mood,moodT:m.mt,text:m.open?g.say[0].t:'……',clue:hq?'“'+hq.t+'”':g.clue,items:have.map(k=>({k:GVEG[k]||k,name:CR[k].n})),sel:si,offer:si,btns:B,t0:m.t0,
  ui:{lh:Math.round(sz*1.36),lc:Math.round(sz*1.3),wrap:(s,w)=>wrap(s,sz,w),say:(g,s,x,y)=>tx(s,x,y+1.5,sz,P.ink),tag:(g,s,x,y)=>{const w=Math.round(tw(s,sz)+16);ART.panel(lx,x,y-3,w,Math.round(sz+8),'red');tx(s,x+w/2,y+.6,sz,P.white,'center')},btn:(g,q,x,y,w,i)=>bt(q,x,y,w,i),
   sign:(g,s,x,y,on,board)=>{if(P2&&si>=0&&Math.abs(x-142)<96)return false;const b=board(on?1:0);g.drawImage(b,x-(b.width>>1),y);tx(s,x,y+14.5-sz/2,sz,on?P.white:P.ink,'center');return true}}});
 const at=id=>H.find(h=>h.id===id),fc=at('face');if((g.id==='elder'||g.id==='baker')&&si<0){const d=ART.emptyDish&&ART.emptyDish();if(d)lx.drawImage(d,fc.x+66,fc.y+116)}
 if(!lock){if(!m.open&&si<0)hits.push({x:fc.x,y:fc.y,w:fc.w,h:fc.h,fn:()=>guestTalk(m),id:'talk'});if(si>=0)hits.push({x:fc.x,y:fc.y,w:fc.w,h:fc.h+30,fn:()=>(m.open?giveGuest:offerGuest)(m,m.sel),id:'give'});
  have.forEach((t,i)=>{const h=at('item'+i);hits.push({x:h.x,y:h.y,w:h.w,h:h.h,fn:()=>{if(m.sel===t)(m.open?giveGuest:offerGuest)(m,t);else{m.sel=t;m.ft=0;SND.sfx('plant')}},id:'g-'+t});if(m.chin&&!hq&&si<0&&t===chinOf(g))chinHint(m,h.x,h.y+22,h.w,40)})}
 strip1(si>=0?'한 번 더 누르면 건네고, 바깥을 누르면 거둬요':m.open?'무엇을 내밀까':'말을 들어 봐도 되고, 먼저 내밀어도 돼요',L.W/2,L.H-F.s-(P2?16:10),F.s)}
function guestTalk(m){m.open=1;m.chin=0;m.t0=clock-.3;voice('guest');SND.sfx('ui')}
function cropRow(m,lock,give2){const F=L.f,P2=L.mode==='P',cx2=L.W/2,have=SELL.filter(t=>inv(t)>0),two=P2&&have.length>5,per=Math.max(1,two?Math.ceil(have.length/2):have.length),sw=Math.min(66,Math.floor((L.W-20)/per)-6),sh=two?60:66,rn=two?2:1,y1=L.H-(P2?74:36)-rn*(sh+6)+6;
 have.forEach((t,i)=>{const n=two&&i>=per?have.length-per:per,X=Math.round(cx2-(n*(sw+6)-6)/2+(i%per)*(sw+6)),y0=y1+Math.floor(i/per)*(sh+6),on=m.sel===t,e=on?Math.min(1,m.ft/.25):0;ART.slot(lx,X,y0,sw,sh,on);ART.bundle(lx,t,X+(sw-28)/2,y0+5-e*30,2);if(on)ART.icon(lx,'hand',X+sw/2+6,y0+16-e*30,2);tx(CR[t].n,X+sw/2,y0+sh-F.s-5,F.s,P.ink,'center');
  if(m.chin&&!m.sel&&!lock&&t===chinOf(m.g||m.p))chinHint(m,X,y0,sw);
  if(!lock)hits.push({x:X-3,y:y0-3,w:sw+6,h:sh+6,fn:()=>{if(m.sel===t)give2(t);else{m.sel=t;m.ft=0;SND.sfx('plant')}},id:'g-'+t})})}
function offerGuest(m,t){const r=ST().offer(S,m.g.id,t);if(r.ok){adopt(r);known(m.g.id);giveGuest(m,t,r.steps);return}modal={k:'hush'};SND.sfx('plant');runSteps(r.steps,()=>guestCard(m.g,m.then,1),m.g.look,m.g.id)}
// 알아봤을 때: 온 장이 한 박자 멈추고(노래가 끊기고) 반짝
function known(id){S.ev.kn=id;SND.sfx('happy');shake=.12;const c=cust.find(c=>c.st==='visit');if(c){c.hop=.6;puff(c.x,c.y-ART.PH-6,14,[P.coin,P.white],20,14)}}
function giveGuest(m,t,st){const r=st?{steps:st}:ST().rain(S,m.g.id,t);takeInv(t);const mm=S.mk;if(mm){mm.gh=0;mm.st.served++;mm.served++;mm.faces.push(guestSpr(m.g.id))}const v=CR[t].pr;S.coins+=v;if(mm)mm.earned+=v;SND.sfx('happy');coinBump=.3;save();runSteps(r.steps,m.then,m.g.look,m.g.id);if(st&&RUN)RUN.kn=gface(m.g.id)||'uncle'}

// ───────── 공책: 24칸 · 동네 · 오늘 말 · 농사 · 설정
let noteTab='day',noteSel=0,logPg=0;
function openNote(t){noteTab=t||'day';noteDay=0;logPg=0;modal={k:'note'};SND.sfx('ui')}
const TABS=[['day','공책'],['book','모은 것'],['town','동네'],['log','오늘 말'],['farm','농사'],['set','설정']];
const FARM_TIPS=['겨울 시금치: 할미가 심어 둔 것, 바로 뽑으면 된다.','들나물(냉이·달래·봄동·쑥): 들에서 캔다. 캔 자리는 이틀 뒤 또 난다.','상추는 겉잎만 뜯으면 또 난다. 쪽파가 제일 더디다.','물 준 날만 큰다. 하루 안 줘도 안 죽는다.','장날은 날짜 끝이 셋·여덟인 날. 앞줄 바구니가 잘 나간다.','해는 일한 만큼만 기운다. 쉬어도 그대로 있다.'];
const KICON={맛:'bowl',요리:'can',들풀:'@naengi',장:'basket'};
function noteUI(){if(noteTab==='day'){if(noteBook())return;noteTab='book'}const F=L.f,P2=L.mode==='P',Q=ST(),b=frame(P2?L.W-12:Math.min(L.W-24,520),P2?Math.min(L.H-90,640):Math.min(L.H-12,L.phone?999:310)),th=L.phone?Math.ceil(44*L.c):24,tw0=Math.floor((b.w-16)/TABS.length),bot=b.y+b.h-(L.phone?Math.ceil(44*L.c):24)-8,X=b.x+14,W=b.w-28;let y=b.y+8;
 TABS.forEach(([k,n],i)=>{const on=noteTab===k,x=b.x+8+i*tw0;panel(x,y,tw0-4,th,on?'red':'cream');tx(n,x+(tw0-4)/2,y+(th-F.s)/2,F.s,on?P.white:P.ink,'center');hits.push({x,y:y-2,w:tw0,h:th+4,fn:()=>{noteTab=k;logPg=0;SND.sfx('ui')},id:'tab-'+k})});y+=th+8;if(ART.pageArt)ART.pageArt(lx,noteTab,X,y,W,bot);
 if(noteTab==='book'&&Q){const N=Q.notebook(S),cols=P2?4:8,rows=Math.ceil(N.length/cols),dh=Math.round(LH(F.s)*2+LH(F.m)+8),cw=Math.floor(W/cols),ch=Math.floor((bot-y-dh-6)/rows);
  N.forEach((c,i)=>{const x=X+(i%cols)*cw,Y=y+Math.floor(i/cols)*ch,on=noteSel===i;ART.slot(lx,x,Y,cw-4,ch-4,on);const ic=KICON[c.kind]||'note',iy=Y+Math.max(3,Math.round((ch-4-F.s*2-24)/2));if(c.got){if(ic[0]==='@')ART.bundle(lx,ic.slice(1),x+(cw-18)/2,iy,1);else{const [iw]=ART.iconSize(ic,1);ART.icon(lx,ic,x+(cw-4-iw)/2,iy,1)}wrap(c.n,F.s,cw-8).slice(0,2).forEach((t,j)=>tx(t,x+(cw-4)/2,iy+17+j*LH(F.s)*.92,F.s,P.ink,'center'))}else if(ART.emptyCell)ART.emptyCell(lx,c,i,x,Y,cw-4,ch-4);else tx('·  ·  ·',x+(cw-4)/2,Y+(ch-4-F.s)/2,F.s,P.soilL,'center');hits.push({x,y:Y,w:cw,h:ch,fn:()=>{noteSel=i;SND.sfx('ui')},id:'n'+c.id})});
  const c=N[noteSel],Y=bot-dh;if(c){tx(c.got?c.n:'아직 빈칸',X,Y,F.m,P.redD);wrap(c.got?(c.t||c.kind):(c.hint?(NM(c.hint.w)+' — '+c.hint.t):''),F.s,W).slice(0,2).forEach((t,j)=>tx(t,X,Y+LH(F.m)+j*LH(F.s),F.s,P.ink))}}
 else if(noteTab==='town'&&Q){const H=NP.filter(p=>!p.temp&&!p.dead);if(!H.length)tx('오늘은 다들 제 일 보는 날',b.cx,y+20+(ART.emptyPage?ART.emptyPage(lx,'town',b.cx,y+16,W):0),F.m,P.soil,'center');H.forEach((p,i)=>{const rh=Math.max(60,L.phone?Math.ceil(50*L.c):0),Y=y+i*(rh+6);panel(X,Y,W,rh,'cream');ART.face(lx,spriteOf(p.w),X+7,Y+(rh-46)/2,46);tx(NM(p.w),X+64,Y+8,F.m,P.ink);tx(Q.RELN[S.rel[p.w]||0]+(hasWord(p.w)?' · 할 말이 있어 보인다':''),X+64,Y+8+LH(F.m),F.s,P.soil);hits.push({x:X,y:Y,w:W,h:rh,fn:()=>{modal=null;SND.sfx('ui');if(S.scene==='field'&&!RUN&&!DLG.length)talkTo(p)},id:'go-'+p.w})})}
 else if(noteTab==='log'){if(RUMOR()){rumorAt(b.cx,Math.round(y));y+=140}const rows=[];let lgN=null;LOG.forEach(l=>{const nm=l.k==='note'?'쪽지':l.k==='act'?'':NM(l.w);if(rows.length&&nm!==lgN)rows.push(['',P.ink,'']);lgN=nm;/* 말하는 이가 바뀌면 한 줄 띄우고 이름은 색으로 */wrap((nm?nm+'  ':'')+l.t,F.m,W).forEach((t,j)=>rows.push([t,j?P.ink:l.k==='act'?P.soil:P.ink,j?'':nm,l.w==='me'?'#3d6b34':l.k==='note'?P.soil:P.redD]));});const per=Math.max(3,Math.floor((bot-y-4)/LH(F.m))),pgs=Math.max(1,Math.ceil(rows.length/per));logPg=Math.max(0,Math.min(pgs-1,logPg));const e=rows.length-logPg*per;rows.slice(Math.max(0,e-per),e).forEach(([t,c,n,nc],i)=>{tx(t,X,y+i*LH(F.m),F.m,c);if(n)tx(n,X,y+i*LH(F.m),F.m,nc)});if(!rows.length)tx('아직 나눈 말이 없다',b.cx,y+20+(ART.emptyPage?ART.emptyPage(lx,'log',b.cx,y+16,W):0),F.m,P.soil,'center');
  if(logPg<pgs-1)btn(b.x+10,bot,70,b.y+b.h-8-bot,'앞 말',()=>{logPg++},{st:'cream',col:P.ink,id:'logup'});if(logPg>0)btn(b.x+b.w-80,bot,70,b.y+b.h-8-bot,'뒷말',()=>{logPg--},{st:'cream',col:P.ink,id:'logdn'})}
 else if(noteTab==='farm'){FARM_TIPS.forEach(t=>wrap(t,F.s,W).forEach(r=>{tx(r,X,y,F.s,P.ink);y+=LH(F.s)+1}));y+=6;const t=tomorrow();if(S.scene==='field')tx(MARKET(S.day+1)?'내일은 장날':t.length?'내일 다 커요':'물 주면 쑥쑥 커요',X,y,F.s,P.redD);y+=LH(F.s)+2;t.slice(0,4).forEach((c,i)=>ART.bundle(lx,c,X+i*34,y,2))}
 else{const row=(t,a,k,i)=>{const h=L.phone?Math.ceil(46*L.c):28,Y=y+i*(h+10);tx(t,X,Y+(h-F.m)/2,F.m,P.ink);const w=Math.min(96,Math.floor(W*(a.length>2?.22:.31)));a.forEach((n,j)=>{const x=X+W-(a.length-j)*(w+4);panel(x,Y,w,h,(OPT[k]|0)===j?'green':'cream');tx(n,x+w/2,Y+(h-F.s)/2,F.s,(OPT[k]|0)===j?P.white:P.ink,'center');hits.push({x,y:Y-3,w,h:h+6,fn:()=>setOpt(k,j),id:k+j})})};row('글자',['보통','크게'],'big',0);row('화면 흔들림',['켜기','끄기'],'calm',1);if(SND.voice)row('말소리',['보통','작게','끔'],'vox',2)}
 btn(b.cx-46,bot,92,b.y+b.h-8-bot,'닫기',()=>{modal=null},{st:'wood',id:'close'})}

// ───────── 하루 흐름
function startDay(){S.f=0;sunV=0;S.en=ENM();tidyEv();S.today=[];S.ev.tk={};mg=null;LOG.length=0;lss('tb_log','');
 for(const p of S.plots){p.cv=0}
 S.scene=MARKET(S.day)?'dawn':'field';backup();save();mirror();
 syncHere();banner=3.4;pumpT=.5}
// 마루에 앉으면: 해가 노을까지 내려가고, 그날 못 본 사건을 마저 본 뒤 밤이 된다
let eveT=0;// 하루 마치기는 한 번만 묻는다. 남은 장면이 있으면 그것부터, 다 보면 저절로 저녁이 된다
function sitDown(){const u=mustNow();if(u){mustGo(u);return}modal=null;MARKS=[];S.ev.sd=S.ev.ask1=S.day;S.f=1;BU={d:S.day,n:0,f:1};eveT=.6;pumpT=.3;mg=null;SND.sfx('ui');save()}
function endDayAsk(){if(modal||S.ev.eve===S.day||S.ev.sd===S.day&&!callNow())return;if(callGo())return;if(S.ev.ask1===S.day&&!mustNow()){sitDown();return}modal={k:'ask',u:mustNow()};SND.sfx('ui')}
function endDay(){modal=null;const d=S.day,fr=FROST(d),mk=MARKET(d);let frosted=0,saved=0;
 for(const p of S.plots){if(p.s!==2)continue;const d2=CR[p.c].d;
  if(!mk){if(p.w){if(p.g<d2)p.g=Math.min(d2,p.g+.66)}else if(p.g<d2&&p.c!=='gamja'){p.th=1;if(!p.tq){p.tq=1;p.q=Math.max(1,p.q-1)}}}
  if(fr&&p.g<d2&&p.c!=='gamja'){if(p.cv){saved++}else{p.fr=1;p.q=Math.max(1,p.q-1);frosted++}}
  p.w=0;if(p.cv){p.cv=0;S.vinyl++}}
 S.night={fr,frosted,saved,tomorrow:tomorrow()};S.scene='night';ahead(['room',roomAt('sit').o]);lampSet();if(S.day>=10&&S.day<=21)ahead(['alley',ALO]);if(lampShow())ahead(['alley',{lamp:3}]);RUN=null;pumpT=.9;syncHere();fade=1;setTimeout(()=>{if(S&&S.scene==='night')prepFarm(sp(S.day+1),S.day+1)},900);S.f=1;try{if(window.nrPlay)nrPlay('teotbat',d)}catch(e){}
 if(d===1&&window.Bonus){try{Bonus.played('teotbat')}catch(e){}}
 if(d>=LAST()){S.night.end=1;chapterEnd();return}
 save();mirror();SND.bgm(!SND.muted,'night');if(fr)SND.sfx('frost')}
function tomorrow(){const out=[];for(const p of S.plots)if(p.s===2&&!mature(p)&&p.c!=='gamja'&&p.g+(MARKET(S.day+1)?0:1)>=CR[p.c].d-0.01&&!out.includes(p.c))out.push(p.c);return out}
// 해는 시계가 아니라 한 일만큼 기운다. 노을에서 멈추고, 마루에 앉아야 하루가 끝난다. 말하기·구경·공책은 해를 움직이지 않는다
let sunV=0;function spend(n){S.en=Math.max(0,S.en-n);S.f=Math.max(S.f,Math.min(1,1-S.en/ENM()))}
// 하루 끝: 이불 속에 눕고 나서 아침. 누르면 바로 넘어간다
function sleep(){if(zz)return;if(!roomOn()||botOn){nextDay();return}zz=clock;fade=.7;hits=[]}
function nextDay(){zz=0;if(S.night&&S.night.end){chapterEnd();return}
 if(ST())adopt(ST().nextDay(S));else S.day++;S.night=null;fade=1;startDay();SND.bgm(!SND.muted,'day')}
function chapterEnd(){DLG.length=0;S.scene='end';S.night=null;S.ev.endT=0;const i=S.plots.findIndex(p=>p.s<2);const k=i>=0?i:11;Object.assign(S.plots[k],{s:2,c:'gamja',g:.5,w:0,q:3,fr:0,th:0});NP.length=0;
 S.ev.endShown=0;save();mirror();SND.bgm(!SND.muted,'day')}
// 실제 날이 바뀌어 다시 오면 인사 한 줄만(안 온 날은 세지 않는다)
function morning(){const k=KDAY();if(S.rd===k)return false;S.rd=k;if(S.scene==='end'||S.n<=1)return false;say('note',['왔구나. 어제 적어 둔 그대로 있다.']);save();return true}

// ───────── 행동
const HOLD=.42,NEAR=84;let kbd=false;
function walkTo(x,y,act){if(!plyr)return;
 // 붙어 있는 칸(옆 칸까지)은 걷지 않고 바로 한다
 if(act&&(act.k==='plot'||act.k==='ng')&&Math.hypot(x-plyr.x,y-plyr.y)<=NEAR){plyr.tx=null;plyr.path=null;plyr.next=null;plyr.moving=false;snap({x,y});arrive(act);return}
 plyr.path=route(plyr.x,plyr.y,x,y);plyr.tx=x;plyr.ty=y;plyr.next=act||null}
function pressFx(x,y,w,h){FX.push({k:'press',x,y,w,h:h||w,life:.22,max:.22});for(let i=0;i<3;i++)FX.push({x:x+w*.25+Math.random()*w*.5,y:y+(h||w)*.75,vx:(Math.random()-.5)*28,vy:-16-Math.random()*12,life:.35,max:.35,c:P.soilL,s:2,g:80});SND.sfx('press')}
const RCH=ART.REACH||{hoe:27,water:22,pull:14,sow:22},sideX=(cx2,r)=>{const l=!!plyr&&plyr.x>cx2;return cx2+(l?r:-r)};
const standFor=i=>{const c=PLOT(i),p=S.plots[i],x=sideX(c.cx,p.s===0?RCH.hoe:mature(p)?RCH.pull:RCH.water),y=c.y+c.h-1;return {x,y}},standNg=k=>({x:sideX(NG(k).x,RCH.pull),y:NG(k).y+8});   // 일하는 손끝이 칸 가운데에 닿게 옆에 선다
function snap(st){const p=plyr;if(Math.hypot(st.x-p.x,st.y-p.y)>2){p.sl={x:p.x,y:p.y,t:0};p.x=st.x;p.y=st.y}}
const inZ=(z,x,y)=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3];
function busyBlocked(){return DLG.length||modal||RUN}
const KDOOR=()=>{const z=FM().zone.maru;return [z[2]-(L.mode==='P'?62:58),z[1]+(L.mode==='P'?14:24),z[2],z[3]]};   // 집 오른쪽 끝이 부엌
function tapWorld(wx,wy,down){if(busyBlocked())return;const sc=S.scene;
 if(sc==='market'){tapMarket(wx,wy);return}
 const M=FM(),Z=M.zone,sp2=M.spot;
 // 까치·공은 바로(손뼉/던지기)
 if(mg&&mg.st!=='out'&&Math.abs(wx-mg.x)<26&&Math.abs(wy-mg.y)<26){shoo();return}
 if(sc==='field'&&callNow()){const p=callNP();if(Math.abs(wx-p.x)<(L.phone?32:24)&&wy>p.y-84&&wy<p.y+12){callGo();return}}
 if(down&&tapFind(wx,wy))return;   // 작은 발견은 곁에 선 이웃보다 먼저 눌린다
 if(sc==='field'&&!callNow()&&!satD()){const m=MARKS.find(m=>Math.abs(wx-m.p.x)<(L.phone?32:24)&&wy>m.p.y-84&&wy<m.p.y+12);if(m){markGo(m);return}}
 if(sc==='field'||sc==='dawn'){const p=NP.find(p=>!p.temp&&!p.dead&&Math.abs(wx-p.x)<(L.phone?30:22)&&wy>p.y-60&&wy<p.y+10);if(p){talkTo(p);return}}
 if(sc==='night')return;const goScare=()=>walkTo(sp2.scare.x-30,sp2.scare.y+3,{k:'scare'});
 if(sc==='end'){if(inZ(Z.scare,wx,wy))goScare();else walkTo(wx,wy+6,null);return}
 if(down&&sc==='field'&&tapRet(wx,wy))return;const pi=plotAt(wx,wy),ni=ngAt(wx,wy);if(down&&pi<0&&ni<0&&sc==='field'&&tapTrace(wx,wy))return;
 if(pi>=0){const c=PLOT(pi),p=S.plots[pi],st=standFor(pi);pressFx(c.x,c.y,c.w,c.h);if(mature(p)&&down){ptr.hold={k:'plot',i:pi,t:0,arr:false}}walkTo(st.x,st.y,{k:'plot',i:pi,hold:mature(p)});return}
 if(ni>=0){const n=NG(ni),st=standNg(ni);pressFx(n.x-24,n.y-24,48);const sp3=ngCrop(ni)==='ssuk';if(ngReady(ni)&&down&&!sp3)ptr.hold={k:'ng',i:ni,t:0,arr:false};walkTo(st.x,st.y,{k:'ng',i:ni,hold:ngReady(ni)&&!sp3});return}
 // 부엌 문(할 일이 있을 때만) · 마루(하루 마치기)
 if(sc==='field'&&waitScene()&&inZ(KDOOR(),wx,wy)){const k=KDOOR();walkTo((k[0]+k[2])/2,sp2.maru.y,{k:'kitchen'});return}
 if(inZ(Z.maru,wx,wy)){pressFx(wx-24,Z.maru[3]-34,48);walkTo(Math.max(Z.maru[0]+20,Math.min(Z.maru[2]-20,wx)),sp2.maru.y,{k:'maru'});return}
 if(inZ(Z.pump,wx,wy)){pressFx(Z.pump[0]+8,Z.pump[1]+12,48);walkTo(sp2.pump.x,sp2.pump.y,{k:'pump'});return}
 if(inZ(Z.scare,wx,wy)){goScare();return}
 FX.push({k:'press',x:wx-9,y:wy-9,w:18,life:.3,max:.3});walkTo(wx,wy+6,null)}
function arrive(a,dx){const p=plyr;if(!a)return;const face=()=>{const c=a.k==='plot'?PLOT(a.i).cx:NG(a.i).x;p.dir=c<p.x?3:2};
 if(a.k==='plot'){face();const pl=S.plots[a.i];if(mature(pl)){if(!(ptr.hold&&ptr.hold.k==='plot'&&ptr.hold.i===a.i)){if(botOn||a.auto){doPull(a.i)}else{pl.wig=.35;pop(p.x,HEAD(p,18),'조금 더 꾹~',P.straw,5);SND.sfx('shake')}}else ptr.hold.arr=true;return}plotAct(a.i);return}
 if(a.k==='ng'){face();if(!ngReady(a.i)){pop(p.x,HEAD(p,18),'내일은 다른 데 나요',P.white,5);return}if(ngCrop(a.i)==='ssuk'){if(botOn)doDig(a.i);else pickSprig(a.i);return}if(ptr.hold&&ptr.hold.k==='ng'&&ptr.hold.i===a.i){ptr.hold.arr=true;return}if(botOn||a.auto)doDig(a.i);else pop(p.x,HEAD(p,18),'꾹 눌렀다가 떼요',P.straw,5);return}
 const Zp=FM().spot.pump;if(a.k==='pump'){p.dir=2;if(S.scene==='dawn'){pop(p.x,HEAD(p,18),'오늘은 장날!',P.white,5);return}p.pump=.9;p.act=.9;p.actK='pump';[0,.3,.6].forEach(t=>setTimeout(()=>SND.sfx('pump'),t*1000));setTimeout(()=>{S.can=5;puff(Zp.x+34,Zp.y-26,10,[P.blue,P.vinyl,P.white],18,14);SND.sfx('water');pop(Zp.x+24,Zp.y-76,'물 가득!',P.vinyl,6);save()},800);return}
 if(a.k==='talk'){a.go();return}
 if(a.k==='kitchen'){p.dir=1;const s=waitScene();if(s)runScene(s);return}
 if(a.k==='maru'){p.dir=1;if(S.scene==='dawn'){goMarket();return}endDayAsk();return}
 if(a.k==='scare'){p.dir=2;S.ev.scw=.6;SND.sfx('bounce');const lines=['허수아비: …(바람에 끄덕)','허수아비가 오늘도 밭을 지킨다.','까치는 이 허수아비를 전혀 안 무서워한다.'];pop(FM().spot.scare.x,FM().spot.scare.y-84,lines[S.day%3].length>12?'끄덕끄덕':'…',P.white,5);if(!S.ev['scl'+S.day]){S.ev['scl'+S.day]=1;say('me',[lines[S.day%3]])}}}
function tired(){pop(plyr.x,HEAD(plyr,18),'배고파…',P.white,6);if(!S.ev['tired'+S.day]){S.ev['tired'+S.day]=1;say('me',['배고파서 더는 못 하겠다. 마루에서 쉬면서 하루를 마치자.'])}}
// 긴 물뿌리개(11일, 순자): 한 번 기울이면 그 고랑의 목마른 칸이 다 젖는다. 물도 기운도 한 번만 든다
const longCan=()=>!!S.ev.lw||S.day>22,rowOf=(i,n)=>{const c=n||colsAt(i),b=i<12?0:12,r=Math.floor((i-b)/c);return S.plots.map((p,j)=>j).filter(j=>(j<12)===(i<12)&&Math.floor((j-b)/c)===r)};
const rowDry=(i,n)=>longCan()?rowOf(i,n).filter(j=>{const p=S.plots[j];return j!==i&&p.s===2&&!p.w&&!mature(p)&&p.c!=='gamja'}):[];
function wetPlot(p){p.w=1;p.th=0;p.fr=0;if(p.g<CR[p.c].d)p.g=Math.min(CR[p.c].d,p.g+.34);p.pop=.4}
function rowWet(i){const l=rowDry(i);if(!l.length)return;const me=PLOT(i).cx;for(const j of l){const c=PLOT(j),x=c.cx,y=c.cy+6;wetPlot(S.plots[j]);
  setTimeout(()=>{if(!S||!ov)return;FX.push({k:'dark',x:c.x,y:c.y,w:c.w,h:c.h,life:.9,max:.9,a:.45});SND.sfx('drop');for(let k=0;k<16;k++)FX.push({x:x-20+Math.random()*40,y:y-32-Math.random()*10,vx:(x<me?-1:1)*(8+Math.random()*18),vy:44+Math.random()*50,life:.45,max:.45,c:k%3?P.blue:P.vinyl,s:2,g:160});if(mature(S.plots[j]))pop(x,y-46,'다 컸다!',P.coin,6)},botOn?0:140+Math.abs(x-me)*2.2)}}
function plotAct(i){const p=S.plots[i],c=PLOT(i),cx2=c.cx,cy2=c.cy+6,pl=plyr;pl.dir=cx2<pl.x?3:2;
 if(S.scene==='dawn'){pop(cx2,cy2-34,'오늘은 장날이라 밭일은 쉬어요',P.white,5);return}
 if(p.s===0){if(S.en<=0){tired();return}spend(1);p.h++;pl.act=.36;pl.actK='hoe';const done2=p.h>=2;if(done2){p.s=1;p.h=0;if(S.tut===1){S.tut=2;S.tutI=i}}save();
  // 치켜드는 한 박자(약 0.1초) 뒤 내려찍기: 멈칫 + 쿵 + 흙 부스러지는 소리 + 화면이 그쪽으로 살짝
  setTimeout(()=>{pl.sq=.6;SND.sfx('thunk');SND.sfx('hoe');rhythm('hoe',cx2,cy2,i);SND.sfx('crumble');shake=.18;impact(cx2,cy2,.06);puff(cx2,cy2,9,[P.soilL,P.soil,P.snowS],22,10);for(let k=0;k<12;k++)FX.push({x:cx2-10+Math.random()*20,y:cy2,vx:(Math.random()-.5)*150,vy:-80-Math.random()*62,life:.6,max:.6,c:k%3?P.soilD:P.soil,s:k%2?5:3,g:350});FX.push({k:'flash',x:c.x,y:c.y,w:c.w,h:c.h,life:.05,max:.05});FX.push({k:'dark',x:c.x,y:c.y,w:c.w,h:c.h,life:.3,max:.3});
   if(done2){pop(cx2,cy2-34,'부슬부슬!',P.straw,6);puff(cx2,cy2,14,[P.soilL,P.soilD],26,8)}else pop(cx2+22,cy2-44,'톡',P.white,12)},botOn?0:100);return}
 if(p.s===1){const t=S.sel&&S.seeds[S.sel]>0?S.sel:SEEDS.find(k=>S.seeds[k]>0);if(!t){pop(cx2,cy2-34,'씨앗이 없어요',P.white,5);if(!S.ev.noseed){S.ev.noseed=1;say('me',[S.day>=24?'씨앗을 다 심었다. 이 밭은 이제 봄이 맡는다.':'씨앗을 다 심었다. 장날에 장터 가게에서 더 살 수 있겠다.'])/* 다음 장날이 없는 마지막 날에는 가게 얘기를 하지 않는다 */}return}
  S.seeds[t]--;spend(1);Object.assign(p,{s:2,c:t,g:0,w:0,q:3,fr:0,th:0,tq:0,cv:0});pl.act=.3;pl.actK='plant';SND.sfx('plant');rhythm('plant',cx2,cy2,i);puff(cx2,cy2+2,6,[P.soilL,P.leafL],12,6);pop(cx2,cy2-34,JO(CR[t].n,'을','를')+' 심었다',P.leafL,5);if(S.tut===2){S.tut=3;S.tutI=i}save();return}
 if(p.s===2){const fe=FROST(S.day)&&S.ev.vin&&S.ev[S.day+'f']&&!mature(p)&&p.c!=='gamja';
  if(fe&&!p.cv&&p.w){if(S.vinyl>0){S.vinyl--;p.cv=1;SND.sfx('plant');pop(cx2,cy2-34,'비닐 덮기',P.vinyl,5);puff(cx2,cy2,6,[P.white,P.vinyl],10,4);save()}else pop(cx2,cy2-34,'비닐이 없어요',P.white,5);return}
  if(fe&&p.cv){p.cv=0;S.vinyl++;pop(cx2,cy2-34,'비닐 걷기',P.white,5);save();return}
  if(p.c==='gamja'){pop(cx2,cy2-34,'씨감자 싹이 났다',P.leafL,5);return}
  if(!p.w){if(S.can<=0){pop(cx2,cy2-34,'물뿌리개가 비었어요',P.white,5);S.ev.pumpHint=1;if(!S.ev.canE){S.ev.canE=1;say('me',['물뿌리개가 비었다. 마당 펌프를 눌러 물을 받자.'])}return}
   S.can--;spend(1);p.w=1;FX.push({k:'dark',x:c.x,y:c.y,w:c.w,h:c.h,life:.9,max:.9,a:.45});for(let k=0;k<12;k++){const sx=pl.x+(pl.dir===3?-34:34),sy=pl.y-26,tt=.35+k*.02;FX.push({x:sx,y:sy,vx:(cx2-12+Math.random()*24-sx)/tt,vy:(cy2-sy)/tt-240*tt/2,life:tt,max:tt,c:k%2?P.blue:P.vinyl,s:2,g:240})}const wasT=p.th||p.fr;p.th=0;p.fr=0;if(p.g<CR[p.c].d)p.g=Math.min(CR[p.c].d,p.g+.34);rowWet(i);pl.act=.6;pl.actK='water';SND.sfx('water');impact(cx2,cy2,.02);setTimeout(()=>rhythm('water',cx2,cy2,i),360);for(const t0 of [.36,.5])setTimeout(()=>{SND.sfx('drop');for(let k=0;k<7;k++)FX.push({x:cx2-20+Math.random()*40,y:cy2+4,vx:(Math.random()-.5)*50,vy:-55-Math.random()*40,life:.3,max:.3,c:k%2?P.vinyl:P.white,s:2,g:300})},t0*1000);
   for(let k=0;k<14;k++)FX.push({x:cx2-18+Math.random()*36,y:cy2-32-Math.random()*10,vx:(Math.random()-.5)*16,vy:44+Math.random()*50,life:.45,max:.45,c:k%3?P.blue:P.vinyl,s:2,g:160});
   pop(cx2,cy2-34,wasT?'살아났다!':'촉촉',P.vinyl,6);p.pop=.4;if(S.tut===3){S.tut=4}save();
   if(mature(p))pop(cx2,cy2-56,'다 컸다!',P.coin,6);return}
  const dl=CR[p.c].d-p.g;pop(cx2,cy2-34,fe?'비닐을 덮어 줄까요?':dl<=1?'내일이면 다 커요':'물 줬어요 · 내일 또 커요',P.white,5)}}
// 뽑기: 짝도 다 컸으면 한 번에 딸려 온다(기운은 한 번만 쓴다). 밭과 바구니는 바로 바뀌고, 소리와 흙은 한 박자 뒤
function doPull(i){if(!mature(S.plots[i]))return;const j=mateOf(i),two=j!=null&&mature(S.plots[j]);if(S.scene!=='dawn')spend(1);const a=takePlot(i),b=two?takePlot(j):null;pullFx(i,a,two);
 if(b)setTimeout(()=>{if(!S||!ov)return;const c=PLOT(j);SND.sfx('pull');SND.sfx('crumble');rhythm('pull',c.cx,c.cy,j);clods(c.cx,c.cy+6,12);puff(c.cx,c.cy+8,14,[P.soilL,P.soil,P.leafL],28,18);pop(c.cx,c.cy-34,'쑥쑥!',P.leafL,8);fly(b.t,c.cx,c.cy,basketPos().x,basketPos().y,()=>{SND.sfx('ui');basketBump=.25},1)},botOn?0:170);
 if(S.tut===0){S.tut=1;S.tutI=4}
 save()}
function takePlot(i){const p=S.plots[i],t=p.c,q=p.q;addInv(t,q);S.today.push(t);
 if(t==='sangchu'&&(p.lc||0)<1){p.lc=(p.lc||0)+1;p.g=CR[t].d-1;p.w=0}else Object.assign(p,{s:1,c:'',g:0,w:0,q:3,fr:0,th:0,tq:0,cv:0,lc:0});return {t,q}}
// 처음 해 보는 순간(첫 뽑기·첫 냉이·첫 손님): 반짝임 한 바퀴와 큰 글자 한 번. 저장된 것으로 처음인지 가린다
let wowQ=null,wowP=0;function wow(x,y,str,py){wowQ={x,y,t0:clock};shake=Math.max(shake,.22);setTimeout(()=>{SND.sfx('happy');SND.sfx('note',5);puff(x,y-10,22,[P.coin,P.white,'#fff3b0'],40,26);pop(x,y+(py==null?-58:py),str,P.coin,11)},330);setTimeout(()=>puff(x,y-16,14,[P.white,'#fff3b0'],30,30),620)}
function wowDraw(){const w=wowQ;if(!w||!BY())return;const a=(clock-w.t0)/1.6;if(a>=1){wowQ=null;return}BY().twinkle(lx,w.x,w.y-14,30+a*26,a,clock);BY().twinkle(lx,w.x,w.y-14,16+a*14,Math.min(.99,a*1.3),clock+1)}
function pullFx(i,{t,q},big){const c=PLOT(i),cx2=c.cx,cy2=c.cy;if(S.day===1&&!wowP&&S.today.filter(x=>x!=='naengi').length<=2){wowP=1;wow(cx2,cy2,'첫 수확!',30)}
 plyr.act=.42;plyr.actK='pull';plyr.veg=t;plyr.sq=1;shake=.18;SND.sfx('pull');rhythm('pull',cx2,cy2,i);SND.sfx('crumble');impact(cx2,cy2,.09);clods(cx2,cy2+6,q>=3?18:12);FX.push({k:'flash',x:c.x,y:c.y,w:c.w,h:c.h,life:.06,max:.06});puff(cx2,cy2+8,18,[P.soilL,P.soil,P.soilD,P.leafL],34,22);
 pop(cx2,cy2-34,'쑥!',P.coin,9);if(big||q>=3)setTimeout(()=>pop(cx2+(big?0:cx2>FM().beds[0].x+FM().cell.w*3?-52:52),cy2-(big?66:30),big?'큰 놈이다!':'실하다!',big?P.coin:'#d6f58a',8),180);
 fly(t,cx2,cy2,basketPos().x,basketPos().y,()=>{SND.sfx('ui');basketBump=.25},big)}
// 이어서 일하면 리듬이 붙는다: 소리가 한 음씩 오르고, 흙·물방울이 더 튀고, 옆 채소가 같이 살랑인다. 글자도 숫자도 없고, 쉬면 조용히 처음으로
const RH={n:-1,t:-9};function rhythm(k,x,y,i){RH.n=clock-RH.t<3.4?Math.min(8,RH.n+1):0;RH.t=clock;const n=RH.n;SND.sfx('tune',n+({water:10,pull:20,hoe:30}[k]||0));if(!n)return;
 const C=k==='water'?[P.vinyl,P.white,P.blue]:[P.soilL,P.soil,k==='hoe'?P.soilD:P.leafL];for(let q=0;q<4+n*2;q++){const a=Math.PI*(1.08+.84*(q+.5)/(4+n*2)),v=70+n*9+Math.random()*34;FX.push({x:x+Math.cos(a)*14,y:y+4,vx:Math.cos(a)*v,vy:Math.sin(a)*v*1.25,life:.42+n*.02,max:.6,c:C[q%3],s:q%3?2:3,g:330})}
 if(i!=null&&n>1)S.plots.forEach((p,j)=>{if(j===i||p.s!==2||!(p.g>0))return;const c=PLOT(j),d=Math.hypot(c.cx-x,c.cy-y);if(d<60+n*22)setTimeout(()=>{if(!(p.wig>0))p.wig=.16+n*.02},d*1.6)});if(n>=4&&!OPT.calm){for(let q=0;q<3;q++)FX.push({x:x-20+q*20,y:y-18-Math.random()*10,vx:(q-1)*16,vy:-34-Math.random()*14,life:.7,max:.7,c:k==='water'?P.white:P.coin,s:2,g:20})}}
// 쑥은 뿌리째 캐지 않는다: 순만 톡, 톡, 톡
let sprig=null;function pickSprig(k){if(!sprig||sprig.k!==k||sprig.d!==S.day)sprig={k,d:S.day,n:0};const c=NG(k);if(S.en<=0&&S.scene!=='dawn'){tired();return}sprig.n++;if(sprig.n>=3){doDig(k);return}plyr.act=.3;plyr.actK='plant';plyr.sq=.5;SND.sfx('plant');puff(c.x,c.y,6,[P.leaf,P.leafL],16,12);fly('ssuk',c.x,c.y-6,plyr.x,HEAD(plyr,-14),null);pop(c.x+(sprig.n-2)*18,c.y-34,'톡',P.leafL,8)}
// 캔 것이 어디로 가는지 그림 하나로: 곧 할 요리의 접시, 다음 장에 찾을 사람이 있으면 장바구니
let useP=null;function herbUse(t,x,y){const Q=ST();if(!Q)return;const id=Object.keys(Q.COOK).find(id=>(Q.COOK[id].need||{})[t]&&!(S.cook||{})[id]&&COOKDAY(id)>=S.day&&COOKDAY(id)<=S.day+4),nm=[3,8,13,18].find(d=>d>=S.day),_=Q._,want=nm&&(_.RAIN.some(g=>g.d===nm&&g.good.includes(t))||nm===18&&_.ORDER.some(g=>g.good.includes(t)));if(id||want)useP={x,y:y-46,t:clock,d:id||'',w:want?1:0}}
function useBubble(){const u=useP,T=clock-u.t,e=Math.min(1,T/.18),x=Math.round(u.x),y=Math.round(u.y-16*e-(T>1.6?(T-1.6)*20:0)),n=(u.d?1:0)+(u.w?1:0),w=n*44+8;lx.globalAlpha=T>1.7?Math.max(0,(2-T)/.3):1;ART.panel(lx,x-w/2,y-42,w,42,'cream');let X=x-w/2+4;if(u.d){const c=ART.dishC(u.d);if(c){const k=Math.min(1,40/c.width);lx.drawImage(c,Math.round(X+22-c.width*k/2),Math.round(y-21-c.height*k/2),Math.round(c.width*k),Math.round(c.height*k))}X+=44}if(u.w)ART.icon(lx,'basket',X+6,y-37,2);lx.globalAlpha=1}
const COOKD={};function COOKDAY(id){if(COOKD[id]===undefined){const e=ST()._.SC.find(e=>e.pre.concat(e.post||[]).some(s=>s.k==='cook'&&s.id===id));COOKD[id]=e?e.d:0}return COOKD[id]}
function doDig(k){const c=NG(k),cx2=c.x,cy2=c.y;if(!ngReady(k))return;if(S.en<=0&&S.scene!=='dawn'){tired();return}if(S.scene!=='dawn')spend(1);
 S.ng[k]=S.day+1;const t=ngCrop(k);sprig=null;addInv(t,3);S.today.push(t);herbUse(t,cx2,cy2);plyr.act=.42;plyr.actK='dig';plyr.veg=PV(t);plyr.sq=1;shake=.14;SND.sfx('pull');rhythm('pull',cx2,cy2);SND.sfx('crumble');impact(cx2,cy2,.075);clods(cx2,cy2+6,11,130);puff(cx2,cy2+8,14,[P.soilL,P.white,P.leaf],28,18);pop(cx2,cy2-34,CR[t].n+' 쑥!',P.coin,7);
 if(S.day===1&&S.ng.filter(v=>v>1).length===1)wow(cx2,cy2,'첫 냉이!');
 fly(t,cx2,cy2,basketPos().x,basketPos().y,()=>{basketBump=.25});save()}

let basketBump=0,coinBump=0,hitStop=0;const cam={x:0,y:0};
// 손맛(12/25 라운드 4: 입자만 더하지 말고 방법을 바꿈): 멈칫(hit-stop)·카메라 살짝 끌림
function clods(x,y,n,v){for(let i=0;i<n;i++)FX.push({x:x-8+Math.random()*16,y:y+4,vx:(Math.random()-.5)*(v||170),vy:-95-Math.random()*95,life:.5+Math.random()*.25,max:.75,c:i%3===0?P.soilL:i%3===1?P.soil:P.soilD,s:i%4===0?6:i%2?4:3,g:420})}   // 뽑을 때 튀는 흙덩이
function impact(x,y,hs,k){hitStop=Math.max(hitStop,hs||.05);cam.x=Math.max(-3,Math.min(3,(x-plyr.x)*.07+(k||0)));cam.y=Math.max(-3,Math.min(3,(y-plyr.y)*.07+1))}
function basketPos(){const b=HP.basket||{x:40,y:L.H-30};return {x:b.x+VIEW.x,y:b.y+VIEW.y}}   // 아래 줄 바구니 그림의 세상 좌표

// ───────── 까치·공·인물 사건(하루에 웃음 하나)
function magpieIn(target){const tx2=target.x,ty2=target.y;const lf=tx2<VIEW.x+L.W/2;mg={st:'in',x:lf?VIEW.x-20:VIEW.x+L.W+20,y:ty2-110,tx:tx2,ty:ty2,vx:lf?1:-1,t:0,target,hat:false};SND.sfx('magpie')}
function shoo(){if(!mg)return;SND.sfx('shoo');SND.sfx('magpie');for(let i=0;i<6;i++)FX.push({ic:'feather',x:mg.x,y:mg.y-8,vx:(Math.random()-.5)*64,vy:-24-Math.random()*44,life:1,max:1,g:64});
 pop(mg.x,mg.y-44,'훠이!',P.white,7);if(mg.hat){mg.hat=false;S.ev.d5hat='saved';S.ev.hatShoo=1}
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
function giftDrop(){const {x,y}=FM().spot.gift;for(let i=0;i<8;i++)FX.push({x,y,vx:(Math.random()-.5)*44,vy:-44-Math.random()*44,life:.6,max:.6,c:P.coin,s:3,g:150});pop(x,y-30,'반짝',P.coin,6);SND.sfx('coin');S.ev.button=1}

// ───────── 장터
const meStall=()=>{if(plyr){const e=mkMap().me;plyr.x=e.x;plyr.y=e.y;plyr.dir=0;plyr.tx=null;plyr.path=null;plyr.next=null}};
const bk=(n,alt)=>{const Q=ST();if(!Q)return alt;const c=S.ev.bk=S.ev.bk||{},s=Q.line(S,n,c[n]||0);c[n]=(c[n]||0)+1;return s?s.t:alt};   // 장날 짧은 말(자료의 묶음에서 차례로)
const ensure=(t,n)=>{while(inv(t)<n)addInv(t,3)};
// 장날 길 장면은 다 뽑고 '장터로 가기'를 누른 뒤에: 길을 걷고 나서 집 밭으로 돌아오지 않게
function goMarket(raw){if(!raw&&S.scene==='dawn'&&ST()){const s=ST().next(S,{slot:'morning'});if(s){runScene(s,{then:()=>goMarket()});return}}mg=null;NP.length=0;fade=1;if(S.day===3){const tot=SELL.reduce((a,t)=>a+inv(t),0);for(let k=tot;k<Math.min(9,tot+2);k++)addInv('spinach',3);ensure('spinach',2)}// 첫 장 재고 바닥선 9단(1일차 수확 +1~2에 해당)
 const gu=ST()&&S.day===8?(ST().market(S)||{}).guests:null;if(S.day===8){ensure('naengi',2);if(gu)ensure('spinach',1)}
 const mk=ST()&&ST().market(S)||{},kind=['rain','order','feast'].includes(mk.kind)?mk.kind:'';for(const g of kind==='rain'?mk.guests.concat(mk.extra||[]):kind==='order'?mk.orders:[])if(!g.good.some(t=>inv(t)>0))ensure(g.good[0],1);   // 찾는 것이 하나는 있게(비 오는 장·부탁 보따리)
 if(kind==='order')for(const t of ['ssuk','sangchu','jjokpa','yeolmu','spinach'])ensure(t,1)   // 이야기가 부르는 것은 늘 있다: 말씨 손님 몫 시금치 한 단, 마지막 냉이 한 단
 S.scene='market';const m=S.mk={ph:'prep',front:[],t:0,inv0:JSON.stringify(S.inv),c0:S.coins,dum0:JSON.stringify(S.dum||{}),pk0:S.ev['pick'+S.day]||'',served:0,earned:0,q:[],gh:gu?'spinach':0};if(kind)m.kind=kind;
 const have=SELL.filter(t=>inv(t)>0).sort((a,b)=>inv(b)-inv(a));m.front=have.slice(0,2);cust.length=0;meStall();seedWalkers();save();SND.bgm(!SND.muted,'market');pumpT=.6}
function openMarket(){const m=S.mk;if(m.kind==='feast')return;if(m.kind){openSlow();return}m.ph='sell';m.t=0;m.len=S.day===8?90:50;m.resv=null;m.magDone=S.day!==3&&S.day!==8;m.q=plan();m.groups={};m.pend=[];m.faces=[];m.dumW=[];m.clapW=[];m.st={sim:0,maxWait:0,served:0,left:0,dum:0,clap:0,groups:0,pick:'',ch:0,empty:0,mag:0,hint:0,so:0};m.cres=null;m.cdone={};m.prevN=0;
 // '누구 줄까' 몫 한 단은 장이 열릴 때부터 맡아 둔다(덤·실수로 먼저 다 나가도 누구 줄까는 꼭 온다). 사장님 냉이 이야기를 지키려고 냉이 말고 다른 것부터
 if(m.q.some(o=>o.pick)){const h=SELL.filter(t=>inv(t)>0&&t!=='naengi');m.resv=h.length?h.reduce((a,b)=>inv(b)<inv(a)?b:a):scarcest();const st=S.day===3?'spinach':S.day===8?'naengi':'';if(st&&inv(st)>0)m.resv=st}   // 이야기 속 마지막 한 단: 3일 시금치, 8일 냉이
 nextPair();
 SND.sfx('happy');save();
 const gs=ST()&&S.day===8?(ST().market(S)||{}).guests:null;if(S.day===3)mk1('first');else if(gs)mk1('seed',()=>{if(gs[0]&&m.gh)guestCard(gs[0],()=>{m.gh=0})});else m.gh=0}
// ── 천천히 여는 장(13일 비 · 18일 부탁 보따리 · 23일 한 상): 시계도 참을성도 없다. 한 사람씩 온다
const guestSpr=id=>SPR[gface(id)]||'v3';
let mkWait=null;
function openSlow(){const m=S.mk;mkWait=null;m.ag=0;m.ph='sell';m.t=0;m.q=[];m.groups={};m.pend=[];m.faces=[];m.dumW=[];m.clapW=[];m.resv=m.cres=null;m.mag=null;m.magDone=1;m.gh=0;m.n=0;m.od=[];m.st={served:0};SND.sfx('happy');save();if(m.kind==='rain')rainNext();else if(m.kind==='order')orderNext()}
function visit(who,then){cust.length=0;cust.push({who,x:VIEW.x-24,y:MK.counter.y,hand:0,dir:2,moving:true,st:'visit',vx:MX(68),cb:then,pat:99,want:''})}
function visitOut(){for(const c of cust)if(c.st==='visit'){c.vx=VIEW.x+L.W+60;c.out=1;c.cb=null;c.hop=.4}}
function updVisit(dt){if(mkWait&&(mkWait[0]-=botOn?dt*3:dt)<=0){const f=mkWait[1];mkWait=null;f()}const v=(botOn?200:62)*mkMap().k*dt;for(let i=cust.length-1;i>=0;i--){const c=cust[i];if(c.hop>0)c.hop-=dt;if(c.st!=='visit'||c.vx==null)continue;const d=c.vx-c.x;if(Math.abs(d)<=v){c.x=c.vx;c.vx=null;c.moving=false;c.dir=1;if(c.out){cust.splice(i,1);continue}const f=c.cb;c.cb=null;if(f)f()}else{c.x+=Math.sign(d)*v;c.moving=true;c.dir=d>0?2:3}}}
// 13일: 꼭 나오는 넷 → (둘 뒤 천막 반쪽) → 더 팔지 물음 → 덤 둘
function rainNext(){const m=S.mk;if(m.n===0&&buySay('bench',rainNext,'elder'))return;if((m.n===1||m.n===3)&&m.hm!==m.n){m.hm=m.n;if(mkMid(rainNext))return}const M=ST().market(S),G=M.guests,X=M.extra||[];if(m.n===2&&!m.hf){m.hf=1;mk1('half',rainNext);return}
 if(m.n===G.length&&!m.mo&&M.more){m.mo=1;modal={k:'choose',s:{q:M.more.q,opts:[{i:1,t:M.more.yes},{i:2,t:M.more.no}]},t0:clock,sel:-1,ft:0,who:'me',cb:i=>{if(i===1)rainNext();else slowEnd()}};return}
 if(m.n>=1&&againNext(M,rainNext))return;const g=G.concat(X)[m.n];if(!g){slowEnd();return}visit(guestSpr(g.id),()=>guestCard(g,()=>{visitOut();m.n++;save();rainNext()}))}
// 지난 장에 알아본 손님: 말없이 와서 손만 내밀고, 늘 사던 것을 받아 간다
function againNext(M,then){const m=S.mk,A=M.again||[],id=A[m.ag|0];if(!id)return false;m.ag=(m.ag|0)+1;const w=guestSpr(id);visit(w,()=>{const c=cust.find(c=>c.st==='visit'),h=SELL.filter(t=>inv(t)>2).sort((a,b)=>inv(b)-inv(a))[0];if(c){c.hand=1;c.hop=.4}SND.sfx('ui');mkWait=[.8,()=>{if(c&&h){takeInv(h);fly(h,MK.back.x,MK.back.y-20,c.x,c.y-24,()=>{c.hand=0;c.hop=.5;SND.sfx('happy')});S.coins+=CR[h].pr;m.earned+=CR[h].pr;coinBump=.3;m.faces.push(w);save()}mkWait=[1,()=>{visitOut();mkWait=[.5,then]}]}]});return true}
// 18일: 말없이 선 사람을 보고, 다섯 쪽지 가운데 누구 것인지 짐작해 싸 준다. 어긋나면 그 사람 쪽지가 펴지고 그대로 이어 간다
const OARR=[2,0,4,1,3];
function orderNext(){const m=S.mk,O=ST().market(S).orders,k=m.od.length;if(!k&&buySay('bench',orderNext,'elder'))return;if(k>=2&&!m.s3){m.s3=1;mk1('seat3',orderNext);return}if(k>=4&&!m.sg){m.sg=1;mk1('sign',orderNext);return}if(k>=O.length){slowEnd();return}
 const M=ST().market(S);if(k>=1&&againNext(M,orderNext))return;
 if(M.early){const p=OARR.map(i=>O[i]).find(o=>o&&!m.od.includes(o.id));visit(p.w==='guest'?guestSpr(p.id):p.w,()=>orderCard(O,p,-1));return}
 modal={k:'order',O,i:O.findIndex(o=>!m.od.includes(o.id)),sel:'',ft:0,t0:clock}}
function orderCard(O,p,fix){modal={k:'order',O,p,i:fix,fix:fix>=0?1:0,sel:'',ft:0,t0:clock}}
function orderOffer(md,t){const p=md.p,m=S.mk,O=md.O,r=md.fix?null:ST().offer(S,p.id,O[md.i].id,[t]);if(r&&!r.ok){modal={k:'hush'};SND.sfx('plant');runSteps(r.steps,()=>orderCard(O,p,O.indexOf(p)),null,p.id);return}
 if(r){adopt(r);known(p.id)}const st=r?r.steps:ST().order(S,p.id,[t]).steps,w=p.w==='guest'?guestSpr(p.id):p.w;takeInv(t);modal={k:'hush'};SND.sfx('happy');m.od.push(p.id);m.served++;m.st.served++;m.faces.push(w);S.coins+=CR[t].pr+1;m.earned+=CR[t].pr+1;coinBump=.3;save();runSteps(st,()=>{visitOut();save();mkWait=[.4,orderNext]},null,p.id);if(r&&RUN)RUN.kn=p.w==='guest'?gface(p.id)||'uncle':p.w}
const CLUE={father:'lens2',stand:'rice',cough:'medicine',guest:'chili',next:'apron2'};
function orderGive(md,t){const o=md.O[md.i],r=ST().order(S,o.id,[t]),m=S.mk,w=o.w==='guest'?guestSpr(o.id):o.w;takeInv(t);modal={k:'hush'};SND.sfx('happy');m.od.push(o.id);m.served++;m.st.served++;m.faces.push(w);S.coins+=CR[t].pr+1;m.earned+=CR[t].pr+1;coinBump=.3;save();visit(w,()=>{runSteps(r.steps,()=>{visitOut();save();orderNext()},null,o.id)})}
function orderUI(m){if(m.p){orderUI2(m);return}const F=L.f,P2=L.mode==='P',cx2=L.W/2,lock=clock-m.t0<.4,n=m.O.length,gw=Math.min(76,Math.floor((L.W-16)/n)),sh=P2?64:54,y=P2?Math.round(L.H*.12):52,o=m.O[m.i],sz=TF();tint(.4,P.ink);
 if(m.sel&&!lock)hits.push({x:0,y:0,w:L.W,h:L.H,fn:()=>{m.sel='';m.ft=0;SND.sfx('ui')},id:'out'});
 m.O.forEach((q,i)=>{const X=Math.round(cx2-gw*n/2+i*gw),dn=S.mk.od.includes(q.id);ART.slot(lx,X+2,y,gw-4,sh,i===m.i);if(dn)ART.face(lx,q.w==='guest'?guestSpr(q.id):q.w,X+gw/2-20,y+(sh-40)/2,40);else{ART.item(lx,'paper',X+gw/2,y+sh/2-2+(i===m.i?Math.sin(clock*4)*2:0),gw>70?1:.8);if(!lock)hits.push({x:X,y:y-4,w:gw,h:sh+8,fn:()=>{m.i=i;m.sel='';SND.sfx('plant')},id:'od'+i})}});
 const w=Math.min(L.W-24,330),ls=wrap(o.note.t,sz,w-44),h=Math.round(Math.max(P2?120:84,ls.length*LH(sz)+40)),x=Math.round((L.W-w)/2),Y=y+sh+(P2?22:12);occlude(x,Y,w,h);area(w,h);ART.panel(lx,x,Y,w,h,'paper');lx.fillStyle='#dcc4a4';for(let i=0;i<Math.floor((h-24)/LH(sz));i++)lx.fillRect(x+16,Math.round(Y+15+(i+1)*LH(sz)),w-32,1);ls.forEach((t,i)=>tx(t,x+20,Y+16+i*LH(sz),sz,P.blueD||'#34467f'));
 cropRow(m,lock,t=>orderGive(m,t));tx(m.sel?'한 번 더 누르면 묶어서 건네요':'쪽지를 읽고, 맞을 것 같은 걸 묶어요',cx2,L.H-F.s-(P2?34:10),F.s,P.white,'center',{ol:P.ink})}
function orderUI2(m){const F=L.f,P2=L.mode==='P',cx2=L.W/2,lock=clock-m.t0<.5,n=m.O.length,p=m.p,id=p.id,who=p.w==='guest'?gface(id)||'uncle':p.w,k=P2?2:1,fs=104*k,fx=Math.round(P2?cx2-(fs+70)/2:Math.max(cx2-232,Math.min(L.W-fs-56-300-10,L.badge?L.badge.x+L.badge.w+8:0))),fy=P2?Math.round(L.H*.085):14,sz=TF();tint(.4,P.ink);
 if(m.sel&&!lock)hits.push({x:0,y:0,w:L.W,h:L.H,fn:()=>{m.sel='';m.ft=0;SND.sfx('ui')},id:'out'});
 const good=m.sel&&m.ft>.3&&m.fix&&p.good.includes(m.sel),c=window.Portraits&&window.Portraits.tile(who,good?'smile':'normal',!good&&clock%3.9<.13);occlude(fx,fy,fs,fs);if(c)lx.drawImage(c,fx,fy,fs,fs);
 // 단서는 손에 든 물건 그림으로만(글로 풀지 않는다)
 const iw=P2?76:56,ix=fx+fs-(P2?14:12),iy=fy+fs-iw-(P2?14:6);ART.slot(lx,ix,iy,iw,iw,false);ART.item(lx,CLUE[id]||'paper',ix+iw/2,iy+iw/2+Math.round(Math.sin(clock*2)*1.4),P2?1.5:1);
 const X0=P2?12:fx+fs+iw,BR=L.ui.btn,w=P2?L.W-24:Math.min(L.W-X0-10,300,L.W-BR.r-3*BR.w-2*BR.gap-6-X0),gw=Math.floor(w/n),sh=P2?64:48,y=P2?fy+fs+16:14;
 occlude(X0,y,w,sh);m.O.forEach((q,i)=>{const X=X0+i*gw,dn=S.mk.od.includes(q.id),dim=m.fix&&i!==m.i;ART.slot(lx,X+1,y,gw-3,sh,i===m.i);if(dn)ART.face(lx,q.w==='guest'?guestSpr(q.id):q.w,X+gw/2-18,y+(sh-36)/2,36);else{if(dim)lx.globalAlpha=.35;ART.item(lx,'paper',X+gw/2,y+sh/2-2+(i===m.i?Math.sin(clock*4)*2:0),gw>66?1:.8);lx.globalAlpha=1;if(!lock&&!m.fix)hits.push({x:X,y:y-3,w:gw,h:Math.max(sh+6,BH()),fn:()=>{m.i=i;m.sel='';m.ft=0;SND.sfx('plant')},id:'od'+i})}});
 const o=m.O[m.i],Y=y+sh+(P2?12:8);if(o){const ls=wrap(o.note.t,sz,w-34),h=Math.round(ls.length*LH(sz)+22);occlude(X0,Y,w,h);area(w,h);ART.panel(lx,X0,Y,w,h,'paper');ls.forEach((t,i)=>{lx.fillStyle='#dcc4a4';lx.fillRect(X0+14,Math.round(Y+9+(i+1)*LH(sz)),w-28,1);tx(t,X0+17,Y+10+i*LH(sz),sz,P.blueD||'#34467f')})}
 cropRow(m,lock||!o,t=>orderOffer(m,t));strip1(!o?'누구 쪽지일까. 쪽지를 하나 펴 봐요':m.sel?'한 번 더 누르면 싸서 건네요':m.fix?'이 사람 쪽지였다. 무엇을 싸 줄까':'이 사람 것 같으면, 싸 줄 걸 골라요',cx2,L.H-F.s-(P2?34:10),F.s)}
function slowEnd(){const m=S.mk;m.ph='after';afterMarket()}
// 23일: 장터에서 한 숟갈씩(mk0) → 꽃길 → 마당의 한 상. 파는 것은 없다. 한 사람에 한 그릇씩 덜어 준다
function flowerRoad(){const M=mkMap(),ln=lanes(),who=['sunja','boss','mikyung','bonggu','doyun','jiyoung','junho','h1','h2','g1','g2','s1'];cust.length=0;WALK.length=0;NP.forEach(p=>{p.dead=1});who.forEach((w,i)=>WALK.push({who:w,x:VIEW.x+L.W*.62-i*46,y:ln[i%ln.length]+(i%3)*3,vx:64,t:i*.13}));for(let i=0;i<60;i++)FX.push({x:VIEW.x+Math.random()*L.W,y:VIEW.y+Math.random()*L.H*.8-20,vx:18+Math.random()*16,vy:14+Math.random()*16,life:5,max:5,c:i%3?'#f2a7b8':P.white,s:2+i%2,g:0,k:'petal'});ART.placePrep('feast',yardNow().o,L.mode==='P')}
function feastGo(){const m=S.mk;m.ph='sell';m.fe=m.fe||1;m.t=0;m.q=[];m.tk=m.tk||{};m.st={served:0};save();mk1('seed',()=>foodSay(()=>mk1('sibling',()=>mk1('cloth',()=>mk1('spoon',()=>{m.fe=2;fade=1;save();modal={k:'taste',w:'',t0:clock}})))))}
function tasteUI(m){const mk=S.mk,M=ST().market(S),F=L.f,P2=L.mode==='P',cx2=L.W/2,G=M.guests,n=G.length,lock=clock-m.t0<.4,cw=Math.min(62,Math.floor((L.W-14)/n)),fs=Math.min(48,cw-4),bh=BH(),dh=P2?84:62,H=12+LH(F.m)+fs+12+dh+(P2?14:9)+bh+8,w=Math.min(L.W-10,470),x=Math.round((L.W-w)/2),y=L.H-H-8,left=G.filter(g=>!mk.tk[g]);panel(x,y,w,H,'paper');
 tx(m.w?NM(m.w)+'에게 무엇을 덜어 줄까':'누구 그릇이 비었지?',cx2,y+9,F.m,P.redD,'center');const y1=y+12+LH(F.m);
 G.forEach((g,i)=>{const X=Math.round(cx2-cw*n/2+i*cw+(cw-fs)/2),d=mk.tk[g],hop=m.w===g?-3:0;ART.slot(lx,X-2,y1-2,fs+4,fs+4,m.w===g);ART.face(lx,g==='manseok'?'boss':g,X,y1+hop,fs);if(d){const c=ART.dishC(d);if(c)lx.drawImage(c,X+fs-24,y1+fs-18,26,Math.round(26*c.height/c.width))}if(M.bring&&M.bring[g])ART.item(lx,M.bring[g],X+8,y1+6,.62);if(!d&&!lock)hits.push({x:X-3,y:y1-3,w:cw,h:Math.max(fs+6,BH()),fn:()=>{m.w=g;SND.sfx('ui')},id:'t-'+g})});
 const y2=y1+fs+12,dw=Math.min(120,Math.floor((w-24)/3));M.dishes.forEach((d,i)=>{const X=Math.round(cx2-dw*1.5+i*dw),c=ART.dishC(d),off=!m.w;ART.slot(lx,X+3,y2,dw-6,dh,false);if(c)lx.drawImage(c,Math.round(X+(dw-c.width)/2),y2+3);tx((ST().COOK[d]||{n:''}).n,X+dw/2,y2+dh-F.s-4,F.s,off?P.soilL:P.ink,'center');if(!off&&!lock)hits.push({x:X,y:y2-2,w:dw,h:dh+4,fn:()=>tasteGive(m.w,d),id:'d-'+d})});
 btn(cx2-E(50),y+H-bh-8,E(100),bh,left.length?'다 같이 먹자':'잘 먹었습니다',tasteEnd,{st:left.length?'cream':'green',col:left.length?P.ink:P.white,id:'tend'})}
function tasteGive(w,d){const mk=S.mk;mk.tk[w]=d;modal={k:'hush'};SND.sfx('plant');save();runSteps(ST().taste(S,w,d),()=>{modal={k:'taste',w:'',t0:clock};const G=ST().market(S).guests;if(G.every(g=>mk.tk[g]))tasteEnd()})}
function tasteEnd(){const m=S.mk;S.photo=S.photo||{};S.photo[S.day]=Object.assign({},PH23,{pk:''});modal=null;m.ph='photo';m.pt=PHT();m.phB=0;save()}
// 23일 한 상 사진: 만석과 미경이 처음으로 나란히
const PH23={f:['sunja','boss','mikyung','bonggu','doyun','jiyoung','junho','g1','h1','s1','v1','bride'],w:['sunja'],c:['doyun']};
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
 return Math.max(0,inv(t)-(m&&m.resv===t&&!(c&&c.pick)?1:0)-(cr&&cr.t===t&&!(c&&c.contest===cr.pid)?1:0)-(m&&m.gh===t?1:0)-(m&&t==='naengi'&&!(c&&c.who==='boss')&&m.q&&(m.q.some(o=>o.who==='boss'&&o.sp)||cust.some(x=>x.sp&&x.who==='boss'&&x.st!=='leave'&&x.st!=='paid'))?1:0))}   // 만석 아저씨 냉이 한 단도 올 때까지 남겨 둔다
// 8일째 두 무리 짝: 다음 짝 몫 한 단을 미리 맡아 둔다(가장 넉넉한 채소, 사장님 냉이 말고 먼저)
function nextPair(){const m=S.mk;if(!m||S.day!==8){if(m)m.cres=null;return}m.cdone=m.cdone||{};const pid=['c1','c2'].find(p=>!m.cdone[p]);if(!pid){m.cres=null;return}m.cres=null;const h=SELL.filter(t=>avail(t)>=1);if(!h.length){m.cdone[pid]=1;return}const mem=cust.find(x=>x.contest===pid&&x.st!=='leave'&&x.st!=='paid'&&inv(x.want)>0);if(mem){m.cres={pid,t:mem.want};cust.forEach(x=>{if(x.contest===pid&&x.st!=='paid')x.want=mem.want});return}const nn=h.filter(t=>t!=='naengi'),hh=nn.length?nn:h;m.cres={pid,t:hh.reduce((a,b)=>avail(b)>avail(a)?b:a)}}
function scarcestA(){const h=SELL.filter(t=>avail(t)>0);if(!h.length)return null;return h.reduce((a,b)=>avail(b)<avail(a)?b:a)}
const totA=()=>SELL.reduce((a,t)=>a+avail(t),0);
const pickPending=()=>{const m=S.mk;return !!m&&!m.st.pick&&(m.q.some(o=>o.pick)||cust.some(x=>x.pick&&x.st!=='leave'))};
function plan(){const d=S.day,q=[],stock={};SELL.forEach(t=>stock[t]=inv(t));
 const story=d===3?[{who:'sunja',want:stock.spinach>0?'spinach':'naengi',at:2,sp:'sunja3'},{who:'boss',want:'naengi',at:18,sp:'boss3'}]:[{who:'boss',want:'naengi',at:2,sp:'boss8'}];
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
 if(d===8)q.push({ev:'fish',at:24},{ev:'doyun',at:48});
 return q.sort((a,b)=>a.at-b.at)}
function custSpawn(c){const m=S.mk;
 if(c.ev==='magpie'){magpieMarket();return}
 if(c.ev==='doyun'){const k={who:'kid',x:MX(102),y:MK.counter.y-4,dir:0,st:'stay',moving:false,pose:'up',pat:99,want:'sangchu',box:1,tleft:9};k.who='doyun';cust.push(k);mk1('hawk');return}
 if(c.ev==='fish'){mk1('fish');return}
 if(c.lead||c.pick==='s'){const want=c.pick?(m.resv&&inv(m.resv)>0?m.resv:scarcest()):null;if(c.lead){const sc=scarcestA();if(sc)c.want=sc}if(c.pick){if(!want)return;m.resv=want;m.q.forEach(o=>{if(o.gid===c.gid)o.want=want});c.want=want}}
 if(c.pick==='n'){const s=cust.find(o=>o.gid===c.gid);c.want=s?s.want:scarcest();if(!c.want)return}
 if(c.contest){m.cdone=m.cdone||{};if(m.cdone[c.contest])c.contest='';else if(m.cres&&m.cres.pid===c.contest){if(inv(m.cres.t)<=0){const h=SELL.filter(t=>inv(t)>0);if(h.length){const sib=cust.find(x=>x.contest===c.contest&&x!==c&&x.st!=='leave');m.cres.t=sib&&inv(sib.want)>0?sib.want:h.reduce((a,b)=>inv(b)>inv(a)?b:a)}}if(inv(m.cres.t)>0)c.want=m.cres.t;else c.contest=''}else if(!m.cres){const t=scarcestA();if(t){m.cres={pid:c.contest,t};c.want=t}else c.contest=''}else{const sib=cust.find(x=>x.contest===c.contest&&x!==c&&x.st!=='leave');const h=SELL.filter(t=>avail(t)>=1);if(sib&&inv(sib.want)>0)c.want=sib.want;else if(h.length)c.want=h.reduce((a,b)=>avail(b)>avail(a)?b:a);else c.contest=''}}/* 앞 짝이 아직 고르는 중이면 같은 채소를 바라고 기다림(nextPair 가 그 채소를 맡음) */
 if(c.gid&&!m.groups[c.gid]){m.groups[c.gid]={n:c.gn||1,served:0,gone:0,dum:0,name:c.gname||''};if(!c.preview&&!c.pick)m.st.groups++}
 const P0=c.sp?(c.sp==='sunja3'?99:14):c.pick?14:c.preview?99:c.regular?12:c.doyun?6:7;
 const x0=MX(-12-cust.length*3);
 cust.push(Object.assign({x:x0,y:MK.counter.y,dir:2,moving:true,st:'walk',pat:P0,pat0:P0,flip:false},c));
 if(c.lead&&!c.regular&&(S.day===3||S.day===8)){const g=GRP3.find(o=>o.id===c.gname),cu=cust.find(o=>o.gid===c.gid);if(cu)cu.line=bk('wait',g?g.line:'')}}
function updMarket(dt){const m=S.mk;if(m&&m.kind){updVisit(dt);return}if(!m||m.ph!=='sell'||DLG.length||modal||RUN)return;if(!(S.day===3&&!m.st.served&&cust.length>=4))m.t+=dt;/* 첫 장은 첫 단을 건넬 때까지 새 손님도 넷에서 멈춘다(말풍선이 한 덩어리로 겹치던 것) */if(S.day===8&&m.t>m.len*.4&&!m.mag)cornerVisit(m);if(RUN)return;
 for(let i=m.pend.length-1;i>=0;i--){const p=m.pend[i];p.t-=dt;if(p.t<=0){m.pend.splice(i,1);p.fn()}}
 if(m.press)m.press.t+=dt;
 while(m.q.length&&m.q[0].at<=m.t)custSpawn(m.q.shift());
 updMag(dt);
 // 줄: 앞 네 사람은 좌판 앞에 나란히(무리 3명 + 앞 무리 남은 1명), 나머지는 뒤에 선다
 const K=mkMap().k;let slot=0;for(const c of cust){if(c.shrug>0)c.shrug-=dt;if(c.shake>0)c.shake-=dt;if(c.hop>0)c.hop-=dt;if(c.st==='leave'){c.x+=40*K*dt;c.dir=2;c.moving=true;continue}
  if(c.box){c.tleft-=dt;if(c.tleft<=0){c.st='leave';c.box=0;c.pose=null}continue}
  if(c.st==='stay'||c.st==='paid')continue;
  const tx2=MX(68-(slot<4?slot*20:62+(slot-3)*12));const front=slot<4;slot++;
  if(c.st==='wait'){continue}
  if(Math.abs(c.x-tx2)>1){c.x+=Math.sign(tx2-c.x)*Math.min(Math.abs(tx2-c.x),46*K*dt);c.moving=true;c.dir=2}
  else{c.moving=false;c.dir=1;if(front){if(c.st==='walk'){c.st='ask';c.askT=0;
     if(c.regular&&c.lead){const g=GRP3.find(o=>o.gid===c.gname||o.id===c.gname);giftFrom(c,g)}
     if(c.sp==='sunja3')m.st.hint=1;
     if(c.sp==='sunja3'&&!S.ev.dumTut){S.ev.dumTut=1;m.dumHint=1}}
   if(c.st==='ask'){c.askT+=dt;
    if(c.preview){if(c.askT>1.2&&!c.said){c.said=1;c.hop=.5;NK.say(c,bk('hint3','쪽파는 다음 장에 있어요?'));setTimeout(()=>{c.st='leave'},1400)}continue}
    if(!(c.contest&&!(m.cdone||{})[c.contest])&&!DLG.length&&!modal&&!(S.day===3&&!m.st.served))c.pat-=dt;/* 첫 장은 첫 단을 건넬 때까지 아무도 안 떠난다 *//* 말풍선·고르기 창이 떠 있는 동안은 아무도 조급해하지 않는다 *//* 두 무리 짝 손님은 고를 때까지 기다려 준다 */if(c.pat<=0&&c.saidNo){c.st='leave';c.hop=.3;m.st.so=(m.st.so||0)+1;const g=m.groups[c.gid];if(g)g.gone++;continue}// 다 팔려서 가는 건 웃으며 간다(놓친 손님 아님)
    if(c.pat<=0){c.st='leave';c.shrug=.6;NK.bye(c,bk('leave','…'));m.st.left++;if(c.pick&&!cust.some(x=>x!==c&&x.pick&&x.st==='ask'))m.resv=null;if(c.contest&&m.cres&&m.cres.pid===c.contest){(m.cdone=m.cdone||{})[c.contest]=1;nextPair()}const g=m.groups[c.gid];if(g)g.gone++}// 오래 기다리면 어깨 한번 으쓱하고 간다(벌 글자 없음)
    if(c.pat>0&&c.want&&avail(c.want,c)===0&&!c.saidNo&&c.who!=='boss'&&!c.pick&&!(c.contest&&!(m.cdone||{})[c.contest])){c.saidNo=1;c.pat=Math.min(c.pat,2.2);NK.bye(c,inv(c.want)>0?'아, 그건 맡아 둔 거구나~':JO(CR[c.want].n,'은','는')+' 다음 장에 살게요')}}}}}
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
 if(!m.q.length||m.t>m.len-12){m.pwT=(m.pwT||0)-dt;if(m.pwT<=0){m.pwT=2.5;photoOk({f:[...new Set(m.faces||[])].slice(0,12),w:[...new Set(m.dumW||[])],c:[...new Set(m.clapW||[])]})}else if(PW)PW.step()}   // 사진 미리 굽기: 지금까지 온 사람으로
 if((m.t>m.len||(!m.q.length&&!cust.some(c=>c.st!=='leave')&&!m.mag))&&!DLG.length){m.ph='after';afterMarket()}}
function counterCust(){return cust.find(c=>c.st==='ask'&&!c.moving&&!c.preview)}
const asking=()=>cust.filter(c=>c.st==='ask'&&!c.moving&&!c.preview);
// 덤 단골 선물(정해진 꾸미기 1개): 부부 → 밀짚모자, 세 자매 → 꽃무늬 보자기, 형제 → 손글씨 간판, 할아버지들 → 부채
const GIFTN={hat:'밀짚모자',cloth:'꽃무늬 보자기',sign:'손글씨 간판',fan:'부채'};
function giftFrom(c,g){if(!g||(S.gift&&S.gift[g.gift]))return;S.gift=S.gift||{};S.gift[g.gift]=1;if(g.gift==='cloth'){S.own.cflower=1;S.eq.cloth='cflower'}
 c.hop=.6;NK.say(c,bk('back','이거 받아요.'));puff(c.x,c.y-ART.PH,12,[P.red,P.coin,P.white],18,12);setTimeout(()=>pop(mkMap().tc,mkMap().ty+40,GIFTN[g.gift]+' 선물!',P.coin,6),700);SND.sfx('happy');save()}
// 장터 까치(3일 약 30초): 냉이 한 단을 물고 감 → 누르면 지나가던 할아버지 모자 위에 '척'
function magpieMarket(){const m=S.mk;const t=avail('naengi')>0?'naengi':scarcestA();if(!t)return;m.st.mag=1;const b=MK.front[m.front.indexOf(t)]||MK.back;m.mag={st:'in',x:Math.min(VIEW.x+L.W+20,MX(150)),y:mkMap().ty-40,tx:b.x,ty:b.y-34,t:0,want:t};SND.sfx('magpie')}
function updMag(dt){const m=S.mk,g=m&&m.mag;if(!g)return;g.t+=dt;
 if(g.st==='in'){g.x+=(g.tx-g.x)*Math.min(1,dt*3);g.y+=(g.ty-g.y)*Math.min(1,dt*3);if(Math.hypot(g.tx-g.x,g.ty-g.y)<2*mkMap().k){if(avail(g.want)<=0){g.st='out';return}takeInv(g.want);g.st='hold';g.t=0;pop(g.x,g.y-40,'깍!',P.white,6);
   cust.push({who:'g3',x:MX(-10),y:MK.counter.y+22,dir:2,st:'stay',moving:true,pat:99,want:'',walker:1})}}
 else if(g.st==='hold'){g.x+=(MX(70)-g.x)*dt*1.2;g.y+=(mkMap().ty+70-g.y)*dt*1.2;const gp=cust.find(c=>c.walker);if(gp&&gp.x<MX(60)){gp.x+=24*mkMap().k*dt;gp.moving=true}if(g.t>3.5)dropMag()}
 else if(g.st==='drop'){g.t2-=dt;if(g.t2<=0){g.st='out';g.t=0}}
 else if(g.st==='out'){g.x+=90*mkMap().k*dt;g.y-=40*mkMap().k*dt;if(g.t>2)m.mag=null}}
function dropMag(){const m=S.mk,g=m.mag;if(!g||g.st!=='hold')return;g.st='drop';g.t2=.6;const gp=cust.find(c=>c.walker);SND.sfx('shake');
 if(gp){fly(g.want,g.x,g.y+14,gp.x,gp.y-ART.PH-6,()=>{gp.hatB=g.want;gp.hop=.5;SND.sfx('happy');gp.moving=false;const go=()=>{const val=CR[g.want].pr;for(let i=0;i<val;i++)setTimeout(()=>fly('coin',gp.x,gp.y-30,MK.coin.x,MK.coin.y-20,()=>{S.coins++;m.earned++;SND.sfx('coin');coinBump=.18;save()}),200+i*120);m.faces.push('g3');gp.st='leave';gp.walker=0;save()};mk1('magpie',go)})}}
function tapMarket(wx,wy,down){const m=S.mk;if(!m)return;
 const on=f=>Math.abs(wx-f.x)<=26&&wy>=f.y-48&&wy<f.y+18,hitF=k=>on(MK.front[k]),hitB=on(MK.back);
 if(m.ph==='prep'){for(let k=0;k<2;k++)if(hitF(k)){modal={k:'pick',slot:k};SND.sfx('ui');return}return}
 if(m.ph!=='sell')return;
 if(m.mag&&m.mag.st==='hold'&&Math.abs(wx-m.mag.x)<32&&Math.abs(wy-m.mag.y-6)<34){dropMag();return}
 for(let k=0;k<2;k++)if(hitF(k)){if(!asking().length){if(S.day!==3){modal={k:'pick',slot:k};SND.sfx('ui')}return}// 손님이 없을 때 앞줄 바구니 = 앞줄 바꾸기
  m.press={k,t:0};pressFx(MK.front[k].x-26,MK.front[k].y-40,52,40);return}// 누르기 시작: 떼면 건넴, 0.4초 넘게 꾹 = 덤
 if(hitB){modal={k:'back'};SND.sfx('ui');return}if(NK.tap&&NK.tap(wx,wy))SND.sfx('ui')}
function marketRelease(){const m=S.mk;if(!m||!m.press)return;const p=m.press;m.press=null;if(m.ph!=='sell')return;give(m.front[p.k],MK.front[p.k],{dum:p.t>=.4})}
function give(t,from,o){o=o||{};const m=S.mk,as=asking();if(!t||inv(t)===0){SND.sfx('nope');return}if(!as.length){pop(mkMap().tc,mkMap().ty+150,'손님을 기다려요',P.white,5);return}
 const cand=as.filter(x=>x.want===t&&avail(t,x)>0);if(!cand.length&&as.some(x=>x.want===t&&(x.contest||x.pick))){const w2=as.find(x=>x.want===t&&(x.contest||x.pick));NK.say(w2,'이건 맡아 둔 거예요~');return}if(!cand.length){SND.sfx('nope');const f=as[0];NK.say(f,JO(CR[t].n,'은','는')+' 말고~');f.shake=.4;return}
 // 마지막 한 단: 이야기 손님과 처음 온 손님이 둘 다 이걸 원하면 누구 줄지 고른다
 const pa=cand.find(x=>x.pick==='s'),pb=cand.find(x=>x.pick==='n');if(pa&&pb&&!o.to){const ask=s=>{modal={k:'who',t,from,dum:o.dum,a:pa,b:pb,s,t0:clock};SND.sfx('ui')};if(!mk1('who',null,{onPick:ask}))ask(null);return}
 const c=o.to||cand[0];
 if(from&&from.x===MK.back.x&&from.y===MK.back.y&&!o.now){c.st='wait';plyr&&(plyr.dir=1);m.pend.push({t:.8,fn:()=>{if(plyr)plyr.dir=0;if(inv(t)>0){c.st='ask';give(t,from,Object.assign({},o,{now:1,to:c}))}else c.st='ask'}});return}// 뒤 바구니: 몸 돌려 뒤지는 0.8초
 const pickWait=pickPending()&&!c.pick,totInv=SELL.reduce((a2,x)=>a2+inv(x),0);const dum=o.dum&&avail(t,c)>=2&&totInv-2>=(pickWait?1:0);if(o.dum&&!dum)setTimeout(()=>NK.say(c,'괜찮아요~'),120);// 마지막 한 단 몫은 덤으로 쓰지 않는다
 const q=takeInv(t);if(dum)takeInv(t);const val=CR[t].pr+(q>=3?1:0);c.hop=.5;
 m.faces.push(c.who);if(dum){m.dumW.push(c.who);m.st.dum++;const g=m.groups[c.gid];if(g){g.dum=1;if(g.name&&S.day===3){S.dum=S.dum||{};S.dum[g.name]=1}}m.dumHint=0;
  setTimeout(()=>{NK.say(c,bk('dum','아이고, 손도 크네!'));puff(c.x,c.y-ART.PH-6,10,[P.red,P.white],14,12)},150)}
 const fx=from?from.x:mkMap().tc,fy=(from?from.y:mkMap().ty+92)-26;SND.sfx('give');fly(t,fx,fy,c.x,c.y-24,()=>{SND.sfx('happy');c.hop=Math.max(c.hop||0,.35);puff(c.x,c.y-26,6,[P.leafL,P.coin,P.white],16,10);impact(c.x,c.y,.03)});if(dum)setTimeout(()=>fly(t,fx,fy,c.x+5,c.y-30,()=>SND.sfx('happy')),140);
 c.st='paid';c.got=t;m.served++;m.st.served++;if(S.day===3&&m.served===1)setTimeout(()=>wow(c.x,c.y-20,'첫 손님!'),260);
 // 두 무리 마지막 한 단: 준 쪽 무리는 박수, 다른 쪽은 다른 채소로 바꿔 산다(실패 아님)
 if(c.contest&&m.cres&&m.cres.pid===c.contest&&m.cres.t===t){const pid=c.contest,o2=cust.find(x=>x!==c&&x.contest===pid&&x.st!=='leave'&&x.st!=='paid');(m.cdone=m.cdone||{})[pid]=1;nextPair();
  if(o2){if(o2.st==='ask')m.st.ch++;o2.contest='';const g2=m.groups[o2.gid];if(g2)g2.sw=1;const alt=SELL.filter(v=>v!==t&&avail(v,o2)>0).sort((a,b)=>avail(b,o2)-avail(a,o2))[0];
   if(alt){o2.want=alt;o2.switched=1;o2.pat=Math.max(o2.pat,6);o2.hop=.5;setTimeout(()=>NK.say(o2,bk('swap','그럼 이걸로 할게요~')),300)}else{o2.saidNo=1;o2.pat=Math.min(o2.pat,2);setTimeout(()=>NK.say(o2,'다음 장에 또 올게요~'),300)}}}
 // 마지막 한 단이 남으면 그때 '누구 줄까' 두 손님이 온다(정한 시각보다 먼저)
 if(SELL.reduce((a,x)=>a+inv(x),0)<=2&&m.q.some(o=>o.pick)){if(!m.resv)m.resv=scarcest();m.q.forEach(o=>{if(o.pick)o.at=Math.min(o.at,m.t+1.2+(o.pick==='n'?.3:0))});m.q.sort((a,b)=>a.at-b.at)}
 for(let i=0;i<val;i++)setTimeout(()=>{fly('coin',c.x,c.y-30,MK.coin.x,MK.coin.y-20,()=>{S.coins++;m.earned++;SND.sfx('coin');basketBump=.2;coinBump=.18;puff(MK.coin.x,MK.coin.y-24,3,[P.coin,P.white],10,8);save()})},250+i*120);
 const lines={spinach:'시금치 달다~',naengi:'냉이 향 좋네!',yeolmu:'열무김치 담가야지',sangchu:'상추 싱싱하다!',jjokpa:'쪽파 파전 해야겠다',dallae:'달래 냄새 좋다!',bomdong:'봄동 달겠네~',ssuk:'쑥 향 봐라!'};if(!dum)NK.bye(c,c.regular&&c.lead===false?'또 왔어요!':q>=3&&m.st.served%3===0?'실하네!':lines[t]);
 // 무리 전원에게 다 건네면 '한 번에 다 샀다!' — 박수·동전 1닢 더·장 사진에 웃는 얼굴
 const g=m.groups[c.gid];if(g&&!c.pick&&!c.sp){g.served++;(g.ws=g.ws||[]).push(c.who);if(g.served>=g.n&&!g.gone&&!g.sw&&g.n>=2){g.ws.forEach(w=>m.clapW.push(w));m.st.clap++;cust.filter(x=>x.gid===c.gid).forEach(x=>x.hop=.8);setTimeout(()=>{NK.say(c,bk('clap','한 번에 다 샀다!'));puff(c.x,c.y-ART.PH-6,14,[P.coin,P.white,P.red],20,14);SND.sfx('happy');fly('coin',c.x,c.y-30,MK.coin.x,MK.coin.y-20,()=>{S.coins++;m.earned++;SND.sfx('coin');coinBump=.18;save()})},450)}}
 const sp2=c.sp;c.st='leave';c.pose=null;
 if(c.pick){const other=cust.find(x=>x.gid===c.gid&&x!==c&&x.st==='ask');const pk=PICK[S.day];S.ev['pick'+S.day]=c.pick==='s'?'story':'new';m.st.pick=S.ev['pick'+S.day];m.resv=null;
  if(other){other.st='stay';other.hop=.4;m.st.ch++}
  if(other)other.st='leave';if(RUN&&RUN.onPick)pickDone(c.pick==='s'?1:2)}
 if(sp2==='sunja3'){c.st='stay';if(!mk1('sunja',()=>{c.st='leave';S.ev.taste=1;save()}))c.st='leave'}
 if(sp2==='boss3'||sp2==='boss8'){c.pose='up';c.st='stay';const go=()=>{c.st='leave';c.pose=null;save()};if(!mk1('boss',go))go()}
 save()}
// 누구 줄까에서 고른 사람에게: 장면이 멈춰 있는 동안이라 뒤 바구니를 뒤지는 0.8초를 건너뛴다(기다리면 장이 멈춘 채 안 풀린다)
function whoGive(m,cu,dum){modal=null;give(m.t,m.from,{dum,to:cu,now:1});if(RUN&&RUN.onPick&&!modal&&!DLG.length)pickDone(cu.pick==='n'?2:1)}
function bossMiss(){const m=S.mk;if(!m||S.ev['bm'+S.day])return;S.ev['bm'+S.day]=1;if(S.day===3)mk1('bossno')}
function afterMarket(){const m=S.mk;cust.length=0;m.press=null;
 // 오늘 장 사진: 건넨 얼굴, 덤 받은 사람은 손 흔듦, '한 번에 다 샀다' 무리는 박수. 공책에 붙고 1장 끝에 두 장 나란히
 S.photo=S.photo||{};const fa=[];(m.faces||[]).forEach(w=>{if(!fa.includes(w))fa.push(w)});S.photo[S.day]={f:fa.slice(0,12),w:[...new Set(m.dumW||[])],c:[...new Set(m.clapW||[])],pk:S.ev['pick'+S.day]||''};
 if(m.st){m.st.photo=S.photo&&S.photo[S.day]?1:0;m.st.empty=Math.round(m.st.empty*10)/10;m.st.len=Math.round(m.t);const st=Object.assign({day:S.day},m.st);(window.__tbStats=window.__tbStats||[]).push(st);try{console.log('[teotbat-market]',JSON.stringify(st))}catch(e){}}
 const go=()=>{m.ph='photo';m.pt=PHT();m.phB=0;SND.sfx('happy');save()};photoOk();// 가게 전에 '오늘 장 사진'을 3초 남짓 보여 준다. 남은 것 건네는 동안 사진을 굽는다
 m.gh=0;m.resv=null;const left=SELL.reduce((a,t)=>a+inv(t),0),r=left&&ST()?ST().line(S,'rest',Math.floor(S.day/5)):null;
 if(!left){go();return}
 // 남은 것은 버리지 않는다: 자료의 'rest' 줄을 말하는 사람이 가져간다
 const w=r?r.w:'sunja';if(w!=='manseok')cust.push({who:spriteOf(w),x:SH(0).x,y:SH(0).y,dir:0,st:'stay',moving:false,pat:99,want:''});
 runSteps([r||{k:'act',t:'남은 것은 경로당으로 간다.'}],()=>{flyBundles(99,SH(0).x,SH(0).y-30);setTimeout(()=>{cust.length=0;save();go()},600)})}
// 마지막 장 뒤: 남은 채소는 사람에게 건넨다(순자 할머니·도윤·할머니께 상자)
const SH=i=>mkMap().share[i];                                      // 장 끝나고 남은 것을 받으러 온 두 사람 자리
function flyBundles(n,tx2,ty2){const b=MK.back;let k=0;for(const t of SELL){while(inv(t)>0&&k<n){takeInv(t);const d=k*140;setTimeout(()=>{fly(t,b.x,b.y-20,tx2,ty2,()=>{SND.sfx('happy');puff(tx2,ty2,5,[P.coin,P.white],12,6)})},d);k++}}return k}
function shopBuy(it){if(it.k==='seed'||it.k==='tool'){if(S.coins<it.p){SND.sfx('nope');return}S.coins-=it.p;it.give(S);SND.sfx('coin');pop(VIEW.x+L.W/2,VIEW.y+L.H/2-20,it.n+' 샀다',P.coin,6);save();mirror();return}
 if(ownIt(it.id)){S.eq[it.k]=S.eq[it.k]===it.id?'':it.id;SND.sfx('ui');save();return}
 if(S.coins<it.p){SND.sfx('nope');return}S.coins-=it.p;S.own[it.id]=1;S.eq[it.k]=it.id;SND.sfx('happy');pop(VIEW.x+L.W/2,VIEW.y+L.H/2-20,it.n+'!',P.coin,6);save();mirror()}
// ───────── 동전 쓸 곳: 값과 글은 teotbat-buy.js. 여기는 창과 나타나는 자리만
const BY=()=>window.TBBuy,own1=id=>!!(BY()&&BY().has(S,id)),ownB=id=>own1(id)&&S.day>BY().of(S)[id];   // ownB: 산 다음 날부터
const shopWait=()=>!!(NK.wait&&NK.wait()),/* 저장에서 가게로 바로 열 때: 장터 그림이 올 때까지는 가게 창을 안 띄운다(창 뒤에 밭이 보이던 것) */shopM=()=>({k:'shop',t0:clock,tab:BY()&&S.day>=8&&(BY().bigs(S).some(x=>!own1(x.id))||BY().left(S).length)?1:0,sel:(g=>g&&BY().BIG.some(x=>x.id===g.id)?g.id:'')(BY()&&BY().goal(S))});
function buyIt(id){if(!BY().buy(S,id)){SND.sfx('nope');return false}SND.sfx('happy');pop(VIEW.x+L.W/2,VIEW.y+L.H/2-20,BY().ALL.find(x=>x.id===id).n+'!',P.coin,6);save();mirror();return true}
function buyCard(it,X,Y,w,h,on,fn,big){const F=L.f,h1=own1(it.id),can=S.coins>=it.p,ah=h-LH(F.s)*2-12,k=Math.min(big?2:1.2,Math.max(.8,Math.floor(ah/44*4)/4),(w-10)/64);panel(X,Y,w,h,h1?'wood':on?'gold':'paper');if(on&&!h1){lx.strokeStyle=P.coin;lx.lineWidth=3;lx.strokeRect(X+4.5,Y+4.5,w-9,h-9)}BY().shop(lx,it.id,X+w/2,Y+5+Math.max(0,(ah-44*k)/2),k);if(big&&BY().of(S).hold===it.id)BY().knot(lx,X+w-16,Y+13);
 tx(it.n,X+w/2,Y+h-LH(F.s)*2-5,F.s,h1?P.white:P.ink,'center');if(h1)tx('우리 것',X+w/2,Y+h-LH(F.s)-5,F.s,P.coin,'center');else{ART.price(lx,it.p,X+w/2,Y+h-LH(F.s)-5,F.s,can?P.ink:P.red,'center',tx);hits.push({x:X-2,y:Y-2,w:w+4,h:h+4,fn,id:'buy-'+it.id})}}
function bigUI(m,b,x0,W,hd){const F=L.f,B=BY(),bg=B.bigs(S),fd=B.foods(S),bh=L.phone?Math.ceil(40*L.c):24,y=b.y+hd,H=b.h-hd-10,w=Math.floor((W-6)/3),sh=Math.max(32,LH(F.s)*2+6),fl=fd.length?LH(F.s)+3:0,fh=fd.length?Math.max(LH(F.s)*2+50,Math.round((H-bh-sh)*.42))-fl:0,ch=H-bh-6-sh-4-(fh?fh+5+fl:0);
 bg.forEach((it,i)=>buyCard(it,x0+i*(w+3),y,w,ch,m.sel===it.id,()=>{m.sel=m.sel===it.id?'':it.id;SND.sfx('ui')},1));
 /* 고른 것: 지금 → 사고 난 뒤 작은 그림과 달라지는 것 한 줄 */const sl=bg.find(x=>x.id===m.sel),Ys=y+ch+3;panel(x0,Ys,W-1,sh,'paper');if(sl){const fw=B.fore(lx,sl.id,x0+6,Ys+3,sh-6,clock),ls=wrap(B.WHY[sl.id],F.s,W-fw-22).slice(0,2);ls.forEach((t,i)=>tx(t,x0+fw+14,Ys+(sh-ls.length*LH(F.s))/2+i*LH(F.s)+1,F.s,P.ink))}else tx('걸린 것을 누르면 무엇이 달라지는지 보여요',x0+W/2,Ys+(sh-F.s)/2,F.s,P.soil,'center');
 const Y=Ys+sh+4,it=bg.find(x=>x.id===m.sel&&!own1(x.id));if(it){const h1=B.of(S).hold===it.id;btn(x0,Y,w,bh,h1?'보자기 풀기':'맡아 두기',()=>{B.hold(S,it.id);SND.sfx('plant');save()},{st:'cream',col:P.ink,size:F.s,id:'hold'});btn(x0+w+3,Y,w,bh,'사기',()=>{if(buyIt(it.id))m.sel=''},{st:'green',size:F.s,off:S.coins<it.p,id:'buy1'})}else tx(bg.every(x=>own1(x.id))?'다 우리 것이다':sl?'우리 것이 됐다':'맡아 두면 공책 주머니에 보여요',x0+w,Y+(bh-F.s)/2,F.s,P.soil,'center');
 btn(x0+(w+3)*2,Y,w,bh,'장 마치기',endMarket,{st:'red',size:F.s,id:'shopdone'});
 fd.forEach((q,i)=>buyCard(q,x0+i*(w+3),Y+bh+5,w,fh,false,()=>buyIt(q.id)));if(fd.length)tx('한 상 차리는 날, 상에 한 접시씩 더 올라요',x0+W/2,Y+bh+5+fh+3,F.s,P.soil,'center')}
// 20~22일: 정호 기사님이 읍내 가는 길에 사다 준다(작은 가게 창)
const errNow0=()=>!!(BY()&&S.scene==='field'&&S.day>=20&&S.day<=22&&BY().left(S).length),errNow=()=>errNow0()&&S.ev.mo===S.day&&!satD();
function errandUI(m){const F=L.f,b=frame(E(200),LH(F.l)+E(66)+BH()+40),w=Math.floor((b.w-26)/3);tx('읍내 가는 버스',b.x+12,b.y+10,F.l,P.redD);ART.price(lx,S.coins,b.x+b.w-12,b.y+10,F.l,P.ink,'right',tx);BY().FOOD.forEach((q,i)=>buyCard(q,b.x+10+i*(w+3),b.y+LH(F.l)+18,w,E(66),false,()=>{if(buyIt(q.id))m.got=1}));btn(b.cx-55,b.y+b.h-BH()-10,110,BH(),'됐어요',()=>errDone(m),{st:'wood',id:'errx'})}
function errDone(m){modal=null;SND.sfx('ui');if(m.got&&!S.ev.er1){S.ev.er1=1;save();runSteps(buyLine('errand'))}}
// 산 것이 처음 보이는 순간의 한마디. 한 번만
const buyLine=id=>BY().LINES[id].map(t=>ST()._.line(t));
const buyFx={id:'',t:-9};
function buySay(id,then,gid,place){if(!own1(id)||S.ev['by_'+id]||!ST())return false;S.ev['by_'+id]=1;save();SND.sfx('happy');buyFx.id=id;buyFx.t=clock;if(place){fade=1;VIEW.k=''}RUN={sc:null,q:buyLine(id),then:place?()=>{fade=1;VIEW.k='';if(then)then()}:then,t:0,last:null,gid:gid||undefined,nm:{elder:'모자 할아버지',jeon:'잔칫집 아주머니'}[gid],place};feed();return true}
const foodSay=then=>{for(const id of ['oil','tofu','tteok'])if(buySay(id,()=>foodSay(then),id==='tofu'?'jeon':null,yardNow()))return;then()};
// 비 오는 장·부탁 장: 좌판 옆에서 어르신 둘이 앉아 기다린다(긴 의자, 안 샀으면 사과 상자)
function drawBench(){if(!BY()||![13,18].includes(S.day))return;const M=mkMap(),P2=L.mode==='P',x=M.tc+(P2?-140:-226),y=M.ty+(P2?268:216);if(ownB('bench'))BY().draw(lx,'bench',x,y);else{BY().draw(lx,'crate',x-19,y);BY().draw(lx,'crate',x+19,y)}
 const n=Math.floor(clock*1.2)%2;BY().sit(lx,'g1',x-19,y-11,{mood:'laugh',turn:1,bob:n});BY().sit(lx,'v8',x+19,y-11,{mood:'smile',turn:-1,bob:1-n});if(buyFx.id==='bench')BY().twinkle(lx,x,y-18,46,(clock-buyFx.t)/2.6,clock)}
// 밤 골목: 등을 샀으면 화가의 켜진 등(그 밑에서 도윤이가 공을 찬다), 안 샀으면 순자네 쪽 불빛
const lampShow=()=>ownB('lamp')&&S.day<22&&!MARKET(S.day)&&!S.ev.by_lamp&&ALLEY();   // 산 다음 날부터 21일까지, 그날 밤 장면보다 먼저. 22일 뒤로는 밤에 끼우지 않고 낮에 한 줄로
const lampSet=()=>{const v=ownB('lamp')?2:0;if(v)ALO.lamp=v;else delete ALO.lamp};
function drawLamp(){if(!BY()||S.day<13||ALO.lamp)return;const g=gates().find(g=>g.w==='sunja');if(g)BY().glow(lx,g.x+34*g.q,g.y-40*g.q,84*g.q,.32)}
// 마당: 긴 의자, 툇마루의 밭의자(24일에 안 샀으면 방석). 24일 그 뒤로는 할머니가 앉아 밭을 가리킨다
const farmK=M=>M.name==='farmP'?'phone':'pc',sat24=()=>S.day===24&&S.ev.sq&&BY()&&!!BY().spot('pc','day24');
function drawBuys(M){if(!BY()||!['field','dawn','night'].includes(S.scene))return;const k=farmK(M),s24=sat24(),mine=own1('seat');
 for(const e of BY().farm(k,{bench:ownB('bench')&&!MARKET(S.day)?1:0,seat:s24?mine?2:0:mine?1:0,time:S.scene==='night'?'night':S.f<.3?'morning':S.f<.75?'day':'dusk'}))ent(e.y,()=>e.draw(lx));
 if(S.day===24&&!mine){const a=BY().spot(k,s24?'day24':'seat');if(a)ent(s24?a[1]:a[1]+16,()=>{BY().draw(lx,'cushion',a[0],a[1]);if(s24)BY().sit(lx,'halmoni',a[0],a[1]-4,{arms:'point',turn:k==='pc'?1:-1,bob:Math.floor(clock)%2})})}
 if(s24&&mine&&buyFx.id==='seat'){const a=BY().spot(k,'day24');if(a)ent(9998,()=>BY().twinkle(lx,a[0],a[1]-16,40,(clock-buyFx.t)/2.6,clock))}}
const seatO=()=>own1('seat')?{seat:1}:{},feastO=o=>{for(const k of ['bench','tofu','oil','tteok'])if(own1(k))o[k]=1;return o};
const homePos=()=>{const h=FM().spot.home;if(plyr){plyr.x=h.x;plyr.y=h.y;plyr.dir=0;plyr.tx=null;plyr.path=null;plyr.next=null}};
function endMarket(){modal=null;S.mk=null;cust.length=0;S.scene='field';homePos();syncHere();endDay()}

// ───────── 업데이트
let mkw=0;   // 장터 그림을 기다리는 중: 어두운 막을 걷어 안내 글이 보이게, 다 되면 다시 밝아지며 들어간다
let noteSh=-9;let TBW=null;   // 시험용: 매 걸음 지켜보기(__tb.watch)
function update(dt){if(TBW)TBW();clock+=dt;/* 사이트 알림(첫 플레이 보너스 따위)은 밭에서 손이 빌 때만: 대화창·밤·장터를 가리지 않게 */{const h=S.scene!=='field'||!idle();if(!!window.__toastHold!==h)window.__toastHold=h}if(stale)return;if(NK.wait&&NK.wait()){fade=0;mkw=1;return}if(mkw){mkw=0;fade=.3}if(shake>0)shake-=dt;cam.x*=.86;cam.y*=.86;if(basketBump>0)basketBump-=dt;if(coinBump>0)coinBump-=dt;if(S.ev.scw>0)S.ev.scw-=dt;
 const paused=DLG.length||modal||RUN;if(fade>0)fade=Math.max(0,fade-dt*2.4);if(banner>0&&!hush1())banner-=dt;
 if(plyr)updPlayer(dt,paused);
 updDlg(dt);updRun(dt);updNpc(dt);bigNow(dt);updMagpie(dt);updWalkers(dt);
 sunV+=(S.f-sunV)*Math.min(1,dt*2.2);
 pump(dt);lookDawn();
 if(S.scene==='field'&&S.day===1&&S.tut>=4&&!S.ev.tipDone&&!paused)S.ev.tipT=(S.ev.tipT||0)+dt;
 if(S.scene==='market'){if(S.mk&&S.mk.ph==='photo'&&!DLG.length&&photoOk()){S.mk.pt-=dt;if(S.mk.pt<=0){S.mk.ph='after';S.mk.a2=1;pumpT=.2;save()}}updMarket(dt);const m=S.mk;if(m&&m.ph==='sell'){const c=counterCust();if(c&&c.who==='boss'&&c.want==='naengi'&&avail('naengi',c)===0&&!S.ev['bm'+S.day]){c.st='leave';bossMiss()}}}
 if(ptr.hold){const h=ptr.hold;h.t+=dt;if(!h.arr)h.walk=1;else{if(h.walk){h.walk=0;h.t=Math.min(h.t,HOLD*.25)}/* 걸어와서 닿은 뒤에도 꾹 눌렀다 떼야 뽑힌다(힘이 차는 것이 보이게 처음부터 다시 찬다) */if(h.t<HOLD&&Math.floor(h.t*12)!==Math.floor((h.t-dt)*12))SND.sfx('root',Math.min(1,h.t/HOLD));if(h.t>=HOLD&&!h.ready){h.ready=true;SND.sfx('ready');pop(plyr.x,HEAD(plyr,18),'놓아요!',P.coin,5)}}}
 if(S.scene==='field'&&!modal&&!RUN&&!DLG.length)noteWarm(dt);if(botOn)bot(dt);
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
function render(dt){hits=[];uiA=0;if(window.TBBake){TBBake.tick(4);if(ART.farm.work)ART.farm.work()}if(ART.placeView)ART.placeView(L.W,L.H);foresee();NK.tick();camera(dt);const shk=shake>0?Math.round((Math.random()-.5)*3):0,farm=S.scene!=='market'&&!viewMk(),dusk=ending(),pl=placeNow();if(cover&&(pl||!farm))cover=0;/* 밭 덮개가 켜진 채 장터·장면으로 넘어가면 시간이 멈춘다 */if(OPT.calm){shake=0;cam.x=cam.y=0}
 if(modal&&modal.k==='play'){modalUI();cornerBtns();fadeOver();L.uiShare=0;if(stale)staleUI();return}   // 손놀이는 화면을 다 덮는다: 뒤의 밭은 그리지 않는다
 if(pl){lx.fillStyle=P.ink;lx.fillRect(0,0,L.W,L.H);if(pl.dy){lx.save();lx.translate(0,-Math.round(pl.dy))}const pk=ART.place(lx,pl.id,pl.o,pl.t0?clock-pl.t0:clock,L.W,L.H+(pl.h||0),L.mode==='P');if(pl.id==='oldphoto'&&S.day===13&&pk!==false)wetPhoto();if(pk&&!pl.dy&&ART.placeA>=1)keepBack();if(pk===false&&pl.id==='sunset'&&(S.ev.endT||0)<1&&(endHold+=dt)<8)endC0=clock;/* 끝 그림이 뜬 뒤부터 센다 */if(pl.dy)lx.restore();if(pl.id==='feast'&&pk!==false){feastSpoon(pl);feastTwig(pl)}if(fogEve()&&pl.id!=='room')fogOver();uiAll(dt,false);return}
 lx.fillStyle=P.ink;lx.fillRect(0,0,L.W,L.H);lx.save();lx.translate(shk+Math.round(cam.x),Math.round(cam.y));if(!farm)NK.draw(lx,shk+Math.round(cam.x),Math.round(cam.y),dt);
 lx.translate(-VIEW.x,-VIEW.y);
 if(farm){if(drawScene()===false){lx.restore();if(RUN||DLG.length||S.scene==='night'){cover=0;ART.backdrop(lx,L.W,L.H);uiAll(dt,dusk)}else coverUI();return}if(cover){cover=0;fade=.3}if(S.scene!=='title'&&!dusk){hintsWorld();if(S.scene==='field')retHint(FM())}if(S.scene!=='title')ambient(dt)}
 drawFX(hitStop>0?0:dt);lx.restore();grade(dusk);
  lx.save();lx.translate(-VIEW.x,-VIEW.y);if(S.scene==='night'&&!dusk&&!LIT())nightGlow();if(!farm)NK.world(lx);lx.restore();
  if(farm&&!LIT())vignette();if(farm||!NK.wait||!NK.wait())keepBack();if(S.scene==='title'){titleUI();return}
 if(farm&&fogEve())fogOver();
 if(RUN&&RUN.sc&&RUN.sc.at==='soupshop'&&S.day===8&&/_rat$/.test(RUN.sc.id))gukbap();uiAll(dt,dusk)}
// 19일은 저녁에 안개가 다시 내려온다
const fogEve=()=>S.day===19&&(S.scene==='night'||S.scene==='field'&&S.f>=.7);
function fogOver(){const A=window.FarmArt;if(!A||!A.fogBands)return;const W=Math.ceil(L.W),H=L.H,k=S.scene==='night'?.75:Math.min(1,(S.f-.7)*4+.25);tint(.1*k,'#c9d3e6');A.fogBands(lx,W,clock,[[H*.18,H*.3,5,.5*k],[H*.42,H*.34,-7,.62*k],[H*.68,H*.34,9,.8*k]])}
function uiAll(dt,dusk){const pl=placeNow();if(!pl)hudUI(dusk);else if(!nbOpen())cornerBtns(S.scene!=='end');
 if(pl&&S.scene!=='end'&&!roomOn()){if(S.scene==='market'&&S.mk&&S.mk.ph==='photo'&&!DLG.length&&phO(S.day))photoCard(S.mk)}else if(S.scene==='night')nightUI();else if(S.scene==='end')endUI();
 else if(S.scene==='dawn')dawnUI();else if(S.scene==='market')marketUI();
 if(banner>0)bannerUI();if(modal)modalUI();
 signShow();if(!(modal&&modal.k==='note'))drawDlg(dt);fadeOver();L.uiShare=uiA/(L.W*L.H);if(stale)staleUI()}
// 새날 제목: 날 이름과 오늘 이야기 이름(누르지 않아도 사라진다)
// 다음 날 그림이 아직 덜 됐으면: 어두운 화면에 날짜 글자만. 그동안 게임 시간은 멈춘다
// 바로 앞에 제대로 그려진 그림(글·단추 없이)을 하나 갈무리해 두고, 다음 그림이 덜 왔을 때 살짝 어둡게 깐다: 어두운 단색 판이 뜨지 않는다
let BK=null,bkT=0,bkOk=0;const BKN={ms:0,no:0,l:[]};function keepBack(){const n=performance.now();if(n-bkT<250||fade>.05)return;bkT=n;if(!BK)BK=document.createElement('canvas');if(BK.width!==L.W||BK.height!==L.H){BK.width=L.W;BK.height=L.H}const g=BK.getContext('2d');g.globalCompositeOperation='copy';g.drawImage(lo,0,0,L.W,L.H,0,0,L.W,L.H);bkOk=1}
ART.backdrop=function(g,w,h){g.fillStyle=P.ink;g.fillRect(0,0,w,h);if(DEBUG){const n=performance.now();if(n-(BKN.t||0)<700){BKN[bkOk?'ms':'no']+=n-BKN.t;BKN.l.at(-1)[4]+=Math.round(n-BKN.t)}else BKN.l.push([S.day,S.scene,RUN&&RUN.sc?RUN.sc.id:'',modal?modal.k:'',0]);BKN.t=n}if(!bkOk)return;const q=Math.max(w/BK.width,h/BK.height),W=BK.width*q,H=BK.height*q;g.drawImage(BK,(w-W)/2,(h-H)/2,W,H);const a=g.globalAlpha;g.globalAlpha=a*.3;g.fillStyle=P.ink;g.fillRect(0,0,w,h);g.globalAlpha=a};
let cover=0;function coverUI(){cover=1;hits=[];ART.backdrop(lx,L.W,L.H);if(S.scene==='title'||S._title)return;cornerBtns();const Q=ST(),D=Q&&Q.day(S);if(D&&S.scene!=='night')tx(D.name,L.W/2,Math.round(L.H*.46),L.f.x,P.white,'center',{ol:P.ink,a:.75+.25*Math.sin(performance.now()/300)})}
const hush1=()=>!!placeNow()||!!modal&&modal.k!=='note';   // 큰 장면·놀이·고르기 위에는 이야기 제목을 띄우지 않고 기다린다
function bannerUI(){const Q=ST();if(!Q||hush1()||S.scene==='night'||S.scene==='end'||S.scene==='market')return;const D=Q.day(S),F=L.f,a=Math.min(1,banner*1.6,(3.4-banner)*3+.01),y=Math.round(L.H*(L.mode==='P'?.2:.2));titleCard(D.name,'「'+D.title+'」',L.W/2,y,a)}
function titleCard(s1,s2,cx,y,a){const F=L.f,w=Math.round(Math.max(tw(s2,F.l),tw(s1,F.s))+34),h=Math.round(LH(F.s)+LH(F.l)+13);lx.globalAlpha=a;panel(Math.round(cx-w/2),y-8,w,h,'dark');lx.globalAlpha=1;tx(s1,cx,y,F.s,P.wall,'center',{a});tx(s2,cx,y+LH(F.s),F.l,P.coin,'center',{a})}
// 가운데 창 틀: 크기를 넘으면 화면에 맞춘다
function frame(w,h,st,dy,dx){w=Math.min(L.W-16,Math.round(w));h=Math.min(L.H-12,Math.round(h));const x=Math.round((L.W-w)/2+(dx||0)),y=Math.round((L.H-h)/2+(dy||0));panel(x,y,w,h,st||'paper');return {x,y,w,h,cx:x+w/2}}
// 다른 창에서 더 앞선 기록을 쓰는 중: 이 창은 저장을 멈추고 부드럽게 알린다(기록이 뒤로 가지 않게)
function staleUI(){texts.length=0;hits=[];tint(.93,P.ink);const F=L.f,b=frame(E(180),E(64));ART.icon(lx,'note',b.x+8,b.y+9,L.k);
 const X=b.x+14+13*L.k;tx('다른 창에서 이어 하고 있어요',X,b.y+9,F.m,P.redD);tx('기록은 그대로 지켜져요',X,b.y+9+LH(F.m),F.s,P.soil);btn(b.cx-E(50),b.y+b.h-E(24),E(100),E(18),'여기서 이어 하기',()=>{SND.sfx('ui');resumeHere()},{st:'green',id:'resume'});cornerBtns(false)}
const LIT=()=>ART.farm&&ART.farm.lit&&!!mapNow().beds;               // 새 밭 그림은 빛을 스스로 칠한다
function grade(dusk){const sc=S.scene,f=sunV;if(LIT())return;if(dusk){lx.globalAlpha=.42;ART.sunset(lx,L.W,Math.round(L.H*.62));lx.globalAlpha=1;tint(.2,P.orange);tint(.1,P.purple);return}
 if(sc==='title')tint(.12,'#1d2747');else if(sc==='field'){if(f<.26)tint((.26-f)/.26*.16,P.coin);if(f>.55)tint(Math.min(.3,(f-.55)*.95),P.orange);if(f>.82)tint(Math.min(.16,(f-.82)*.9),P.purple)}
 else if(sc==='dawn'){tint(.14,P.purple);tint(.06,P.coin)}
 else if(sc==='night')tint(.58,'#1d2747')}
// 밤: 창호지 문에서 새어 나오는 따뜻한 불빛
function nightGlow(){const h=FM().house;ART.glow(lx,h.x-74,h.y-34,56,'rgba(255,214,110,.6)');ART.glow(lx,h.x+74,h.y-34,56,'rgba(255,214,110,.6)');ART.glow(lx,h.x-18,h.y-38,34,'rgba(255,214,110,.4)');ART.glow(lx,h.x,h.y+14,120,'rgba(242,166,67,.2)')}
// 가장자리를 살짝 어둡게(한 번 만들어 두고 씀)
let vigC=null,vigK='';function vignette(){const k=L.W+'x'+L.H;if(vigK!==k){vigK=k;vigC=document.createElement('canvas');vigC.width=L.W;vigC.height=L.H;const g=vigC.getContext('2d'),r=Math.hypot(L.W,L.H)/2,gr=g.createRadialGradient(L.W/2,L.H/2,r*.5,L.W/2,L.H/2,r);gr.addColorStop(0,'rgba(42,28,22,0)');gr.addColorStop(1,'rgba(42,28,22,0.34)');g.fillStyle=gr;g.fillRect(0,0,L.W,L.H)}lx.drawImage(vigC,0,0)}
function tint2(c,a){lx.globalAlpha=a;lx.fillStyle=c;lx.fillRect(VIEW.x,VIEW.y,L.W,L.H);lx.globalAlpha=1}
function tint(a,c){lx.globalAlpha=a;lx.fillStyle=c;lx.fillRect(0,0,L.W,L.H);lx.globalAlpha=1}
// 첫날 안내: 화살표와 글이 이 값 하나를 함께 읽는다(할 일 판은 첫날 안 뜬다). 밭을 보고 정하니 순서대로 안 해도 어긋나지 않는다
function guide1(){if(!S||S.day!==1||S.scene!=='field'||tipOn())return null;const F=S.plots,G=(i,t)=>{const c=PLOT(i);return {a:[c.x,c.y,c.w,c.h],t}},pick=ok=>S.tutI!=null&&F[S.tutI]&&ok(F[S.tutI])?S.tutI:F.findIndex(ok);
 if(callNow()||S.f>=1&&MARKS.length)return {t:'손짓하는 사람을 눌러요'};if(waitScene()){const z=KDOOR();return {a:[z[0]+4,z[1]+4,z[2]-z[0]-8,z[3]-z[1]-8],t:'집 오른쪽 부엌 문을 눌러요'}}if(mg&&mg.st!=='out')return {t:'까치를 눌러 쫓아요'};
 let i=F.findIndex(mature);if(i>=0)return G(i,S.tut===0?'반짝이는 시금치를 꾹 눌렀다가 떼요':'다 큰 작물은 꾹 눌렀다가 떼면 쑥 뽑혀요');if(S.en<=0)return MARU();
 i=pick(p=>p.s===2&&!p.w&&!mature(p)&&p.c!=='gamja');if(i>=0){if(S.can<=0){const z=FM().zone.pump;return {a:[z[0]+8,z[1]+12,48,48],t:'물뿌리개가 비었어요. 펌프를 눌러 물을 받아요'}}return G(i,'심은 칸을 눌러 물을 줘요')}
 i=pick(p=>p.s===1);if(i>=0&&SEEDS.some(k=>S.seeds[k]>0))return G(i,'고른 흙을 눌러 씨를 심어요');
 if(S.tut<4){i=F.findIndex(p=>p.s===0&&p.h>0);if(i<0)i=pick(p=>p.s===0);if(i>=0)return G(i,'굳은 흙을 눌러 부드럽게 골라요')}
 i=[0,1,2].find(ngReady);if(i!=null){const n=NG(i);return {a:[n.x-22,n.y-34,44,44],t:'들에 난 '+CR[ngCrop(i)].n+', 꾹 눌렀다가 떼요'}}
 return MARU()}
const MARU=()=>{const z=FM().zone.maru,s=FM().spot.maru;return {a:[Math.round(s.x)-32,z[3]-40,64,36],t:'마루를 눌러 하루를 마쳐요'}};
function hintsWorld(){if(callNow()||S.scene==='night'||S.scene==='end'||RUN||viewMk())return;const bob=Math.round(Math.sin(clock*5)*3),M=FM();
 const mark=(x,y,w,h,hi)=>{if(hi){/* 마루 안내: 집 빛깔과 섞이지 않게 밝은 바탕과 짙은 테 */lx.fillStyle='rgba(255,255,255,'+(.26+.14*Math.sin(clock*6)).toFixed(2)+')';lx.fillRect(x,y,w,h||w);lx.strokeStyle='#2b1b2e';lx.lineWidth=2;lx.strokeRect(x-2,y-2,w+4,(h||w)+4)}ART.mark(lx,x,y,w,h||w,.6+.35*Math.sin(clock*6));ART.icon(lx,'arrow',x+w/2-9,y-20+bob,2)};
 if(S.day===1&&S.scene==='field'){const q=guide1();if(q&&q.a&&!modal&&!DLG.length)mark(...q.a,/^마루/.test(q.t))}
 else if(S.day<4&&S.scene==='field'&&!modal&&!DLG.length&&!waitScene()&&/^마루/.test(hintText()))mark(...MARU().a,1);
 else if(waitScene()&&!modal&&!DLG.length){const z=KDOOR();mark(z[0]+4,z[1]+4,z[2]-z[0]-8,z[3]-z[1]-8)}
 else if(S.ev.pumpHint&&S.can===0){const z=M.zone.pump;mark(z[0]+8,z[1]+12,48)}
 // 키보드로 걸을 때: 앞에 있는 칸 귀퉁이
 if(plyr&&kbd&&!plyr.moving){const f=facing(),i=plotAt(f.x,f.y);if(i>=0){const c=PLOT(i);ART.mark(lx,c.x,c.y,c.w,c.h,.7)}}
 // 반짝이: 다 큰 작물·냉이, 물 필요한 칸엔 물방울
 for(let i=0;i<S.plots.length;i++){const p=S.plots[i],c=PLOT(i);if(mature(p)&&Math.floor(clock*4+i)%5===0)ART.dot(lx,c.x+10+(i*15)%28,c.y+4,3,P.white);
  if(S.scene==='field'&&p.s===2&&!p.w&&!mature(p)&&p.c!=='gamja')ART.icon(lx,'drop',c.x+c.w-14,c.y-10+bob,2);
  if(S.scene==='field'&&FROST(S.day)&&S.ev[S.day+'f']&&p.s===2&&!mature(p)&&!p.cv&&p.c!=='gamja'&&Math.floor(clock*2)%2)ART.mark(lx,c.x,c.y,c.w,c.h,.8)}
 for(let k=0;k<3;k++)if(ngReady(k)&&Math.floor(clock*4+k*2)%6===0){const n=NG(k);ART.dot(lx,n.x+12,n.y-18,3,P.white)}}
const HP={};   // 상태 그림 위치(첫날 손가락 안내용, 화면 좌표)
function toMarket(){const d=[3,8,13,18,23].find(x=>x>=S.day&&x<=LAST());return d==null?-1:d-S.day}
const KN=['','하루','이틀','사흘','나흘','닷새','엿새','이레'];
function marketLine(){const n=toMarket();return n===0?'오늘 장날':n===1?'내일 장날':n===2?'모레 장날':n>0?'장날까지 '+(KN[n]||'며칠'):'봄이 온다'}// 숫자 글자 없이
const TICON={market:'arrow',dry:'drop',plant:'seed',cover:'vinyl',porch:'moon'};
function todo(){if(S.scene==='night')return [['moon','푹 쉬어요']];if(callNow())return [['hand',NM(CALL.w)+' 쪽으로 가 보기']];if(S.scene==='dawn')return [['basket','다 큰 것 뽑기'],['arrow','장터로 가기']];const F=S.plots,young=F.filter(p=>p.s===2&&!mature(p)&&p.c!=='gamja'),bare=young.some(p=>!p.cv),fr=FROST(S.day)&&S.ev[S.day+'f'];
 if(!ST())return [['moon','마루에서 쉬기']];const a=ST().todo(S,{slot:fr?'eve':'day',f:S.f,ripe:[...new Set(F.filter(mature).map(p=>p.c))],dry:young.filter(p=>!p.w).length,empty:F.filter(p=>p.s===1).length,wild:[...new Set([0,1,2].filter(ngReady).map(ngCrop))],seed:SEEDS.some(k=>S.seeds[k]>0),bare:fr&&bare&&S.vinyl>0});
 return a.map(({id,t})=>[id.startsWith('ripe:')?'hand':id.startsWith('wild:')?'@'+id.slice(5):TICON[id]||'bowl',t])}
// ── 늘 보이는 UI: 왼쪽 위 날 배지(+할 일 쪽지) · 오른쪽 위 단추 · 아래 얇은 줄
function hudUI(dusk){const sc=S.scene;if(dusk){cornerBtns(false);return}cornerBtns(true);dayBadge();const busy=DLG.length||modal||RUN,hide=!!DLG.length||!!RUN||LOCKED();
 if(sc==='end'){if(!hide)dockField();return}
 if(sc==='market'){if(NK.wait&&NK.wait())return;/* 장터 그림이 오기 전에는 판도 안 띄운다 */if(!hide&&!(S.mk&&S.mk.ph==='photo'))NK.dock(lx);return}
 if((sc==='field'||sc==='dawn')&&!busy)todoUI();if(!hide)dockField();
 const h=hintText();if(h&&!busy)hintLine(h);
 tips()}
function hintLine(h){const F=L.f,w=Math.min(L.W-16,tw(h,F.s)+16),H2=Math.round(F.s+9),R=L.W-8-(S.scene==='market'?L.ui.guests[2]+8:0),mkP=S.scene==='market'&&L.mode==='P',in1=!mkP&&R-dockR-8>=w,cx1=in1?Math.max(L.W/2,dockR+8+w/2):L.W/2,y=in1?L.H-8-H2:L.H-8-(mkP?Math.max(dockH(),L.ui.guests[3]+10):dockH())-H2-6;/* 세로 화면 장터: 바구니 칸·오늘 온 손님 칸 위로 */panel(cx1-w/2,y,w,H2,'dark');tx(h,cx1,y+4.6,F.s,P.white,'center')}
const dayName=()=>ST()?ST().day(S).name:DAYN[S.day];
function dayBadge(){const F=L.f,k=L.k,a=dayName(),b=marketLine(),[x,y]=L.ui.day,w=Math.round(Math.max(118,tw(a,F.m)+tw(b,F.s)+26)),h=44,mk=S.scene==='market'&&S.mk,night=S.scene==='night',f=mk?(mk.ph==='prep'?0:mk.ph==='sell'?Math.min(1,mk.t/80):1):night?1:Math.min(1,sunV);
 panel(x,y,w,h,'paper');tx(a,x+8,y+6,F.m,P.ink);tx(b,x+w-8,y+6+(F.m-F.s)*.7,F.s,MARKET(S.day)?P.red:P.redD,'right');const by=y+h-(k===2?23:19);ART.sunBar(lx,x+8,by,w-16,f,night||S.scene==='dawn'||!!mk&&mk.ph==='prep',k);HP.sun={x:x+8+Math.round((w-16-11*k)*f)+5*k,y:by+10};L.badge={x,y,w,h}}
function cornerBtns(note){if(L.mode!=='P'&&modal&&modal.k==='note'&&noteTab==='day'&&clock-nbS<.3)return;/* 넓은 화면의 낮 공책: 단추가 책 뒤로 삐져나오지 않게(닫기는 책 안에) */const B=L.ui.btn,p=B.w+B.gap,by=B.y,x0=L.W-B.r-B.w,o={px:B.gap/2,corner:1};btn(x0,by,B.w,B.h,'',close,{...o,icon:'x',st:'red',id:'x'});btn(x0-p,by,B.w,B.h,'',toggleMute,{...o,icon:'spk',off2:SND.muted,st:'cream',id:'mute'});
 if(note){const nb=!!(DLG.length||RUN)&&!(modal&&modal.k==='note'),nx=x0-p*2+(clock-noteSh<.3?Math.round(Math.sin(clock*70)*3):0);/* 이야기 중에는 공책을 못 연다: 단추를 흐리게, 누르면 살짝 흔들린다 */if(nb)lx.globalAlpha=.45;btn(nx,by,B.w,B.h,'',()=>{if(nb){noteSh=clock;SND.sfx('shake');return}if(modal&&modal.k!=='note')return;if(modal)modal=null;else openNote()},{...o,icon:'note',st:noteGlow>clock&&Math.floor(clock*4)%2?'green':'cream',id:'note'});lx.globalAlpha=1;HP.note={x:x0-p*2+B.w/2,y:by+B.h/2}}}
// 할 일 쪽지: 누르면 접히고 펴진다(PC는 펴진 채, 휴대폰은 첫 줄만 보이게 시작)
const tipOn=()=>S.day===1&&!S.ev.tipDone&&S.tut>=4&&S.scene==='field'&&!DLG.length&&!modal,tipK=()=>TIPS[Math.floor((S.ev.tipT||0)/3.2)];
function todoUI(){if(S.day===1||tipOn()&&(tipK()||[])[0]==='sun')return;   // 해 도움말은 쪽지 자리에 뜬다
 const F=L.f,k=L.k,all=todo(),open=!!todoOpen&&!tipOn(),list=open?all:all.slice(0,1),lh=Math.round(Math.max(LH(F.s),k===2?26:13)),hd=open?LH(F.s)+3:0,w=Math.round(Math.max(open?tw('오늘 할 일',F.s)+24:0,...list.map(a=>tw(a[1],F.s)))+16*k+(open?16:28)),h=Math.round(hd+list.length*lh+(open?8:7)),rt=L.mode!=='P'&&all.some(a=>a[0]==='drop'),x=rt?L.W-w-L.badge.x:L.badge.x,y=rt?L.ui.btn.y+L.ui.btn.h+8:L.badge.y+L.badge.h+5;   // 물 줄 일이 있으면 왼쪽 펌프를 가리지 않게 오른쪽에
 panel(x,y,w,h,'paper');if(open)tx('오늘 할 일',x+7,y+5,F.s,P.redD);list.forEach(([ic,t],i)=>{const Y=y+hd+4+i*lh;if(ic[0]==='@')ART.bundle(lx,ic.slice(1),x+6,Y-(k===2?3:2),k);else{const [iw,ih]=ART.iconSize(ic,k);ART.icon(lx,ic,x+6+(14*k-iw)/2,Y+(lh-ih)/2-1,k)}tx(t,x+9+15*k,Y+(lh-F.s)/2,F.s,P.ink)});
 const s=k*2;for(let i=0;i<3;i++)ART.dot(lx,x+w-7-s*3+i*s,y+(open?8:h/2-2)+(open?(2-Math.abs(i-1)*2):(Math.abs(i-1)*-2+2)),s,P.wood);
 hits.push({x,y,w,h:Math.max(h,L.phone?44:h),fn:()=>{todoOpen=!open;SND.sfx('ui')},id:'todo'})}
let dockR=0;const dockH=()=>S.scene==='market'?47:44;
// 밭 아래 줄: 밥그릇(기운)·물뿌리개·바구니·동전, 그 옆에 씨앗·비닐 칸. 숫자 없이 그림과 눈금
function dockField(){const k=L.k,h=dockH(),x=L.ui.dock[0],y=L.H-h+L.ui.dock[1],field=S.scene==='field',list=field?SEEDS.filter(t=>S.seeds[t]>0||t===S.sel):[],hc=L.phone?Math.ceil(46*dpr/L.s):0,/* 휴대폰: 씨앗 칸과 누르는 자리를 손가락 크기로 */sw=Math.max(44,hc),vin=field&&S.vinyl>0?1:0,free2=L.W-16-(list.length+vin)*(sw+3);
 let cols=Math.max(1,Math.min(5,Math.ceil(S.coins/5)));while(cols>1&&6+(14+4+20/k*1+4+16+6)*k+cols*7*k>free2)cols--;const cw=20,w=6*k+14*k+4*k+cw*(k===2?1.5:1)+4*k+16*k+5*k+cols*7*k+3*k;let X=x+5*k;panel(x,y,w,h,'paper');const my=y+h/2;
 ART.bowl(lx,X,my-4*k,Math.max(0,S.en)/ENM(),k,S.en<=4&&Math.floor(clock*3)%2);HP.bowl={x:X+7*k,y:my};X+=18*k;
 ART.icon(lx,S.can>0?'can':'canE',X,y+(k===2?3:2),k);ART.pips(lx,X,y+h-(k===2?12:9),S.can,5,'blue','snowS',1);HP.can={x:X+7*k,y:my};X+=(k===2?30:20)+4*k;
 basketArt(X,y+h-4,k);X+=21*k;ART.coins(lx,X,y+h-4-7*k,S.coins,cols,k);HP.coin={x:X+4,y:my};
 let sx=x+w+4;dockR=x+w;if(!field)return;if(!S.sel||!S.seeds[S.sel])S.sel=list.find(t=>S.seeds[t]>0)||'';
 for(const t of list){const on=S.sel===t,X2=sx;area(sw,h);dockR=X2+sw;ART.slot(lx,X2,y,sw,h,on);ART.icon(lx,'seed',X2+3,y+3,1);ART.bundle(lx,t,X2+(k===2?10:16),y+(k===2?4:3),k);const n=Math.min(8,S.seeds[t]);ART.pips(lx,X2+Math.floor((sw-n*4+1)/2),y+h-9,n,n,'soil','wall',1);
  hits.push({x:sx-1,y:y-Math.max(0,hc-h),w:sw+3,h:Math.max(h,hc),fn:()=>{S.sel=t;SND.sfx('ui');pop(X2+sw/2+VIEW.x,y-16+VIEW.y,JO(CR[t].n+(t==='sangchu'?' 모종':' 씨'),'을','를')+' 골랐어요',P.white,5)},id:'seed-'+t});sx+=sw+3}
 if(vin){area(sw,h);dockR=sx+sw;ART.slot(lx,sx,y,sw,h,false);ART.icon(lx,'vinyl',sx+(sw-14*k)/2,y+(k===2?6:5),k);const n=Math.min(8,S.vinyl);ART.pips(lx,sx+Math.floor((sw-n*4+1)/2),y+h-9,n,n,'blue','wall',1)}}
function basketArt(x,by,k){// 바구니 안에 실제 채소 묶음 그림을 쌓는다(by = 바닥 선)
 const up2=basketBump>0?2*k:0;let j=0;for(const t of SELL)for(let q=0;q<Math.min(2,inv(t))&&j<3;q++,j++)ART.bundle(lx,t,x-1*k+(j%3)*3*k,by-(19+(j%2)*2)*k-up2,k);ART.icon(lx,'basket',x,by-12*k-up2,k);HP.basket={x:x+8*k,y:by-12*k}}
const TIPS=[['bowl','밥그릇 — 오늘 기운. 일할 때마다 줄어요'],['can','물뿌리개 — 비면 펌프로'],['basket','바구니 — 딴 채소가 모여요'],['sun','해 — 일한 만큼 기울어요. 끝내는 건 마루에서']];
function tips(){if(S.day!==1||S.ev.tipDone||S.tut<4||S.scene!=='field'||DLG.length||modal)return;const i=Math.floor((S.ev.tipT||0)/3.2);if(i>=TIPS.length){S.ev.tipDone=1;save();return}
 const [k,t]=TIPS[i],p=HP[k];if(!p)return;const F=L.f,bob=Math.round(Math.sin(clock*7)*3),up=p.y>L.H/2,hy=up?L.H-8-dockH()-22+bob:p.y+14+bob;ART.icon(lx,up?'hand':'arrow',p.x-9,up?hy:p.y+12+bob,2);/* 아래 판을 가리키는 띠는 손 바로 위에 붙인다(들나물 자리를 덮지 않게) */
 const w=Math.min(L.W-12,tw(t,F.s)+16),H2=Math.round(F.s+9),bx=Math.max(6,Math.min(L.W-w-6,p.x-w/2)),by=up?L.H-8-dockH()-26-H2:p.y+36;panel(bx,by,w,H2,'dark');tx(t,bx+w/2,by+4.6,F.s,P.white,'center')}
function hintText(){if(S.day===1&&S.scene==='field'){const q=guide1();return q?q.t:''}if(callNow()||S.f>=1&&MARKS.length)return '손짓하는 사람을 눌러요';if(waitScene())return '집 오른쪽 부엌 문을 눌러요';if(S.scene==='dawn')return '다 큰 것을 뽑고 [장터로 가기]';if(S.scene!=='field')return '';
 if(FROST(S.day)&&S.ev[S.day+'f']&&S.plots.some(p=>p.s===2&&!mature(p)&&!p.cv&&p.c!=='gamja')&&S.vinyl>0)return '서리 예보! 어린 싹을 눌러 비닐을 덮어요';
 if(mg&&mg.st!=='out')return '까치를 눌러 쫓아요';
 if(S.plots.some(mature))return '다 큰 작물은 꾹 눌렀다가 떼면 쑥 뽑혀요';if(S.can===0&&S.plots.some(p=>p.s===2&&!p.w&&!mature(p)))return '펌프를 눌러 물을 받아요';
 if(S.plots.some(p=>p.s===2&&!p.w&&!mature(p)&&p.c!=='gamja'))return '물방울 칸에 물을 줘요';if(S.plots.some(p=>p.s===1)&&SEEDS.some(k=>S.seeds[k]>0))return '고른 흙에 씨를 심어요';
 if(S.en>3&&S.plots.some(p=>p.s===0))return '굳은 흙을 골라 둘 수 있어요';return '마루를 눌러 하루를 마쳐요'}
function gukbap(){// 냉이된장국 한 그릇: 둥근 뚝배기 그림을 가운데 크게
 const F=L.f,b=frame(E(150),150+LH(F.m),'paper',-24);tx('냉이된장국',b.cx,b.y+9,F.m,P.redD,'center');ART.stew(lx,b.cx,b.y+b.h-72,clock)}
function dawnUI(){if(DLG.length||modal||RUN||S.ev.mo!==S.day)return;const w=E(96),h=E(22),y=L.H-8-dockH()-(L.f.s+9)-12-h;btn((L.W-w)/2,y,w,h,'장터로 가기',()=>{SND.sfx('ui');goMarket()},{st:'red',size:L.f.l,id:'gomarket'})}
function marketUI(){const m=S.mk,F=L.f;if(!m||NK.wait&&NK.wait())return;
 if(m.ph==='photo'){if(S.photo&&S.photo[S.day]&&!DLG.length)photoCard(m);return}
 if(DLG.length||modal||RUN)return;
 if(m.ph==='prep'){if(!m.k0||m.kind==='feast')return;if(cornerNow()){const [x,y]=CORN();hits.push({x:x-34-VIEW.x,y:y-54-VIEW.y,w:68,h:64,fn:cornerOpen,id:'corner'})}const w=E(150),h=E(56),y=L.H-8-dockH()-8-h,x=(L.W-w)/2;panel(x,y,w,h,'dark');tx('앞줄 바구니',L.W/2,y+E(5),F.s,P.white,'center');tx(m.front.map(t=>t?CR[t].n:'빈칸').join(' · '),L.W/2,y+E(5)+LH(F.s),F.m,P.coin,'center');btn(L.W/2-E(38),y+h-E(24),E(76),E(19),'장 열기',openMarket,{st:'red',size:F.l,id:'open'})}
 else if(m.ph==='sell'&&!m.kind){const t=NK.hint(m);if(t)hintLine(t)}}
const BIGF={boss:'manseok',kid:'doyun',g1:'hatgp',g2:'janggi',g3:'hatgp'};
// 오늘 장 사진: 주인공 둘을 크게, 아래에 오늘 온 얼굴 줄 → 공책 단추로 쏙 들어간다
// ── 화가의 큰 종이 창(FarmArt.Win: 공책·장 사진·새끼줄·하나 떼기·가 보지 않은 길). 글자와 단추는 게임 것으로 쓴다
const WA=()=>{const A=window.FarmArt3;return A&&A.Win&&A.Win.dayrope?A:null},abgr=c=>typeof c==='number'?'#'+[c&255,c>>8&255,c>>16&255].map(v=>v.toString(16).padStart(2,'0')).join(''):c||P.ink;
function WUI(fn){const F=L.f,sz=L.phone?Math.max(TF(),16*L.c):Math.max(F.m,TF());return {lh:Math.max(18,Math.round(sz*1.36)),w:s=>tw(s,sz),wrap:(s,w)=>wrap(s,sz,w),say:(g,s,x,y,c)=>tx(s,x,y+1.5,sz,abgr(c)),btn:(g,s,x,y,w,hot,id)=>btn(x,y,w,34,s,()=>{SND.sfx('ui');fn[id]()},{st:hot?'red':'cream',col:hot?P.white:P.ink,size:sz,id})}}
// 휴대폰을 눕히면 화면이 종이보다 낮다: 창을 통째로 줄여서 단추까지 다 보이게. 새로 쓴 글자·누를 자리도 같이 줄인다
function wide9(name,o){const q=L.mode==='P'?1:Math.min(1,L.H/340),W=WA().Win[name],B=L.ui.btn,/* 새끼줄 기둥이 닫기·소리 단추 밑으로 들어가면 그만큼 내려 건다 */dy=name==='dayrope'&&L.mode!=='P'&&L.W/2+345*q>L.W-B.r-2*B.w-B.gap?Math.max(0,Math.ceil((B.y+B.h+4)/q)-34):0;if(q===1&&!dy)return W(lx,clock,L.W,L.H,o);if(o.to)o.to={x:o.to.x/q,y:o.to.y/q};const t0=texts.slice(),h0=hits.length,f=v=>v*q;lx.save();lx.scale(q,q);lx.translate(0,dy);lx.imageSmoothingEnabled=true;let H;try{H=W(lx,clock,L.W/q,L.H/q-dy,o)}finally{lx.restore()}
 for(const t of texts)if(!t0.includes(t)){t.x=f(t.x);t.y=f(t.y+dy);t.size=f(t.size);t.w=undefined}for(const h of hits.slice(h0).concat(H)){h.y+=dy;for(const k of ['x','y','w','h'])h[k]=f(h[k])}return H}
// 뒤에서 굽는 일꾼이 다 되었다고 할 때까지(길어야 hold 초) 기다린다
const winOk=(name,o,hold)=>{const B=window.TBBake;if(!B||!B.on||!B.win)return true;const j=B.win(name,o,L.W,L.H);return !!j.ok||performance.now()-j.t0>(hold||5)*1000};
const SGN=['','영례네 텃밭','손주네 텃밭','영례랑 손주네 텃밭'],sgT=d=>d>=18&&SGN[S.sign]?{sign:SGN[S.sign]}:{};   // 18일에 고른 간판은 그날부터 사진에도
const phO=d=>{const p=S.photo&&S.photo[d];return p&&p.f?{day:d,f:p.f,w:p.w||[],c:p.c||[],...sgT(d)}:null},PHT=()=>WA()?3.8:3;
let PW=null;   // 일꾼이 없는 기기: 사람을 한 장에 하나씩 굽는다
function photoOk(q){const A=WA(),o=q?Object.assign({day:S.day},q,sgT(S.day)):phO(S.day);if(!A||!o)return true;const B=window.TBBake;if(B&&B.on&&B.win){const j=B.win('photo',o,L.W,L.H);if(j.ok)return true;if(q||performance.now()-j.t0<9000)return false}const k=JSON.stringify(o)+L.W;if(!PW||PW.k!==k)PW={k,step:A.photoWarm(o,L.W,L.H),ok:0};if(!PW.ok&&PW.step())PW.ok=1;return !!PW.ok}
// 끝판·공책에서 하루를 떼어 크게: 그날 이름, 장 사진이나 손그림, 그날 적어 둔 한 줄
const dimText=(w,h,a)=>{occlude((L.W-w)/2,(L.H-h)/2,w,h);for(const t of texts)t.o={...t.o,a:(t.o&&t.o.a!=null?t.o.a:1)*a}};   // 종이 뒤로 물러난 글자는 가리거나 어둡게
function dayCard(d,close){const A=WA(),Q=ST(),Z=Object.assign({},S,{day:d}),q=Q&&(!ASKOFF.includes(d)&&Q.ask(Z)||Q.rest(Z)),ph=phO(d);if(!A||!winOk('dayCard',{day:d,photo:ph||undefined},2))return;dimText(304,ph?280:260,.5);
 wide9('dayCard',{day:d,title:A.DAYNAME[d]+(Q?' · '+Q.day(Z).title:''),line:q?q.t:'',photo:ph||undefined,ui:WUI({})});hits.push({x:0,y:0,w:L.W,h:L.H,fn:()=>{SND.sfx('ui');close()},id:'daycard'})}
// 날마다 고른 물건: 손그림이 그 물건으로 바뀐다(고를 것마다 물건이 다른 날만)
function altPics(){const Q=ST(),o={};if(!Q)return o;const A=WA();for(const e of Q._.SC)if(e.pick&&e.pick.to==='pick.'+e.d&&e.d<=S.day){const it=e.pick.opts.map(q=>q.item),v=it[(S.pick[e.d]|0)-1];if(v&&new Set(it).size>1&&(A.Props[v]||A.Items[v]))o[e.d]=v}return o}
let goalT=-9,nbS=-9,noteDay=0,noteT0=0,noteK='',nbO=null,nbT=0;
function noteData(){const A=WA(),Q=ST(),cnt={};(S.today||[]).forEach(t=>cnt[t]=(cnt[t]||0)+1);const pc=[S.ev.pic,S.ev.pw].find(p=>p&&p.d===S.day),t=S.scene==='night'?[]:tomorrow(),y=S.day-1,q=Q&&y>0&&!ASKOFF.includes(y)&&Q.ask(Object.assign({},S,{day:y})),it=pc&&pc.it,ph=phO(S.day);
 return {day:S.day,title:dayName()+(Q?' · 「'+Q.day(S).title+'」':''),pic:pc&&pc.w!=='me'?{who:pc.w==='halmae_phone'?'halmae':pc.w,item:it&&(A.Props[it]||A.Items[it])?it:undefined}:undefined,photo:ph||undefined,got:Object.keys(cnt).slice(0,6).map(k=>({k,n:cnt[k]})),crop:t.length&&!MARKET(S.day+1)?'내일은 '+JO(t.map(c=>CR[c].n).join('·'),'이','가')+' 다 커요':'',goal:BY()&&BY().goal(S)||undefined,ask:q?q.t:'',askTag:'어젯밤 물음',rest:'',alt:altPics(),next:'닫기',hook:'더 보기'}}
// 낮에 틈틈이 공책 그림을 미리 굽는다(공책을 펴는 순간 멈칫하지 않게)
function noteWarm(dt){nbT-=dt;if(nbT>0||!WA()||!window.TBBake||!TBBake.on)return;nbT=4;winOk('notebook',noteData())}
// 공책 위에 얹는 것: 말이 집집이 퍼지는 그림(4~8일), 지난 날 칸 누르기, 떼어 본 하루
function bookBits(H){const pic=H.find(h=>h.id==='pic');if(RUMOR()&&pic){const q=L.mode==='P'?1:Math.min(1,L.H/340);lx.save();lx.translate(pic.x+pic.w/2,pic.y+pic.h/2);lx.scale(q,q);rumorAt(0,-70);lx.restore()}
 for(const h of H)if(/^d\d/.test(h.id)&&!h.off&&+h.id.slice(1)<S.day)hits.push({x:h.x,y:h.y,w:h.w,h:h.h,fn:()=>{noteDay=+h.id.slice(1);SND.sfx('ui')},id:h.id});if(noteDay)dayCard(noteDay,()=>{noteDay=0});
 const gl=H.find(h=>h.id==='goal'),go=gl&&BY()&&BY().goal(S);if(go){const q=gl.w/66;lx.save();lx.translate(gl.x,gl.y);lx.scale(q,q);BY().pouch(lx,16,33,go.f,clock);lx.fillStyle='#b08a5a';for(const a of [33,37,41])lx.fillRect(a,20,2,2);lx.imageSmoothingEnabled=true;BY().shop(lx,go.id,56,6,.5);lx.restore();hits.push({x:gl.x-4,y:gl.y-4,w:gl.w+8,h:gl.h+8,fn:()=>{SND.sfx('ui');goalT=clock},id:'goal'});
  if(clock-goalT<2.8){const F=L.f,t=BY().goalSay(go),w=tw(t,F.s)+16,h=Math.round(F.s+9),X=Math.max(6,Math.min(L.W-w-6,gl.x+gl.w-w)),Y=gl.y-h-4;panel(X,Y,w,h,'dark');tx(t,X+w/2,Y+4.6,F.s,P.white,'center')}}}
function noteBook(){const A=WA();if(!A)return false;const o=noteData(),k=S.day+JSON.stringify([o.pic,o.photo]);if(!winOk('notebook',o,2.5)){tint(.42,P.ink);strip1('공책 펴는 중'+'.'.repeat(1+Math.floor(clock*2.4)%3),L.W/2,L.H/2,L.f.m);return true}
 if(noteK!==k){noteK=k;noteT0=clock}
 if(L.mode==='P')dimText(L.W,L.H-112,.6);else occlude(0,0,L.W,L.H);nbS=clock;const H=wide9('notebook',Object.assign(o,{t0:noteT0,ui:WUI({next:()=>{modal=null},hook:()=>{noteTab='book'}})}));bookBits(H);return true}
function photoCard(m){const A=WA();if(A){if(!photoOk()){strip1('오늘 장 사진'+'.'.repeat(1+Math.floor(clock*2.4)%3),L.W/2,L.H*.45,L.f.m);return}
  const T=PHT()-m.pt,O=m.pt<.45?1-m.pt/.45:0,sz=A.photoSize(phO(S.day),L.W,L.H);dimText(sz.pw*(1-O),sz.ph*(1-O),.5+.5*O);if(!m.phB){m.phB=1;if(SND.sfx)SND.sfx('happy')}
  wide9('photo',Object.assign(phO(S.day),{cap:'오늘 장 사진',t0:clock-T,out:O,to:HP.note||{x:L.W-20,y:8},ui:WUI({})}));if(T>1&&m.pt>.45)hits.push({x:0,y:56,w:L.W,h:L.H,fn:()=>{m.pt=.45;SND.sfx('ui')},id:'photo'});return}
 photoCard0(m)}
function photoCard0(m){const F=L.f,ph=S.photo[S.day],T=3-m.pt,pk=PICK[S.day]||{},pw=ph.pk==='story'?pk.s:ph.pk==='new'?pk.n:'',feat=[];
 (ph.w||[]).slice(0,1).concat(pw?[pw]:[]).forEach(w=>{if(w&&hasFace(BIGF[w]||w)&&!feat.includes(w))feat.push(w)});(ph.w||[]).concat(ph.c||[],ph.f||[]).forEach(w=>{if(feat.length<2&&w&&hasFace(BIGF[w]||w)&&!feat.includes(w))feat.push(w)});
 const W2=Math.min(L.W-16,290),fw=feat.length?104:0,H2=Math.round(LH(F.m)+fw+22+54),x=(L.W-W2)/2,y=(L.H-H2)/2-10,cx2=L.W/2,cy=y+H2/2;
 if(m.pt<.45){const e=(1-m.pt/.45)**2,tg=HP.note||{x:L.W-20,y:8},sc=1-e*.92,w=Math.max(8,W2*sc),h=Math.max(8,H2*sc);ART.photo(lx,cx2+(tg.x-cx2)*e-w/2,cy+(tg.y-cy)*e-h/2,w,h,w>120?ph:null,clock);return}
 const y1=Math.round(y+(1-Math.min(1,T/.25))*16);panel(x,y1,W2,H2,'paper');tx('오늘 장 사진',cx2,y1+7,F.m,P.redD,'center');const fy=y1+9+LH(F.m),x0=Math.round(cx2-(feat.length*(fw+16)-16)/2);
 feat.forEach((w,i)=>{const hop=T>.3&&T<1.1?Math.round(Math.abs(Math.sin((T-.3)*9+i))*6):0;tile(BIGF[w]||w,1,x0+i*(fw+16),fy-hop);ART.icon(lx,'heart',x0+i*(fw+16)+fw-12,fy-6-(Math.floor(clock*3+i)%2)*2,2)});
 if(!m.phB&&T>.3){m.phB=1;puff(cx2+VIEW.x,fy+30+VIEW.y,18,[P.red,P.coin,P.white,P.orange],30,18);SND.sfx('happy')}
 ART.photo(lx,x+14,fy+fw+8,W2-28,46,ph,clock)}
const walkOn=()=>S.day>=4&&S.day<=8&&S.pick&&S.pick[4]>0;
const RUMOR=()=>walkOn()&&ART.hasProp&&ART.hasProp('rumor');
function rumorAt(cx,y){ART.prop(lx,'rumor',{n:S.day-3},Math.round(cx),y+132,1)}
// 밤 공책: 책상 앞에 앉은 방을 잠깐 보여 주고 공책이 펴진다. 그 사이에 일꾼이 그림을 굽는다
let nkD=0,nkT=0,nkO=0;const nbOpen=()=>L.mode!=='P'&&!!nkO&&nkD===S.day&&!zz&&!modal&&!RUN&&!DLG.length&&roomOn();   // 넓은 화면에서 공책이 펴져 있으면 구석 단추가 책 뒤로 삐져나오지 않게 뺀다
function nightBook(n){const A=WA();if(!A||!roomOn())return false;const Q=ST(),t=n.tomorrow||[],hk=hooksNow(),o=Object.assign(noteData(),{ask:askLine(),askTag:'내일 물음',rest:Q?Q.rest(S).t:'여기까지 적어 뒀다. 쉬어도 그대로 있다.',crop:t.length?'내일은 '+JO(t.map(c=>CR[c].n).join('·'),'이','가')+' 다 커요':n.frosted?'서리 맞은 칸은 물 주면 살아나요':n.fr&&n.saved?'비닐 덕에 서리를 피했어요':!n.end&&BY()?BY().tom(S.day):'',next:n.end?'첫째 이야기 끝':'다음 날 아침',hook:hk?'문고리에':undefined});
 if(nkD!==S.day){nkD=S.day;nkT=clock;nkO=0;noteDay=0}const ok=winOk('notebook',o,3);if(!nkO){if(!ok||clock-nkT<1.2)return true;nkO=clock;SND.sfx('ui')}
 if(L.mode==='P')dimText(L.W,L.H-112,.6);else occlude(0,0,L.W,L.H);const H=wide9('notebook',Object.assign(o,{t0:nkO,ui:WUI({next:sleep,hook:()=>{if(!lostOpen(0,hk))modal={k:'hook',h:hk,w:'',sel:'',ft:0,t0:clock}}})}));bookBits(H);return true}
function nightUI(){const n=S.night||{},F=L.f;if(DLG.length||RUN||modal||ST()&&S.ev.ni!==S.day)return;
 if(zz){hits.push({x:0,y:0,w:L.W,h:L.H,fn:()=>{if(clock-zz>.5)nextDay()},id:'zz',all:1});if(clock-zz>2.4)nextDay();return}
 if(ART.placeReady()&&!roomOn()||nightBook(n))return;
 if(n.fr&&!roomOn()&&Math.random()<.5)FX.push({x:VIEW.x+Math.random()*L.W,y:VIEW.y-4,vx:-5,vy:26,life:14,max:14,c:P.snow,s:2,g:0,k:'amb'});
 // 오늘 그림 하나(고른 일·만난 얼굴, 장날은 장 사진) · 오늘 거둔 것 · 적어 둔 한 줄 · 내일 물음 하나
 const Q=ST(),cnt={};(S.today||[]).forEach(t=>cnt[t]=(cnt[t]||0)+1);const ks=Object.keys(cnt),ph=MARKET(S.day)&&S.photo&&S.photo[S.day],pic=[S.ev.pic,S.ev.pw].find(p=>p&&p.d===S.day)||{w:'me'},P2=L.mode==='P',ru=RUMOR(),rm=roomOn(),rq=Math.max(L.W/800,L.H/450),solo=rm&&!ru&&pic.w==='me'&&!pic.it,top=P2||rm&&ru&&L.H>=350,bw=P2?L.W-20:Math.min(L.W-30,ru&&!top?570:430,rm&&(!ru||top)?Math.max(300,Math.round(L.W/2+34*rq-8)):600),x0=top||solo?0:ru?252:122,W=bw-28-x0,rs=wrap(Q?Q.rest(S).t:'여기까지 적어 뒀다. 쉬어도 그대로 있다.',F.m,W),q=askLine(),qs=q?wrap(q,F.m,W-16):[],crop=n.tomorrow&&n.tomorrow.length?'내일은 '+JO(n.tomorrow.map(t=>CR[t].n).join('·'),'이','가')+' 다 커요':n.frosted?'서리 맞은 칸은 물 주면 살아나요':n.fr&&n.saved?'비닐 덕에 서리를 피했어요':'',bh=BH(),ph1=ph?46:34;
 const H=Math.round(LH(F.l)+16+(solo?0:top?ru?144:116:0)+ph1+8+rs.length*LH(F.m)+(crop?LH(F.s):0)+(q?qs.length*LH(F.m)+8:0)+bh+20),fh=Math.max(H,P2||solo?0:176),b=frame(bw,fh,0,rm?(t0=>P2?L.ui.btn.y+L.ui.btn.h+12-t0:Math.max(0,Math.min(t0-4,L.ui.btn.y+L.ui.btn.h+6-t0)))(Math.round((L.H-Math.min(L.H-12,fh))/2)):0,rm&&!P2?Math.round((L.W-bw)/2)-8:0),ex=pic.d?1:0;
 tx(dayName()+(Q?' · 「'+Q.day(S).title+'」':''),b.x+14,b.y+10,F.m,P.redD);const fx=P2?Math.round(b.cx-52):b.x+14,fy=Math.round(b.y+14+LH(F.l));if(ru)rumorAt(top?b.cx:b.x+14+119,fy);else if(!solo){tile(pic.w,ex,fx,fy);if(pic.it)ART.item(lx,pic.it,fx+98,fy+88,1.2)}
 const X=b.x+14+x0;let y=fy+(solo?0:top?ru?144:116:0);if(ph)ART.photo(lx,X,y,Math.min(W,374),46,ph,clock);else{ks.slice(0,6).forEach((t,i)=>{ART.bundle(lx,t,X+i*38,y,2);const c=Math.min(8,cnt[t]);ART.pips(lx,X+i*38,y+31,c,c,'leaf','wall',1)});if(!ks.length)tx('(오늘은 쉬엄쉬엄)',X,y+8,F.s,P.soilL)}
 y+=ph1+8;if(q){lx.fillStyle='#c9b08c';lx.fillRect(X+2,Math.round(y+3),2,qs.length*LH(F.m)-6);qs.forEach(t=>{tx(t,X+12,y,F.m,'#6b3a26');y+=LH(F.m)});y+=8}   // 연필로 적은 한 줄(물음)이 먼저, 쉬어 가는 말이 늘 마지막
 if(crop){tx(crop,X,y,F.s,P.leafD);y+=LH(F.s)}rs.forEach(t=>{tx(t,X,y,F.m,P.ink);y+=LH(F.m)});
 const hk=hooksNow(),hw=L.phone?Math.ceil(92*L.c):84,nw=hk?Math.min(E(100),b.w-hw-30):E(100),nx=hk?b.x+b.w-nw-12:ru&&!P2?X+W/2-nw/2:b.cx-nw/2;if(hk){btn(b.x+12,b.y+b.h-bh-9,hw,bh,'문고리에',()=>{if(lostOpen(0,hk))return;modal={k:'hook',h:hk,w:'',sel:'',ft:0,t0:clock};SND.sfx('ui')},{st:'cream',col:P.ink,size:F.s,id:'hook'})}
 btn(nx,b.y+b.h-bh-9,nw,bh,n.end?'첫째 이야기 끝':'다음 날 아침',()=>{SND.sfx('ui');sleep()},{st:'green',id:'next'})}
// 하루 끝 물음: 전화·쪽지로 조용해진 11일과 23일은 비워 둔다
const ASKOFF=[11,23];
function askLine(){const Q=ST(),a=Q&&Q.ask&&!ASKOFF.includes(S.day)&&Q.ask(S);return a?a.t||'':''}
// 1장 끝: 노을 진 밭에 다 모인 사람들 → 도장 스물넷과 장 사진 다섯 → 안 고른 쪽 귀띔(그날 ○○했더라면)
let ifPg=0,endSel=0;
// 끝판 칸 스물넷: 그날 이름을 적는다(숫자 글자 없이). 장날은 붉은 칸, 지나온 날만 물든다
const DN=['','초하루','초이틀','초사흘','초나흘','초닷새','초엿새','초이레','초여/드레','초아/흐레','초열흘','열하루','열이틀','열사흘','열나흘','보름','열엿새','열이레','열여/드레','열아/흐레','스무날','스무/하루','스무/이틀','스무/사흘','스무/나흘'];
function dayStamp(d,x,y,w,h,on){const F=L.f,mk=MARKET(d);lx.fillStyle=on?(mk?P.red:'#c79a63'):'#5f5362';lx.fillRect(x,y,w,h);lx.fillStyle=on?(mk?'#ffe1d6':P.wall):'#4a3648';lx.fillRect(x+1,y+1,w-2,h-2);if(!on)return;let q=DN[d].split('/');if(q.length<2&&tw(q[0],F.s)>w-3)q=[q[0].slice(0,-2)||q[0],q[0].slice(-2)];const lh=F.s*1.12,y0=y+(h-q.length*lh)/2;q.forEach((t,i)=>tx(t,x+w/2,y0+i*lh,F.s,mk?P.redD:P.ink,'center'))}
// 끝판: 노을 밭 위 새끼줄에 스물네 날이 하나씩 걸린다 → 하나를 누르면 떼어 크게 → 가 보지 않은 길
let endHold=0;const UE=9.6;   // 제목 3.4초 + 온 동네 그림만 6초
function endRope(A,T){const N=LAST(),U0=UE;
 if(!S.ev.endPg){const o={n:N,alt:altPics()};if(T<U0+.3&&!(winOk('dayrope',o,8)))endC0=clock-U0;for(const d of [3,8,13,18,23]){const p=phO(d);if(p)winOk('dayCard',{day:d,photo:p})}
  const n8=Math.max(0,Math.min(N,Math.floor((T-U0)/.16)));if(n8>(S.ev.endN||0)){S.ev.endN=n8;SND.sfx(n8===N?'happy':'plant')}
  const all=n8>=N,H=wide9('dayrope',Object.assign(o,{n:all?N:undefined,t0:clock-(T-U0),title:'첫째 이야기 끝 · 겨울 끝 텃밭',sel:endSel,btns:all?[{id:'endif',t:'그날 다르게 했더라면',hot:1}]:[],ui:WUI({endif:()=>{S.ev.endPg=1;ifPg=0;save()}})}));
  if(endSel){dayCard(endSel,()=>{endSel=0});return}if(all)for(const h of H)if(/^d\d/.test(h.id))hits.push({x:h.x,y:h.y,w:h.w,h:h.h,fn:()=>{endSel=+h.id.slice(1);SND.sfx('plant')},id:h.id});return}
 const ls=ST()?ST().ifs(S):[],per=L.mode==='P'?6:OPT.big?4:5,pgs=Math.max(1,Math.ceil(ls.length/per)),last=ifPg>=pgs-1;
 wide9('roads',{list:ls.slice(ifPg*per,ifPg*per+per).map(o=>o.t),btn:last?'텃밭 둘러보기':'다음 장 넘기기',ui:WUI({endok:()=>{if(last){S.ev.endShown=1;save();fade=1;VIEW.k=''}else ifPg++}})})}
function endUI(){if(DLG.length)return;const F=L.f,P2=L.mode==='P',A=WA();
 if(S.ev.endShown){if(!modal)hintLine('첫째 이야기 끝 · 다음 이야기는 곧 열려요');return}
 if(endC0==null||clock<endC0)endC0=clock-(S.ev.endT||0);const T=S.ev.endT=clock-endC0,cx2=L.W/2;
 if(A&&T<UE&&!S.ev.endPg)hits.push({x:0,y:56,w:L.W,h:L.H,fn:()=>{if(clock-endC0>.8){endC0=clock-UE;SND.sfx('ui')}},id:'endskip'});   // 온 동네 그림은 여섯 숨 온전히. 누르면 바로 끝판
 if(!A||T<3.4&&!S.ev.endPg)titleCard('첫째 이야기 끝','겨울 끝 텃밭',cx2,Math.round(P2?L.H*.1:16),Math.min(1,T/1.2));if(T<(A?UE:3.4))return;
 if(A){endRope(A,T);return}
 const W2=Math.min(L.W-16,P2?L.W:430),bh=BH();
 if(!S.ev.endPg){const N=LAST(),cols=P2?6:12,n8=Math.max(0,Math.min(N,Math.floor((T-3.6)/.09)));if(n8>(S.ev.endN||0)){S.ev.endN=n8;SND.sfx(n8===N?'happy':'plant')}
  const cw=Math.min(P2?E(56):34,Math.floor((W2-20)/cols)),ch=Math.round(LH(F.s)*2+9),sr=Math.ceil(N/cols),phs=[3,8,13,18,23].map(d=>S.photo&&S.photo[d]).filter(Boolean),pc=P2?3:5,pw=Math.floor((W2-20-(pc-1)*6)/pc),pr=Math.ceil(phs.length/pc),H2=Math.round(ch*sr+pr*52+bh+30),x=Math.round((L.W-W2)/2),y=L.H-H2-8;panel(x,y,W2,H2,'dark');
  for(let d=1;d<=N;d++)dayStamp(d,x+Math.round((W2-cw*cols)/2)+(d-1)%cols*cw,y+8+Math.floor((d-1)/cols)*ch,cw-3,ch-3,d<=n8);
  phs.forEach((p,i)=>{const rw=Math.floor(i/pc),n=Math.min(pc,phs.length-rw*pc);if(n8>=[3,8,13,18,23][i])ART.photo(lx,Math.round(cx2-(n*(pw+6)-6)/2+(i%pc)*(pw+6)),y+14+ch*sr+rw*52,pw,46,p,clock)});
  if(n8>=N)btn(cx2-E(56),y+H2-bh-9,E(112),bh,'그날 다르게 했더라면',()=>{S.ev.endPg=1;ifPg=0;SND.sfx('ui');save()},{st:'green',id:'endif'});return}
 const all=ST()?ST().ifs(S):[],per=P2?6:5,pgs=Math.max(1,Math.ceil(all.length/per)),ls=all.slice(ifPg*per,ifPg*per+per).map(o=>wrap(o.t,F.m,W2-44)),H2=Math.round(LH(F.m)+ls.reduce((a,l)=>a+l.length*LH(F.m)+7,0)+bh+34),x=Math.round((L.W-W2)/2),y=L.H-H2-8;panel(x,y,W2,H2,'paper');tx('가 보지 않은 길',cx2,y+10,F.m,P.redD,'center');let Y=y+18+LH(F.m);
 ls.forEach(l=>{ART.dot(lx,x+16,Y+F.m*.45,4,P.leaf);l.forEach(t=>{tx(t,x+28,Y,F.m,P.ink);Y+=LH(F.m)});Y+=7});const last=ifPg>=pgs-1;
 btn(cx2-E(56),y+H2-bh-9,E(112),bh,last?'텃밭 둘러보기':'다음 장 넘기기',()=>{SND.sfx('ui');if(last){S.ev.endShown=1;save();fade=1;VIEW.k=''}else ifPg++},{st:'green',id:'endok'})}
function duskGuests(){const h=FM().spot.seat,a=(who,x,k)=>{person(who,x,h.y+18,0,0,null);ent(h.y+19,()=>ART.plate(lx,x+(x<h.x?18:-18),h.y+4,k))};if(S.ev.pick3==='new'&&PEOPLE.party)a('party',h.x-46,'cake');if(S.ev.pick8==='new'&&PEOPLE.bride)a('bride',h.x+46,'')}
function modalUI(){const m=modal,F=L.f;
 if(m.k==='nosave'){const b=frame(E(200),LH(F.l)+LH(F.s)*3+BH()+40),w=(b.w-26)/2;tx('이 기기에 저장이 안 되고 있어요',b.cx,b.y+12,F.l,P.redD,'center');wrap(m.re?'아직 안 돼요. 놀이는 계속할 수 있지만 창을 닫으면 오늘 한 일이 남지 않아요.':'저장 공간이 꽉 찼거나 막혀 있어요. 비밀 창이라면 보통 창에서 열어 주세요.',F.s,b.w-28).slice(0,3).forEach((t,i)=>tx(t,b.x+14,b.y+16+LH(F.l)+i*LH(F.s),F.s,P.ink));
  btn(b.x+10,b.y+b.h-BH()-12,w,BH(),'다시 시도',()=>{if(lock)settle();save();if(noSv){m.re=1;SND.sfx('nope')}else{modal=null;SND.sfx('happy');mirror();toast('저장했어요')}},{st:'green',id:'svre'});btn(b.x+16+w,b.y+b.h-BH()-12,w,BH(),'그냥 하기',()=>{modal=null;SND.sfx('ui')},{st:'wood',id:'svno'});return}
 if(m.k==='errand'){errandUI(m);return}
 if(m.k==='ask'){const u=m.u,b=frame(E(190),E(u?74:62)),w=(b.w-E(18))/2;if(u){// 마치기 자리에 기다리는 사람 얼굴
  const f=u.wait?null:askW(u),h=E(34),X=b.x+E(6),Y=b.y+b.h-h-E(6);{const q=f?NM(f)+' 쪽에 먼저 가 볼까요?':u.wait?'부엌에 먼저 가 볼까요?':'저기 먼저 가 볼까요?';let z=F.l;while(z>12&&tw(q,z)>b.w-18)z--;tx(q,b.cx,b.y+E(9),z,P.ink,'center')};btn(X,Y,w,h,'',()=>mustGo(u),{st:'green',id:'yes'});const z=Math.min(h-8,56);if(f)ART.face(lx,spriteOf(f),Math.round(X+(w-z)/2),Math.round(Y+(h-z)/2)-1,z);else ART.icon(lx,u.wait?'bowl':'arrow',Math.round(X+w/2-14),Math.round(Y+h/2-14),2);btn(b.x+b.w-E(6)-w,Y,w,h,'더 하기',()=>{modal=null},{st:'wood',id:'no'});return}
 tx('마루에 앉아 하루를 마칠까요?',b.cx,b.y+E(10),F.l,P.ink,'center');btn(b.x+E(6),b.y+b.h-E(28),w,E(20),'마치기',sitDown,{st:'green',id:'yes'});btn(b.x+b.w-E(6)-w,b.y+b.h-E(28),w,E(20),'더 하기',()=>{modal=null},{st:'wood',id:'no'});return}
 if(m.k==='order'){orderUI(m);return}if(m.k==='taste'){photoOk(PH23);tasteUI(m);return}if(m.k==='hush')return;if(m.k==='hand'){handUI2(m);return}if(m.k==='gift'){giftUI(m);return}if(m.k==='hook'){hookUI(m);return}if(m.k==='lost'){lostUI(m);return}if(m.k==='turn'){turnUI(m);return}if(m.k==='corner'){cornerUI(m);return}if(m.k==='carry'){carryUI(m);return}if(m.k==='note'){noteUI();return}if(m.k==='choose'){chooseUI(m);return}if(m.k==='guest'){guestUI(m);return}
 if(m.k==='play'){occlude(0,0,L.W,L.H);m.P.draw({g:lx,L,tx,tw,wrap,ART,clock,panel,calm:OPT.calm});btn(L.W-(L.phone?Math.ceil(84*L.c):70)-8,L.H-BH()-8,L.phone?Math.ceil(84*L.c):70,BH(),'건너뛰기',()=>{m.P.auto()},{st:'cream',col:P.ink,size:F.s,id:'skip'});return}
 if(m.k==='who'){const pk=PICK[S.day]||{sn:'',nn:''},b=frame(E(212),LH(F.l)+E(50)+44),cw=(b.w-26)/2,ch=b.h-LH(F.l)-52;tx(S.day===8?'두 분 중 누구 줄까?':(inv(m.t)<=1?'마지막 한 단, 누구 줄까?':'이 한 단, 누구 줄까?'),b.cx,b.y+9,F.l,P.redD,'center');ART.bundle(lx,m.t,b.cx-14,b.y+11+LH(F.l),2);
  [[m.a,m.s?m.s.opts[0].t:pk.sn],[m.b,m.s?m.s.opts[1].t:pk.nn]].forEach(([cu,nm],i)=>{const X=Math.round(b.x+9+i*(cw+8)),y=b.y+b.h-ch-9,fw=50;panel(X,y,cw,ch,'wood');ART.face(lx,cu.who,X+7,y+Math.round((ch-fw)/2),fw);const tx0=X+fw+14,ns=wrap(nm,F.s,cw-fw-18);ns.slice(0,2).forEach((t,j)=>tx(t,tx0,y+9+j*LH(F.s),F.s,P.white,'left'));tx('주기',tx0,y+ch-LH(F.m)-6,F.m,P.coin,'left');
   hits.push({x:X,y,w:cw,h:ch,fn:()=>{const mm=modal;if(!mm||mm.k!=='who')return;whoGive(mm,cu,mm.dum)},id:'who'+i})});return}
 if(m.k==='pick'||m.k==='back'){const have=SELL.filter(t=>inv(t)>0&&(m.k==='pick'||!S.mk.front.includes(t))),sz=L.phone?56:46,g=6,ti=m.k==='pick'?'앞줄에 놓을 것':'뒤 바구니에서 꺼내기',per=Math.min(Math.max(1,have.length),Math.floor((L.W-34)/(sz+g))),rn=Math.max(1,Math.ceil(have.length/per)),b=frame(Math.max(per*(sz+g)+18,tw(ti,F.m)+84),LH(F.m)+rn*(sz+g)+24);tx(ti,b.x+12,b.y+11,F.m,P.ink);
  if(!have.length)tx('남은 게 없어요',b.cx,b.y+b.h/2,F.m,P.soil,'center');const x0=b.cx-(per*(sz+g)-g)/2;
  have.forEach((t,i)=>{const X=Math.round(x0+(i%per)*(sz+g)),Y=b.y+b.h-10-(rn-Math.floor(i/per))*(sz+g)+g;ART.slot(lx,X,Y,sz,sz,m.k==='pick'&&S.mk.front[m.slot]===t);ART.bundle(lx,t,X+(sz-28)/2,Y+(sz-28)/2-4,2);const q=Math.min(8,inv(t));ART.pips(lx,X+Math.floor((sz-q*4)/2),Y+sz-10,q,q,'leaf','wall',1);hits.push({x:X-3,y:Y,w:sz+g,h:sz,fn:()=>{if(m.k==='pick'){const o=S.mk.front;const j=o.indexOf(t);if(j>=0&&j!==m.slot)o[j]=o[m.slot];o[m.slot]=t;modal=null;SND.sfx('ui');save()}else{modal=null;give(t,{x:MK.back.x,y:MK.back.y})}},id:'pick-'+t})});
  btn(b.x+b.w-L.ui.btn.w-6,b.y+6,L.ui.btn.w,L.phone?30:22,'',()=>{modal=null},{icon:'x',st:'red',id:'pickx'});return}
 if(m.k==='shop'){// 물건 열한 칸 + 마지막 칸은 '장 마치기' → 어느 화면에서나 칸이 꼭 찬다. 값은 동전 하나 + 숫자(숫자는 이 창에서만)
  const cols=L.mode==='P'?3:L.phone?6:4,rows=12/cols,W2=Math.min(L.W-12,L.mode==='P'?L.W:cols*96+16),cw=Math.floor((W2-12)/cols),ls=Math.round(LH(F.s)*.92),ch=48+ls*2+ls+9,hd=LH(F.l)+12,tb=m.tab&&BY()&&S.day>=8&&L.mode==='P',bh=tb?hd+LH(F.s)*(BY().foods(S).length?4:2)+Math.ceil(40*L.c)+(BY().foods(S).length?190:112):hd+rows*(ch+4)+8,B=L.ui.btn,/* 눕힌 휴대폰: 오른쪽 위 단추 아래로 내린다 */b=frame(W2,bh,'paper',L.mode==='P'?0:Math.max(0,Math.min(B.y+B.h+4,L.H-bh-3)-Math.round((L.H-bh)/2))),x0=b.x+Math.round((b.w-cw*cols+4)/2);
  tx('장터 가게',x0+3,b.y+9,F.l,P.redD);ART.price(lx,S.coins,b.x+b.w-12,b.y+9,F.l,P.ink,'right',tx);
  const cell=(i,st,art,name,col,id,fn,foot)=>{const X=x0+(i%cols)*cw,Y=Math.round(b.y+hd+Math.floor(i/cols)*(ch+4)),w=cw-4,cx=X+Math.round(w/2),ln=wrap(name,F.s,w-8).slice(0,2);panel(X,Y,w,ch,st);ART.shopItem(lx,art,cx,Y+5);ln.forEach((t,j)=>tx(t,cx,Y+50+(ln.length<2?ls/2:0)+j*ls,F.s,col,'center'));foot(cx,Y+51+ls*2);hits.push({x:X,y:Y,w,h:ch,fn,id})};
  if(BY()&&S.day>=8){const n=['씨앗·꾸미기','걸린 것'],w=Math.round(Math.max(...n.map(a=>tw(a,F.s)))+14),h=hd-6;n.forEach((t,i)=>{const X=Math.round(b.x+b.w-w*2-62-F.l+i*(w+4)),on=(m.tab|0)===i;panel(X,b.y+5,w,h,on?'green':'cream');tx(t,X+w/2,b.y+5+(h-F.s)/2-1,F.s,on?P.white:P.ink,'center');hits.push({x:X-2,y:b.y-6,w:w+4,h:hd+8,fn:()=>{m.tab=i;m.sel='';SND.sfx('ui')},id:'tab'+i})});if(m.tab){bigUI(m,b,x0,cw*cols-4,hd);return}}
  const WORD={cloth:['깔아 둠','눌러서 깔기'],hat:['씌워 둠','눌러서 씌우기'],fence:['세워 둠','눌러서 세우기']};
  SHOP.forEach((it,i)=>{const own=it.k!=='seed'&&it.k!=='tool'&&ownIt(it.id),eq=own&&S.eq[it.k]===it.id,can=S.coins>=it.p;cell(i,eq?'green':own?'wood':'paper',it.id,it.n,own?P.white:P.ink,'shop-'+it.id,()=>shopBuy(it),(cx,y)=>own?tx(WORD[it.k][eq?0:1],cx,y,F.s,eq?P.coin:P.white,'center'):ART.price(lx,it.p,cx,y,F.s,can?P.ink:P.red,'center',tx))});
  cell(11,'red','go','장 마치기',P.white,'shopdone',endMarket,()=>{})}}
function titleUI(){const F=L.f,P2=L.mode==='P',cx2=P2?L.W/2:Math.round(L.W*.8),y=Math.round(P2?L.H*.075+30:12);if(ART.titleLogo){ART.titleLogo(lx,L.W,L.H,P2)}else{tx('할머니 텃밭',cx2,y,F.x,P.coin,'center',{ol:P.ink,olw:.24});tx('겨울 끝, 빈집에 불을 켰다',cx2,y+F.x*1.25,F.l,P.white,'center',{ol:P.ink})}
 const has=!!(S&&S._has),bw=E(110),bh=E(28),by=Math.round(P2?L.H*.79:L.H-E(28)-LH(F.s)*2-18);btn(cx2-bw/2,by,bw,bh,has?'이어 하기':'시작하기',startGame,{st:'red',size:F.l*1.15,id:'start'});if(!stale&&!lock&&keptX()){const w=Math.min(L.W-16,E(150)),h=Math.max(BH(),E(17));btn(Math.round(cx2-w/2),by-h-6,w,h,'이 기기에 있던 텃밭 이어 하기',()=>{if(swapKept()){S._scene=S.scene;S._title=1;S._has=true;S.scene='title';opts.restored='';SND.sfx('happy')}else SND.sfx('nope')},{st:'cream',col:P.ink,size:F.s,id:'kept'})}
 if(ART.strip){const h=Math.round(LH(F.s)*(P2?1:2)+8),w=Math.min(L.W-12,E(P2?250:196));ART.strip(lx,cx2-w/2,by+bh+5,w,h);if(P2)ART.strip(lx,L.W/2-E(90),L.H-F.s-17,E(180),F.s+12)}tx(has?dayName()+' · 기록이 이 기기'+(opts.restored==='profile'?'(프로필에서 되살림)':'')+'에 있어요':opts.restored==='v1'?'새 이야기는 첫째 날부터 · 모은 동전과 꾸미기는 그대로':'첫째 이야기 · 겨울 끝 텃밭',cx2,by+bh+8,F.s,P.white,'center',{ol:P.ink});
 tx(L.phone?'꾹 눌러 뽑고, 톡 눌러 심어요':'마우스로 누르기 · 방향키+스페이스',cx2,ART.strip&&!P2?by+bh+9+LH(F.s):L.H-F.s-12,F.s,P.snowS,'center',{ol:P.ink});cornerBtns(false)}

// ───────── 시작·닫기
let G0=null;const HB=[64,44];                                     // 저장의 px·py 는 집 앞이 (64,44)인 값(옛 저장도 집 근처에서 시작)
function startGame(){if(!guard()||diskNewer())resumeHere();SND.resume();SND.sfx('happy');const had=S._has;delete S._has;delete S._title;S.scene=S._scene||S.scene;delete S._scene;if(S.scene==='title')S.scene='field';
 const sc0=S.scene;S.scene='field';const hm=FM().spot.home,rx=hm.x+(+S.px-HB[0]),ry=hm.y+(+S.py-HB[1]),okp=isN(S.px)&&isN(S.py)&&free(rx,ry);S.scene=sc0;plyr={x:okp?rx:hm.x,y:okp?ry:hm.y,tx:null,path:null,dir:0,wt:0,act:0,sq:0,pump:0,moving:false};RUN=null;modal=null;DLG.length=0;pumpT=.6;fade=1;loadLog();if(!lsg(BAK))backup();
 if(S.scene==='market'&&S.mk){const ph=S.mk.ph;
  if(ph==='after'||ph==='shop'||ph==='photo'){// 장을 다 판 뒤(가게)에 닫았으면 되돌리지 않고 가게부터 다시 연다(산 물건·동전 그대로)
   meStall();cust.length=0;if(ph==='shop'){if(!shopWait())modal=shopM()}else{S.mk.ph='after';S.mk.a2=1}}   // 사진·장 끝 장면을 보던 중이면 그 장면부터
  else{// 파는 도중에 닫았으면 장 시작 때 바구니로 돌려 처음부터(이때는 아직 아무것도 못 샀다)
   try{S.inv=JSON.parse(S.mk.inv0);S.coins=S.mk.c0;if(S.mk.dum0!=null)S.dum=JSON.parse(S.mk.dum0);if(S.mk.pk0!=null){if(S.mk.pk0)S.ev['pick'+S.day]=S.mk.pk0;else delete S.ev['pick'+S.day]}}catch(e){}S.mk.earned=0;S.mk.served=0;goMarketRestore(ph)}}// 장 도중 새로고침: 바구니·동전과 함께 그 판의 덤 기록·누구 줄까·판 수도 장 시작으로
 syncHere();if(!had||S.n<=1||S.ev.mo!==S.day)banner=3.4;morning();sunV=S.f;
 SND.bgm(!SND.muted,S.scene==='night'?'night':S.scene==='market'?'market':'day');
 save()}
function goMarketRestore(){for(const k of ['s3','sg','hf','hm','mo'])delete S.mk[k];/* 13·18일 장 이야기 표시도 장 처음으로(보다 만 이야기가 제때 다시 나오게) */const fe=S.mk.kind==='feast'&&(S.ev.sc||[]).includes(2316)&&S.mk.fe;delete S.mk.fe;if(fe)S.mk.fe=fe;/* 23일 잔치: 문을 연 뒤였으면 마당 그대로(장터로 안 돌아감) */meStall();S.scene='market';seedWalkers();S.mk.ph='prep';S.mk.t=0;cust.length=0;S.mk.front=SELL.filter(t=>inv(t)>0).sort((a,b)=>inv(b)-inv(a)).slice(0,2)}
// 손놀이·요리 중에 화면을 돌리면(창 크기를 바꾸면) 새 크기로 그 놀이를 처음부터 다시 편다(끝나는 중이면 그대로 둔다)
function playTurn(L0){const q=modal&&modal.k==='play'&&modal.P;if(!q||q.end||q.done||!window.TBPlay||L0&&L0.W===L.W&&L0.H===L.H&&L0.mode===L.mode)return;const c=!!q.cook,Q=ST(),G=TBPlay.open(q.id,c,c?Q.COOK[q.id].tip:Q.PLAY[q.id],L,{snow:S.day<9,day:S.day});if(G){modal.P=G;ptr.down=false}}
function toggleMute(){SND.resume();SND.setMute(!SND.muted);lss(MUTE,SND.muted?'1':'0');if(!SND.muted)SND.bgm(true,SND.mode);else SND.bgm(false);SND.sfx('ui')}
function storePos(){if(S&&plyr&&L&&S.scene!=='market'){const h=FM().spot.home;S.px=Math.round(plyr.x-h.x)+HB[0];S.py=Math.round(plyr.y-h.y)+HB[1]}}
function close(){if(!ov)return;window.__toastHold=false;storePos();if(S&&!S._title)save();mirror();running=false;cancelAnimationFrame(raf);SND.bgm(false);try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}
 {const o=ov;ov=null;o.textContent='';o.style.background='none';setTimeout(()=>o.remove(),450)}/* 휴대폰: 손 뗀 뒤 따라오는 click 이 밑의 사이트 링크로 안 떨어지게 빈 막을 잠깐 둔다 */document.documentElement.style.overflow='';if(opts.onExit)opts.onExit({day:S&&S.day})}
function loop(t){if(!running)return;raf=requestAnimationFrame(loop);const now=t/1000;let dt=Math.min(.1,now-(last||now));last=now;acc+=cover&&!RUN&&!modal?0:dt*speed;let n=0;while(acc>=STEP&&n<240){if(hitStop>0){hitStop-=STEP;acc-=STEP;n++;continue}if(S.scene!=='title')update(STEP);else clock+=STEP;acc-=STEP;n++}
 cx.fillStyle=P.ink;cx.fillRect(0,0,L.Wd,L.Hd);render(dt*speed);cx.drawImage(lo,0,0,L.W,L.H,L.offX,L.offY,L.W*L.s,L.H*L.s);flushText()}
function toInt(e){const r=cv.getBoundingClientRect();return {x:((e.clientX-r.left)*dpr-L.offX)/L.s,y:((e.clientY-r.top)*dpr-L.offY)/L.s}}
function onDown(e){SND.resume();e.preventDefault();const q=toInt(e);kbd=false;ptr.down=true;ptr.dc=clock;if(clock-(ptr.ld??-9)>.5)ptr.s0=clock;ptr.ld=clock;/* 연타 묶음이 시작된 때 */ptr.x=q.x;ptr.y=q.y;ptr.sx=q.x;ptr.sy=q.y;ptr.mv=0;ptr.id=e.pointerId;ptr.hit=findHit(q.x,q.y);
 if(S.scene==='market'&&S.mk&&S.mk.ph==='photo'&&!DLG.length&&!modal&&S.mk.pt<PHT()-1.2&&S.mk.pt>0){S.mk.pt=0;return}   // 오늘 장 사진은 조금 본 뒤 눌러 넘길 수 있다
 if(modal&&modal.k==='play'&&!(ptr.hit&&['x','mute','skip'].includes(ptr.hit.id))){ptr.hit=null;modal.P.down(q.x,q.y);return}
 if(!ptr.hit&&S.scene!=='title'&&!DLG.length&&!modal&&!RUN)tapWorld(q.x+VIEW.x,q.y+VIEW.y,true);
 // 이야기 중 밭·장터를 눌러도 반응: 이야기 상자가 살짝 흔들리고 손을 떼면 다음 말로(누른 채 기다려도 막힌 느낌 없게)
 if(DLG.length&&ptr.hit&&ptr.hit.id==='dlg'){const b=L.dlg;if(b&&!(q.x>=b.x&&q.x<b.x+b.w&&q.y>=b.y&&q.y<b.y+b.h)){dlgSh=.22;SND.sfx('shake')}}}
function onMove(e){if(!ptr.down)return;const q=toInt(e);ptr.x=q.x;ptr.y=q.y;if(Math.hypot(q.x-ptr.sx,q.y-ptr.sy)>8)ptr.mv=1;if(modal&&modal.k==='play')modal.P.move(q.x,q.y)}
function onUp(e){if(!ptr.down)return;const q=toInt(e);ptr.down=false;if(ptr.ff){ptr.ff=0;return}
 if(modal&&modal.k==='play'&&!(ptr.hit&&['x','mute','skip'].includes(ptr.hit.id))){modal.P.up(q.x,q.y);return}
 if(modal&&modal.k==='choose'&&!modal.lock&&ptr.hit){const m=modal,id=ptr.hit.id||'',h=findHit(q.x,q.y);{const far=ptr.mv;if(/^h\d$/.test(id)&&far){const nr=nearFace(m),t=m.nt;m.sel=-1;m.nr=null;if(nr){offer(m,+id[1]);m.ft=Math.max(0,clock-t)}else SND.sfx('ui');return}if(id==='how'&&far){m.nr=null;if(nearFace(m)){const o=m.s.opts.find(o=>o.how==='hold')||m.s.opts[0];pickDone(o.i)}else SND.sfx('ui');return}}if(id==='seed'){if(h&&/^s\d/.test(h.id||'')&&!m.go){m.go={i:+h.id.slice(1),j:m.s.opts.findIndex(o=>o.i===+h.id.slice(1)),t:.45};SND.sfx('happy')}return}}   // 끌어서 내밀기·건네기
 // 장 끝 대사를 빠르게 넘기던 손가락이 가게 물건을 사 버리지 않게: 가게가 뜬 뒤 0.6초, 그리고 대사 때부터 이어진 연타는 한 번 멈출(0.5초) 때까지 무시
 if(modal&&modal.k==='shop'&&modal.t0!=null&&(clock-modal.t0<.6||(ptr.s0??0)<modal.t0)){releaseHold();return}if(S&&S.mk&&S.mk.press){marketRelease();return}const h=findHit(q.x,q.y);if(h&&(h===ptr.hit||h.all||(ptr.hit&&h.id===ptr.hit.id)))h.fn();releaseHold()}
function findHit(x,y){for(const h of hits)if((h.id==='x'||h.id==='mute'||h.id==='note')&&x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h)return h;for(let i=hits.length-1;i>=0;i--){const h=hits[i];if(x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h)return h}return null}
function releaseHold(){const h=ptr.hold;if(!h)return;ptr.hold=null;if(!h.arr){// 걸어가는 중에 손을 뗐으면: 충분히 눌렀으면 도착해서 바로 뽑고, 톡 눌렀으면 '꾹' 안내
  if(plyr.next&&(plyr.next.k==='plot'||plyr.next.k==='ng'))plyr.next.auto=h.t>=HOLD*.85;return}
 if(h.t>=HOLD){if(h.k==='plot')doPull(h.i);else doDig(h.i)}else{if(h.k==='plot')S.plots[h.i].wig=.35;pop(plyr.x,HEAD(plyr,18),'조금 더 꾹~',P.straw,5);SND.sfx('shake')}}
// 키보드: 방향키·WASD 이동, 스페이스/E 앞 칸 행동(다 큰 것은 누르고 있다가 떼기), 1~3 씨앗, Enter 대화 넘기기, M 소리, N 공책, Esc 닫기
const prepFarm=(v,d)=>{if(ART.farm)ART.farm.prep(FM(),v,d||S.day,S.plots.map(plotView))};                // 밭 바탕은 계절(sp)마다 한 번 굽는다(1초 안팎) → 여는 순간·밤 화면에서 미리
function bakePeople(){if(!ART.farm)return;const q0=['me','sunja','kid','boss','v1','v2','v3','v4','v5','v6','v7','v8','h1','h2','b1','b2','g1','g2','g3','s1','s2','s3','mom','party','bride'];if(ART.warmAll&&ART.warmAll(q0))return;const q=q0,go=()=>{const k=q.shift();if(!k||!ov)return;const c=document.createElement('canvas').getContext('2d');ART.who(c,k,0,0,0,0,null);ART.who(c,k,0,0,0,0,'up');setTimeout(go,60)};setTimeout(go,300)}
function facing(){const p=plyr;if(S.scene==='market')return {x:p.x,y:mkMap().front[0].y-4};return {x:p.x+(p.dir===2?40:p.dir===3?-40:0),y:p.dir===0?p.y+34:p.dir===1?p.y-28:p.y-14}}
// 창이 가로 ↔ 세로로 바뀌면 밭 지도도 바뀐다: 집 앞에서 잰 거리로 옮기고, 막힌 곳이면 집 앞으로
function farmTurn(a){const b=FM(),A2=a.spot,B2=b.spot;FX.length=POP.length=WALK.length=0;
 if(plyr){plyr.x+=B2.home.x-A2.home.x;plyr.y+=B2.home.y-A2.home.y;if(!free(plyr.x,plyr.y)){plyr.x=B2.home.x;plyr.y=B2.home.y}plyr.tx=plyr.path=plyr.next=plyr.sl=null;ptr.hold=null}
 {const cs=NP.filter(p=>p.call);syncHere();if(RUN&&RUN.sc&&!RUN.place&&cs.length)bringActors(RUN.sc)}
 if(mg){const t=mg.target||{};if(t.k==='plot'){const c=PLOT(t.i);t.x=c.cx;t.y=c.cy+2}else if(t.k==='hat'){t.x=B2.scare.x;t.y=B2.scare.y-62}else if(t.k==='gift'){t.x=B2.gift.x;t.y=B2.gift.y}if(t.x!=null){mg.x=t.x;mg.y=t.y}}}
const LOCKED=()=>!!modal&&['hush','choose','play','guest','who','order','taste','hand','gift','hook','lost','turn','corner','carry'].includes(modal.k);
function onKey(e,down){if(!ov)return;const k=e.code;if(down&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(k))e.preventDefault();if(stale){if(down&&(k==='Enter'||k==='Space'))resumeHere();return}keys[k]=down;if(down&&/^(Arrow|Key[WASDE]$|Space)/.test(k))kbd=true;
 if(!down){if(S&&S.mk&&S.mk.press&&(k==='Space'||k==='KeyE'||k==='Digit1'||k==='Digit2')){marketRelease();return}if((k==='Space'||k==='KeyE')&&ptr.hold)releaseHold();return}
 if(e.repeat)return;SND.resume();
 if(k==='Escape'){if(LOCKED())return;if(modal&&modal.k==='shop')return;if(modal)modal=null;else close();return}
 if(k==='KeyM')return toggleMute();
 if(S.scene==='title'){if(k==='Enter'||k==='Space')startGame();return}
 if(modal&&modal.k==='choose'){const m=modal,o=m.s.opts,n=/^Digit(\d)$/.exec(k),ui=m.s.ui;if(clock-m.t0<.5||m.go)return;if(n&&o[n[1]-1]){const i=n[1]-1;if(ui==='seed')m.go={i:o[i].i,j:i,t:0};else if(ui==='multi'){m.a=m.a||[];const j=m.a.indexOf(o[i].i);if(j>=0)m.a.splice(j,1);else if(m.a.length<3)m.a.push(o[i].i)}else if(ui==='hand')offer(m,i);else pickDone(o[i].i);return}if(k==='ArrowDown'||k==='ArrowRight')m.sel=(m.sel+1)%o.length;else if(k==='ArrowUp'||k==='ArrowLeft')m.sel=(Math.max(0,m.sel)-1+o.length)%o.length;else if(k==='Enter'&&ui==='multi'&&(m.a||[]).length===3)pickDone(m.a.slice());else if(k==='Enter'&&m.sel>=0&&ui!=='multi'){if(ui==='seed')m.go={i:o[m.sel].i,j:m.sel,t:0};else pickDone(o[m.sel].i)}return}
 if(DLG.length&&!(modal&&modal.k==='note')&&(k==='Enter'||k==='Space'||k==='KeyE')){advance();return}
 if(k==='KeyN'){if(modal&&modal.k==='note')modal=null;else if(!modal)openNote();return}
 if(modal){if(modal.k==='shop'&&modal.t0!=null&&clock-modal.t0<.6)return;if(k==='Enter'){const h=hits.find(x=>['yes','close','shopdone','next','endok'].includes(x.id));if(h)h.fn()}return}
 if(k==='Enter'){const h=hits.find(x=>['next','gomarket','open','endok'].includes(x.id));if(h){h.fn();return}}
 if(S.scene==='market'&&S.mk&&S.mk.ph==='sell'&&(k==='Digit1'||k==='Digit2'||k==='Digit3')){if(k==='Digit3')modal={k:'back'};else{const j=+k.slice(5)-1;if(!asking().length){if(S.day!==3)modal={k:'pick',slot:j}}else S.mk.press={k:j,t:0}}return}
 if(k==='Digit1'||k==='Digit2'||k==='Digit3'){const t=SEEDS[+k.slice(5)-1];if(S.seeds[t]>0){S.sel=t;SND.sfx('ui')}return}
 if(k==='Space'||k==='KeyE'){const f=facing();if(S.scene==='market'){tapMarket(f.x,f.y);return}
  const pi=plotAt(f.x,f.y),ni=ngAt(f.x,f.y);
  if(pi>=0&&mature(S.plots[pi])){snap(standFor(pi));plyr.dir=PLOT(pi).cx<plyr.x?3:2;ptr.hold={k:'plot',i:pi,t:0,arr:true};return}if(ni>=0&&ngReady(ni)){snap(standNg(ni));plyr.dir=NG(ni).x<plyr.x?3:2;if(ngCrop(ni)==='ssuk'){pickSprig(ni);return}ptr.hold={k:'ng',i:ni,t:0,arr:true};return}
  if(pi>=0){snap(standFor(pi));plotAct(pi);return}tapWorld(f.x,f.y,false)}}

function boot(o){opts=o||{};if(!G0){A.build();G0=1}SND.muted=lsg(MUTE)==='1';return {open}}
async function open(){if(ov)return;ov=document.createElement('div');ov.id='tb-ov';ov.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#2a1c16;touch-action:none;user-select:none;-webkit-user-select:none';
 cv=document.createElement('canvas');cv.style.cssText='position:absolute;left:0;top:0;display:block;touch-action:none';cv.setAttribute('aria-label','할머니 텃밭 게임 화면');ov.appendChild(cv);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 cx=cv.getContext('2d');lo=document.createElement('canvas');lx=lo.getContext('2d');
 if(matchMedia('(pointer: coarse)').matches){try{if(ov.requestFullscreen)ov.requestFullscreen({navigationUI:'hide'}).catch(()=>{});else if(ov.webkitRequestFullscreen)ov.webkitRequestFullscreen()}catch(e){}}
 layout();if(ART.loadPlaces)ART.loadPlaces();
 try{await Promise.race([ART.loadFont?ART.loadFont():document.fonts.load('20px Jua'),new Promise(r=>setTimeout(r,1500))])}catch(e){}
 if(!S){const r=loadSave();lastT=(parse(lsg(KEY))||{}).t||0;if(r.s){S=r.s;S._has=r.why!=='v1';opts.restored=r.why}else S=fresh();S._scene=S.scene;S._title=1;S.scene='title'}
 else if(!guard())resumeHere();else{S._scene=S.scene;S._title=1;S._has=true;S.scene='title'}
 cv.addEventListener('pointerdown',onDown);addEventListener('pointermove',onMove);addEventListener('pointerup',onUp);addEventListener('pointercancel',onUp);
 cx.fillStyle=P.wall;cx.font=(L.f.l*L.s)+'px '+FONT;cx.textAlign='center';cx.fillText('밭으로 가는 길…',L.Wd/2,L.Hd/2);await new Promise(r=>setTimeout(r,30));
 if(window.TBBake){const t0=performance.now(),nap=()=>new Promise(r=>setTimeout(r,16));while(!TBBake.on&&!TBBake.dead&&performance.now()-t0<12000)await nap();if(TBBake.on){ART.warmLogo(L.mode==='P');for(const n of ['sunja','me'])TBBake.first(['walk4',n]);while(TBBake.on&&performance.now()-t0<20000&&!ART.titleReady(L.W,L.H,FM().kind)){TBBake.tick(8);await nap()}}else TBBake.dead=1}
 if(!ov)return;prepFarm(sp());bakePeople();
 running=true;last=0;raf=requestAnimationFrame(loop);
 if(DEBUG)expose()}
addEventListener('resize',()=>{if(!ov)return;const a=S&&S.scene==='market'?mkMap():null,f0=FM(),L0=L;layout();playTurn(L0);if(!a&&S&&FM()!==f0)farmTurn(f0);if(a){const b=mkMap();if(b!==a){const dx=b.tc-a.tc,dy=b.ty-a.ty;cust.forEach(c=>{c.x+=dx;c.y+=dy});const g=S.mk&&S.mk.mag;if(g){for(const k of ['x','tx'])g[k]+=dx;for(const k of ['y','ty'])g[k]+=dy}WALK.length=0;if(plyr){plyr.x+=dx;plyr.y+=dy}}}});   // 세상 좌표라 창 크기가 바뀌어도 자리는 그대로. 장터만 가로·세로 배치 표가 다르다
addEventListener('keydown',e=>onKey(e,true));addEventListener('keyup',e=>onKey(e,false));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ov&&S&&!S._title){storePos();save();mirror()}});
addEventListener('pagehide',()=>{if(ov&&S&&!S._title){storePos();save();mirror()}});

// ───────── 디버그(비평·시험용): #teotbatdebug
// 사람처럼 장 보기(비평용): 손님이 말풍선을 띄우면 0.7초 뒤 맞는 바구니를 누른다. 앞줄에 없으면 뒤 바구니. 이름 있는 무리 첫 손님에겐 덤
let botHuman=false,botSlow=false,botLazy=false,botPend=null;
function botMarket(dt){const m=S.mk;if(m&&m.kind){if(modal&&LOCKED())botModal();return true}if(!m||m.ph!=='sell'||DLG.length)return false;if(modal){if(modal.k==='who'){whoGive(modal,S.day===3?modal.a:modal.b)}else if(LOCKED()){botModal()}else if(modal.k==='back'&&botPend&&botPend.back){const t=botPend.c.want;modal=null;botPend=null;give(t,MK.back)}else if(modal.k==='pick')modal=null;return true}
 if(m.mag&&m.mag.st==='hold'&&m.mag.t>1.2){dropMag();return true}
 if(botPend){botPend.t-=dt;if(botPend.t>0)return true;const c=botPend.c;if(c.st!=='ask'||avail(c.want,c)<=0){botPend=null;return true}const f=m.front.indexOf(c.want);
  if(f>=0){const dum=botDum||!!(c.gname&&c.lead&&S.day===3&&inv(c.want)>=3)||c.sp==='sunja3';botPend=null;
   // 실수 섞기(시험용): 가끔 다른 채소를 먼저 건넨다
   if(botMiss>0&&Math.random()<.35){const w=m.front.find(t=>t&&t!==c.want&&inv(t)>0);if(w){botMiss--;give(w,MK.front[m.front.indexOf(w)],{dum});botPend={t:.5,c};return true}}
   give(c.want,MK.front[f],{dum});return true}botPend.back=1;modal={k:'back'};return true}
 const ok=asking().filter(x=>x.want&&avail(x.want,x)>0);const c=ok.length>1&&Math.random()<.3?ok[1]:ok[0];if(c)botPend={t:botSlow?1.2+Math.random()*1.3:.7+Math.random()*.8,c};return true}// 사람처럼: 0.7~1.5초, 30%는 맨 앞 아닌 손님 먼저
function bot(dt){if(botHuman&&S.scene==='market'&&S.mk&&S.mk.ph==='sell'&&!DLG.length&&(!RUN||modal)){botMarket(dt);return}botT-=dt;if(botT>0)return;botT=.22;
 if(DLG.length){advance();return}
 if(modal&&modal.k!=='who'&&LOCKED()){botModal();return}if(RUN&&!modal)return;
 if(modal){if(modal.k==='who'){whoGive(modal,modal.a);return}if(modal.k==='ask')sitDown();else if(modal.k==='shop'){const it=SHOP.find(x=>x.id==='jjokpa');if(S.day===3&&S.coins>=3&&S.seeds.jjokpa<4){shopBuy(it);return}if(S.day>3&&S.day<20&&seedN()<Math.min(12,bareN())){const q=SHOP.filter(x=>x.k==='seed'&&S.coins>=x.p)[seedN()%3];if(q){shopBuy(q);return}}const c=SHOP.find(x=>x.k!=='seed'&&x.k!=='tool'&&!ownIt(x.id)&&S.coins>=x.p+2);if(c){shopBuy(c);return}if(botBuy())return;endMarket()}else if(modal.k==='errand'){if(!botBuy())errDone(modal)}else modal=null;return}
 const sc=S.scene;
 if(sc==='night'){const n=S.night||{};if(ST()&&S.ev.ni!==S.day)return;const h=botPick<3&&hooksNow();if(h&&h.steps.length&&!S.ev.hkl)return;if(h){if(lostOpen(0,h))return;modal={k:'hook',h,w:'',sel:'',ft:0,t0:clock};return}nextDay();return}
 if(sc==='end'){botOn=false;return}
 if(sc==='market'){const m=S.mk;if(m.ph==='prep'){if(m.k0&&!m.bc&&botPick<3&&cornerNow()){m.bc=1;cornerOpen();return}if(m.k0)openMarket();return}if(m.ph==='sell'){const c=counterCust();if(c&&inv(c.want)>0){const f=m.front.indexOf(c.want);give(c.want,f>=0?MK.front[f]:{x:MK.back.x,y:MK.back.y})}}return}
 if(plyr.tx!=null||ptr.hold)return;
 if(mg&&mg.st!=='out'){shoo();return}
 const go=(i,k)=>{const st=k==='ng'?standNg(i):standFor(i);walkTo(st.x,st.y,{k:k||'plot',i,auto:true})};
 if(S.ev.mo!==S.day)return;if(callNow()){callGo();return}if(botLazy&&S.ev.eve!==S.day&&!(satD()&&!mustNow())){if(!satD())endDayAsk();return}if(waitScene()){const k=KDOOR();walkTo((k[0]+k[2])/2,FM().spot.maru.y,{k:'kitchen'});return}
 const tk=NP.find(p=>!p.temp&&!p.path&&botTalk&&hasWord(p.w));if(tk&&sc==='field'){talkTo(tk);return}if(errNow()&&S.ev.erb!==S.day&&BY().left(S).some(x=>S.coins>=x.p)){const j=NP.find(p=>p.w==='jeongho'&&!p.path);if(j){S.ev.erb=S.day;talkTo(j);return}}
 const mi=S.plots.findIndex(mature);if(mi>=0)return go(mi);
 const ni=[0,1,2].find(ngReady);if(ni!=null&&(S.en>0||sc==='dawn'))return go(ni,'ng');
 if(sc==='dawn'){goMarket();return}
 if(FROST(S.day)&&S.ev[S.day+'f']&&S.vinyl>0){const ci=S.plots.findIndex(p=>p.s===2&&!mature(p)&&!p.cv&&p.w&&p.c!=='gamja');if(ci>=0)return go(ci)}
 const needW=S.plots.findIndex(p=>p.s===2&&!p.w&&!mature(p)&&p.c!=='gamja');if(needW>=0){if(S.can<=0){walkTo(FM().spot.pump.x,FM().spot.pump.y,{k:'pump'});return}return go(needW)}
 const ti=S.plots.findIndex(p=>p.s===1);if(ti>=0&&SEEDS.some(k=>S.seeds[k]>0)){if(S.day>=10){const w=[ti-1,ti+1].map(j=>S.plots[j]).filter(p=>p&&p.s===2).map(p=>p.c);S.sel=w.includes('jjokpa')&&S.seeds.yeolmu>0?'yeolmu':w.length&&S.seeds.jjokpa>0?'jjokpa':S.sel}return go(ti)}
 const hi=S.plots.findIndex(p=>p.s===0);if(hi>=0&&S.en>4)return go(hi);
 if(S.ev.eve!==S.day)endDayAsk()}
const botBuy=()=>{if(!BY()||S.day<8)return false;const o=[['bench','seat','lamp'],['seat','lamp','bench'],['lamp','bench','seat']][botPick-1]||[],q=o.concat('tofu','oil','tteok').find(id=>!own1(id)&&S.coins>=BY().ALL.find(x=>x.id===id).p&&(BY().bigs(S).some(x=>x.id===id)||BY().foods(S).some(x=>x.id===id)));if(q&&buyIt(q)){if(modal)modal.got=1;return true}return false};
let botPick=1,botTalk=true;
// 고르기·놀이·말씨 손님(시험용): botPick 번째를 고른다
function botModal(){const m=modal;if(m.k==='carry'){if(clock-m.t0>1.4)modal=null;return}if(m.k==='corner'){if(clock-m.t0<.6)return;adopt({S:ST().cornerPut(S,m.items[(botPick-1)%2])});save();modal=null;return}if(m.k==='turn'){if(clock-m.t0<.6||clock-m.fl<.6)return;if(m.sd){modal={k:'hush'};m.then()}else flip(m);return}if(m.k==='lost'){if(clock-m.t0<.6||m.done||clock-m.fl<.6)return;if(!m.sn){flip(m);return}if(!m.h){modal=null;return}if(!m.go&&ALLEY()){m.go=1;m.t0=clock;return}m.w=m.h.homes[(S.day+botPick)%m.h.homes.length];const r=ST().hang(S,m.w,m.ids[m.i]);adopt(r);applyFx(r.fx);save();m.done=clock;return}if(m.k==='hook'){if(clock-m.t0<.6||m.done)return;const w=m.h.homes[(S.day+botPick)%m.h.homes.length],t=SELL.find(t=>inv(t)>0),r=ST().hang(S,w,t);adopt(r);applyFx(r.fx);save();m.w=w;m.hung=t;m.done=clock;return}if(m.k==='gift'){if(clock-m.t0>.6){const f=m.then;modal=null;if(f)f()}return}if(m.k==='hand'){if(clock-m.t0>.6)m.cb(SELL.find(t=>inv(t)>0)||'');return}if(m.k==='play'){m.P.auto(1);return}if(m.k==='choose'){if(clock-m.t0<.6||m.go)return;const o=m.s.opts,i=Math.min(o.length,botPick)-1;if(m.s.ui==='seed')m.go={i:o[i].i,j:i,t:0};else if(m.s.ui==='multi')pickDone(botPick===1?[1,2,3]:[2,4,6]);else pickDone(o[i].i);return}if(m.k==='order'&&m.p){if(clock-m.t0<.6)return;if(m.i<0||!m.fix&&!m.bp){m.i=m.O.findIndex(o=>o===m.p);if(botPick!==1){const j=m.O.findIndex(o=>o!==m.p&&!S.mk.od.includes(o.id));if(j>=0)m.i=j}m.bp=1;m.t0=clock;return}const t=m.p.good.find(c=>inv(c)>0)||SELL.find(c=>inv(c)>0);if(t)orderOffer(m,t);else{S.mk.od.push(m.p.id);orderNext()}return}if(m.k==='order'){if(clock-m.t0<.6)return;const o=m.O[m.i],t=o.good.find(c=>inv(c)>0)||SELL.find(c=>inv(c)>0);if(t)orderGive(m,t);else S.mk.od.push(o.id),orderNext();return}if(m.k==='taste'){const G=ST().market(S),g=G.guests.find(g=>!S.mk.tk[g]);if(g)tasteGive(g,G.dishes[G.guests.indexOf(g)%3]);else tasteEnd();return}
 if(m.k==='guest'){if(clock-m.t0<.6)return;if(!m.open){if(botPick===3){guestTalk(m);return}const w=botPick===2&&SELL.find(c=>inv(c)>0&&!m.g.good.includes(c)),t=w||m.g.good.find(c=>inv(c)>0);if(t)offerGuest(m,t);else guestTalk(m);return}const t=m.g.good.find(c=>inv(c)>0)||SELL.find(c=>inv(c)>0);if(t)giveGuest(m,t);else{const f=m.then;modal=null;if(f)f()}}}
// 빨리 감기(시험용): 그 때의 장면을 화면 없이 다 본 것으로. 고르기는 botPick 번째
function autoStory(d){const Q=ST();if(!Q)return;const run=c=>{let g=0,s;while((s=Q.next(S,c))&&g++<40){const p=s.steps[s.steps.length-1];if(p&&p.k==='pick')adopt(Q.choose(S,s.id,p.ui==='multi'?[1,2,3]:Math.min(p.opts.length,botPick)));const r=Q.finish(S,s.id);adopt(r);for(const f of r.fx)if(f.k==='open'){S.ev['o_'+f.id]=1;if(f.id==='row3'&&S.plots.length===12)for(let i=0;i<6;i++)S.plots.push(Object.assign({},PLOT0))}}};
 if(MARKET(d)){run({slot:'morning'});run({slot:'mk0'});for(const on of (Q.market(S)||{}).on||[])if(on!=='bossno')run({slot:'mk1',on});run({slot:'mk2'})}else{run({slot:'morning'});run({slot:'day',f:1,at:'kitchen'});run({slot:'eve'})}run({slot:'night'});S.ev.mo=S.ev.ni=S.ev.nw=d}
function simDay(){// fast(): 그날 할 일을 바로 끝낸 것으로(물·심기·뽑기·냉이·장 팔기)
 const d=S.day;autoStory(d);
 if(MARKET(d)){for(let i=0;i<12;i++){const p=S.plots[i];if(mature(p)){addInv(p.c,p.q);if(p.c==='sangchu'){p.g=CR.sangchu.d-1}else Object.assign(p,{s:1,c:'',g:0,w:0,q:3,fr:0,th:0,tq:0})}}
  for(const t of SELL){while(inv(t)>0){const q=takeInv(t);S.coins+=CR[t].pr+(q>=3?1:0)}}if(d===3&&S.coins>=3){S.coins-=3;S.seeds.jjokpa+=4}if(d===3)S.ev.taste=1;
  const c=SHOP.find(x=>x.k==='cloth'&&!S.own[x.id]&&S.coins>=x.p);if(c){S.coins-=c.p;S.own[c.id]=1;S.eq.cloth=c.id}S.mk=null;S.scene='field';endDay();return}
 if(SEEDS.reduce((a,k)=>a+S.seeds[k],0)<2)S.seeds.yeolmu+=4;
 for(let i=0;i<12;i++){const p=S.plots[i];if(mature(p)){addInv(p.c,p.q);S.today.push(p.c);if(p.c==='sangchu'&&(p.lc||0)<1){p.lc=(p.lc||0)+1;p.g=CR.sangchu.d-1}else Object.assign(p,{s:1,c:'',g:0,w:0,q:3,fr:0,th:0,tq:0,lc:0})}}
 for(let k=0;k<3;k++)if(ngReady(k)){S.ng[k]=d+1;addInv(ngCrop(k),3);S.today.push(ngCrop(k))}
 let hoes=2;for(const p of S.plots){if(p.s===0&&hoes>0){p.s=1;hoes--}}
 for(const p of S.plots){if(p.s===1){const t=SEEDS.find(k=>S.seeds[k]>0);if(t){S.seeds[t]--;Object.assign(p,{s:2,c:t,g:0,w:0,q:3,fr:0,th:0,tq:0})}}}
 for(const p of S.plots){if(p.s===2&&!mature(p)&&p.c!=='gamja'){p.w=1;p.th=0;p.fr=0;p.g=Math.min(CR[p.c].d,p.g+.34);if(FROST(d)){p.cv=1}}}
 if(FROST(d)&&!S.ev.vin){S.ev.vin=1;S.vinyl+=8}S.tut=4;S.ev[d+'m']=S.ev[d+'f']=1;endDay()}
if(NK.bind)NK.bind({mkExtras,feastO,bigIs,SELL,NP,WALK,DLG,HP,VIEW,cust,tx,inv,viewMk,spriteOf,area,first:counterCust,bump:()=>basketBump,get S(){return S},get L(){return L},get RUN(){return RUN},get modal(){return modal},get plyr(){return plyr},get clock(){return clock}});
function expose(){window.__tb={guide:()=>guide1(),toCss(x,y){return this.css(x-VIEW.x,y-VIEW.y)},back:()=>BKN,G:()=>S,call:()=>callNow(),marks:()=>MARKS,shopNow(){modal=shopM()},errand(){modal={k:'errand',t0:clock}},must:()=>mustNow(),sat:()=>satD(),map:()=>FM(),ret:()=>retNow()&&Object.assign({p:rt.d===6?peekAt(FM(),1):rt.d===12?potAt(FM()):kidsAt(FM(),rt)[0]},rt),tapRet,free,herbs:()=>herbSpots(),find:()=>findAt(FM()),pops:()=>POP.map(p=>p.str),watch(f){TBW=f},ready:()=>!!(S&&running&&L),L:()=>L,view:()=>({x:VIEW.x,y:VIEW.y,w:L.W,h:L.H}),ui:()=>L.uiShare,hits:()=>hits.map(h=>({id:h.id,x:h.x,y:h.y,w:h.w,h:h.h})),
 // 시험용: 이름 → 누를 화면 좌표(CSS 픽셀)
 css:(x,y)=>({x:x*L.s/dpr,y:y*L.s/dpr}),at(k,i){const M=mapNow(),q=k==='plot'?{x:PLOT(i).cx,y:PLOT(i).cy}:k==='ng'?NG(i):k==='front'?{x:M.front[i].x,y:M.front[i].y-14}:k==='back'?{x:M.back.x,y:M.back.y-14}:k==='mag'?S.mk.mag:k==='zone'?{x:(M.zone[i][0]+M.zone[i][2])/2,y:(M.zone[i][1]+M.zone[i][3])/2}:k==='me'?plyr:k==='call'&&callNow()?(p=>({x:p.x,y:p.y-24}))(callNP()):null;if(k==='hit'){const h=hits.find(h=>h.id===i);return h&&this.css(h.x+h.w/2,h.y+h.h/2)}return q&&this.css(q.x-VIEW.x,q.y-VIEW.y)},
 start(){if(S&&S.scene==='title')startGame()},bot(on,o){botOn=on!==false;botHuman=!!(o&&o.human);botLazy=!!(o&&o.lazy);botSlow=!!(o&&o.slow);botDum=!!(o&&o.dum);botMiss=o&&o.miss?o.miss:0;if(S&&S.scene==='title')startGame()},speed(k){speed=k||1},nocap(){},
 fast(n,o){if(S.scene==='title')startGame();DLG.length=0;modal=null;let last=0;for(let k=0;k<(n||1);k++){if(S.scene==='end')break;last=S.day;if(S.scene!=='night')simDay();DLG.length=0;S.ev.ni=S.day;nextDay();DLG.length=0}RUN=null;save();if(o&&o.quiet){S.ev.mo=S.ev.nw=S.day}syncHere()},
 time(f){S.f=f;sunV=f},say:()=>DLG.map(d=>d.t),clearDlg(){DLG.length=0;modal=null;RUN=null},run:()=>RUN,np:()=>NP,dlg:()=>DLG[0],opt:setOpt,scene(id){const s=ST().scene(S,id);if(s){if(S.scene==='title')startGame();RUN=null;DLG.length=0;runScene(s)}return !!s},steps(a){runSteps(a)},story:ST,rate(p,tk){botPick=p;botTalk=tk!==false},modal:()=>modal,
 hold(i){const p=S.plots[i];if(!p)return;const st=standFor(i);plyr.x=st.x;plyr.y=st.y;plyr.dir=1;ptr.hold={k:'plot',i,t:.3,arr:true}},
 set(o){Object.assign(S,o)},market(o){if(S.scene==='title')startGame();DLG.length=0;if(!(o&&o.raw)){for(let k=0;k<3;k++)if(ngReady(k)){S.ng[k]=S.day+1;addInv('naengi',3)}for(const p of S.plots)if(mature(p)&&p.c!=='gamja'){addInv(p.c,p.q);if(p.c==='sangchu'){p.g=CR.sangchu.d-1}else Object.assign(p,{s:1,c:'',g:0,w:0,q:3,fr:0,th:0,tq:0})}}goMarket(1);S.mk.k0=1;S.ev.mo=S.ev.nw=S.day;DLG.length=0},// 실제 판처럼 새벽에 다 큰 것·냉이를 챙겨서 간다({raw:1}이면 그대로)
 open:openMarket,cust:()=>cust,give:(t,to)=>give(t,null,to?{to}:undefined),get stats(){return window.__tbStats||[]},live:()=>S.mk&&S.mk.st,
 poster(){if(S.scene==='title')startGame();DLG.length=0;modal=null;const pl=S.plots;
  Object.assign(S,{day:5,f:.3,scene:'field',tut:4,en:17,can:3,coins:9,vinyl:4,eq:{cloth:'',hat:'hknit',fence:'fflower'},own:{hknit:1,fflower:1}});S.ev['5m']=1;S.ev['5k']=1;
  const set=(i,c,g,w)=>Object.assign(pl[i],{s:2,c,g,w:w?1:0,q:3,fr:0,th:0,cv:0});set(0,'yeolmu',3,0);set(1,'yeolmu',3,0);set(2,'sangchu',3,0);set(3,'sangchu',2.4,1);set(4,'jjokpa',1.4,1);set(5,'jjokpa',1.3,1);set(6,'yeolmu',3,0);Object.assign(pl[7],{s:1});set(8,'sangchu',1,0);Object.assign(pl[9],{s:0,h:1});Object.assign(pl[10],{s:0,h:0});set(11,'jjokpa',.5,1);
  S.inv={spinach:[0,0,1,3],naengi:[0,0,0,2]};S.ev.mo=S.ev.nw=5;S.ev.sc=ST()?ST()._.SC.filter(e=>e.d===5).map(e=>e.n):[];syncHere();const st=standFor(1);plyr.x=st.x;plyr.y=st.y;plyr.dir=1;ptr.hold={k:'plot',i:1,t:.36,arr:true};
  setInterval(()=>{if(ptr.hold)ptr.hold.t=.36;puff(st.x,st.y-14,3,[P.soilL,P.soil],16,10)},300);
  return new Promise(r=>{let ok=0,n=0;const t=setInterval(()=>{ok=cover||S.scene!=='field'?0:ok+1;if(ok>5&&n>3||++n>300){clearInterval(t);r()}},100)})}}}   // 밭이 다 구워져 그려진 뒤에 찍게(굽는 동안은 표지가 보임)

window.TeotbatGame={boot,_test:{swapKept,keptX,fresh,valid,parse,prog,loadSave,save,mirror,oldSave,carry,ser,tidyEv,spend,startDay,set:o=>{S=o;stale=false},get:()=>S,lastT:v=>{if(v!==undefined)lastT=v;return lastT},stale:()=>stale,pairs,pull:i=>takePlot(i),rowDry,lampShow:()=>lampShow(),tagOf,resumeHere}};
})();