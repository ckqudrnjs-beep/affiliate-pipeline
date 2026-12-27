(function(){
// 빙글 탑: 본체는 /binggeul-app/index.html(three.js 3D)을 같은 사이트 안 창(iframe)으로 연다. 쟁반 드리프트와 같은 방식.
// 테스터 전용 체험판(2026-12-27 첫 판): /js/tester.js 로 테스터 프로필이나 관리자 로그인 기기만 연다.
const $=id=>document.getElementById(id);const SRC='/binggeul-app/index.html',SAY=$('bg-msg').textContent;
const COARSE=matchMedia('(pointer: coarse)').matches;
const app=()=>{const f=document.querySelector('#bg-ov iframe');try{return f&&f.contentWindow.__bg||null}catch(e){return null}};
window.__pgBusy=()=>{try{const B=app();return !!(B&&B.busy())}catch(e){return false}};
function full(el){if(!COARSE)return;try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen({navigationUI:'hide'}).catch(()=>{});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}catch(e){}}
function close(){const ov=$('bg-ov');if(!ov)return;try{ov._chk()}catch(e){}try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}ov.remove();document.documentElement.style.overflow='';window.__toastHold=false;$('bg-go').textContent='▶ 다시 지키러 가기';
 const w=document.querySelector('#rankbox [data-w="0"]');if(w)w.click()}  // 방금 올린 기록이 아래 순위에 보이게
function open(){if($('bg-ov'))return;
 const ov=document.createElement('div');ov.id='bg-ov';
 const f=document.createElement('iframe');f.src=SRC;f.title='빙글 탑';f.allow='fullscreen; autoplay';f.setAttribute('allowfullscreen','');
 const x=document.createElement('button');x.id='bg-x';x.type='button';x.textContent='✕ 나가기';x.setAttribute('aria-label','5락실로 돌아가기');
 // 판 중에는 두 번 눌러야 나간다(잘못 눌러 판을 잃지 않게)
 let arm=0;x.onclick=()=>{if(!window.__pgBusy()||arm)return close();x.textContent='한 번 더 누르면 나가요';x.classList.add('arm');arm=setTimeout(()=>{arm=0;x.textContent='✕ 나가기';x.classList.remove('arm')},2500)};
 ov.append(f,x);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 full(ov);f.addEventListener('load',()=>{try{f.contentWindow.focus()}catch(e){}});ov._chk=watch(f,x)}
// 판이 끝난 순간 한 번만 Bonus.played 를 부른다('1위 판 보기'는 mode 가 watch 라 세지 않음)
function watch(f,x){let was=false;const chk=()=>{try{const B=f.contentWindow.__bg,over=!!(B&&B.mode==='over');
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
window.bgRank={
 // 지금 프로필의 표(복구 코드를 그대로 넘기지 않음). 본체가 못 올린 기록을 사람마다 따로 두는 데 씀
 who(){try{const c=window.Profile&&Profile.code();if(!c)return '';let h=2166136261;for(const x of String(c))h=Math.imul(h^x.charCodeAt(0),16777619)>>>0;return h.toString(36)}catch(e){return ''}},
 async top(kind,key){return (await call({a:'top',kind,key})).j},
 async next(kind,key,score){return (await call({a:'next',kind,key,score})).j},
 // saved 는 '프로필에 남았다'는 뜻으로만 true: 프로필 없이 올린 기록은 순위에는 바로 보이지만 false 로 돌려줘서, 프로필을 만든 뒤 본체가 다시 보내 그 프로필에 붙는다
 async submit(run,key,dev){const slim={v:run.v,kind:run.kind,seed:run.seed,opts:run.opts,score:run.score,inputs:run.inputs};
  const r=await call({a:'run',kind:run.kind,key,run:slim,dev});if(r.s===400||r.s===409||r.s===413)return {reject:true};if(r.s===429)return {limit:true};
  return r.j?Object.assign(r.j,{saved:!!r.j.saved&&!r.j.anon}):null},
 // 끝 화면의 '오늘의 다른 도전' 한 칸: 날짜마다 하나씩 바뀌는, 모두가 하는 순위 게임(판이 끝난 뒤에만 보임)
 other(){try{const L=window.bgOther||[];if(!L.length)return null;const d=Math.floor((Date.now()+9*3600e3)/864e5);return L[d%L.length]}catch(e){return null}}
};
function gate(cb){const m=$('bg-msg');const run=()=>window.nrTester().then(ok=>{if(ok)cb();else m.textContent='아직 테스터 전용이에요. 테스터 프로필이나 관리자 기기에서만 열려요.'});
 if(window.nrTester)return run();const s=document.createElement('script');s.src='/js/tester.js';s.onload=run;s.onerror=()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'};document.head.appendChild(s)}
$('bg-go').addEventListener('click',()=>{$('bg-msg').textContent='확인 중…';gate(()=>{$('bg-msg').textContent=SAY;open()})});
})();
