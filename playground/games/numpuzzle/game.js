(function(){
Object.defineProperty(window,'__toastTop',{configurable:true,get:()=>(document.fullscreenElement||document.documentElement.classList.contains('lsm'))?true:4}); /* 사이트 알림: 가로 꽉 채우기는 오른쪽 위 작게, 세로·PC 는 머리띠 위(4px)에 한 줄로 겹쳐 결과 판을 안 덮음(비평 3라운드) */
// 오늘의 숫자 퍼즐(2026-11-14): 숫자 4개를 모두 한 번씩 써서 목표 수 만들기, 하루 5판.
// 문제는 seeded('numpuzzle'+KST)로 매일 자동 생성하고, 모든 경우를 계산해 풀 수 있는 목표만 고른다(사람이 할 일 없음).
const DBG=location.hash==='#npdebug',G='numpuzzle',$=id=>document.getElementById(id),root=$('np');if(!root)return;
function ops(a,b){const hi=Math.max(a,b),lo=Math.min(a,b),o=[['+',hi+lo],['×',hi*lo]];if(hi>lo)o.push(['−',hi-lo]);if(lo>1&&hi%lo===0)o.push(['÷',hi/lo]);return o.map(([op,r])=>[hi,op,lo,r])}
function calc(a,op,b){const hi=Math.max(a,b),lo=Math.min(a,b);if(op==='+')return hi+lo;if(op==='×')return hi*lo;if(op==='−')return hi>lo?hi-lo:0;if(op==='÷')return lo>0&&hi%lo===0?hi/lo:0;return 0}
// 남은 숫자로 만들 수 있는 모든 결과 → {n: 풀이 경우 수, path: 풀이 하나}
function solveAll(nums){const M=new Map();(function rec(L,P){if(L.length===1){let e=M.get(L[0]);if(!e)M.set(L[0],e={n:0,path:P});e.n++;return}
 for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const rest=L.filter((_,k)=>k!==i&&k!==j);for(const st of ops(L[i],L[j]))rec(rest.concat(st[3]),P.concat([st]))}})(nums,[]);return M}
const ri=(R,a,b)=>a+Math.floor(R()*(b-a+1)),pk=(R,a)=>a[Math.floor(R()*a.length)];
// 단계별 난이도: 숫자 범위·목표 범위·풀이 경우 수(적을수록 어려움)
const RC=[{p:R=>[0,0,0,0].map(()=>ri(R,1,9)),t:[10,30],c:[8,1e9]},
 {p:R=>[0,0,0,0].map(()=>ri(R,1,9)),t:[20,60],c:[3,24]},
 {p:R=>[0,0,0,0].map(()=>ri(R,2,13)),t:[40,150],c:[2,12]},
 {p:R=>[0,0,0].map(()=>ri(R,2,12)).concat(pk(R,[10,12,15,20,25])),t:[80,300],c:[1,8]},
 {p:R=>[0,0].map(()=>ri(R,2,10)).concat(pk(R,[15,20,25]),pk(R,[50,75,100])),t:[120,600],c:[1,6]}];
function gen(seed){const R=seeded(seed);return RC.map((c,ri_)=>{for(let k=0;k<600;k++){const nums=c.p(R),M=solveAll(nums),rl=k>400?3:1,sum=nums.reduce((a,b)=>a+b,0);
 const cand=[...M.entries()].filter(([t,e])=>t>=c.t[0]&&t<=c.t[1]&&e.n>=c.c[0]&&e.n<=c.c[1]*rl&&!nums.includes(t)&&(ri_<2||t!==sum));
 if(cand.length){const [t,e]=pk(R,cand);return {nums,t,path:e.path}}}
 const nums=c.p(R),M=solveAll(nums),[t,e]=[...M.entries()].sort((a,b)=>b[0]-a[0])[0];return {nums,t,path:e.path}})}
const LV=['쉬움','보통','조금 어려움','어려움','최고 난도'];
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const fmtK=s=>(s>=60?Math.floor(s/60)+'분 ':'')+Math.floor(s%60)+'초';
const ld=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const yday=()=>new Date(Date.parse(KST+'T00:00:00Z')-864e5).toISOString().slice(0,10);
// 매일 상태(같은 날 새로 고침해도 이어서): el=쓴 시간(ms), r=지금 단계, res=[{s:'g'|'y'|'r',t:초}]
const DK='np_d_'+KST;let D=ld(DK)||{el:0,r:0,res:[],on:0};
let P=null; // 연습 모드 상태(순위·연속 기록 없음)
let PZ=gen('numpuzzle'+KST),cur,tiles,hist,log,sel=-1,op='',hintR=false,giveArm=0,since=0,busy=false;
const S=()=>P||D;
function el(){const s=S();return s.el+(since?Date.now()-since:0)}
function pause(){if(since){S().el+=Date.now()-since;since=0;save()}}
function run(){if(!since&&S().on&&!S().done&&!document.hidden)since=Date.now()}
function save(){if(!P)sv(DK,D)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else run()});addEventListener('pagehide',pause);
setInterval(()=>{const s=S();if(s.on&&!s.done){if(!busy)$('np-time').textContent='⏱ '+fmt(el()/1000);if(since&&!P){const t=el();if(t-D.el>3000){D.el=t;since=Date.now();save()}}}},250);
// 연속 기록: 오늘 퍼즐을 끝까지 마친 날이 이어지면 +1
function streak(){const s=ld('np_st')||{n:0,best:0};if(s.last!==KST&&s.last!==yday())s.n=0;return s}
function bumpStreak(){const s=ld('np_st')||{n:0,best:0};if(s.last===KST)return s;s.n=s.last===yday()?s.n+1:1;s.best=Math.max(s.best||0,s.n);s.last=KST;sv('np_st',s);return s}
function dots(pop){$('np-dots').innerHTML=[0,1,2,3,4].map(i=>{const r=S().res[i];return '<i class="'+(r?r.s:i===S().r?'cur':'')+(i===pop?' pop':'')+'"></i>'}).join('')}
function msg(t,err){const m=$('np-msg');m.textContent=t||'';m.classList.toggle('err',!!err)}
const DAY=(+KST.slice(5,7))+'월 '+(+KST.slice(8))+'일',q=i=>document.querySelector('.np-tile[data-i="'+i+'"]'),vib=v=>{try{if(navigator.vibrate)navigator.vibrate(v)}catch(e){}};
function startRound(slide){const s=S();cur=(P?P.pz:PZ)[s.r];tiles=cur.nums.map(v=>({v}));hist=[];log=[];sel=-1;op='';hintR=s.hr===s.r;giveArm=0;s.r0=s.r0!=null&&s.rr===s.r?s.r0:el();s.rr=s.r;save();
 $('np-stage').textContent=(P?'연습 · ':'')+(s.r+1)+'단계 '+LV[s.r];$('np-target').textContent=cur.t;$('np-ban').hidden=true;dots();draw();msg('');
 const tg=$('np-tg'),bd=$('np-board');tg.classList.remove('ok','on','gv');$('np-log').classList.remove('sol');bd.classList.remove('in');void bd.offsetWidth;tg.classList.add('on');if(slide)bd.classList.add('in')}
