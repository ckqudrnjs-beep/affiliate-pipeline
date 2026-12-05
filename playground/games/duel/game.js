(function(){
// 네온 듀얼: 게임 본체는 /duel-app/(BK 제작, three.js·PeerJS 포함)을 같은 사이트 안 창(iframe)으로 연다.
// 같은 주소라 게임 안에서 부모 페이지의 Bonus(코인 상점 아이템)를 읽는다 → duel-app/game.js SITE_SKIN.
const $=id=>document.getElementById(id);const SRC='/duel-app/index.html';
const COARSE=matchMedia('(pointer: coarse)').matches;
function webgl(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}}
function full(el){if(!COARSE)return;try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen({navigationUI:'hide'}).then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{});else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()}catch(e){}}
function close(){const ov=$('dl-ov');if(!ov)return;try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}ov.remove();document.documentElement.style.overflow='';$('dl-go').textContent='▶ 다시 듀얼';if(window.Bonus)Bonus.render()}
function go(){
 if($('dl-ov'))return;
 if(!webgl()){$('dl-msg').textContent='이 브라우저는 3D 그래픽(WebGL)을 지원하지 않아요. 크롬·사파리 최신 버전에서 열어 주세요.';return}
 const ov=document.createElement('div');ov.id='dl-ov';
 const f=document.createElement('iframe');f.id='dl-frame';f.src=SRC;f.title='네온 듀얼';f.allow='fullscreen; autoplay';f.setAttribute('allowfullscreen','');
 const x=document.createElement('button');x.id='dl-x';x.type='button';x.textContent='✕ 5락실로 돌아가기';x.onclick=close;
 ov.append(f,x);document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
 full(ov);f.addEventListener('load',()=>{try{f.contentWindow.focus()}catch(e){}});
}
$('dl-go').addEventListener('click',go);
})();
