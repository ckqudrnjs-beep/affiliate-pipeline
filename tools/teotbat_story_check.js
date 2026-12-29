#!/usr/bin/env node
/* 할머니 텃밭 이야기 자료 검사와 읽기
   node tools/teotbat_story_check.js [판 수]     검사(기본 3000판)
   node tools/teotbat_story_check.js --read 1    고르기를 모두 1번으로 1~24일 읽기(2, 3도 됨 · 0 = 이야기책처럼 고른 뒤 갈래를 모두) */
'use strict';
const path=require('path'),ST=require(path.join(__dirname,'../playground/shelf/teotbat/js/teotbat-story.js')),{SC,BY,TALKS,TS,RAIN,ORDER,NEWS,REST,TALK_END,WAITT,EARLY,HANDL,HOOK,ASK,SWAP,LOST,CORNER}=ST._;
const FACE=['','(웃음) ','(속상) '];
const args=process.argv.slice(2);

// ───────── 읽기
function show(s){const nm=ST.NAME[s.w]||'';
 if(s.k==='say')return nm+'  '+FACE[s.f]+(s.tel?'(전화) ':'')+(s.far?'(멀리서) ':'')+(s.sp===1?'(천천히) ':'')+s.t;
 if(s.k==='act')return '('+s.t+')';if(s.k==='note')return (s.anon?'[이름 없는 쪽지] ':'['+nm+'의 글] ')+s.t;if(s.k==='beat')return '……';if(s.k==='cue')return '〔'+s.id+'〕';
 if(s.k==='cook')return '〔부엌 · '+ST.COOK[s.id].n+' 만들기〕';if(s.k==='play')return '〔놀이 · '+s.t+'〕';
 if(s.k==='pick')return '〔고르기'+({hand:' · 손으로',seed:' · 말 심기 「'+s.seed+'」',multi:' · 셋'}[s.ui]||'')+'〕 '+(s.q||'')+'\n'+s.opts.map(o=>'    '+o.i+') '+o.t).join('\n')}
function read(want){let S=ST.fresh();const out=[];const p=x=>out.push(x);
 const run=r=>{for(const s of r.steps)p(show(s));const k=r.steps[r.steps.length-1];if(k&&k.k==='pick'){const n=Math.min(want,k.opts.length),c=ST.choose(S,r.id,k.multi?[[1,2,3],[2,4,5],[3,5,6]][want-1]:n);S=c.S;p('  → '+(k.multi?ST.table(S).dishes.map(d=>ST.COOK[d].n).join(', '):k.opts[n-1].t));for(const s of c.steps)p(show(s))}S=ST.finish(S,r.id).S;p('')};
 for(;;){const D=ST.day(S);p('\n## '+D.name+' 「'+D.title+'」'+(D.market?' · 장날':''));p(show(D.news));p('');
  const sl=ST._.SLOTS(S.day),heard={};
  const talks=()=>{let n=0;for(const h of ST.here(S))for(;;){const t=ST.talk(S,h.w,heard[h.w]||0);if(t[0].end)break;heard[h.w]=(heard[h.w]||0)+1;n++;p('〔말 걸기〕 '+t.map(show).join(' '))}if(n)p('')};
  for(const slot of sl){
   if(slot==='mk1'){const b=ST.swapBack(S);if(b){p('〔'+b.look+'〕');b.steps.forEach(s=>p(show(s)));p('');S=b.S}
    if(ST.corner(S)){S=ST.cornerPut(S,want===2?'button':'hoe');const v=ST.visit(S);p('〔좌판 귀퉁이에 · '+ST.ITEM[v.id]+'〕');v.steps.forEach(s=>p(show(s)));p('')}}
   if(slot==='morning'){const m=ST.moved(S);if(m){m.steps.forEach(s=>p(show(s)));p('〔'+ST.ITEM[m.id]+' · '+ST.NAME[m.from]+'네에서 '+ST.NAME[m.to]+'네로〕');p('')}}
   if(slot==='mk1'){for(const on of D.market.on){let r;while(r=ST.next(S,{slot,on})){if(on==='bossno'){S=ST.finish(S,r.id).S;continue}p('〔장 · '+on+'〕');run(r)}
     if(on==='seed'||on==='half')for(const g of (D.market.kind==='feast'?[]:D.market.guests||[])){p('〔손님 · '+g.look+' · '+g.clue+(g.heard?' · 전에 들은 말: '+ST.heard(g.id).t:'')+'〕');g.say.forEach(s=>p(show(s)));p('  맞으면: '+ST.rain(S,g.id,g.good[0]).steps.map(show));p('  어긋나면: '+ST.rain(S,g.id,'gamja').steps.map(show));if(ST.OPT.early)p('  말하기 전에 내밀어 맞으면: '+show(ST.offer(S,g.id,g.good[0]).steps[0]));p('')}}
    if(D.market.extra){p('〔고르기〕 '+D.market.more.q+'\n    1) '+D.market.more.yes+'\n    2) '+D.market.more.no+'\n  (덤: 더 판다를 고른 사람만 만나는 손님 둘)');for(const g of D.market.extra){p('〔손님 · '+g.look+' · '+g.clue+'〕');g.say.forEach(s=>p(show(s)));p('  맞으면: '+ST.rain(S,g.id,g.good[0]).steps.map(show));p('  어긋나면: '+ST.rain(S,g.id,'gamja').steps.map(show))}p('')}
    if(D.market.orders){for(const o of D.market.orders){p(show(o.note));p('  맞으면: '+ST.order(S,o.id,o.good).steps.map(show));p('  어긋나면: '+ST.order(S,o.id,[]).steps.map(show));if(ST.OPT.early)p('  주인을 알아보고 먼저 내밀면('+o.look+'): '+show(ST.offer(S,o.id,o.id,o.good).steps[0]))}p('')}
    if(D.market.kind==='feast'){for(const w of D.market.guests)p('〔'+ST.NAME[w]+'에게 한 그릇〕 '+ST.taste(S,w).map(show).join(' / '));p('')}}
   else for(let r;r=ST.next(S,{slot,f:1,at:'kitchen'});){run(r);if(slot==='day')talks()}
   if(slot==='morning')talks();
   if(slot==='mk2'){const w=ST.swap(S);if(w){p('〔'+w.look+'〕');w.steps.forEach(s=>p(show(s)));const i=want===2?2:1;S=ST.swapPick(S,i).S;p('  → '+w.steps[w.steps.length-1].opts[i-1].t);p('')}}
   if(slot==='day'){const l=ST.lost(S);if(l&&l.steps.length){l.steps.forEach(s=>p(show(s)));p('〔살펴보기 · '+l.items.map(x=>ST.ITEM[x.id]).join(', ')+'〕');p('')}}
   // 새 손놀림: 문고리(지영·미경·준호 차례로 걸어 봄), 창문 손
   if(slot==='morning'){const a=ST.reply(S);if(a){a.steps.forEach(s=>p(show(s)));p('〔울타리에 · '+ST.NAME[a.w]+'네 답 · '+ST.ITEM[a.item]+'〕');p('');S=a.S}}
   if(slot==='night'){const k=ST.knock(S);if(k){const g=ST.give(S,'spinach');p('〔창 두드리기 · 시금치를 쥐여 줌〕');[...k.steps,...g.steps].forEach(s=>p(show(s)));p('〔받은 것 · '+ST.ITEM[k.gift]+'〕');p('');S=g.S}
    const h=ST.hooks(S);if(h){h.steps.forEach(s=>p(show(s)));const l=ST.lost(S),c=l?l.left[0]:'spinach',w=l?(want===2?'jiyoung':LOST.own[c]):h.homes[S.day%3];if(l)l.eve.forEach(s=>p(show(s)));p('〔문고리에 걸기 · '+(l?ST.ITEM[c]+' · ':'')+ST.NAME[w]+'네〕');p('');S=ST.hang(S,w,c).S}}}
  {const a=ST.ask(S);if(a)p('〔내일 물음〕 '+show(a))}p(show(ST.rest(S)));const n=ST.nextDay(S);S=n.S;if(n.end)break}
 return out.join('\n')}
