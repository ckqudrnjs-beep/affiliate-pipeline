// 투표 수는 na/nb 에 둔다(예전엔 선택지 글자 a/b 를 숫자로 덮어써서 버튼에 숫자가 보였음, 2026-11-14 수정)
Object.defineProperty(window,'__toastTop',{configurable:true,get:()=>(document.fullscreenElement||document.documentElement.classList.contains('lsm'))?true:4}); /* 사이트 알림: 가로 꽉 채우기는 오른쪽 위 작게, 세로·PC 는 머리띠 위(4px) 한 줄 → 끝 화면 버튼을 안 덮음(비평 1라운드) */
const $=id=>document.getElementById(id);let qs=[],i=0,score=0,busy=false,lockT=0,lockTm=0,log=[],endT=[],fresh=0;
// 2026-11-14 디자인 개편: 분홍·하늘 카드 대결, 비율 차오름·왕관·효과음. 문제·채점 규칙은 그대로.
/* 2026-12-13 3라운드 뒤 다듬기: 달인 끝 화면에만 .top(금색 점수·반짝이, 겉모습만), 입력 잠금 동안 카드 살짝 어둡게(.lock, 잠금 시간은 그대로). */
/* 2026-12-13 감독관 지적: '같은 문제 다시 풀기'를 누르면 불러오는 동안 앞 판 머리줄(10 / 10·점·정답 수)을 비운다(겉모습만), 화면이 숨겨지면 소리 장치 쉼. */
// 2026-12-13 비평 2라운드: 새 판 첫 문제에도 입력 잠금(다시 풀기·다시 시도 뒤 0.5초), 질문 글 해시로 카드마다 무늬·색 기울기·기호(코드로 그림), 다시 시도 0.4초 '불러오는 중…'. 채점·출제·등급·서버 호출은 그대로.
// 2026-12-13 비평 1라운드: 탭→뜸(0.26초)→판정 연출, 50:50 양쪽 밝게, 넘김 전환+0.35초 잠금, 키(←/→·1/2), 끝 화면(점수 차오름·등급 도장·문제별 결과·다시 하기). 채점·출제·등급 기준·서버 호출은 그대로.
let A=null;const ac=()=>{if(!A){const C=window.AudioContext||window.webkitAudioContext;if(C)try{A=new C()}catch(e){}}if(A&&A.state!=='running')A.resume()};
document.addEventListener('visibilitychange',()=>{if(!A)return;try{if(document.hidden)A.suspend();else A.resume()}catch(e){}}); /* 감독관 지적: 화면이 숨겨지면 소리 장치를 쉬게, 돌아오면 다시 */
const tone=(f,d,a,t,dl)=>{if(!A)return;const s=A.currentTime+(dl||0),o=A.createOscillator(),g=A.createGain();o.type=t||'triangle';o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(a,s+.005);g.gain.exponentialRampToValueAtTime(.0005,s+d);o.connect(g);g.connect(A.destination);o.start(s);o.stop(s+d+.02)};
const buzz=p=>{try{if(navigator.vibrate)navigator.vibrate(p)}catch(e){}};
const again=(el,c)=>{el.classList.remove(c);void el.offsetWidth;el.classList.add(c)};
const esc=t=>String(t).replace(/[<>&]/g,'');
const VOTE='/archive#vs'; // 밸런스게임 메뉴의 '오늘의 밸런스게임' 투표 칸(build.py id="vs")
const CROWN='<svg viewBox="0 0 58 42" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="mjcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6b8"/><stop offset=".55" stop-color="#ffd23f"/><stop offset="1" stop-color="#e08a00"/></linearGradient></defs><path d="M6 34 L3 11 L17 22 L29 4 L41 22 L55 11 L52 34 Z" fill="url(#mjcg)" stroke="#8a5200" stroke-width="2" stroke-linejoin="round"/><rect x="6" y="32" width="46" height="8" rx="3" fill="#ffc21a" stroke="#8a5200" stroke-width="2"/><path d="M10 31 L8 16 L17 24 L29 8" fill="none" stroke="#ffffffaa" stroke-width="2" stroke-linecap="round"/><circle cx="29" cy="4.500" r="3.500" fill="#ff5fae" stroke="#8a5200" stroke-width="1.500"/><circle cx="3.500" cy="11" r="3" fill="#5fe9ff" stroke="#8a5200" stroke-width="1.500"/><circle cx="54.500" cy="11" r="3" fill="#5fe9ff" stroke="#8a5200" stroke-width="1.500"/><circle cx="29" cy="36" r="2.500" fill="#ff5fae"/><circle cx="16" cy="36" r="2" fill="#fff"/><circle cx="42" cy="36" r="2" fill="#fff"/></svg>';
const BOXSVG=p=>'<svg viewBox="0 0 132 108" aria-hidden="true"><defs><linearGradient id="mjb1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8cc6"/><stop offset="1" stop-color="#a3126a"/></linearGradient><linearGradient id="mjb2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfd6ff"/></linearGradient></defs>'+p+'<path d="M24 52 L108 52 L102 100 Q101 104 97 104 L35 104 Q31 104 30 100 Z" fill="url(#mjb1)" stroke="#4d0631" stroke-width="3" stroke-linejoin="round"/><path d="M18 42 Q18 38 22 38 L110 38 Q114 38 114 42 L114 52 L18 52 Z" fill="#ffb0d8" stroke="#4d0631" stroke-width="3" stroke-linejoin="round"/><rect x="44" y="43" width="44" height="5" rx="2.500" fill="#2a0420"/><path d="M30 58 L36 98" stroke="#ffffff66" stroke-width="4" stroke-linecap="round"/><circle cx="66" cy="78" r="13" fill="#00000033" stroke="#ffd23f" stroke-width="3"/></svg>';
const EMPTYSVG=BOXSVG('<g class="pp"><path d="M50 6 L84 6 L84 44 L50 44 Z" fill="url(#mjb2)" stroke="#4d3b8a" stroke-width="3" stroke-linejoin="round"/><path d="M57 24 L64 31 L77 16" fill="none" stroke="#22b8e6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>').replace('</svg>','<path d="M61 73 Q61 68 66 68 Q71 68 71 73 Q71 76 66 78 L66 81" fill="none" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/><circle cx="66" cy="86" r="1.800" fill="#ffd23f"/></svg>');
const FAILSVG=BOXSVG('<g class="wv" fill="none" stroke="#5fe9ff" stroke-width="4" stroke-linecap="round"><path d="M44 22 Q66 2 88 22"/><path d="M52 30 Q66 18 80 30"/></g><path d="M48 6 L84 34" stroke="#ff4d6d" stroke-width="5" stroke-linecap="round"/>').replace('</svg>','<path d="M60 72 L72 84 M72 72 L60 84" stroke="#ffd23f" stroke-width="3.500" stroke-linecap="round"/></svg>');
/* 카드 그림: 선택지 글에서 뽑은 해시로 무늬 6종·색 기울기·기호 8종이 정해진다(같은 글 = 늘 같은 카드). 겉모습만, 채점과 무관 */
const hsh=t=>{let h=2166136261;for(let k=0;k<t.length;k++){h^=t.charCodeAt(k);h=Math.imul(h,16777619)}return h>>>0};
const GLY=['M12 1 L15 9 L23 9 L16.500 14 L19 22 L12 17 L5 22 L7.500 14 L1 9 L9 9 Z','M12 21 C2 13 2 4 8 4 C10.500 4 12 6 12 7.500 C12 6 13.500 4 16 4 C22 4 22 13 12 21 Z','M14 1 L4 13 L11 13 L9 23 L20 10 L13 10 Z','M12 1 L22 12 L12 23 L2 12 Z','M16 2 A10 10 0 1 0 22 16 A8 8 0 0 1 16 2 Z','M12 2 L22 20 L2 20 Z','M9 2 H15 V9 H22 V15 H15 V22 H9 V15 H2 V9 H9 Z','M12 2 A10 10 0 1 0 12.010 2 Z M12 7 A5 5 0 1 1 11.990 7 Z'];
const art=(txt,side)=>{const h=hsh(txt+'|'+side),p=h%6,g=(h>>>3)%8,an=(h>>>6)%360,x=20+(h>>>9)%60,y=15+(h>>>12)%50,hue=(side==='a'?[275,292,318,340,8,24]:[158,176,198,222,238,256])[(h>>>15)%6],ta=120+(h>>>18)%120,w='#ffffff';
 const pat=[
  'repeating-linear-gradient('+(an%180)+'deg,'+w+'1c 0 9px,transparent 9px 24px)',
  'radial-gradient('+w+'30 2.500px,transparent 3px) '+(h%9)+'px '+(h%7)+'px/19px 19px',
  'repeating-radial-gradient(circle at '+x+'% '+y+'%,'+w+'1a 0 4px,transparent 4px 22px)',
  'linear-gradient(45deg,'+w+'14 25%,transparent 25% 75%,'+w+'14 75%) 0 0/30px 30px,linear-gradient(45deg,'+w+'14 25%,transparent 25% 75%,'+w+'14 75%) 15px 15px/30px 30px',
  'repeating-conic-gradient(from '+an+'deg at '+x+'% '+y+'%,'+w+'18 0 9deg,transparent 9deg 24deg)',
  'linear-gradient(135deg,'+w+'18 25%,transparent 25%) -15px 0/30px 30px,linear-gradient(225deg,'+w+'18 25%,transparent 25%) -15px 0/30px 30px'][p];
 const gl=(cls,rot)=>'<svg class="'+cls+'" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate('+rot+'deg)"><path fill-rule="evenodd" d="'+GLY[g]+'"/></svg>';
 return'<span class="bg" style="background:linear-gradient('+ta+'deg,hsla('+hue+',95%,62%,.55),transparent 62%),'+pat+'">'+gl('g1',(h>>>21)%50-25)+gl('g2',(h>>>24)%70-35)+gl('g3',(h>>>26)%60-30)+'</span>'};
