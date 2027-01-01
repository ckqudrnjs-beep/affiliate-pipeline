(function(){
// 큐브 맞짱: 본체는 /cubeduel-app/index.html(three.js 3D). 같은 사이트 안 창(iframe)으로 연다.
// 테스터 전용 체험판: /js/tester.js 로 테스터 프로필이나 관리자 로그인 기기만 연다.
const $=id=>document.getElementById(id);const SRC='/cubeduel-app/index.html';
const COARSE=matchMedia('(pointer: coarse)').matches;
window.__toastTop=true;
function full(el){if(!COARSE)return;try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen({navigationUI:'hide'}).then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}catch(e){}}
function close(){const ov=$('cd-ov');if(!ov)return;try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}ov.remove();document.documentElement.style.overflow='';window.__toastHold=false;$('cd-go').textContent='▶ 다시 결투장 들어가기'}
// 판 도중인지(본체 __cd.S().play). 사이트 머리띠·나가기 단추의 두 번 탭에 씀(AGENTS 0장 21)
function busy(){try{const f=document.querySelector('#cd-ov iframe'),s=f&&f.contentWindow.__cd&&f.contentWindow.__cd.S();return !!(s&&s.play)}catch(e){return false}}
window.__pgBusy=busy;
function open(){if($('cd-ov'))return;
 const ov=document.createElement('div');ov.id='cd-ov';
 const f=document.createElement('iframe');f.src=SRC;f.title='큐브 맞짱';f.allow='fullscreen; autoplay; pointer-lock';f.setAttribute('allowfullscreen','');
 const x=document.createElement('button');x.id='cd-x';x.type='button';x.textContent='✕ 나가기';x.setAttribute('aria-label','5락실로 돌아가기');
 x.onclick=()=>{if(!busy()||x.dataset.arm==='1'){close();return}x.dataset.arm='1';x.textContent='한 번 더!';clearTimeout(x._t);x._t=setTimeout(()=>{x.dataset.arm='';x.textContent='✕ 나가기'},2000)};
 ov.append(f,x);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 full(ov);f.addEventListener('load',()=>{try{f.contentWindow.focus()}catch(e){}});watch(f)}
// 결투가 끝난 순간 한 번만 Bonus.played, 판 중에는 사이트 알림을 쌓아 둠
function watch(f){let was=false;const t=setInterval(()=>{if(!f.isConnected){clearInterval(t);window.__toastHold=false;return}try{const s=f.contentWindow.__cd.S();window.__toastHold=!!s.play;if(s.over&&!was&&window.Bonus)Bonus.played('cubeduel');was=s.over}catch(e){}},300)}
function gate(cb){const m=$('cd-msg');const run=()=>window.nrTester().then(ok=>{if(ok)cb();else m.textContent='아직 테스터 전용이에요. 테스터 프로필이나 관리자 기기에서만 열려요.'}).catch(()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'});
 if(window.nrTester)return run();const s=document.createElement('script');s.src='/js/tester.js';s.onload=run;s.onerror=()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'};document.head.appendChild(s)}
$('cd-go').addEventListener('click',()=>{$('cd-msg').textContent='확인 중…';gate(()=>{$('cd-msg').textContent='테스터·관리자 기기에서만 열려요. PC는 WASD와 마우스, 휴대폰은 가로로 돌려서 해요.';open()})});
})();