// process.exit 를 부르면 파이프에서 64KB 뒤가 잘린다. 다 내보내고 저절로 꺼지게 둔다
if(args[0]==='--read'){process.stdout.write(read(+args[1]||1)+'\n');return}

// ───────── 검사
let bad=0;const err=(k,m)=>{bad++;console.log('  X '+k+': '+m)},info=[];
const all=[];const add=(id,s)=>{if(s&&s.t)all.push({id,s})};
for(const e of SC){[...e.pre,...e.post,...(e.pick?e.pick.opts.flatMap(o=>o.body):[])].forEach(s=>add(e.id,s))}
const sceneN=all.length;
TALKS.forEach(t=>t.l.forEach(s=>add('talk'+t.a+t.w,s)));for(const k in NEWS)add('news'+k,ST._.line(NEWS[k]));REST.forEach(t=>add('rest',ST._.line(t)));for(const k in TALK_END)add('end_'+k,ST._.line(TALK_END[k]));
for(const k in ST.BARK)ST.BARK[k].forEach(s=>add('bark_'+k,s));for(const g of [...RAIN,...ORDER])[...(g.say||[]),g.note,...g.ok,...g.no].forEach(s=>add('guest_'+g.id,s));
for(const w in TS)[...TS[w].say,...TS[w].act].forEach(s=>add('taste_'+w,s));for(const k in ST.COOK)add('lend_'+k,ST.COOK[k].lend);
const base=all.length;for(const k in EARLY)add('early_'+k,EARLY[k]);HANDL.forEach(s=>add('hand',s));HOOK.l.forEach(s=>add('hook',s));if(all.length-base>12)err('새 손놀림 글',(all.length-base)+'줄 > 12');
{const b=all.length;SWAP.l.concat(SWAP.back).forEach(s=>add('swap',s));LOST.l.forEach(s=>add('lost',s));for(const k in CORNER)add('corner_'+k,CORNER[k]);if(all.length-b>12)err('장날 재미 2 글',all.length-b+'줄 > 12')}
for(const d in ASK)ASK[d].forEach(a=>add('ask'+d,a.s));
const texts=all.map(x=>x.s.t);

