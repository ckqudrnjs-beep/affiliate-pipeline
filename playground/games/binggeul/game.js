(function(){
// 빙글 탑: 본체는 /binggeul-app/index.html(three.js 3D)을 같은 사이트 안 창(iframe)으로 연다. 쟁반 드리프트와 같은 방식.
// 테스터 전용 체험판(2026-12-27 첫 판): /js/tester.js 로 테스터 프로필이나 관리자 로그인 기기만 연다.
const $=id=>document.getElementById(id);const SRC='/binggeul-app/index.html',SAY=$('bg-msg').textContent;
const COARSE=matchMedia('(pointer: coarse)').matches;
const app=()=>{const f=document.querySelector('#bg-ov iframe');try{return f&&f.contentWindow.__bg||null}catch(e){return null}};
window.__pgBusy=()=>{try{const B=app();return !!(B&&B.busy())}catch(e){return false}};
function full(el){if(!COARSE)return;try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen({navigationUI:'hide'}).catch(()=>{});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}catch(e){}}
const ranks=()=>{const w=document.querySelector('#rankbox [data-w="0"]');if(w)w.click()};
function close(){const ov=$('bg-ov');if(!ov)return;try{ov._chk()}catch(e){}try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}ov.remove();document.documentElement.style.overflow='';window.__toastHold=false;$('bg-go').textContent='▶ 다시 지키러 가기';
 ranks()}  // 방금 올린 기록이 아래 순위에 보이게
// 게임 창이 떠 있는 동안 사이트 알림은 게임 글씨처럼: 앞에 붙는 그림 글자(메달 등)를 떼고 코인 그림만 남김
function calm(){const B=window.Bonus;if(!B||!B.toast||B._bg)return;B._bg=1;const o=B.toast;B.toast=function(t,x){return o.call(B,$('bg-ov')?String(t).replace(/^(?!🪙)\p{Extended_Pictographic}\uFE0F?\s*/u,''):t,x)}}
function open(){if($('bg-ov'))return;calm();
 const ov=document.createElement('div');ov.id='bg-ov';
 const f=document.createElement('iframe');f.src=SRC;f.title='빙글 탑';f.allow='fullscreen; autoplay';f.setAttribute('allowfullscreen','');
 const x=document.createElement('button');x.id='bg-x';x.type='button';x.textContent='✕ 나가기';x.setAttribute('aria-label','5락실로 돌아가기');
 // 판 중에는 두 번 눌러야 나간다(잘못 눌러 판을 잃지 않게)
 let arm=0;x.onclick=()=>{if(!window.__pgBusy()||arm)return close();x.textContent='한 번 더 누르면 나가요';x.classList.add('arm');arm=setTimeout(()=>{arm=0;x.textContent='✕ 나가기';x.classList.remove('arm')},2500)};
 ov.append(f,x);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 full(ov);f.addEventListener('load',()=>{try{f.contentWindow.focus()}catch(e){}});ov._chk=watch(f,x)}
// 판이 끝난 순간 한 번만 Bonus.played 를 부른다('1위 판 보기'는 mode 가 watch 라 세지 않음)
function watch(f,x){let was=false;const chk=()=>{try{const B=f.contentWindow.__bg,over=!!(B&&B.ended);
  const on=!!B&&(B.mode==='play'||B.mode==='watch');if(on!==!!window.__toastHold)window.__toastHold=on;   // 판 중에는 사이트 알림(보너스 등)을 쌓아 뒀다가 끝난 뒤에
  x.classList.toggle('in',on);   // 판 중에는 본체의 소리·멈춤 단추 아래로 내려서 가리지 않게
  if(over&&!was&&window.Bonus)Bonus.played('binggeul');was=over}catch(e){}};
 const t=setInterval(()=>{if(!f.isConnected){clearInterval(t);return}chk()},250);return chk}

// 끝 화면 '오늘의 다른 도전'에 날마다 하나씩 나오는 게임: 누구나 바로 하는 순위 게임만(이름은 meta.json 과 같아야 함, tests/test_binggeul.py 가 확인)
window.bgOther=[['numpuzzle','오늘의 숫자 퍼즐'],['tower','하늘 탑 쌓기'],['spot','오늘의 틀린그림찾기'],['tongtong','통통 네온런'],['starcandy','별사탕 합치기'],['lasso','네온 올가미'],['stop','딱 멈춰!'],['dodge','별똥별 피하기'],['starlight','별빛 요격대'],['survivor','네온 생존자'],['raid','네온 레이드']].map(([s,name])=>({href:'/games/'+s,name}));
// ── 순위 창구: 본체(rank.js)가 window.parent.bgRank 로 부른다. 서버(functions/api/bgrun.js)가 입력을 다시 돌려 확인한 기록만 순위에 넣는다.
// 돌려주는 값: {list, total, rank?, ghost?, saved, anon?, need?} · {reject:true} 서버가 틀린 기록(400)·남의 판(409)·이미 닫힌 판이라고 함(다시 안 보냄) · {limit:true} 하루 확인 횟수 넘음 · null 연결 실패(다음에 다시 보냄)
async function call(b){try{const r=await fetch('/api/bgrun',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify(Object.assign({nick:myNick(),code:(window.Profile&&Profile.code())||undefined},b)),signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(20000):undefined});
 const j=await r.json().catch(()=>null);return {s:r.status,j:r.ok&&j&&Array.isArray(j.list)?j:null}}catch(e){return {s:0,j:null}}}
