(function(){
// 할머니 텃밭: 본체는 /js/teotbat-bake.js(뒤에서 굽는 일꾼 부르기) → teotbat-art.js(작은 그림·소리) → teotbat-draw.js(그리기 표) → teotbat-map.js(지도) → teotbat.js(게임). 테스터 전용 체험판 — /js/tester.js 로 테스터 프로필·관리자 기기만 연다.
const $=id=>document.getElementById(id);let game=null,loading=null;
const js=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.async=false;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
function load(){if(window.TeotbatGame)return Promise.resolve();if(loading)return loading;loading=Promise.all(['-bake','-art','-sound','-draw','-map','-fa-season','-fa-art','-fa-people','-fa-light','-fa-field','-fa-mk','-fa-face','-fa-items','-fa-ui','-fa-screens','-fa-talk','-skin','-ui','-mkskin','-place','-feel','-hands','-play','-story','-buy',''].map(n=>js('/js/teotbat'+n+'.js'))).catch(e=>{loading=null;throw e});return loading}
const DAYN=['','첫째 날','둘째 날','셋째 날','넷째 날','다섯째 날','여섯째 날','일곱째 날','여덟째 날','아홉째 날','열째 날','열하루째 날','열이틀째 날','열사흘째 날','열나흘째 날','보름째 날','열엿새째 날','열이레째 날','열여드레째 날','열아흐레째 날','스무째 날','스무하루째 날','스무이틀째 날','스무사흘째 날','스무나흘째 날'];
function status(){let S=null;try{S=JSON.parse(localStorage.getItem('tb_save_v2')||localStorage.getItem('tb_save_v1'))}catch(e){}
 if(!S||!S.day){$('tb-msg').textContent='테스터·관리자 기기에서만 열려요. PC는 마우스·방향키, 휴대폰은 터치로 해요.';return}
 if(S.v===1){$('tb-msg').textContent='새 이야기가 첫째 날부터 열려요. 모은 동전과 꾸미기는 그대로 옮겨 드려요.';return}
 $('tb-go').textContent='▶ 텃밭 이어 하기';$('tb-msg').textContent='지금 '+(S.scene==='end'?'1장을 마쳤어요':(DAYN[S.day]||''))+' · 기록은 이 기기에 저장돼요(프로필 복구 코드로 다른 기기에서도 이어 해요).'}
function gate(cb){const m=$('tb-msg');const run=()=>window.nrTester().then(ok=>{if(ok)cb();else m.textContent='아직 테스터 전용이에요. 테스터 프로필이나 관리자 기기에서만 열려요.'});
 if(window.nrTester)return run();const s=document.createElement('script');s.src='/js/tester.js';s.onload=run;s.onerror=()=>{m.textContent='확인 중 문제가 생겼어요. 잠시 뒤 다시 눌러 주세요.'};document.head.appendChild(s)}
async function go(){if(!game){$('tb-go').textContent='불러오는 중…';try{await load()}catch(e){$('tb-msg').textContent='게임을 불러오지 못했어요. 새로고침 후 다시 눌러 주세요.';$('tb-go').textContent='▶ 텃밭으로 가기';return}
  game=TeotbatGame.boot({onExit:()=>{status();if(window.Bonus)Bonus.render()}})}
 game.open();try{window.nrPlay&&nrPlay('teotbat')}catch(e){}}
$('tb-go').addEventListener('click',()=>{$('tb-msg').textContent='확인 중…';gate(go)});
try{status()}catch(e){}
/* 사이트 머리줄: 저장은 행동마다 바로 되니 나가도 잃는 것 없음 */
window.__pgBusy=()=>false;
})();