// 효과(2026-11-14 품질 개편): 웹오디오 효과음 + 합치기·정답 입자. 규칙·점수는 그대로.
let AU=null;const ac=()=>{if(!AU){const C=window.AudioContext||window.webkitAudioContext;if(C)try{AU=new C()}catch(e){}}if(AU&&AU.state==='suspended')AU.resume()};
const tn=(f,d,a,t,dl)=>{if(!AU)return;const z=AU.currentTime+(dl||0),o=AU.createOscillator(),g=AU.createGain();o.type=t||'triangle';o.frequency.value=f;g.gain.setValueAtTime(0,z);g.gain.linearRampToValueAtTime(a,z+.005);g.gain.exponentialRampToValueAtTime(.0005,z+d);o.connect(g);g.connect(AU.destination);o.start(z);o.stop(z+d+.02)};
const SFX={tap:()=>tn(880,.05,.06,'square'),join:r=>tn(440*Math.pow(2,(Math.min(24,Math.log2(r+1)*3))/12),.16,.12),bad:()=>tn(150,.25,.12,'sawtooth'),ok:()=>[523,659,784,1047].forEach((f,k)=>tn(f,.22,.12,'triangle',k*.07)),end:()=>[523,659,784,1047,1319,1568].forEach((f,k)=>tn(f,.28,.12,'triangle',k*.09))};
function npBurst(el,n,cols){if(!el)return;const b=el.getBoundingClientRect(),w=root.getBoundingClientRect();for(let k=0;k<n;k++){const e=document.createElement('i');e.className='np-cf';e.style.left=(b.left-w.left+b.width/2)+'px';e.style.top=(b.top-w.top+b.height/2)+'px';e.style.background=cols[k%cols.length];e.style.setProperty('--dx',(Math.random()*240-120)+'px');e.style.setProperty('--dy',(Math.random()*-160-10)+'px');e.style.setProperty('--r',(Math.random()*720-360)+'deg');root.appendChild(e);setTimeout(()=>e.remove(),820)}}
// 타일 그림자 하나가 a 에서 b 로 날아가 겹친다(보이기만, 규칙·상태와 무관)
function fly(a,b,ms,txt){if(!a||!b)return;const A=a.getBoundingClientRect(),B=b.getBoundingClientRect(),W=root.getBoundingClientRect(),g=document.createElement('div');g.className='np-tile np-fly';g.innerHTML='<span>'+txt+'</span>';if(a.dataset.i)g.dataset.t=a.dataset.i;g.dataset.n=String(txt).length;
 g.style.cssText='left:'+(A.left-W.left-root.clientLeft)+'px;top:'+(A.top-W.top-root.clientTop)+'px;width:'+A.width+'px;height:'+A.height+'px';root.appendChild(g);
 const end={transform:'translate('+(B.left+B.width/2-A.left-A.width/2)+'px,'+(B.top+B.height/2-A.top-A.height/2)+'px) scale(.72)',opacity:.35};
 if(g.animate)g.animate([{transform:'none',opacity:1},end],{duration:ms,easing:'ease-in',fill:'forwards'});setTimeout(()=>g.remove(),ms)}