const card=(el,txt,k)=>{const sd=el.id==='ba'?'a':'b';el.className='mj-c '+sd;el.innerHTML=art(txt,sd)+'<span class="sh"></span><kbd class="key">'+k+'</kbd><span class="tag">내 선택</span><span class="cr">'+CROWN+'</span><span class="tx">'+esc(txt)+'</span><span class="ft"><b class="pc">?</b><span class="ga"><i class="fill"></i></span></span>'};
const dots=(el,n)=>{el.innerHTML='<i></i>'.repeat(n)};
function blank(kind){['top','qq','vs','msg','kh'].forEach(k=>$(k).hidden=true);const e=$('em');e.hidden=false;
 if(kind==='fail'){e.innerHTML=FAILSVG+'<h3>표를 불러오지 못했어요</h3><p>인터넷 연결이 잠깐 끊겼거나 서버가 응답하지 않았어요.<br>잠시 뒤 다시 시도해 주세요.</p><button class="mj-b" type="button" id="retry">다시 시도</button>';$('retry').onclick=()=>{const b=$('retry');if(b.disabled)return;b.disabled=true;b.classList.add('ld');b.textContent='불러오는 중…';fresh=1;init(400)}}
 else e.innerHTML=EMPTYSVG+'<h3>아직 표가 모인 질문이 없어요</h3><p>20표 이상 모인 지난 질문이 생기면 문제가 열려요.<br>먼저 투표해 보세요.</p><a class="mj-b c" href="'+VOTE+'">오늘 질문 투표하러 가기</a>'}