const FR=(()=>{const q=new URLSearchParams(location.search),t=q.get('t')||'',f=q.get('f')||'';return /^20\d{6}\.\d{1,3}$/.test(t)&&/^[1-9]\d{0,8}$/.test(f)?{key:'d'+t,score:+f}:null})();
if(FR){const n=Math.floor(FR.score/1e5),k=/\.3$/.test(FR.key)?FR.key:'',age=Date.now()+9*3600e3-Date.UTC(+k.slice(1,5),k.slice(5,7)-1,+k.slice(7,9));if(n>0&&age>=0&&age<8*86400e3)$('bg-msg').textContent=(n>30?'친구가 30단계를 다 막았어요.':'친구가 '+n+'단계까지 갔어요.')+' 같은 탑에서 이겨 보세요.'}
window.bgRank={
 // 지금 프로필의 표(복구 코드를 그대로 넘기지 않음). 본체가 못 올린 기록을 사람마다 따로 두는 데 씀
 who(){try{const c=window.Profile&&Profile.code();if(!c)return '';let h=2166136261;for(const x of String(c))h=Math.imul(h^x.charCodeAt(0),16777619)>>>0;return h.toString(36)}catch(e){return ''}},
 async top(kind,key){return (await call({a:'top',kind,key})).j},
 async next(kind,key,score){return (await call({a:'next',kind,key,score})).j},
 // saved 는 '프로필에 남았다'는 뜻으로만 true: 프로필 없이 올린 기록은 순위에는 바로 보이지만 false 로 돌려줘서, 프로필을 만든 뒤 본체가 다시 보내 그 프로필에 붙는다
 async submit(run,key,dev){const slim={v:run.v,kind:run.kind,seed:run.seed,opts:run.opts,score:run.score,inputs:run.inputs};
  const r=await call({a:'run',kind:run.kind,key,run:slim,dev});if(r.j&&!$('bg-ov'))ranks();if(r.s===400||r.s===409||r.s===413)return {reject:true};if(r.s===429)return {limit:true};
  return r.j?Object.assign(r.j,{saved:!!r.j.saved&&!r.j.anon}):null},
 // 리본·출석 도장(nr_bonus.bg): 프로필을 따라 다른 기기로도 간다. v 를 주면 저장
 bag(v){try{return window.Bonus&&Bonus.bg?Bonus.bg(v):null}catch(e){return null}},
 kept(){try{return Bonus.bgKept()}catch(e){return null}},
 // 탑 옷(꾸미기): 값과 가진 것은 사이트 상점과 같은 자리
 shop(){try{const s=Bonus.state(),L=DESIGNS.filter(d=>d.g==='binggeul');return {coins:s.coins,cur:Bonus.design('binggeul'),items:[{id:'base',name:DGAMES.binggeul[1],p:0,own:true}].concat(L.map(d=>({id:d.id,name:d.name,p:d.p,leg:!!d.leg,own:!!s.own['d:binggeul:'+d.id]}))).map(d=>Object.assign(d,{pic:'/img/shop/binggeul-d-'+d.id+'.webp?v='+SPV}))}}catch(e){return null}},
 wear(id){try{Bonus._hush=1;return Bonus.setDesign('binggeul',id)}catch(e){return false}finally{Bonus._hush=0}},
 // 지난주 주간 리그의 내 자리 {score, rank, total}
 async last(key){const j=(await call({a:'last',kind:'week',key})).j;return j?j.last||{none:1}:null},
 // 친구 링크: 주소의 ?t=(판 날짜.규칙 판)&f=(점수). 별명·코드·입력은 주소에 없다
 friend(){return FR},
 async friendRun(key,score){const r=await call({a:'friend',kind:'day',key,score});return r.j&&r.j.friend||null},
 // 보낼 글과 주소. 테스터 전용(noindex)인 동안에는 친구가 못 여니 null = 단추를 숨김
 link(r){if(document.querySelector('meta[name="robots"][content*="noindex"]'))return null;const m=/^d(\d{8}\.\d{1,3})$/.exec(r.key);return m?{text:r.win?'빙글 탑 30단계 완주했어. 같은 탑에서 이겨 봐!':'빙글 탑 '+r.stage+'단계까지 갔어. 같은 탑에서 이겨 봐!',url:location.origin+'/games/binggeul?t='+m[1]+'&f='+r.score+'&s=bgf'}:null},
 shared(){try{shareOk()}catch(e){}},
 // 판 길이 세기(이름·점수 없음, functions/api/bglen.js). 관리자 기기와 자동화 브라우저는 뺌
 len(k,e,n,s,t){try{if(location.hostname!=='5raksil.com'||navigator.webdriver||localStorage.getItem('nr_dev'))return;const u='/api/bglen?k='+k+'&e='+e+'&n='+n+'&s='+s+'&t='+t;if(!(navigator.sendBeacon&&navigator.sendBeacon(u)))fetch(u,{method:'POST',keepalive:true}).catch(()=>{})}catch(e){}},
 king(){try{Bonus.ach('bg5')}catch(e){}},
 // 끝 화면의 '오늘의 다른 도전' 한 칸: 날짜마다 하나씩 바뀌는, 모두가 하는 순위 게임(판이 끝난 뒤에만 보임)
 other(){try{const L=window.bgOther||[];if(!L.length)return null;const d=Math.floor((Date.now()+9*3600e3)/864e5);return L[d%L.length]}catch(e){return null}}
};
function gate(cb){const m=$('bg-msg');const run=()=>window.nrTester().then(ok=>{if(ok)cb();else m.textContent='아직 테스터 전용이에요. 테스터 프로필이나 관리자 기기에서만 열려요.'});
 if(window.nrTester)return run();const s=document.createElement('script');s.src='/js/tester.js';s.onload=run;s.onerror=()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'};document.head.appendChild(s)}
$('bg-go').addEventListener('click',()=>{$('bg-msg').textContent='확인 중…';gate(()=>{$('bg-msg').textContent=SAY;open()})});
})();