function draw(pop){$('np-tiles').innerHTML=tiles.map((t,i)=>'<button type="button" class="np-tile'+(t.gone?' gone':'')+(i===sel?' sel':'')+(i===pop?' pop':'')+'" data-i="'+i+'"'+(t.gone?' disabled aria-hidden="true">':' data-k="'+(i+1)+'" data-n="'+String(t.v).length+'"><span>'+t.v+'</span>')+'</button>').join('');$('np-tg').classList.remove('no');
 document.querySelectorAll('.np-op').forEach(b=>b.classList.toggle('sel',b.dataset.op===op));$('np-log').innerHTML=log.map(x=>'<li>'+x+'</li>').join('')}
function live(){return tiles.map((t,i)=>t.gone?-1:i).filter(i=>i>=0)}
function tapTile(i){if(busy||!tiles[i]||tiles[i].gone)return;clearHint();ac();
 if(sel<0||sel===i||!op){sel=sel===i?-1:i;SFX.tap();msg('');draw();return}
 const a=tiles[sel].v,b=tiles[i].v,r=calc(a,op,b);
 if(!r){SFX.bad();const dv=op==='÷';op='';draw();const tl=q(i);if(tl)tl.classList.add('bad');msg(dv?'나누어떨어지지 않아요. 다른 숫자로 해 보세요':'결과가 0이 되면 안 돼요(1 이상만)',1);return}
 hist.push({t:tiles.map(x=>Object.assign({},x)),l:log.slice()});const from=sel;
 tiles[sel]={v:0,gone:1};tiles[i]={v:r};log.push(Math.max(a,b)+' '+op+' '+Math.min(a,b)+' = '+r);sel=-1;op='';msg('');draw(i);SFX.join(r);vib(12);fly(q(from),q(i),120,a);setTimeout(()=>npBurst(q(i),6,['#ffd23f','#22d3ee','#ff3d9a']),110);
 if(live().length===1){if(r===cur.t)solved(i);else{msg(r+' ≠ '+cur.t+' · ↶ 되돌리기',1);q(i).classList.add('no');$('np-tg').classList.add('no');vib([20,50,20])}}}
function clearHint(){document.querySelectorAll('.hint').forEach(e=>e.classList.remove('hint'))}
function undo(){if(busy||!hist.length)return;const h=hist.pop();tiles=h.t;log=h.l;sel=-1;op='';msg('');draw()}
function reset(){if(busy)return;if(hist.length){hist=[hist[0]];undo()}}
function hint(){if(busy)return;clearHint();let nums=live().map(i=>tiles[i].v),M=solveAll(nums),e=M.get(cur.t);
 if(!e||live().length<2){reset();nums=live().map(i=>tiles[i].v);e=solveAll(nums).get(cur.t)}if(!e)return;
 const [a,o,b]=e.path[0],L=live(),ia=L.find(i=>tiles[i].v===a),ib=L.find(i=>i!==ia&&tiles[i].v===b);
 hintR=true;{const s=S();s.hr=s.r;save()}sel=-1;op='';draw();[ia,ib].forEach(i=>{const t=document.querySelector('.np-tile[data-i="'+i+'"]');if(t)t.classList.add('hint')});
 const ob=document.querySelector('.np-op[data-op="'+o+'"]');if(ob)ob.classList.add('hint');msg('💡 '+a+' '+o+' '+b+' 부터 해 보세요 (이 판은 💡 표시)')}