async function init(wait){let c={},fail=false;const w=wait?new Promise(r=>setTimeout(r,wait)):0; /* wait: 다시 시도는 누른 것이 보이게 최소 0.4초 '불러오는 중…' */
 if(!wait){$('em').hidden=true;$('msg').hidden=false;$('msg').className='mj-msg';$('msg').textContent='표를 불러오는 중…'}
 try{const r=await fetch('/api/vote?ids='+POOL.map(q=>q.id).join(','));if(!r.ok)fail=true;c=await r.json()}catch(e){fail=true;c={}}
 if(!c||typeof c!=='object')c={};if(w)await w;
 qs=POOL.filter(q=>c[q.id]&&(c[q.id].a+c[q.id].b)>=20).map(q=>Object.assign({},q,{na:c[q.id].a,nb:c[q.id].b})).slice(0,10);
 if(!qs.length){blank(fail?'fail':'empty');if(wait&&fail&&$('retry'))again($('retry'),'nope');return}
 $('em').hidden=true;$('msg').hidden=false;i=0;score=0;log=[];['top','qq','vs','kh'].forEach(k=>$(k).hidden=false);dots($('dots'),qs.length);show()}
function show(){busy=false;if(i>=qs.length){finish();return}
 const q=qs[i],v=$('vs'),bx=$('box');$('prog').textContent=(i+1)+' / '+qs.length;$('scr').textContent='정답 '+score;card($('ba'),q.a,'←');card($('bb'),q.b,'→');$('msg').textContent='';$('msg').className='mj-msg';
 bx.classList.remove('rv','fx-ok','fx-no','fx-tie');v.classList.remove('out');[...$('dots').children].forEach((d,k)=>{if(k===i)d.className='cur'});
 // 문제마다 무대 빛의 자리가 바뀐다(넘어간 것이 보이게)
 $('bm1').style.transform='translate('+(i%5)*26+'%,'+(i%2)*10+'%)';$('bm2').style.transform='translate('+-(i%5)*26+'%,'+-(i%3)*8+'%)';
 again(v,'in');const lk=i>0?350:fresh?500:250;lockT=performance.now()+lk;fresh=0;v.classList.add('lock');clearTimeout(lockTm);lockTm=setTimeout(()=>v.classList.remove('lock'),lk)} /* 새 문제가 뜬 뒤 0.35초는 입력 잠금: 앞 문제에 누른 늦은 탭이 새 문제에 들어가지 않게. 새 판 첫 문제도 잠근다('같은 문제 다시 풀기'·'다시 시도' 두 번 탭이 1번 답으로 들어가던 문제, 그 뒤 0.5초) */
