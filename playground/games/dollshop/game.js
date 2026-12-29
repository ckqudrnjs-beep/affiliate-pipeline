(function(){
// 얼음! 인형가게: 본체는 /dollshop-app/index.html(three.js 3D). 같은 사이트 안 창(iframe)으로 연다.
// 테스터 전용 체험판: /js/tester.js 로 테스터 프로필이나 관리자 로그인 기기만 연다. 오늘의 가게 점수는 본체가 parent.submitScore 로 올린다.
const $=id=>document.getElementById(id);const SRC='/dollshop-app/index.html';
const COARSE=matchMedia('(pointer: coarse)').matches;
// 사이트 알림은 언제나 위 오른쪽에(build.py 공통 알림 규칙): 게임 창을 열기 전에는 방금 고른 꾸미기 칸을, 게임 창 안에서는 결과 창의 단추를 가리지 않게(비평 3라운드 5번).
// 알림이 떠 있는 동안에는 같은 자리의 '나가기' 단추를 잠깐 숨긴다.
window.__toastTop=true;
function full(el){if(!COARSE)return;try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen({navigationUI:'hide'}).catch(()=>{});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}catch(e){}}
function close(){const ov=$('ds-ov');if(!ov)return;try{if(ov._chk)ov._chk()}catch(e){}try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}ov.remove();try{delete window.__dsClose}catch(e){}document.documentElement.style.overflow='';$('ds-go').textContent='▶ 다시 가게로 들어가기'}
// 판 도중인지(본체 __ds.S().play). 사이트 머리띠·나가기 단추의 두 번 탭에 씀(AGENTS 0장 21)
function busy(){try{const f=document.querySelector('#ds-ov iframe'),s=f&&f.contentWindow.__ds&&f.contentWindow.__ds.S();return !!(s&&s.play)}catch(e){return false}}
window.__pgBusy=busy;
function open(){if($('ds-ov'))return;
 const ov=document.createElement('div');ov.id='ds-ov';
 const f=document.createElement('iframe');f.src=SRC;f.title='얼음! 인형가게';f.allow='fullscreen; autoplay';f.setAttribute('allowfullscreen','');
 const x=document.createElement('button');x.id='ds-x';x.type='button';x.textContent='✕ 나가기';x.setAttribute('aria-label','5락실로 돌아가기');x.onclick=()=>{if(!busy()||x.dataset.arm==='1'){close();return}x.dataset.arm='1';x.textContent='한 번 더 누르면 나가요';clearTimeout(x._t);x._t=setTimeout(()=>{x.dataset.arm='';x.textContent='✕ 나가기'},2500)};
 window.__dsClose=close;
 // 판 도중에는 나가기 단추를 숨긴다(의심 막대를 가림). 판 도중 나가기는 게임 안 멈춤 화면의 '5락실로 나가기'로.
 const vis=()=>{x.style.display=busy()||document.querySelector('.btoast')?'none':''};
 const pl=setInterval(()=>{if(!x.isConnected){clearInterval(pl);mo.disconnect();return}vis()},300);
 const mo=new MutationObserver(vis);mo.observe(document.body,{childList:true});mo.observe(ov,{childList:true});
 ov.append(f,x);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 full(ov);f.addEventListener('load',()=>{try{f.contentWindow.focus()}catch(e){}});ov._chk=watch(f)}
// 판이 끝난 순간 한 번만 Bonus.played. 오늘의 가게(n 0)는 submitScore 가 부르므로 여기서는 빼서 두 번 세지 않는다.
function watch(f){let was=false;const chk=()=>{try{const B=f.contentWindow.__ds,s=B&&B.S&&B.S();const over=!!(s&&s.over);if(over&&!was&&s.n!==0&&window.Bonus)Bonus.played('dollshop');was=over}catch(e){}};
 const t=setInterval(()=>{if(!f.isConnected){clearInterval(t);return}chk()},250);return chk}
function gate(cb){const m=$('ds-msg');const run=()=>window.nrTester().then(ok=>{if(ok)cb();else m.textContent='아직 테스터 전용이에요. 테스터 프로필이나 관리자 기기에서만 열려요.'}).catch(()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'});
 if(window.nrTester)return run();const s=document.createElement('script');s.src='/js/tester.js';s.onload=run;s.onerror=()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'};document.head.appendChild(s)}
$('ds-go').addEventListener('click',()=>{$('ds-msg').textContent='확인 중…';gate(()=>{$('ds-msg').textContent='테스터·관리자 기기에서만 열려요. PC는 방향키(Shift 달리기), 휴대폰은 화면을 누르고 밀어요.';open()})});
})();
