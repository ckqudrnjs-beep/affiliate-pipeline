(function(){
// 에잇섬: 본체는 /duel-app/island.html(three.js, 네온 듀얼과 엔진·모델 같이 씀)을 같은 사이트 안 창(iframe)으로 연다.
// 정식 공개(BK 12/22 23:07 '12/24 저녁에 오픈'): 누구나 바로 연다. 다시 잠그려면 meta.json 에 "hidden": true 와 함께 이 파일·island.html 의 테스터 확인을 되살린다(PR 기록).
const $=id=>document.getElementById(id);
// 12/16 초대 링크(?room=코드): 본체에 넘겨 '들어가기' 뒤 바로 그 방으로
const ROOM=(new URLSearchParams(location.search).get('room')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
// 12/21 오늘의 섬 도전 링크(?c=점수&n=별명&d=날짜 — 공용 challengeUrl 과 같은 모양, 위 주황 띠도 공용 코드가 그림): 별명 규칙(nickOk)을 통과한 것만 본체에 넘겨
// 시작 화면 '오늘의 섬' 카드에 "○○의 기록 4,200점에 도전"으로 보여 준다. 보여 주기만 하고 기록으로는 올라가지 않음(점수 상한 9389 = score.js MAX.isle).
const CH=(()=>{try{const q=new URLSearchParams(location.search),c=parseInt(q.get('c'),10),n=q.get('n'),d=q.get('d')||'';return c>0&&nickOk(n)&&/^\d{4}-\d{2}-\d{2}$/.test(d)?'c='+Math.min(9389,c)+'&n='+encodeURIComponent(n)+'&d='+d:''}catch(e){return ''}})();
// 12/25 친구 도전장(?fs=씨앗&mode=…&r=기록&n=별명, island-daily.js parseDare): 정해진 모양만 골라 본체에 넘김. 같은 섬이 열리고 결과에서 친구 기록과 견줌(어디에도 기록되지 않음)
const DARE=(()=>{try{const q=new URLSearchParams(location.search),g=(k,r)=>{const v=q.get(k)||'';return r.test(v)?v:''},fs=g('fs',/^[1-9]\d{0,9}$/),r=g('r',/^\d{1,2}\.\d{1,2}$/),n=q.get('n');if(!fs||!r||!nickOk(n))return '';
 return 'fs='+fs+['mode','map','rule','dmap','v'].map(k=>{const v=g(k,/^[a-z0-9]{1,10}$/);return v||k==='map'||k==='rule'?'&'+k+'='+v:''}).join('')+'&r='+r+'&n='+encodeURIComponent(n)}catch(e){return ''}})();
const SRC='/duel-app/island.html'+(ROOM.length>=4?'?room='+ROOM:CH?'?'+CH:DARE?'?'+DARE:'');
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
// 휴대폰 뒤로 가기: 게임을 열 때 기록을 하나 넣어 두고, 뒤로 가기도 ✕ 와 똑같이 다룸(판 중에는 두 번)
let HB=false;
try{if(history.state&&history.state.es)history.back()}catch(e){}   // 게임을 연 채 새로고침하면 남는 기록 한 칸을 뺌
function mark(){try{history.pushState({es:1},'');HB=true}catch(e){}}
addEventListener('popstate',()=>{const x=$('es-x');HB=false;if(!x)return;x.onclick();if($('es-ov'))mark()});
function close(){const ov=$('es-ov');if(!ov)return;if(HB){HB=false;try{history.back()}catch(e){}}try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}if(CHK)CHK();ov.remove();if(window.Profile)Profile.sync(0);document.documentElement.style.overflow='';$('es-go').textContent='다시 들어가기'}
function open(){if($('es-ov'))return;
 if(!webgl()){$('es-msg').textContent='이 브라우저는 3D 그래픽(WebGL)을 지원하지 않아요. 크롬·사파리 최신 버전에서 열어 주세요.';return}
 const ov=document.createElement('div');ov.id='es-ov';
 const f=document.createElement('iframe');f.id='es-frame';f.src=SRC;f.title='에잇섬';f.allow='fullscreen; autoplay; clipboard-write; web-share';f.setAttribute('allowfullscreen','');
 const x=document.createElement('button');x.id='es-x';x.type='button';x.textContent='✕ 5락실로 돌아가기';x.onclick=()=>{let inm=false;try{const s=f.contentWindow.__isle.state();inm=!!(s&&s.ready&&!s.over)}catch(e){}if(!inm||x.dataset.arm==='1'){close();return}x.dataset.arm='1';x.textContent='한 번 더 누르면 5락실로 나가요';clearTimeout(x._t);x._t=setTimeout(()=>{x.dataset.arm='';x.textContent='✕ 5락실로 돌아가기'},3000)};
 ov.append(f,x);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 // 12/24: 돌아가기 단추가 첫 화면의 레벨 막대와 판 중 나침반을 가렸음 → 첫 화면은 오른쪽 아래, 판 중에는 톱니바퀴 옆(.in)
 const pl=setInterval(()=>{if(!x.isConnected){clearInterval(pl);return}try{const st=f.contentDocument.getElementById('start');x.classList.toggle('in',!!(st&&st.classList.contains('hidden')))}catch(e){}},400);
 mark();full(ov);f.addEventListener('load',()=>{try{f.contentWindow.focus()}catch(e){}});watch(f)}
// 12/19 BK 결투 중 '섬으로 들어가기'로 튕김: 마우스 잠금이 풀린 채 사격하다 위쪽 ✕를 누르면 바로 닫혔음 → 경기 중에는 두 번 눌러야 닫힘
// 판 수 기록: 본체(__isle.prog().end)를 2초마다 보고, 내 판이 끝나면 한 번만 Bonus.played 를 부른다. 12/25: 먼저 탈락하고 바로 다시 하는 판이 빠지던 것을 고침(전엔 판 전체가 끝나야 셈).
// 두 번째 값 {place 등수, places 팀·사람 수, duel, win, mode} = 오늘의 미션용(없어도 됨)
// 에잇섬 경험치(12/15): 판이 끝나 본체가 nr_bonus.isle 에 기록을 쓰면(경험치가 바뀌면) 프로필 서버 동기화(Profile.sync). 판 사이 기록이 날아가지 않게
let CHK=null;
function watch(f){let was=0,xp=-1;const chk=()=>{try{const I=f.contentWindow.__isle,s=I&&I.state();const p=I&&I.prog&&I.prog(),e=p&&p.end;if(e&&e.id!==was){was=e.id;if(window.Bonus)Bonus.played('eightsome',e)}
  if(p&&p.xp!==xp){if(window.Profile)Profile.sync(500);xp=p.xp}}catch(e){}};CHK=chk;   // 닫을 때도 한 번 더 봄(끝나자마자 닫은 판이 빠지지 않게)
 const t=setInterval(()=>{if(!f.isConnected){clearInterval(t);return}chk()},2000)}
if(ROOM.length>=4&&$('es-msg'))$('es-msg').textContent='친구가 방 '+ROOM+'(으)로 초대했어요 · 들어가기를 누르면 그 방으로 가요';
else if(DARE&&$('es-msg'))$('es-msg').classList.add('inv'),$('es-msg').textContent='친구가 도전장을 보냈어요 · 들어가서 \'봇과 바로 하기\'를 누르면 '+(/mode=duel/.test(DARE)?'같은 결투장이':'같은 섬이')+' 열려요',document.querySelector('.es-cab').before($('es-msg'));
else if(CH&&$('es-msg'))$('es-msg').textContent='친구가 오늘의 섬 기록에 도전장을 보냈어요 · 들어가서 \'오늘의 섬\'을 누르면 같은 섬에서 겨뤄요';
try{if(!/^ko/i.test(navigator.language||'ko')&&Intl.DateTimeFormat().resolvedOptions().timeZone!=='Asia/Seoul'&&$('es-msg'))$('es-msg').insertAdjacentHTML('afterend','<p><a href="/en/eightsome" hreflang="en" lang="en">This page in English</a></p>')}catch(e){}
$('es-go').addEventListener('click',()=>open());
})();