// 1 같은 줄 반복(글자·부호 뺀 비교). 일부러 다시 나오는 것만 허용
const OK_DUP=new Set([]);const seen={};
for(const {id,s} of all){const k=s.t.replace(/[^가-힣a-zA-Z]/g,'');if(k.length<3)continue;(seen[k]=seen[k]||[]).push(id)}
for(const k in seen)if(seen[k].length>1&&!OK_DUP.has(k))err('같은 줄',k+' ← '+seen[k].join(', '));
// 2 숫자·값 글자
const OK_NUM=[/적당히가 얼마예요/,/감 먹은 값/,/얼마 안 돼/,/얼마나 살살/];
for(const {id,s} of all)if(/[0-9０-９%]|가격|천 ?원|만 ?원|백 ?원|원어치|얼마|할인|값/.test(s.t)&&!OK_NUM.some(r=>r.test(s.t)))err('숫자·값',id+' '+s.t);
// 3 쓰지 않기로 한 말
for(const {id,s} of all)if(/치매|못 읽|글을 몰|까막눈|하는 법이|따뜻해졌|행복|소중|추억|위로가|괜찮아질|사랑해|병실|수술|돌아가신|사망/.test(s.t))err('안 쓰는 말',id+' '+s.t);
for(const {id,s} of all)if(s.t.length>58)err('긴 줄',id+' '+s.t.length+'자 '+s.t);
// 4 고르기는 모두 돌아온다: 나중 장면(due)이나 조건으로
const conds=[];for(const e of SC)for(const s of [...e.pre,...e.post,...(e.pick?e.pick.opts.flatMap(o=>o.body):[])])if(s.if)conds.push({d:e.d,c:s.if,id:e.id});
for(const w in TS)for(const s of TS[w].say)if(s.if)conds.push({d:23,c:s.if,id:'taste'});
const reads=(key,i,d)=>conds.filter(c=>c.d>=d&&c.c.split(/[|&]/).some(a=>a.trim()===key+'='+i));
let near=0,npick=0;const days=new Set();
for(const e of SC)if(e.pick&&e.pick.to!=='multi'){npick++;days.add(e.d);const key=e.pick.to.replace('pick.','');let first=99;
 e.pick.opts.forEach((o,i)=>{for(const t of o.due){const x=BY[t];if(!x)return err('없는 장면',e.id+' → '+t);if(!x.due)err('due 표 없음',t);if(x.d<=e.d&&!(x.d===e.d&&['night','mk2'].includes(x.s)))err('앞선 날',t);first=Math.min(first,x.d)}
  const r=reads(key,i+1,e.d).filter(c=>c.id!==e.id);if(!o.due.length&&!r.length)err('안 돌아옴',e.id+' '+(i+1)+') '+o.t);if(o.due.length){const v=o.due.map(t=>BY[t]).find(x=>[...x.pre].some(s=>!s.if||ST._.ok(s.if,{pick:{[key]:i+1},cook:{[key.split('.')[1]]:i+1},seat:{},sign:key==='sign'?i+1:0,rel:{}})));if(!v)err('빈 장면',e.id+' '+(i+1))}});if(first-e.d<=2)near++}
