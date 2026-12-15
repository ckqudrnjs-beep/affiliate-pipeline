(function(){
// 바람한수: 본체는 /baram-app/index.html(캔버스 2D 한 파일, 그림은 /img/sky 재사용)을 같은 사이트 안 창(iframe)으로 연다.
// 테스터 전용 체험판(BK 12/15 '비공개로 올려줘'): /js/tester.js 로 테스터 프로필이나 관리자 로그인 기기만 연다.
const $=id=>document.getElementById(id);const SRC='/baram-app/index.html';
const COARSE=matchMedia('(pointer: coarse)').matches;
function full(el){if(!COARSE)return;try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen({navigationUI:'hide'}).catch(()=>{});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}catch(e){}}
function close(){const ov=$('bh-ov');if(!ov)return;try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}ov.remove();document.documentElement.style.overflow='';$('bh-go').textContent='▶ 다시 들어가기'}
function open(){if($('bh-ov'))return;
 const ov=document.createElement('div');ov.id='bh-ov';
 const f=document.createElement('iframe');f.id='bh-frame';f.src=SRC;f.title='바람한수';f.allow='fullscreen; autoplay';f.setAttribute('allowfullscreen','');
 const x=document.createElement('button');x.id='bh-x';x.type='button';x.textContent='✕ 5락실로 돌아가기';x.onclick=close;
 ov.append(f,x);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 full(ov);f.addEventListener('load',()=>{try{f.contentWindow.focus()}catch(e){}});watch(f)}
// 판 수 기록: 본체(__bt.S().over)를 2초마다 보고, 판이 끝난 순간 한 번만 Bonus.played 를 부른다(다시 시작하면 다음 판도 잡힘).
function watch(f){let was=false;const t=setInterval(()=>{if(!f.isConnected){clearInterval(t);return}
 try{const B=f.contentWindow.__bt,s=B&&B.S&&B.S();const over=!!(s&&s.over);if(over&&!was&&window.Bonus)Bonus.played('baramhansu');was=over;}catch(e){}},2000)}
function gate(cb){const m=$('bh-msg');const run=()=>window.nrTester().then(ok=>{if(ok)cb();else m.textContent='아직 테스터 전용이에요. 테스터 프로필이나 관리자 기기에서만 열려요.'});
 if(window.nrTester)return run();const s=document.createElement('script');s.src='/js/tester.js';s.onload=run;s.onerror=()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'};document.head.appendChild(s)}
$('bh-go').addEventListener('click',()=>{$('bh-msg').textContent='확인 중…';gate(()=>{$('bh-msg').textContent='테스터·관리자 기기에서만 열려요. PC는 마우스, 휴대폰은 터치로 해요.';open()})});
})();
