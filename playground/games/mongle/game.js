(function(){
const $=id=>document.getElementById(id);let game=null,loading=null;
const js=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
function load(){if(window.MongleGame)return Promise.resolve();if(loading)return loading;loading=js('/js/mongle-art.js').then(()=>js('/js/mongle.js')).catch(e=>{loading=null;throw e});return loading}
// 페이지 상태 줄: 저장값(mg_save_v1)으로 계산 — 닫은 뒤에도, 새로고침 뒤에도 같은 내용
const KDAY=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const BR={power:'든든 도토리',wise:'반짝 별꽃',heart:'포근 하트'};
function status(bye){
 let S=null;try{S=JSON.parse(localStorage.getItem('mg_save_v1'))}catch(e){}
 if(!S||!S.born){$('mg-msg').textContent='';return}
 const lv=S.lv||1,st=lv>=12?(BR[S.branch]||'어른'):lv>=5?'꼬마':lv>=2?'새싹':'씨앗',d=KDAY();
 const wn=S.wd&&S.wd.d===d?S.wd.n||0:0,cr=S.care&&S.care.d===d?S.care:{};
 const cn=['pat','feed','walk','cook','deco'].filter(k=>cr[k]).length;
 const left=S.walk?S.walk.e-Date.now():0,mm=Math.ceil(left/60000),ht=mm>=60?Math.floor(mm/60)+'시간'+(mm%60?' '+mm%60+'분':''):mm+'분';
 let w;if(S.walk)w=left>0?'산책 중 · '+ht+' 뒤 돌아와요':'산책에서 돌아왔어요(맞이해 주세요)';else w=lv<2?'싹이 나면 산책 가요':wn>=3?'오늘 산책 다 했어요 · 내일 산책 3번':'산책 '+Math.max(0,3-wn)+'번 남음';
 $('mg-msg').textContent=(bye?'몽글이: "'+bye+'" — ':'')+'몽글이 Lv.'+lv+' '+st+' · '+w+' · 오늘 돌보기 '+cn+'/5';
}
let bye='';
function boot(){if(game)return game;game=MongleGame.boot({bonus:window.Bonus,onExit:r=>{$('mg-go').textContent='▶ 아지트 다시 열기';if(window.Bonus)Bonus.render();bye=r&&r.bye||'';status(bye)}});return game}
async function go(){
 if(!game){$('mg-go').textContent='불러오는 중…';try{await load()}catch(e){$('mg-msg').textContent='게임을 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.';$('mg-go').textContent='▶ 아지트 열기';return}boot()}game.open();
 // 5락실 게임별 판 수(2026-12-05 BK): 키우기 게임이라 '판' 끝이 없어서 아지트를 연 번 = 1판으로 센다(같은 게임 3초 안 중복은 안 셈)
 try{window.nrPlay&&nrPlay('mongle')}catch(e){}}
$('mg-cab').onclick=go;
// 새로고침 뒤에도 저장이 있으면 '다시 열기' · 상태 줄은 30초마다(게임이 열려 있는 동안 포함) 새로 계산
try{const S=JSON.parse(localStorage.getItem('mg_save_v1'));if(S&&S.born)$('mg-go').textContent='▶ 아지트 다시 열기'}catch(e){}
try{status()}catch(e){}
setInterval(()=>{try{status(bye)}catch(e){}},30000);
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy=()=>false; /* 키우기 게임: 판이 없고 저장은 바로바로(나가도 잃는 것 없음) */
})();