for(let d=1;d<=24;d++)if(!days.has(d)&&d!==22)err('고르기 없는 날',d);
const refd=new Set(SC.flatMap(e=>e.pick?e.pick.opts.flatMap(o=>o.due):[]));for(const e of SC)if(e.due&&!refd.has(e.id))err('아무도 안 부름',e.id);
for(const w in TS){if(!TS[w].say.length||(TS[w].dish!=='*'&&TS[w].act.length!==1))err('맛 말 모자람',w);for(const i of [1,2]){const S=Object.assign(ST.fresh(),{cook:{namul:i,dallae:i}});if(ST.taste(S,w,TS[w].dish==='*'?'soup':TS[w].dish).length!==1)err('맛은 한 사람 한 줄',w+i)}}if(REST.length!==24)err('밤 한 줄',REST.length+'');
if(near<16)err('이틀 안에 돌아오는 고르기',near+' < 16');
// 5 심기 → 거두기
const T=(id,re)=>{const e=BY[id];return !!e&&[...e.pre,...e.post,...(e.pick?e.pick.opts.flatMap(o=>[{t:o.t},...o.body]):[])].some(s=>re.test(s.t||s.id||''))};
const PLANT=[['옆자리 대답','d12_row',/대답을 안 하고/,'d18_seat3',/넉 자 반/],['돌아갈 날','d21_night',/사월 초하루/,'d24_plant',/다음 주요/],['발자국','d13_open',/foot_marks/,'d18_seat3',/재 봤는데/],['방이 따뜻하다','d1_room',/발바닥이 따뜻/,'d23_night',/방은 따뜻하게/],['보자기 속','d9_bojagi',/속에 뭘 넣으려/,'d23_night',/바스락/],['왜 왔나','d1_bus',/가방 쌌/,'d24_fit',/안 보고도 왔네/],['전화 놓침','d1_bus',/전화는 안 받/,'d11_call',/걸려 온 것뿐/],['울타리 문','d10_soup',/울타리 문/,'d23_gate',/삼 년을 아무도 안 밀/],['옆에 서면','d12_row',/옆에 서면/,'d18_seat3',/옆에 서면/],['넣어 달라는 종이','d17_jiyoung',/이것도 안에/,'d19_upside',/쪽지/],['밥풀','d20_invite',/밥풀/,'d24_lunch',/밥풀/],['셋은 집에서','d22_dish',/나머지 셋/,'d23_gate',/해 온 셋/],['쳐다봤지','d23_spoon',/나만 본다/,'d24_bus',/나만 쳐다/],['소금 어디','d4_namul',/소금은 적당히/,'d24_lunch',/소금을 한 숟갈/],['찢긴 첫 장','d1_night',/첫 장이 없다/,'d24_fit',/slip_fit/],
 ['씨감자','d1_box',/씨감자/,'d24_plant',/감자 한 알/],['누구랑 같이 심나','d1_box',/누구랑 같이 심/,'d24_plant',/나는 심는다/],['작은 호미','d2_hoe',/내 이름/,'d24_plant',/일곱 살/],['눈이 침침','d3_letter',/침침/,'d19_upside',/거꾸로/],
 ['저 집에 전해','d8_fish',/전해/,'d15_relay',/전해/],['저 집에 전해 끝','d15_relay',/네가 치워/,'d23_side',/치웠어야/],['지난번에 보낸 거','d11_call',/지난번에 보낸 거/,'d24_fit',/이거 보고 온 게/],['간을 남한테','d11_call',/간을 자꾸/,'d24_lunch',/싱겁네/],
 ['파란 단추','d7_button',/파란 단추/,'d21_seat',/파란 단추/],['단추 주인','d21_seat',/단추/,'d24_button',/내 단추/],['비질하는 쥐','d8_rat',/쥐/,'d18_dawn',/비질/],['두 겹 보자기','d9_bojagi',/두 겹/,'d23_night',/안쪽 겹/],['한 상','d13_bonggu',/한 상/,'d23_spoon',/방석/],
 ['천막 두 개','d12_night',/천막/,'d13_half',/천막 반쪽/],['자리 달라는 사람','d3_night',/누룽지/,'d7_night',/저예요/],['가게 내놓습니다','d10_night',/가게 내놓/,'d23_pot',/가게 내놓/],['평상 다리','d19_night',/분질렀/,'d21_leg',/새 걸로/],['비닐 두 장','d5_night',/두 장이 없/,'d7_junho',/비닐 두 장/],
 ['이 나간 접시','d4_seed',/이가 나갔/,'d8_elder',/이 나간/],['달다는 집','d8_elder',/셋이/,'d8_late',/지팡이 셋/],['닭','d4_seed',/닭/,'d8_hen',/닭 있다니까/],['까딱','d9_bojagi',/까딱/,'d19_upside',/까딱/],['소리 안 나는 휘파람','d22_eyes',/휘파람/,'d24_bus',/휘파람/],['낯선 보자기','d8_night',/낯선 보자기/,'d9_bojagi',/지영이네/],['이름 없는 쪽지','d16_night',/다섯 장/,'d17_slips',/사정만/],['그날은 못 간다','d20_night',/그날은 못/,'d24_bus',/그날은 못/]];
