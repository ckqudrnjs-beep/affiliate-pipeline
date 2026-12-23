(function(){
// 에잇섬: 본체는 /duel-app/island.html(three.js, 네온 듀얼과 엔진·모델 같이 씀)을 같은 사이트 안 창(iframe)으로 연다.
// 테스터 전용 체험판(BK 12/13 '관리자 테스터만'): /js/tester.js 로 테스터 프로필이나 관리자 로그인 기기만 연다.
const $=id=>document.getElementById(id);
// 12/16 초대 링크(?room=코드): 본체에 넘겨 '들어가기' 뒤 바로 그 방으로
const ROOM=(new URLSearchParams(location.search).get('room')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
// 12/21 오늘의 섬 도전 링크(?c=점수&n=별명&d=날짜 — 공용 challengeUrl 과 같은 모양, 위 주황 띠도 공용 코드가 그림): 별명 규칙(nickOk)을 통과한 것만 본체에 넘겨
// 시작 화면 '오늘의 섬' 카드에 "○○의 기록 4,200점에 도전"으로 보여 준다. 보여 주기만 하고 기록으로는 올라가지 않음(점수 상한 9389 = score.js MAX.isle).
const CH=(()=>{try{const q=new URLSearchParams(location.search),c=parseInt(q.get('c'),10),n=q.get('n'),d=q.get('d')||'';return c>0&&nickOk(n)&&/^\d{4}-\d{2}-\d{2}$/.test(d)?'c='+Math.min(9389,c)+'&n='+encodeURIComponent(n)+'&d='+d:''}catch(e){return ''}})();
const SRC='/duel-app/island.html'+(ROOM.length>=4?'?room='+ROOM:CH?'?'+CH:'');
const COARSE=matchMedia('(pointer: coarse)').matches;
// 12/24 카톡·인스타·네이버 앱 안 화면은 전체 화면과 가로 돌리기가 잘 안 됨 → 폰에서만 '다른 브라우저로 열기' 단추를 보여 준다(초대·도전 링크 값은 그대로 따라감).
// 카톡은 카톡이 알아듣는 주소(kakaotalk://web/openExternal), 안드로이드 다른 앱은 intent 주소, 아이폰 다른 앱은 여는 방법이 없어 메뉴 안내만.
const UA=navigator.userAgent,AND=/Android/i.test(UA),APP=/KAKAOTALK/i.test(UA)?'카카오톡':/NAVER\(inapp/i.test(UA)?'네이버 앱':/Instagram/i.test(UA)?'인스타그램':/FBAN|FBAV|FB_IAB/.test(UA)?'페이스북':/; wv\)/.test(UA)?'다른 앱':'';
function outside(say){const u=location.href,kk=APP==='카카오톡',tip='안 열리면 화면 구석의 메뉴(⋮ 또는 공유 그림)에서 \'다른 브라우저로 열기\'를 눌러 주세요.';
 if(!kk&&!AND){say(tip.replace('안 열리면 ',''));return}
 setTimeout(()=>{if(!document.hidden)say(tip)},1600);
 location.href=kk?'kakaotalk://web/openExternal?url='+encodeURIComponent(u):'intent://'+u.replace(/^https?:\/\//,'').replace(/#.*$/,'')+'#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end'}
if(APP&&COARSE){window.__esOut=outside;const d=document.createElement('p');d.className='es-help';d.id='es-app';
 const t=document.createElement('span');t.textContent=APP+' 안에서 열렸어요. 크롬이나 사파리에서 하면 가로 화면이 꽉 차서 훨씬 편해요. ';
 const b=document.createElement('button');b.type='button';b.textContent='다른 브라우저로 열기';b.style.cssText='display:block;margin:8px 0 0;min-height:44px;padding:0 16px;border:1px solid currentColor;border-radius:3px;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer';
 b.onclick=()=>outside(m=>{t.textContent=m+' '});d.append(t,b);$('es-msg').before(d)}
function webgl(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}}
function full(el){if(!COARSE)return;try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen({navigationUI:'hide'}).then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}catch(e){}}
function close(){const ov=$('es-ov');if(!ov)return;try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}ov.remove();if(window.Profile)Profile.sync(0);document.documentElement.style.overflow='';$('es-go').textContent='다시 들어가기'}
function open(){if($('es-ov'))return;
 if(!webgl()){$('es-msg').textContent='이 브라우저는 3D 그래픽(WebGL)을 지원하지 않아요. 크롬·사파리 최신 버전에서 열어 주세요.';return}
 const ov=document.createElement('div');ov.id='es-ov';
 const f=document.createElement('iframe');f.id='es-frame';f.src=SRC;f.title='에잇섬';f.allow='fullscreen; autoplay; clipboard-write; web-share';f.setAttribute('allowfullscreen','');
 const x=document.createElement('button');x.id='es-x';x.type='button';x.textContent='✕ 5락실로 돌아가기';x.onclick=()=>{let inm=false;try{const s=f.contentWindow.__isle.state();inm=!!(s&&s.ready&&!s.over)}catch(e){}if(!inm||x.dataset.arm==='1'){close();return}x.dataset.arm='1';x.textContent='한 번 더 누르면 5락실로 나가요';clearTimeout(x._t);x._t=setTimeout(()=>{x.dataset.arm='';x.textContent='✕ 5락실로 돌아가기'},3000)};
 ov.append(f,x);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 // 12/24: 돌아가기 단추가 첫 화면의 레벨 막대와 판 중 나침반을 가렸음 → 첫 화면은 오른쪽 아래, 판 중에는 톱니바퀴 옆(.in)
 const pl=setInterval(()=>{if(!x.isConnected){clearInterval(pl);return}try{const st=f.contentDocument.getElementById('start');x.classList.toggle('in',!!(st&&st.classList.contains('hidden')))}catch(e){}},400);
 full(ov);f.addEventListener('load',()=>{try{f.contentWindow.focus()}catch(e){}});watch(f)}
// 12/19 BK 결투 중 '섬으로 들어가기'로 튕김: 마우스 잠금이 풀린 채 사격하다 위쪽 ✕를 누르면 바로 닫혔음 → 경기 중에는 두 번 눌러야 닫힘
// 판 수 기록: 본체(__isle.state)를 2초마다 보고, 판이 끝난 순간 한 번만 Bonus.played 를 부른다(다시 시작하면 다음 판도 잡힘).
// 에잇섬 경험치(12/15): 판이 끝나 본체가 nr_bonus.isle 에 기록을 쓰면(경험치가 바뀌면) 프로필 서버 동기화(Profile.sync). 판 사이 기록이 날아가지 않게
function watch(f){let was=false,xp=-1;const t=setInterval(()=>{if(!f.isConnected){clearInterval(t);return}
 try{const I=f.contentWindow.__isle,s=I&&I.state();const over=!!(s&&s.ready&&s.over);if(over&&!was&&window.Bonus)Bonus.played('eightsome');was=over;
  const p=I&&I.prog&&I.prog();if(p&&p.xp!==xp){if(xp>=0&&window.Profile)Profile.sync(500);xp=p.xp}}catch(e){}},2000)}
function gate(cb){const m=$('es-msg');const run=()=>window.nrTester().then(ok=>{if(ok)cb();else m.textContent='아직 테스터 전용이에요. 테스터 프로필이나 관리자 기기에서만 열려요.'});
 if(window.nrTester)return run();const s=document.createElement('script');s.src='/js/tester.js';s.onload=run;s.onerror=()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'};document.head.appendChild(s)}
if(ROOM.length>=4&&$('es-msg'))$('es-msg').textContent='친구가 방 '+ROOM+'(으)로 초대했어요 · 들어가기를 누르면 그 방으로 가요';
else if(CH&&$('es-msg'))$('es-msg').textContent='친구가 오늘의 섬 기록에 도전장을 보냈어요 · 들어가서 \'오늘의 섬\'을 누르면 같은 섬에서 겨뤄요';
$('es-go').addEventListener('click',()=>{$('es-msg').textContent='확인 중…';gate(()=>{$('es-msg').textContent='테스터·관리자 기기에서만 열려요. PC는 키보드·마우스, 휴대폰은 가로 화면 터치로 해요.';open()})});
})();