function pick(o){if(busy||i>=qs.length||performance.now()<lockT)return;busy=true;ac();const q=qs[i],t=q.na+q.nb,tie=q.na===q.nb;let pa=Math.round(q.na/t*100);if(!tie&&pa===50)pa=q.na>q.nb?51:49;/* 근소한 차이가 50:50 으로 보이지 않게 */const win=tie?o:(q.na>q.nb?'a':'b');const ok=o===win;if(ok)score++;
 const A_=$('ba'),B_=$('bb'),P=o==='a'?A_:B_,bx=$('box'),n=i;log.push({o,ok,tie,pa});
 // 1) 누른 즉시: 눌림 + 틱 + 짧은 진동
 P.classList.add('pick','down');tone(1320,.05,.09,'square');buzz(8);
 // 2) 뜸 0.26초: 비율 띠가 차오르고 숫자가 세어 오른다
 bx.classList.add('rv');const t0=performance.now(),D=260,prs=[[A_,pa],[B_,100-pa]];prs.forEach(([el,v])=>{el.querySelector('.fill').style.width=v+'%'});
 [660,784,932].forEach((f,k)=>tone(f,.05,.035,'sine',.04+k*.07));
 const step=()=>{const p=Math.min(1,(performance.now()-t0)/D);if(n!==i-1)return;prs.forEach(([el,v])=>{const pc=el.querySelector('.pc');if(pc)pc.textContent=Math.round(v*p)+'%'});if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step);
 // 3) 판정 순간
 setTimeout(()=>{prs.forEach(([el,v])=>{el.querySelector('.pc').textContent=v+'%'});P.classList.remove('down');
  if(tie){A_.classList.add('win');B_.classList.add('win')}else{(win==='a'?A_:B_).classList.add('win');(win==='a'?B_:A_).classList.add('dim')}
  const m=$('msg');m.textContent=tie?'반반! 둘 다 정답':ok?'정답! 사람들 마음을 읽었어요':'땡! 사람들은 반대쪽';m.className='mj-msg '+(tie?'tie':ok?'ok':'no');
  const d=$('dots').children[n];if(d){d.className=ok?'ok':'no';again(d,'pop')}
  bx.style.setProperty('--fx',o==='a'?'26%':'74%');
  if(ok){$('scr').textContent='정답 '+score;again($('scr'),'bump');again(P,'pop');if(tie)again(o==='a'?B_:A_,'pop');again(bx,tie?'fx-tie':'fx-ok');
   if(tie)[659,784,988,1319].forEach((f,k)=>tone(f,.2,.1,'triangle',k*.06));else{[784,1047].forEach((f,k)=>tone(f,.18,.12,'triangle',k*.07));tone(1568,.22,.05,'sine',.14)}buzz(22)}
  else{again(P,'bad');again(bx,'fx-no');tone(196,.3,.12,'sawtooth');tone(147,.34,.1,'sawtooth',.09);buzz([28,40,28])}
 },D);
 i++;setTimeout(()=>{$('vs').classList.add('out')},1520);setTimeout(show,1700)}