function give(){if(busy)return;const b=$('np-give');if(!giveArm){giveArm=1;b.textContent='정말 포기?';b.classList.add('warn');setTimeout(()=>{giveArm=0;b.textContent='🏳 포기';b.classList.remove('warn')},3000);return}
 giveArm=0;b.textContent='🏳 포기';b.classList.remove('warn');const e=solveAll(cur.nums).get(cur.t);log=(e?e.path:cur.path).map(([a,o,c,r])=>a+' '+o+' '+c+' = '+r);sel=-1;op='';draw();/* 풀이는 큰 칩 + 분홍 간판으로 3.2초 보여 준다(기록에 들어가는 몫은 예전과 같은 2600ms) */
 $('np-log').classList.add('sol');[...$('np-log').children].forEach((x,k)=>x.style.setProperty('--k',k));$('np-tg').classList.add('gv');msg('풀이를 확인하고 다음 판으로 넘어가요');endRound('r',3200,2600)}
function solved(i){const tg=$('np-tg'),lt=q(i);setTimeout(()=>{fly(lt,$('np-target'),260,cur.t);if(lt)lt.classList.add('flown')},330);tg.classList.remove('ok');void tg.offsetWidth;tg.classList.add('ok');SFX.ok();vib([15,40,30]);setTimeout(()=>npBurst(tg,18,['#ffd23f','#3ddc84','#22d3ee','#ff3d9a','#b06bff']),590);endRound(hintR?'y':'g',1300,900)}
// cnt: 기다리는 시간 가운데 기록에 들어가는 몫(정답 뒤 연출을 900→1300ms 로 늘렸어도 기록은 예전과 같게 900ms 만)
function endRound(s,wait,cnt){busy=true;const st=S(),e0=el(),t=Math.round((e0-(st.r0||0))/1000);st.res[st.r]={s,t};st.r++;st.r0=e0;st.rr=st.r;save();dots(st.r-1);
 if(s!=='r'){const b=$('np-ban');b.className='np-ban'+(s==='y'?' y':'');b.innerHTML='<b>정답!'+(s==='y'?' 💡':'')+'</b><span>이번 판 '+fmtK(t)+(s==='y'?' · 힌트 사용':'')+'</span>';msg('');setTimeout(()=>{if(busy)b.hidden=false},450)}
 setTimeout(()=>{busy=false;const x=el()-e0-(cnt||wait);if(x>0)st.el-=x;if(st.r>=5)finish();else startRound(1)},wait)}
function score(s){const sec=s.el/1000,base=s.res.reduce((a,r)=>a+(r.s==='g'?1000:r.s==='y'?600:0),0);return base?base+Math.max(0,Math.round((600-sec)*3)):0}
const SYM={g:'⭐',y:'💡',r:'🏳'},spd=r=>r.s==='r'?'':r.t<=30?'⚡':r.t<=90?'🙂':'🐢';
function grid(s){return s.res.map((r,i)=>(i+1)+SYM[r.s]+spd(r)).join(' ')}
function finish(){pause();const s=S();s.done=1;s.score=score(s);save();
 if(!P&&!DBG){const st=bumpStreak();s.st=st.n;save();if(s.score>0&&window.submitScore)submitScore(s.score);else if(window.Bonus)Bonus.played(G);if(window.Bonus&&s.res.every(r=>r.s==='g'))Bonus.ach('np5')}
 result()}