for(const [n,a,ra,b,rb] of PLANT){if(!T(a,ra))err('심은 것 없음',n+' '+a);if(!T(b,rb))err('안 거둠',n+' '+b)}
// 6 방식 문서에서 바뀐 것
const P=id=>BY[id].pick,dues=(id,i)=>P(id).opts[i-1].due.join();
const must=(c,m)=>{if(!c)err('방식',m)};
must(P('d4_namul').to==='cook.namul'&&P('d4_seed').to==='pick.4'&&P('d4_seed').ui==='seed','4일 간은 cook.namul, 번호는 누구에게');
must(!conds.some(c=>/(^|[&|!])4=/.test(c.c)),'4일 번호를 간으로 읽는 옛 조건');must(conds.some(c=>c.id==='d11_call'&&/cook\.namul/.test(c.c)),'11일 전화가 cook.namul 을 읽음');
must(P('d9_door').ui==='seed'&&P('d9_door').opts[0].to==='sunja'&&P('d9_door').opts[1].to==='me','9일 1=순자에게 2=마음에');must(/d10_shoe/.test(dues('d9_door',1))&&/d13_hold/.test(dues('d9_door',1)),'9일 1번 = 오해가 먼저 풀림');must(/d10_doyun/.test(dues('d9_door',2))&&/d13_own/.test(dues('d9_door',2)),'9일 2번 = 속사정 먼저');
must(conds.filter(c=>/(^|&)9=1/.test(c.c)).length&&T('d17_jiyoung',/우산/)&&BY.d17_jiyoung.pre.find(s=>/우산/.test(s.t)).if==='9=1','뒤에서 읽는 9일 조건');
must(P('d10_paper').opts.length===3&&P('d10_paper').ui==='hand','10일 3번');must(P('d15_relay').opts.length===3&&T('d23_side',/파전 접시/),'15일 3번과 23일');for(const i of [1,2,3])must(ST.valid(Object.assign(ST.fresh(),{pick:{10:i,15:i}})),'valid 가 3번을 막음');
for(const id of ['d5_ball','d10_paper','d13_half','d19_upside','d24_fit'])must(P(id).ui==='hand'&&P(id).opts.every(o=>o.item&&ST.ITEM[o.item]&&(o.f!=null||o.how)),id+' 손으로 대답');must(!P('d11_call').ui,'11일 전화는 말로');
must(P('d20_invite').ui==='seed'&&P('d20_invite').opts.length===3,'20일 누구 입');
for(const id of ['d4_seed','d9_door','d20_invite'])P(id).opts.forEach(o=>must(o.item&&ST.ITEM[o.item]&&ST.NAME[o.to],id+' 물건·사람'));
for(const g of RAIN){must(!g.heard||ST.heard(g.id),'들은 줄 못 찾음 '+g.id);must(g.clue&&g.no.length,'단서·어긋난 답 '+g.id);if(g.heard)must(BY[g.from[0]].d===g.heard,'들은 날 '+g.id)}
{const S=Object.assign(ST.fresh(),{day:13}),m=ST.market(S);must(m.guests.length===4&&m.guests.filter(g=>g.heard).length===3&&m.extra.length===2&&m.more&&m.extra.every(g=>!g.heard),'13일 꼭 넷(들은 사람 셋) + 덤 둘')}
must(ST.orders().every(o=>o.note.w==='guest'&&o.note.anon),'18일 쪽지에 쓴 사람 이름');
// 새 손놀림 셋: 먼저 내밀기 · 창문 손 · 문고리
{const F=(d,o)=>Object.assign(ST.fresh(),{day:d},o),j=JSON.stringify,L=['d5_win_s','d5_win_b'];
 for(const g of RAIN){const S=F(g.d,g.pick?{pick:{4:g.pick}}:{}),b=j(S),y=ST.offer(S,g.id,g.good[0]),n=ST.offer(S,g.id,'gamja');must(y.ok&&y.steps.length===2&&y.S.know.includes(g.id)&&ST.valid(y.S)&&j(y.steps[1])===j(g.ok[0]),'먼저 내밀기 맞음 '+g.id);must(!n.ok&&n.back&&j(n.steps)===j(g.say)&&j(n.S)===b,'먼저 내밀기 어긋남 '+g.id);must(!g.heard||EARLY[g.id],'들은 손님 한 줄 '+g.id)}
 for(const o of ORDER){const S=F(18),y=ST.offer(S,o.id,o.id,o.good),n=ST.offer(S,o.id,ORDER.find(x=>x!==o).id,[]);must(y.ok&&y.steps.length===2&&ST.valid(y.S),'18일 알아보기 '+o.id);must(n.back&&j(n.steps)===j([o.note]),'18일 어긋남 '+o.id)}
 must(!ST.orders().some(o=>!o.look||!o.clue),'18일 모습');must(ST.market(F(8,{pick:{4:1}})).hint==='chin'&&!ST.market(F(13,{know:['elder']})).hint&&ST.market(F(13,{know:['elder']})).again.join()==='elder'&&!ST.market(F(3)).early,'턱짓 한 번·다음 장날 손만');
 for(const d of [5,20])for(const h of ST._.HAND[d]){let S=F(d);must(!ST.knock(S),'창 장면 전에 두드림');S.ev.sc=[BY[h[0]].n];const k=ST.knock(S),g=ST.give(S,'naengi');must(k&&ST.ITEM[k.gift]&&g.fx.length===2&&ST.valid(g.S)&&!ST.knock(g.S),'창문 손 '+h[0]);must(ST.market(Object.assign({},g.S,{day:d===5?8:23})).holds==='naengi','들고 옴 '+h[0])}
 for(const w in HOOK.homes){must(HOOK.homes[w].length===4&&HOOK.homes[w].every(x=>ST.ITEM[x]),'문고리 물건 '+w);let S=F(10);const got=[];for(let d=10;d<=22;d++){S.day=d;const a=ST.reply(S);if(a){got.push(a.item);S=a.S}const h=ST.hang(S,w,'ssuk');must((d<=21)===(h.fx.length===1)&&!ST.hang(h.S,w,'ssuk').fx.length,'하루 한 번 '+d);S=h.S;must(ST.valid(S),'문고리 저장 '+d)}must(got.length===12&&got.slice(0,4).join()===HOOK.homes[w].join(),'문고리 답 차례 '+w+got);must(ST.market(Object.assign({},S,{day:23})).bring[w],'23일 그릇 '+w)}
 {const S=F(14,{due:[[14,BY.d14_fish.n]],hook:{n:{junho:1},q:[[14,'junho',0]]}});must(!ST.reply(S)&&!ST.reply(ST.finish(S,'d14_fish').S)&&ST.reply(Object.assign({},S,{day:15,due:[]})).item==='screw','이야기 물건 온 아침엔 하루 뒤')}
 // 장날 재미 2
 for(const i of [1,2]){let S=F(3);must(ST.swap(S)&&!ST.swap(F(4)),'바꾸러 온 손님은 3일만');const r=ST.swapPick(S,i);S=r.S;must(ST.valid(S)&&!ST.swap(S)&&r.fx.length===3-i,'바꾸기 '+i);const P=d=>{S.day=d;const b=ST.swapBack(S);if(b)S=b.S;return (ST.props(S).twig||{})};const got=[4,7,8,17,18,22,23,24].map(d=>{const t=P(d);return (t.at||'-')+(t.stage==null?'':t.stage)}).join();must(got===(i===1?'cup0,cup0,cup1,cup1,cup2,cup2,table3,table3':'-,-,stall1,stall1,stall2,stall2,stall3,stall3'),'가지 '+i+' '+got);must(!ST.swapBack(S)&&ST.valid(S),'가지 두 번 안 옴')}
 {const D=o=>F(14,Object.assign({ev:{sc:[BY.d14_ditch.n]}},o));must(!ST.lost(F(14))&&ST.lost(D()).left.length===3&&!ST.lost(F(17)),'주운 것 나오는 때');must(Object.values(LOST.own).sort().join()===Object.keys(HOOK.homes).sort().join(),'임자 셋');
  for(const k in LOST.own)for(const w in HOOK.homes){let S=D();const h=ST.hang(S,w,k);S=ST.nextDay(Object.assign({},h.S,{due:[]})).S;const a=ST.reply(S),m=ST.moved(S),y=w===LOST.own[k];must(ST.valid(S)&&h.fx[0].k==='gave'&&!!a===y&&!!m===!y&&(y?a.w===w:m.to===LOST.own[k])&&!ST.lost(S).left.includes(k)&&!ST.hang(h.S,w,'ssuk').fx.length,'돌려주기 '+k+' '+w);S.day++;must(!ST.moved(S),'옮긴 것 하루만')}
  must(!ST.hang(F(17),'junho','tag').fx.length&&!ST.hang(F(12),'junho','tag').fx.length,'다른 날엔 물건을 못 검');must(Object.keys(ST.market(F(18)).carry).length===3&&!ST.market(F(13)).carry,'18일에 끼고 나옴')}
 for(const k in CORNER){let S=ST.cornerPut(F(8),k);must(ST.market(S).corner===k&&ST.visit(S).steps.length===1&&!ST.corner(S)&&ST.valid(S),'귀퉁이 '+k);S.day=9;const p9=ST.props(S);must(k==='hoe'?p9.hoe:p9.magpie,'다음 날 '+k);must(!ST.visit(S),'귀퉁이 8일만')}
 for(const d of [13,18])must(!ST.corner(F(d))&&!ST.swap(F(d))&&!ST.lost(F(d)),d+'일에 새 규칙 없음');must(Object.keys(ST.props(F(20))).length===0&&!ST.visit(F(8)),'안 하면 그림도 없음');must(!ST.valid(F(9,{ex:{tw:9}}))&&!ST.valid(F(9,{ex:{sh:'x'}})),'틀린 ex 를 통과시킴');
 must(!conds.some(c=>/hook|hand|know|ex\./.test(c.c)),'이야기 장면이 새 손놀림을 읽음(안 하면 구멍)');
 const keep=Object.assign({},ST.OPT);for(const k in ST.OPT)ST.OPT[k]=false;const S=F(10,{know:['elder'],hand:{5:'ssuk'},hook:{n:{junho:1},q:[[10,'junho',0]]}});must(!ST.hooks(S)&&!ST.reply(S)&&!ST.hang(S,'junho','ssuk').fx.length&&!ST.market(F(13)).early&&!ST.market(F(8,{hand:{5:'ssuk'}})).holds&&!ST.market(F(23)).bring&&ST.offer(F(13),'jeon','jjokpa').back===1,'끄면 없음');{const Z=F(8,{ex:{tw:2,sh:'hoe',lo:{tag:[14,'jiyoung']}}});must(!ST.swap(F(3))&&!ST.swapBack(Z)&&!ST.corner(F(8))&&!ST.visit(Z)&&!ST.moved(Object.assign({},Z,{day:15}))&&!ST.lost(F(15))&&!Object.keys(ST.props(Object.assign({},Z,{day:20}))).length&&!ST.market(F(18)).carry&&!ST.market(Z).corner&&ST.valid(Z),'재미 2 끄면 없음')}
 const off=[1,2,3].map(w=>read(w));for(const w of off)must((w.match(/\n## /g)||[]).length===24&&!/문고리에 걸기|울타리에 ·|창 두드리기|bojagi_turn|좌판 귀퉁이에|살펴보기|〔마른 가지|다른 집 문고리/.test(w),'셋 다 꺼도 24일');Object.assign(ST.OPT,keep);
 const old=ST.fresh();for(const k of ['know','hand','hook','ex'])delete old[k];must(ST.valid(old),'옛 저장')}
// 내일 물음: 1~23일, 뒤에 나오는 장면이 풀어 줌, 짧게, 재촉 없음. 갈래 글이면 1~n 번이 다 있음
for(let d=1;d<=24;d++){const L=ASK[d]||[];if(!!L.length!==(d<24))err('내일 물음',d+'일');for(const a of L){if(!BY[a.to]||BY[a.to].d<=d||(BY[a.to].must===0))err('물음을 푸는 장면',d+' '+a.to);if(a.s.t.length>30)err('물음이 김',d+' '+a.s.t);if(/꼭|잊지|놓치|서둘|기다리|해야/.test(a.s.t))err('재촉하는 물음',d+' '+a.s.t)}}
// 말 걸기: 처음 만나는 장면보다 먼저 말하지 않기, 조건 있는 줄은 뒤에, 조건은 누구나 보는 장면으로
for(const t of TALKS){let last=-1;for(const s of t.l){if(s.k==='act'&&!s.af)continue;const e=s.af&&BY[s.af];if(e&&(e.d>t.a||!e.must||(e.due&&!SC.some(x=>x.pick&&x.pick.opts.every(o=>o.due.includes(e.id))))))err('말 걸기 조건',s.af+' '+s.t);const f=e?(e.s==='morning'?0:e.f):-1;if(f<last)err('말 걸기 차례',t.a+t.w+' '+s.t);last=f;
  if(!e&&!SC.some(x=>(x.d<t.a||(x.d===t.a&&x.s==='morning'))&&!x.due&&[...x.pre,...x.post].some(y=>y.k==='say'&&y.w===t.w))&&!['jiyoung'].includes(t.w))err('만나기 전에 말함',t.a+t.w+' '+s.t)}}
// 봉구가 잘못 듣는 웃음은 3일과 8일(4일에 심은 닭)만
for(const {id,s} of all)if(s.w==='bonggu'&&/허리띠|가지\?/.test(s.t))err('잘못 듣기',id+' '+s.t);
for(const s of REST)if(/장(이|을|은) (하나|난로|붓|미리|비워)/.test(s))err('쪽이라고 쓰기',s);
// 23일: 장터 → 꽃길 → 마당 차례
{let S=Object.assign(ST.fresh(),{day:23,due:[[23,BY.d23_geot.n]],cook:{geotjeori:1}});const at=[];for(const slot of ['morning','mk0'])for(let r;r=ST.next(S,{slot});){at.push(r.at);S=ST.finish(S,r.id).S}must(at.join()==='road,market,market,market,yard','23일 자리 '+at)}
// 읽기: 24일 끝까지 나오나(파이프로도), 23일 글 양
const big=[];for(const w of [1,2,3]){const t=read(w),out=require('child_process').execFileSync(process.execPath,[__filename,'--read',''+w],{encoding:'utf8',maxBuffer:1<<26});if(out!==t+'\n')err('읽기가 잘림',w+': '+out.length+' / '+t.length);
 if((t.match(/\n## /g)||[]).length!==24||!t.includes('〔chapter_end〕')||!t.trimEnd().endsWith(show(ST._.line(REST[23]))))err('24일 끝까지 안 나옴',''+w);
 const per=t.split('\n## ').slice(1).map(x=>x.split('\n').slice(1).filter(l=>l&&!/^\s*(〔고르기|\d\)|→)|^〔[^〕]*〕$/.test(l)).map(l=>l.replace(/^〔[^〕]*한 그릇〕 /,'')).join('').replace(/\s/g,'').length);if(per[22]>1100)err('23일 글 양',per[22]+'자 (읽기 '+w+')');if(w<3)big.push(per);
 const tw=(t.match(/두 번|세 번/g)||[]).length;if(tw>9)err('두 번·세 번',tw+'번 (읽기 '+w+')')}
for(const e of SC)if(![1,2,3,7].includes(e.d))for(const s of [...e.pre,...e.post])if(/까치(가|소리)/.test(s.t||'')&&!/kkachi|button|d21_seat/.test(e.id))err('까치',e.id+' '+s.t);
const srcs=require('fs').readFileSync(path.join(__dirname,'../playground/shelf/teotbat/js/teotbat-story.js'),'utf8');must(!/rumor|Math\.random/.test(srcs),'저절로 바뀌는 말·무작위 없음');
// 7 말버릇: 그 사람이 나오는 장면 셋에 하나까지
const CATCH={sunja:/됐어 됐어/,manseok:/이거지/,mikyung:/전해/,bonggu:/귀 막아/,doyun:/근데요, 있잖아요/,jiyoung:/아, 죄송해요/,junho:/영상에선/,jeongho:/출발합니다/};
for(const w in CATCH){const g={};for(const {id,s} of all)if(s.w===w)(g[id]=g[id]||[]).push(s.t);const n=Object.keys(g).length,c=Object.values(g).filter(l=>l.some(t=>CATCH[w].test(t))).length;info.push(ST.NAME[w]+' '+c+'/'+n);if(c>Math.ceil(n/3))err('말버릇',w+' '+c+'/'+n)}

// 8 무작위로 끝까지
const N=+args[0]||3000;let rnd=(s=>()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff)(77);const ri=n=>Math.floor(rnd()*n);
const hit={},LONG=new Set(['d11_call','d19_upside','d23_night','d24_fit']);let maxLen=0,maxDue=0,lines=[];const flagged=new Set();const flag=(k,m)=>{if(!flagged.has(k+m)){flagged.add(k+m);err(k,m)}};
function chk(id,steps){let w='',n=0,run=0;for(const s of steps){if(s.k==='say'){if(s.w===w)n++;else{w=s.w;n=1}if(n>3)flag('네 줄 이어 말함',id+' '+s.t)}else w='';
  if(s.k==='pick'||s.k==='cook'||s.k==='play')run=0;else if(s.t){run++;if(run>9&&!LONG.has(id))flag('아홉 줄 넘음',id+' '+s.t)}if(!['say','act','note','beat','cue','cook','play','pick'].includes(s.k))flag('모르는 칸',id+s.k)}
 if(!steps.length)flag('빈 묶음',id)}
const len=ls=>ls.filter(s=>s.t).map(show).join('').replace(/\s/g,'').length;let max23=0;
for(let g=0;g<N;g++){let S=ST.fresh(),cnt=0,guard=0,c23=0;
 const play=r=>{hit[r.id]=(hit[r.id]||0)+1;let steps=r.steps;chk(r.id,steps);cnt+=steps.filter(s=>s.t).length;if(S.day===23)c23+=len(steps);const k=steps[steps.length-1];
  if(k&&k.k==='pick'){const before=JSON.stringify(S),c=ST.choose(S,r.id,k.multi?[1+ri(6),1+ri(6),1+ri(6)]:1+ri(k.opts.length));if(JSON.stringify(S)!==before)flag('넣은 S 를 고침',r.id);S=JSON.parse(JSON.stringify(c.S));if(rnd()<.2){const again=ST.scene(S,r.id);if(!again.done)flag('다시 켜면 또 고름',r.id)}chk(r.id,c.steps);cnt+=c.steps.filter(s=>s.t).length;if(S.day===23)c23+=len(c.steps)}
  S=ST.finish(S,r.id).S;if(!ST.valid(S))flag('valid',r.id+JSON.stringify(S));maxLen=Math.max(maxLen,JSON.stringify(S).length)};
 for(;;){if(++guard>40){flag('안 끝남',''+S.day);break}const m=ST.market(S);let r;
  for(const slot of ST._.SLOTS(S.day)){if(slot==='mk1'){for(const on of m.on)if(rnd()<.8)while(r=ST.next(S,{slot,on}))play(r)}
   else if(slot==='day'){for(let f=0;f<=1;f+=.25)if(rnd()<.8)while(r=ST.next(S,{slot,f,at:rnd()<.5?'kitchen':'field'}))play(r)}
   else if(slot==='night'||rnd()<.9)while(r=ST.next(S,{slot}))play(r)}
  {const a=rnd()<.7&&ST.reply(S);if(a)S=a.S;if(rnd()<.6)S=ST.give(S,'spinach').S;{const l=ST.lost(S);if(rnd()<.6)S=ST.hang(S,Object.keys(HOOK.homes)[ri(3)],l&&rnd()<.7?l.left[0]:'ssuk').S;if(rnd()<.8)S=ST.swapPick(S,1+ri(2)).S;const b=ST.swapBack(S);if(b)S=b.S;if(rnd()<.7)S=ST.cornerPut(S,['hoe','button'][ri(2)])}for(const g of m&&m.guests&&m.kind!=='feast'?m.guests:[])if(rnd()<.5)S=ST.offer(S,g.id,rnd()<.5?g.good[0]:'gamja').S;for(const o of m&&m.orders||[])if(rnd()<.5)S=ST.offer(S,o.id,o.id,o.good).S;if(!ST.valid(S))flag('valid 손놀림',JSON.stringify(S));maxLen=Math.max(maxLen,JSON.stringify(S).length)}
  if(S.day===23){c23+=len([ST.day(S).news,ST.ask(S),ST.rest(S)]);for(const w of m.guests)c23+=len(ST.taste(S,w));max23=Math.max(max23,c23)}
  const td=ST.todo(S,{f:1});if(!td.length||td.length>3)flag('할 일 수',S.day);if(!ST.day(S).news)flag('소식 없음',S.day);
  {const a=(ASK[S.day]||[]).find(x=>ST._.ok(x.if,S));if(!!a!==(S.day<24)||!!ST.ask(S)!==(S.day<24))flag('내일 물음 없음',''+S.day);if(a){const e=BY[a.to];if(e.due&&!S.due.some(x=>x[1]===e.n))flag('물음이 안 풀리는 갈래',S.day+' '+a.to)}}
  maxDue=Math.max(maxDue,S.due.length);const nx=ST.nextDay(S);S=nx.S;if(nx.end)break}
 if(S.day!==24)flag('24일 못 감',''+S.day);if(Object.keys(S.pick).length<20)flag('안 고른 날',JSON.stringify(S.pick));if(S.memo.length!==24&&g<50)flag('공책 빈칸',S.memo.length+' '+[...Array(24)].map((_,i)=>i+1).filter(i=>!S.memo.includes(i)));
 if(ST.ifs(S).length<20)flag('더라면',''+ST.ifs(S).length);lines.push(cnt)}
for(const e of SC)if(!hit[e.id])err('한 번도 안 나옴',e.id);
if(max23>1100)err('23일 글 양','갈래 중 가장 많은 판 '+max23+'자 > 1100');info.push('23일 가장 많은 판 '+max23+'자');
if(maxLen>2200)err('저장',maxLen+'자(이야기 칸만 2200 아래여야 밭·바구니와 합쳐 4500 아래)');
const say=all.filter(x=>x.s.k==='say'||x.s.k==='note').length;lines.sort((a,b)=>a-b);
console.log('장면 '+SC.length+' · 고르기 '+npick+'(이틀 안 '+near+') · 글 '+all.length+'줄(장면 안 '+sceneN+') · 그중 말·쪽지 '+say+' · 한 판에 읽는 장면 줄 '+lines[0]+'~'+lines[lines.length-1]+' · '+N+'판 모두 24일 · 이야기 저장 '+maxLen+'자');
console.log('날마다 글자(공백·고르기 뺌) 첫째 판 '+big[0].join(' ')+' / 둘째 판 '+big[1].join(' '));console.log('말버릇(나온 묶음/전체) '+info.join(' · '));console.log('심기→거두기 '+PLANT.length+'개 대조 · 숫자 허용 '+OK_NUM.length+'줄');
if(say<420)err('말 줄 수',say+' < 420');
console.log(bad?'불합격 '+bad+'개':'통과');process.exitCode=bad?1:0;