function finish(){if(window.Bonus)Bonus.played('majority');const n=qs.length,e=$('end'),r=score/n;$('box').hidden=true;e.hidden=false;e.classList.remove('open','slam','top');$('res').textContent=score+' / '+n+' 정답';
 const tierTxt=r>=.9?'🏆 민심 읽는 달인':r>=.7?'눈치 백단':r>=.5?'반반 무난':'나만의 길을 가는 편',tn=r>=.9?3:r>=.7?2:r>=.5?1:0;
 const st=$('tier');st.textContent=tierTxt;st.className='mj-st t'+tn;$('ls').hidden=true;$('rv2').hidden=true;$('rv').setAttribute('aria-expanded','false');$('rvt').textContent='문제별 결과 보기 ▾';$('bs').style.opacity=.35;
 dots($('edots'),n);const big=$('big'),set=v=>{big.innerHTML='<b>'+v+'</b> / '+n};set(0);endT.forEach(clearTimeout);endT=[];const at=(f,ms)=>endT.push(setTimeout(f,ms));
 // 0~0.8초: 점수가 차오르고 점이 하나씩 켜진다
 const gap=score?Math.min(90,700/score):0;for(let k=1;k<=score;k++)at(()=>{set(k);again(big.firstChild,'t');tone(440*Math.pow(1.0905,k),.07,.07,'square')},120+k*gap);
 log.forEach((l,k)=>at(()=>{const d=$('edots').children[k];if(d){d.className=l.ok?'ok':'no';again(d,'pop')}},100+k*60));
 // 약 1초: 등급 도장 + 등급마다 다른 소리
 at(()=>{set(score);again(st,'on');again(e,'slam');e.classList.toggle('top',tn===3);tone(110,.16,.16,'sine');buzz(tn>=2?[20,40,30]:18);$('bs').style.opacity=1;
  const S=[[392,330,392,523],[523,659,784],[523,659,784,1047],[523,659,784,1047,1319,1568]][tn];S.forEach((f,k)=>tone(f,tn===3&&k>3?.4:.22,.12,'triangle',.06+k*.085));if(tn===3)tone(2093,.5,.05,'sine',.6)},Math.max(420,120+score*gap+240))}
function review(){const l=$('ls'),open=l.hidden;if(open&&!l.innerHTML)l.innerHTML=qs.map((q,k)=>{const g=log[k];if(!g)return'';const pb=100-g.pa,wa=g.tie||q.na>q.nb,wb=g.tie||q.nb>q.na,row=(txt,p,w,me)=>'<span'+(w?' class="m"':'')+'><u>'+esc(txt)+'</u>'+(me?'<s>내 선택</s>':'')+'<em>'+p+'%</em></span>';
  return'<li class="'+(g.ok?'ok':'no')+'"><b>'+(k+1)+'<small>'+(g.tie?'반반':g.ok?'정답':'땡')+'</small></b><div>'+row(q.a,g.pa,wa,g.o==='a')+row(q.b,pb,wb,g.o==='b')+'</div></li>'}).join('');
 l.hidden=!open;$('rv2').hidden=!open;$('end').classList.toggle('open',open);$('rv').setAttribute('aria-expanded',open?'true':'false');$('rvt').textContent=open?'문제별 결과 접기 ▴':'문제별 결과 보기 ▾';if(open)l.scrollIntoView({block:'nearest',behavior:'smooth'})}
$('ba').onclick=()=>pick('a');$('bb').onclick=()=>pick('b');$('rv').onclick=review;$('rv2').onclick=()=>{review();$('end').scrollIntoView({block:'center'});$('rv').focus({preventScroll:true})};
$('again').onclick=()=>{ac();fresh=1;endT.forEach(clearTimeout);endT=[];$('ls').innerHTML='';$('end').hidden=true;$('box').hidden=false;$('vs').hidden=true;$('prog').textContent='';$('scr').textContent='';dots($('dots'),0);init();$('box').scrollIntoView({block:'nearest'})};
// PC 키: ←/→ 또는 1/2. 게임 칸이 화면에 절반 이상 보일 때만, 입력 칸·링크에 초점이 있으면 건드리지 않는다
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;const k=e.key,o=(k==='ArrowLeft'||k==='1')?'a':(k==='ArrowRight'||k==='2')?'b':null;if(!o)return;
 const t=e.target;if(t&&t.tagName&&(/^(INPUT|TEXTAREA|SELECT|A)$/.test(t.tagName)||t.isContentEditable))return;const bx=$('box');if(bx.hidden||$('vs').hidden)return;
 const r=bx.getBoundingClientRect(),vis=Math.min(r.bottom,innerHeight)-Math.max(r.top,0);if(vis<r.height/2)return;e.preventDefault();pick(o)});
$('sh').onclick=()=>{const t='5락실 다수결 맞히기 '+$('res').textContent+'\n'+location.href;shareText(t)};init();
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy=()=>{try{return i>0&&$('end').hidden&&!$('vs').hidden}catch(e){return false}};
