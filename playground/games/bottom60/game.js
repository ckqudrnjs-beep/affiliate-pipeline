(function(){
// 바닥부터 60일: 본체는 /equity-app/(정적 앱)을 같은 사이트 안 창(iframe)으로 연다.
// 테스터 전용 체험판(BK 12/11): /js/tester.js 로 테스터 프로필이나 관리자 로그인 기기만 연다.
const $=id=>document.getElementById(id);const SRC='/equity-app/index.html';
function close(){const ov=$('b6-ov');if(!ov)return;try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}ov.remove();document.documentElement.style.overflow='';$('b6-go').textContent='▶ 이어서 하기'}
function open(){if($('b6-ov'))return;const ov=document.createElement('div');ov.id='b6-ov';
 const f=document.createElement('iframe');f.src=SRC;f.title='바닥부터 60일';f.allow='fullscreen; autoplay';
 const x=document.createElement('button');x.id='b6-x';x.type='button';x.textContent='✕ 5락실로';x.onclick=close;
 ov.append(f,x);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';f.addEventListener('load',()=>{try{f.contentWindow.focus()}catch(e){}})}
function gate(cb){const m=$('b6-msg');const run=()=>window.nrTester().then(ok=>{if(ok)cb();else m.textContent='아직 테스터 전용이에요. 테스터 프로필이나 관리자 기기에서만 열려요.'});
 if(window.nrTester)return run();const s=document.createElement('script');s.src='/js/tester.js';s.onload=run;s.onerror=()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'};document.head.appendChild(s)}
$('b6-go').addEventListener('click',()=>{$('b6-msg').textContent='확인 중…';gate(()=>{$('b6-msg').textContent='테스터·관리자 기기에서만 열려요. 저장은 이 기기 브라우저에 됩니다.';open()})});
})();
