(function(){
// 네온 듀얼: 게임 본체는 /duel-app/(BK 제작, three.js·PeerJS 포함)을 같은 사이트 안 창(iframe)으로 연다.
// 같은 주소라 게임 안에서 부모 페이지의 Bonus(코인 상점 아이템)를 읽는다 → duel-app/game.js SITE_SKIN.
const $=id=>document.getElementById(id);const SRC='/duel-app/index.html';
const COARSE=matchMedia('(pointer: coarse)').matches;
function webgl(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}}
function full(el){if(!COARSE)return;try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen({navigationUI:'hide'}).then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}catch(e){}}
function close(){const ov=$('dl-ov');if(!ov)return;
 // 경기 중에는 바로 닫지 않음(BK 12/5 'PC만 게임 초기 화면으로 튕겨': PC에서 마우스가 풀린 채 쏘다가 이 버튼이 눌려 나가지던 문제)
 try{const fw=$('dl-frame').contentWindow;if(fw.__ndInMatch&&fw.__ndInMatch()&&!confirm('경기 중이에요. 나가면 이 판은 끝나요. 5락실로 돌아갈까요?'))return}catch(e){}
try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}ov.remove();document.documentElement.style.overflow='';$('dl-go').textContent='▶ 다시 듀얼';if(window.Bonus)Bonus.render()}
function go(){
 if($('dl-ov'))return;
 if(!webgl()){$('dl-msg').textContent='이 브라우저는 3D 그래픽(WebGL)을 지원하지 않아요. 크롬·사파리 최신 버전에서 열어 주세요.';return}
 const ov=document.createElement('div');ov.id='dl-ov';
 const f=document.createElement('iframe');f.id='dl-frame';f.src=SRC;f.title='네온 듀얼';f.allow='fullscreen; autoplay';f.setAttribute('allowfullscreen','');
 const x=document.createElement('button');x.id='dl-x';x.type='button';x.textContent='✕ 5락실로 돌아가기';x.onclick=close;
 // 게임 안(로비 머리띠·일시정지 화면)에 돌아가기 버튼이 뜨면 바깥 버튼은 숨김 → 경기 중 아래 가운데를 가리지 않음. 게임이 못 뜨면 바깥 버튼이 그대로 남음
 window.__dlClose=close;window.__dlOwnExit=()=>{x.style.display='none'};
 ov.append(f,x);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 full(ov);f.addEventListener('load',()=>{try{f.contentWindow.focus()}catch(e){}});
}
$('dl-go').addEventListener('click',go);
// 시작 전 스페이스·엔터 = 듀얼 시작(페이지가 굴러가던 문제). 게임 칸이 절반 이상 보일 때만 가로챔
addEventListener('keydown',e=>{if(e.code!=='Space'&&e.code!=='Enter')return;if($('dl-ov')||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 const t=e.target;if(t&&t.closest&&t.closest('input,textarea,select,button,a,[contenteditable],summary'))return;
 const r=$('dl-cab').getBoundingClientRect(),vh=innerHeight;if(r.height<=0)return;
 const seen=Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0));if(seen<r.height*0.5)return;
 e.preventDefault();go()});
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy=()=>{try{const f=$('dl-frame');return !!(f&&f.contentWindow.__ndInMatch&&f.contentWindow.__ndInMatch())}catch(e){return false}};
})();
