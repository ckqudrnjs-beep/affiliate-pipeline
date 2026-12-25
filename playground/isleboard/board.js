// 에잇섬 게시판(2026-12-24 BK). 서버는 functions/api/board.js, 화면만 여기. 규칙은 docs/EIGHTSOME_PROGRESS.md 8장
(function(){const $=i=>document.getElementById(i),esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const code=()=>window.Profile&&Profile.nick()&&Profile.code(),post=async b=>{let j={};try{const r=await fetch('/api/board',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});try{j=await r.json()}catch(e){}}catch(e){j={msg:'인터넷 연결을 확인해 주세요.'}}return j};
const CAT={isle:'전체',islenote:'공지',isleq:'질문',islebug:'버그 신고',isleidea:'건의'},CC={islenote:'en',isleq:'eq',islebug:'eb'};   // 한 글자 이름은 사이트 공용 .q 카드와 겹친다
const Q=new URLSearchParams(location.search);let cat=CAT[Q.get('c')]?Q.get('c'):'isle',pg=0,ver=0,fresh='';
const url=p=>history.replaceState(null,'','/board/eightsome'+(p?'?p='+p:cat!=='isle'?'?c='+cat:''));
const ago=t=>{const d=(Date.now()-Date.parse(String(t).replace(' ','T')+(String(t).length<17?':00':'')+'+09:00'))/60000;return !isFinite(d)?esc(t):d<1?'방금':d<60?Math.floor(d)+'분 전':d<1440?Math.floor(d/60)+'시간 전':d<10080?Math.floor(d/1440)+'일 전':esc(String(t).slice(0,10))};
function tabs(){$('eb-tabs').innerHTML=Object.keys(CAT).map(k=>`<button type="button" data-t="${k}" class="${k===cat?'on':''}"${k===cat?' aria-current="true"':''}>${CAT[k]}</button>`).join('')}
$('eb-tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;cat=b.dataset.t;url();tabs();list()};
async function list(more){const my=++ver;if(!more){pg=0;$('eb-more').hidden=true}let j;try{const r=await fetch('/api/board?page='+pg+'&cat='+cat+fresh);j=await r.json();if(!j.list)throw 0}catch(e){if(my===ver&&!more)$('eb-list').innerHTML='<li class="esb-empty">목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</li>';return}
 if(my!==ver)return;const h=j.list.map(p=>`<li><a href="?p=${p.id}" data-p="${p.id}"><span class="esb-t"><span class="esb-c ${CC[p.cat]||''}">${p.pin?'고정 ':''}${CAT[p.cat]||''}</span><b>${esc(p.title)}</b></span><span class="esb-m">${p.done?'<i>해결됨</i>':p.replied?'<i>운영자 답변</i>':''}${p.cn?`<span>댓글 ${p.cn}</span>`:''}${p.up?`<span>나도 그래요 ${p.up}</span>`:''}<span>${esc(p.nick)}</span><span>${ago(p.created)}</span></span></a></li>`).join('');
 if(more)$('eb-list').insertAdjacentHTML('beforeend',h);else $('eb-list').innerHTML=h||'<li class="esb-empty">'+(cat==='islenote'?'아직 공지가 없어요.':'아직 글이 없어요. 첫 글을 남겨 주세요.')+'</li>';$('eb-more').hidden=!j.more;pg++}
$('eb-list').onclick=e=>{const a=e.target.closest('[data-p]');if(!a||e.ctrlKey||e.metaKey)return;e.preventDefault();view(+a.dataset.p)};$('eb-more').onclick=()=>list(true);
const seen=()=>{try{return JSON.parse(LS('nr_bseen')||'{}')||{}}catch(e){return {}}},see=(id,t)=>{const s=seen();s[id]=t||new Date(Date.now()+9*36e5).toISOString().slice(0,19).replace('T',' ');const k=Object.keys(s);if(k.length>80)delete s[k[0]];LS('nr_bseen',JSON.stringify(s))};
async function view(id,stay){const v=$('eb-view'),j=await post({a:'read',id,code:code()});v.hidden=false;if(!stay)url(id);
 if(!j.id){v.innerHTML=`<p>${esc(j.msg||'글을 볼 수 없어요.')}</p><div class="esb-row"><button type="button" class="esb-b" data-x="close">목록으로</button></div><p class="esb-msg"></p>`}
 else{const C=j.cms||[],adm=j.cat==='islenote';if(j.mine)see(id);
 v.innerHTML=`<span class="esb-c ${CC[j.cat]||''}">${CAT[j.cat]||''}</span><h2>${j.secret?'비밀글 · ':''}${esc(j.title)}</h2><div class="esb-m">${j.done?'<i>해결됨</i>':''}<span>${esc(j.nick)}</span><span>${ago(j.created)}</span></div>
 <div class="esb-body">${esc(j.body)}</div>${j.info?`<p class="esb-info">같이 보낸 기기 정보(나와 운영자만 보여요): ${esc(j.info)}</p>`:''}
 ${j.reply?`<div class="esb-ans"><b>운영자 답변</b> <small>${ago(j.replied_at)}</small>\n${esc(j.reply)}</div>`:''}
 <div class="esb-row">${adm?'':`<button type="button" class="esb-b" data-x="up">나도 그래요${j.up?' '+j.up:''}</button>`}${j.mine?`<button type="button" class="esb-b" data-x="done">${j.done?'해결됨 취소':'해결됐어요'}</button><button type="button" class="esb-b" data-x="del">삭제</button>`:adm?'':'<button type="button" class="esb-b" data-x="rep">신고</button>'}<button type="button" class="esb-b" data-x="close">목록으로</button></div>
 <ul class="esb-cm">${C.map(c=>`<li><b>${esc(c.nick)}</b>${c.op?' <span class="esb-c">글쓴이</span>':''} <small>${ago(c.created)}<button type="button" data-c="${c.id}" data-x="${c.mine?'cdel':'crep'}">${c.mine?'삭제':'신고'}</button></small><p>${esc(c.body)}</p></li>`).join('')}</ul>
 ${j.can?(code()?`<label>댓글<textarea id="eb-ct" maxlength="500" style="min-height:76px"></textarea></label><div class="esb-row"><button type="button" class="esb-b go" data-x="cw">댓글 올리기</button></div>`:'<div class="esb-row"><button type="button" class="esb-b" data-x="reg">별명 정하고 댓글 쓰기</button></div>'):''}<p class="esb-msg" role="status"></p>`}
 const say=t=>v.querySelector('.esb-msg').textContent=t||'';
 v.onclick=async e=>{const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x;
  if(x==='close'){v.hidden=true;url();return}
  if(x==='reg'){reg(()=>view(id,1));return}
  if((x==='del'||x==='cdel')&&!confirm('지울까요? 되돌릴 수 없어요.'))return;if((x==='rep'||x==='crep')&&!confirm('이용 지침을 어긴 글로 신고할까요?'))return;
  b.disabled=true;let r;
  if(x==='up'){r=await post({a:'up',id,code:code()});b.disabled=true;if(r.ok)b.textContent='나도 그래요 '+r.up;else say(r.msg);return}
  if(x==='rep'||x==='crep'){r=await post({a:x==='rep'?'report':'creport',id:x==='rep'?id:+b.dataset.c});say(r.msg);return}
  if(x==='done'){r=await post({a:'done',id,code:code(),on:!j.done});fr();list();return view(id,1)}
  if(x==='del'){r=await post({a:'del',id,code:code()});b.disabled=false;if(r.ok){v.hidden=true;url();fr();list()}else say(r.msg||'지우지 못했어요.');return}
  if(x==='cdel'){await post({a:'cdel',id:+b.dataset.c,code:code()});return view(id,1)}
  if(x==='cw'){r=await post({a:'cwrite',id,code:code(),body:$('eb-ct').value});b.disabled=false;if(r.ok){fr();list();return view(id,1)}say(r.msg||'올리지 못했어요.')}};
 if(!stay)v.scrollIntoView({block:'start',behavior:'smooth'})}
const fr=()=>{fresh='&f='+Date.now()};
// 별명만 정하면 바로 쓸 수 있게(게임이 안 열리는 사람도 신고할 수 있어야 함). 저장하는 곳은 프로필 하나
function reg(then){const f=$('eb-form');f.hidden=false;f.innerHTML=`<h2>별명 정하기</h2><p class="esb-info">이메일이나 전화번호는 받지 않아요. 게임 기록도 이 별명으로 저장돼요.</p><label>별명<input type="text" id="eb-n" maxlength="10" placeholder="한글·영문·숫자 2~10자" autocomplete="off"></label><p class="esb-msg" role="status"></p><div class="esb-row"><button type="button" class="esb-b go" data-r="go">정하기</button><button type="button" class="esb-b" data-r="x">취소</button><a class="esb-b" style="display:inline-flex;align-items:center;text-decoration:none" href="/profile">이미 복구 코드가 있어요</a></div>`;f.scrollIntoView({block:'center'});
 f.onclick=async e=>{const b=e.target.closest('[data-r]');if(!b)return;if(b.dataset.r==='x'){f.hidden=true;return}const n=$('eb-n').value.trim(),m=f.querySelector('.esb-msg');if(!nameOk(n)){m.textContent='한글·영문·숫자 2~10자로 써 주세요. 욕설이나 운영자 사칭은 쓸 수 없어요.';return}
  b.disabled=true;const old=LS('nr_nick');let j={};try{if(Profile.setNick('🎮',n))j=await Profile.create()}catch(x){}b.disabled=false;
  if(!j.code){try{if(old)localStorage.setItem('nr_nick',old);else localStorage.removeItem('nr_nick')}catch(x){}m.textContent=j.msg||'지금은 정하지 못했어요. 잠시 뒤 다시 해 주세요.';return}
  const nm=Profile.nick()||n;f.innerHTML=`<h2>${esc(nm.slice(nm.indexOf(' ')+1))} · 복구 코드</h2>${j.back?'<p>이 브라우저에 저장돼 있던 기록을 찾아서 되살렸어요. 별명은 <a href="/profile">프로필</a>에서 바꿀 수 있어요.</p>':''}<p style="font:700 24px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;margin:8px 0">${esc(j.code)}</p><p>다른 기기에서 기록과 글을 이어 볼 때 쓰는 열쇠예요. 화면을 찍거나 적어 두세요. 다른 사람에게는 보여 주지 마세요.</p><div class="esb-row"><button type="button" class="esb-b go" data-r="ok">적어 뒀어요</button></div>`;
  f.onclick=x=>{if(x.target.closest('[data-r=ok]')){f.hidden=true;then&&then()}}}}
// 버그 신고에 붙일 기기 정보: 이 화면에서 읽은 값 + 게임이 남긴 마지막 판 기록(isleDiag). 보내기 전에 그대로 보여 준다
function device(){const u=navigator.userAgent,br=(u.match(/(SamsungBrowser|Whale|Edg|OPR|Firefox|CriOS|Chrome|Version)\/[\d.]+/)||[''])[0].replace('Version','Safari').replace('CriOS','Chrome(iOS)').replace('Edg/','Edge/'),os=/Android [\d.]+/.exec(u)||/(iPhone|iPad)[^;]*; CPU[^;)]*OS [\d_]+/.exec(u)||/Windows NT [\d.]+/.exec(u)||/Mac OS X [\d_.]+/.exec(u)||/CrOS/.exec(u)||/Linux/.exec(u);let g='';
 try{const c=document.createElement('canvas'),x=c.getContext('webgl2')||c.getContext('webgl');if(!x)g='3D 그래픽 못 씀';else{const e=x.getExtension('WEBGL_debug_renderer_info');g=String(x.getParameter(e?e.UNMASKED_RENDERER_WEBGL:x.RENDERER));const l=x.getExtension('WEBGL_lose_context');if(l)l.loseContext()}}catch(e){}
 const a=[(os?os[0]:'').replace(/_/g,'.'),br,/KAKAOTALK|Instagram|NAVER\(inapp|FBAN|FBAV/i.test(u)?'앱 안에서 엶':'',`화면 ${innerWidth}x${innerHeight}@${Math.round((window.devicePixelRatio||1)*10)/10}`,navigator.deviceMemory?'메모리 '+navigator.deviceMemory+'GB':'',navigator.hardwareConcurrency?'코어 '+navigator.hardwareConcurrency:'',g.slice(0,120)].filter(Boolean);
 try{const d=JSON.parse(LS('isleDiag')||'null');if(d&&d.x)a.push('마지막 판('+ago(d.t)+'): '+String(d.x).slice(0,320))}catch(e){}return a.join(' · ').slice(0,690)}
function write(){const f=$('eb-form');if(!code()){reg(write);return}f.hidden=false;const d=device(),k=cat==='islebug'||cat==='isleidea'?cat:'isleq';
 f.innerHTML=`<h2>글쓰기</h2><p class="esb-info">${esc(Profile.nick())} 이름으로 올라가요.</p><label>종류<select id="eb-c"><option value="isleq">질문</option><option value="islebug">버그 신고</option><option value="isleidea">건의</option></select></label><label>제목<input type="text" id="eb-t" maxlength="40" autocomplete="off"></label><label>내용<textarea id="eb-b" maxlength="1000"></textarea></label>
 <label class="ck" id="eb-dl"><input type="checkbox" id="eb-d" checked> 기기 정보 같이 보내기(나와 운영자만 보여요)</label><p class="esb-info" id="eb-dt">${esc(d)}</p><label class="ck"><input type="checkbox" id="eb-s"> 비밀글(나와 운영자만 보기)</label><p class="esb-msg" role="status"></p><div class="esb-row"><button type="button" class="esb-b go" data-r="go">올리기</button><button type="button" class="esb-b" data-r="x">취소</button></div>`;
 const c=$('eb-c'),H={isleq:'궁금한 것을 적어 주세요.',islebug:'무엇을 하던 중이었는지, 몇 판째였는지, 어떻게 보였는지 적어 주세요.',isleidea:'이렇게 바뀌면 좋겠다는 점을 적어 주세요.'};c.value=k;const up=()=>{const b=c.value==='islebug';$('eb-dl').hidden=$('eb-dt').hidden=!b;$('eb-b').placeholder=H[c.value]};c.onchange=up;up();f.scrollIntoView({block:'start',behavior:'smooth'});
 f.onclick=async e=>{const b=e.target.closest('[data-r]');if(!b)return;if(b.dataset.r==='x'){if(($('eb-t').value||$('eb-b').value)&&!confirm('쓰던 글을 지울까요?'))return;f.hidden=true;return}
  b.disabled=true;const j=await post({a:'write',code:code(),cat:c.value,title:$('eb-t').value,body:$('eb-b').value,secret:$('eb-s').checked,info:c.value==='islebug'&&$('eb-d').checked?d:''});b.disabled=false;
  if(!j.ok){f.querySelector('.esb-msg').textContent=j.msg||'올리지 못했어요. 잠시 뒤 다시 해 주세요.';return}f.hidden=true;see(j.id);fr();list();mine();view(j.id)}}
$('eb-w').onclick=write;
// 내 글에 새 답·댓글이 달렸는지
async function mine(){if(!code())return;const j=await post({a:'mine',code:code()}),s=seen(),A=(j.list||[]).filter(p=>/^isle/.test(p.cat));$('eb-mine').hidden=!A.length;$('eb-my').innerHTML=A.map(p=>`<li><a href="?p=${p.id}" data-p="${p.id}"><span class="esb-t"><span class="esb-c ${CC[p.cat]||''}">${CAT[p.cat]||''}</span><b>${esc(p.title)}</b></span><span class="esb-m">${p.done?'<i>해결됨</i>':p.replied?'<i>운영자 답변</i>':''}${p.cn?`<span>댓글 ${p.cn}</span>`:''}<span>${ago(p.created)}</span></span></a></li>`).join('');$('eb-my').onclick=$('eb-list').onclick;const N=(j.list||[]).filter(p=>p.last&&(!s[p.id]||s[p.id]<p.last));if(!N.length)return;$('eb-new').hidden=false;$('eb-new').innerHTML=`<span>내 글에 새 답이 있어요: ${N.slice(0,3).map(p=>`<a href="?p=${p.id}" data-p="${p.id}">${esc(p.title)}</a>`).join(', ')}</span>`;$('eb-new').onclick=e=>{const a=e.target.closest('[data-p]');if(!a)return;e.preventDefault();$('eb-new').hidden=true;view(+a.dataset.p)}}
tabs();list();mine();const p=+Q.get('p');if(p)view(p);else if(Q.get('w'))setTimeout(write,60)})();