function nextIn(){const n=new Date(Date.parse(KST+'T00:00:00Z')+864e5-9*3600e3)-Date.now();if(n<=0)return '<button type="button" id="np-new">🆕 지금 새 퍼즐이 나왔어요 (새로 고침)</button>';const h=Math.floor(n/36e5),m=Math.floor(n%36e5/6e4);return '다음 퍼즐까지 '+h+'시간 '+m+'분'}
setInterval(()=>{const e=$('np-nx');if(e&&!$('np-new'))e.innerHTML=nextIn()},15000);$('np-res').addEventListener('click',e=>{if(e.target.id==='np-new')location.reload()});
function result(){const fresh=AU&&S().done&&!result.p,s=S(),g1=grid(s),st=streak(),sc=s.score,an=P||!result.a;if(fresh){result.p=1;SFX.end()}if(!P)result.a=1;$('np-board').hidden=true;msg('');const r=$('np-res');r.hidden=false;r.classList.toggle('an',!!an);
 $('np-stage').textContent=P?'연습 결과':'오늘의 결과';$('np-time').textContent='⏱ '+fmt(s.el/1000);dots();
 r.innerHTML='<h3>'+(P?'🧩 연습 문제 완료':'🔢 '+DAY+' 숫자 퍼즐 완료')+'</h3><div class="np-cells">'+s.res.map((x,i)=>'<span class="np-c '+x.s+'" style="--k:'+i+'"><i>'+(i+1)+'</i><b>'+SYM[x.s]+'</b><small>'+(x.s==='r'?'포기':spd(x)+(x.t<60?x.t+'초':fmt(x.t)))+'</small></span>').join('')+'</div>'
  +'<p class="np-big"><b>⏱ '+fmtK(s.el/1000)+'</b> · <b id="np-sc">'+(an&&sc?0:sc.toLocaleString())+'점</b>'+(P?' <small>(순위 없음)</small>':'')+'</p>'
  +(P?'':'<p class="late">🔥 '+(st.n||0)+'일 연속 · 최고 '+(st.best||0)+'일</p><p class="np-sol late" id="np-nx">'+nextIn()+'</p>')
  +'<div class="row late" style="--d:.9s">'+(P?'<button type="button" class="y" id="np-more">🧩 한 문제 더</button><button type="button" id="np-back">오늘 결과로</button>'
  :'<button type="button" class="y" id="np-sh">💬 결과 공유</button><button type="button" id="np-rk">🏆 순위 보기</button><button type="button" id="np-pr">🧩 연습 문제 (순위 없음)</button>')+'</div>';
 // 점수는 0부터 0.8초 동안 올라간다(보이기만, 저장된 점수는 그대로)
 if(an&&sc){const e=$('np-sc'),t0=performance.now()+500;(function up(){const k=Math.min(1,Math.max(0,(performance.now()-t0)/800));if(!e.isConnected)return;e.textContent=Math.round(sc*(1-Math.pow(1-k,3))).toLocaleString()+'점';if(k<1)requestAnimationFrame(up)})()}
 if(fresh)setTimeout(()=>npBurst(r.querySelector('h3'),24,['#ffd23f','#3ddc84','#22d3ee','#ff3d9a','#b06bff']),60);
 if(P){$('np-more').onclick=practice;$('np-back').onclick=()=>{P=null;result()};return}
 $('np-sh').onclick=()=>shareText('🔢 5락실 숫자 퍼즐 · '+DAY+' · 5판\n'+g1+'\n⏱ '+fmtK(s.el/1000)+' · '+sc.toLocaleString()+'점'+((st.n||0)>1?' · 🔥'+st.n+'일 연속':'')+'\n나보다 빨리 풀 수 있어? '+(sc>0?challengeUrl(sc):location.origin+location.pathname));
 $('np-rk').onclick=()=>{const b=$('rankbox');if(b)b.scrollIntoView({behavior:'smooth'})};$('np-pr').onclick=practice}
