(function(){
// 쟁반 드리프트: 본체는 /jaengban-app/index.html(three.js 3D, 그림·소리는 모두 코드로 만듦)을 같은 사이트 안 창(iframe)으로 연다.
// 테스터 전용 체험판(12/25 첫 판): /js/tester.js 로 테스터 프로필이나 관리자 로그인 기기만 연다.
const $=id=>document.getElementById(id);const SRC='/jaengban-app/index.html';
const COARSE=matchMedia('(pointer: coarse)').matches;
function full(el){if(!COARSE)return;try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen({navigationUI:'hide'}).catch(()=>{});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}catch(e){}}
function close(){const ov=$('jb-ov');if(!ov)return;try{if(ov._chk)ov._chk()}catch(e){}try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}ov.remove();document.documentElement.style.overflow='';$('jb-go').textContent='▶ 다시 배달하러 가기'}
function open(){if($('jb-ov'))return;
 const ov=document.createElement('div');ov.id='jb-ov';
 const f=document.createElement('iframe');f.src=SRC;f.title='쟁반 드리프트';f.allow='fullscreen; autoplay';f.setAttribute('allowfullscreen','');
 const x=document.createElement('button');x.id='jb-x';x.type='button';x.textContent='✕ 나가기';x.setAttribute('aria-label','5락실로 돌아가기');x.onclick=close;
 ov.append(f,x);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 full(ov);f.addEventListener('load',()=>{try{f.contentWindow.focus()}catch(e){}});ov._chk=watch(f)}
// 판이 끝난 순간 한 번만 Bonus.played 를 부른다.
function watch(f){let was=false;const chk=()=>{try{const B=f.contentWindow.__jb,s=B&&B.S&&B.S();const over=!!(s&&s.over);if(over&&!was&&window.Bonus)Bonus.played('jaengban');was=over}catch(e){}};
 const t=setInterval(()=>{if(!f.isConnected){clearInterval(t);return}chk()},250);return chk}
function gate(cb){const m=$('jb-msg');const run=()=>window.nrTester().then(ok=>{if(ok)cb();else m.textContent='아직 테스터 전용이에요. 테스터 프로필이나 관리자 기기에서만 열려요.'}).catch(()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'});
 if(window.nrTester)return run();const s=document.createElement('script');s.src='/js/tester.js';s.onload=run;s.onerror=()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'};document.head.appendChild(s)}
$('jb-go').addEventListener('click',()=>{$('jb-msg').textContent='확인 중…';gate(()=>{$('jb-msg').textContent='테스터·관리자 기기에서만 열려요. PC는 ← → 와 스페이스, 휴대폰은 화면 단추로 달려요.';open()})});
// 누르기 전에 큰 파일과 글꼴을 미리 받아 둔다(데이터 아끼기를 켠 기기는 빼고)
addEventListener('load',()=>{if(navigator.connection&&navigator.connection.saveData)return;for(const [h,as] of [['/duel-app/vendor/three.module.js','script'],['/fonts/sky-jua.woff2','font'],['/fonts/dollshop-dohyeon.woff2','font']]){const l=document.createElement('link');l.rel='prefetch';l.as=as;l.href=h;if(as==='font')l.crossOrigin='anonymous';document.head.appendChild(l)}});
// 친구가 보낸 링크(?room=방코드)로 들어오면 바로 연다. 방 코드는 본체(room.js)가 이 주소에서 읽는다.
if(/[?&]room=[A-Za-z0-9]{6}(&|$)/.test(location.search))$('jb-go').click();
})();