// 시작할 때 판 전체가 화면에 들어오게(사이트 머리줄이 위에 붙어 있으면 그 높이만큼 뺀다)
function toView(){const h=document.querySelector('header'),hp=h?getComputedStyle(h).position:'',y=root.getBoundingClientRect().top-(/sticky|fixed/.test(hp)?h.offsetHeight:0)-6;if(Math.abs(y)>4)scrollBy({top:y,behavior:'smooth'})}
function practice(){P={el:0,r:0,res:[],on:1,pz:gen('numpuzzle-p'+Date.now()+Math.random())};$('np-res').hidden=true;$('np-board').hidden=false;$('np-start').hidden=true;since=0;run();startRound(1);toView()}
// 다른 창에서 오늘 판을 더 풀었으면 그 기록을 받아 이어 간다(이 창의 옛 기록이 덮어쓰지 않게)
function ahead(){const o=ld(DK);return !!o&&((o.done&&!D.done)||(o.res||[]).length>(D.res||[]).length||(o.on&&!D.on))}
addEventListener('storage',e=>{if(e.key===DK&&!P&&ahead())location.reload()});
function begin(){if(ahead()){location.reload();return}D.on=1;save();$('np-start').hidden=true;run();startRound();toView()}
// 조작
$('np-tiles').addEventListener('click',e=>{const b=e.target.closest('.np-tile');if(b)tapTile(+b.dataset.i)});
document.querySelectorAll('.np-op').forEach(b=>b.onclick=()=>{if(busy)return;clearHint();op=op===b.dataset.op?'':b.dataset.op;msg(sel<0&&op?'먼저 숫자 하나를 누르세요':'');draw()});
$('np-undo').onclick=undo;$('np-reset').onclick=reset;$('np-hint').onclick=hint;$('np-give').onclick=give;$('np-go').onclick=begin;
/* 시작 화면: 게임 칸이 화면에 절반 넘게 보이고 다른 버튼·링크·입력 칸에 초점이 없을 때만 Space/Enter 로 시작(아래 글을 읽는 중에는 Space 스크롤을 뺏지 않는다) */
function canKeyStart(e){if(S().on||$('np-start').hidden||$('np-board').hidden||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return false;const t=e.target||{};if(t!==$('np-go')&&(/^(A|BUTTON|INPUT|TEXTAREA|SELECT|SUMMARY)$/.test(t.tagName||'')||t.isContentEditable))return false;
 const b=root.getBoundingClientRect(),v=Math.min(b.bottom,innerHeight)-Math.max(b.top,0);return b.height>0&&v>=b.height/2}
addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&canKeyStart(e)){e.preventDefault();begin();return}if(!S().on||S().done||$('np-play').hidden||/INPUT|TEXTAREA/.test((e.target||{}).tagName||''))return;if(e.key===' '&&!/^(A|BUTTON|SUMMARY|SELECT)$/.test((e.target||{}).tagName||'')){const r=$('np-board').getBoundingClientRect();if(Math.min(r.bottom,innerHeight)-Math.max(r.top,0)>=r.height*.5)e.preventDefault()}/* 플레이 중 판이 보일 때 Space 로 페이지가 내려가 판이 사라지지 않게 */const k={'+':'+','-':'−','*':'×','x':'×','/':'÷'}[e.key];
 if(k){if(busy)return;op=k;msg('');draw();e.preventDefault()}else if(e.key==='Backspace'){undo();e.preventDefault()}else if(e.key==='Escape'){if(!busy){sel=-1;op='';msg('');clearHint();draw()}}else if(/^[1-4]$/.test(e.key)){const i=+e.key-1;if(!busy&&tiles[i]&&tiles[i].gone)msg('빈 칸이에요 · 남은 숫자를 고르세요');else tapTile(i)}});
// 타일 테마(꾸미기만): 사고 고르기는 공용 '이 게임 상점'(#gshop), 고르면 바로 반영
// 그림(static/js/np-tiles.js)은 테마를 고른 사람에게만 불러오고, 다 그려지기 전에는 위 색만 바뀐 모습으로 논다
function applyTheme(){const id=window.Bonus?Bonus.theme(G):'base';if(window.NPTiles){NPTiles.set(root,id);return}root.className='np'+(id!=='base'?' np-t-'+id:'');if(id!=='base'&&!applyTheme.l){applyTheme.l=1;const t=document.createElement('script');t.src='/js/np-tiles.js';t.onload=applyTheme;t.onerror=()=>{applyTheme.l=0};document.head.appendChild(t)}}
applyTheme();addEventListener('load',applyTheme);addEventListener('bonus-look',applyTheme);
// 시작 화면/이어 하기
const st0=streak();$('np-sday').innerHTML='<b>'+DAY+' 숫자 퍼즐</b>';$('np-streak').textContent=st0.n?'🔥 '+st0.n+'일 연속 중 · 오늘도 이어 가요!':'매일 풀면 🔥 연속 기록이 쌓여요';
if(D.done){$('np-start').hidden=true;result()}else if(D.on){$('np-start').hidden=true;if(D.r>=5)finish();else{run();startRound()}}else{dots();$('np-target').textContent='?';$('np-tiles').innerHTML='<button class="np-tile" type="button">?</button>'.repeat(4)}
// 테스트용: 주소 끝 #npdebug → window.__np (순위 제출 안 함)
if(DBG)window.__np={gen,solveAll,pz:()=>PZ,state:()=>S(),tap:tapTile,op:o=>{op=o;draw()},practice};
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy=()=>{try{const s=S();return !!(s.on&&!s.done)}catch(e){return false}};
})();
