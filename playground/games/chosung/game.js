Object.defineProperty(window,'__toastTop',{configurable:true,get:()=>document.fullscreenElement?true:4}); /* window.__toastTop=4 와 같음: 사이트 알림을 오른쪽 위 4px 높이에 작은 한 줄로(세로·PC 는 머리띠 위, 가로는 판 오른쪽 위 구석). 판을 끝낸 순간과 다시 열었을 때 같은 자리(비평 1라운드 10번·2라운드 6번) */
const CH='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';const cho=w=>[...w].map(c=>{const k=c.charCodeAt(0)-44032;return k>=0&&k<11172?CH[Math.floor(k/588)]:c}).join('');
const now=new Date(Date.now()+9*3600e3);const key=now.toISOString().slice(0,10);let seed=+key.replace(/-/g,'');
const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
const cats=Object.keys(WORDS);const set=[];const used=new Set();while(set.length<5){const c=cats[Math.floor(rnd()*cats.length)];const w=WORDS[c][Math.floor(rnd()*WORDS[c].length)];if(!used.has(w)){used.add(w);set.push([c,w])}}
const $=id=>document.getElementById(id);$('day').textContent=key.slice(5).replace('-','월 ')+'일 문제 · 모두 같은 문제를 풀어요';
// 2026-12-13 비평 1라운드: 키캡 타일·입력 중 손맛·눌렸다 켜지는 공개·낱말 5개 결과. 오늘 문제(시드)·채점·저장 값은 그대로.
const kstKey=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10),MD=(+key.slice(5,7))+'월 '+(+key.slice(8))+'일';
let A=null;const ac=()=>{if(!A){const C=window.AudioContext||window.webkitAudioContext;if(C)try{A=new C()}catch(e){}}if(A&&A.state==='suspended')A.resume()};
const tone=(f,d,a,t,dl)=>{if(!A)return;const s=A.currentTime+(dl||0),o=A.createOscillator(),g=A.createGain();o.type=t||'triangle';o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(a,s+.005);g.gain.exponentialRampToValueAtTime(.0005,s+d);o.connect(g);g.connect(A.destination);o.start(s);o.stop(s+d+.02)};
let i=0,res=[],busy=false,fresh=false;const SK='bn_cho_'+key;try{const s=JSON.parse(localStorage.getItem(SK)||'null');if(Array.isArray(s)&&s.length){res=s.slice(0,5);i=res.length}}catch(e){} // 푼 데까지 이어서(새로 고침해도 앞 답 유지)
const ans=$('ans'),coarse=matchMedia('(pointer: coarse)').matches;let touched=false,lit=[],ovr=0,frozen='',comp=false,carry=false;
// 공개 중 입력 잠금: PC 는 readOnly. 터치 기기는 readOnly 로 바꾸면 화면 키보드가 내려갈 수 있어(아이폰) 값만 되돌린다(초점·키보드 유지).
const lock=on=>{frozen=ans.value;ans.classList.toggle('lock',on);ans.setAttribute('aria-readonly',on?'true':'false');if(!coarse)ans.readOnly=on};
function dots(cur,pop){[...$('dots').children].forEach((d,k)=>{d.className=k<res.length?(res[k]?'ok':'no'):k===cur?'on':'';if(k===pop)d.classList.add('pop')})}
function tiles(str){const a=[...str].filter(c=>c!==' ');$('cho').style.setProperty('--n',a.length);$('cho').innerHTML=a.map((c,k)=>'<span class="qz-t" style="--k:'+k+'">'+c+'</span>').join('')}
// 안내 글은 두 자리에 같이 쓴다: 세로 휴대폰은 입력 줄 아래(msg), PC·가로는 타일 줄 바로 아래 가운데 크게(msg2). 보이는 쪽은 CSS 가 고른다.
function say(t,c,html){[['msg','qz-msg'],['msg2','qz-m2']].forEach(([id,cl])=>{const m=$(id);if(html)m.innerHTML=t;else m.textContent=t;m.className=cl;if(c){void m.offsetWidth;m.classList.add(c)}})}
function nudge(){const r=$('row');r.classList.remove('bad');void r.offsetWidth;r.classList.add('bad')}
// 휴대폰: 입력 칸을 누르면 판 윗변을 머리줄 바로 아래로 올려, 키보드가 올라와도 주제·타일·입력·확인이 다 보이게 한다. PC 는 스크롤을 건드리지 않는다.
function snap(el){if(!coarse&&innerWidth>=700)return;el=el||$('qz');if(el.hidden)return;let top=6;const h=document.querySelector('header');if(h&&!document.documentElement.classList.contains('lsm')){const cs=getComputedStyle(h);if(cs.display!=='none'&&/sticky|fixed/.test(cs.position))top=Math.round(h.getBoundingClientRect().height)+6}
 const y=Math.max(0,Math.round(el.getBoundingClientRect().top+scrollY-top));if(Math.abs(scrollY-y)>2)scrollTo(0,y)}
function show(){busy=false;if(i>=5){finish();return}dots(i);$('prog').textContent=(i+1)+' / 5';$('hint').textContent='주제 · '+set[i][0];tiles(cho(set[i][1]));lit=[];ovr=0;carry=comp;ans.value='';lock(false);say('');if(carry)setTimeout(()=>{if(carry&&!busy&&!comp){carry=false;if(ans.value){ans.value='';feel()}}},0);try{ans.focus({preventScroll:true})}catch(e){}if(touched)snap()}
function burst(){const q=$('qz'),b=$('cho').getBoundingClientRect(),o=q.getBoundingClientRect(),C=['#ffd23f','#22d3ee','#ff3d9a','#b06bff','#ffffff'];for(let k=0;k<28;k++){const e=document.createElement('i');e.className='qz-cf';e.style.background=C[k%5];e.style.left=(b.left-o.left+b.width*(.2+Math.random()*.6))+'px';e.style.top=(b.top-o.top+b.height*.5)+'px';e.style.setProperty('--dx',(Math.random()*340-170)+'px');e.style.setProperty('--dy',(Math.random()*-170-10)+'px');e.style.setProperty('--r',(Math.random()*720-360)+'deg');q.appendChild(e);setTimeout(()=>e.remove(),950)}}
// 입력 중 손맛: 친 글자의 초성이 그 자리 초성과 같으면 타일에 불 + 딸깍, 다르면 흐리게, 글자 수가 넘치면 입력 줄이 흔들림
function feel(){if(busy||i>=5)return;const v=[...ans.value.replace(/\s/g,'')],t=[...cho(set[i][1])],ts=$('cho').children;
 t.forEach((c,k)=>{const st=k<v.length?(cho(v[k])===c?1:2):0;if(st===lit[k]||!ts[k])return;lit[k]=st;ts[k].classList.toggle('hit',st===1);ts[k].classList.toggle('miss',st===2);if(st===1)tone(620+k*90,.06,.06,'triangle')});
 const over=v.length>t.length;if(over&&v.length!==ovr){nudge();tone(150,.08,.05,'square')}ovr=over?v.length:0}
function reveal(w,ok){const ts=[...$('cho').children];[...w].forEach((c,k)=>{const e=ts[k];if(!e)return;setTimeout(()=>{e.className='qz-t dn'},k*90);setTimeout(()=>{e.textContent=c;e.className='qz-t '+(ok?'ok':'no')},k*90+110);if(ok)tone(523*Math.pow(1.122,k*2),.12,.1,'triangle',(k*90+110)/1000)});return (w.length-1)*90+110}
function answer(skip){if(busy||i>=5)return;ac();const v=ans.value.replace(/\s/g,'');
 if(!skip&&!v){nudge();say('낱말을 입력해 주세요 · 모르면 모르겠어요','tip');tone(190,.08,.06,'square');return}
 busy=true;lock(true);const w=set[i][1].replace(/\s/g,''),ok=!skip&&v===w;res.push(ok?1:0);const T=reveal(w,ok);
 if(ok){say('정답!','ok');setTimeout(()=>{burst();[784,1047,1319].forEach((f,k)=>tone(f,.2,.1,'triangle',k*.06))},T+60)}
 else{say((skip?'넘겼어요':'아쉬워요')+' · 정답은 <b>'+w+'</b>','no',1);tone(196,.28,.1,'sawtooth');tone(147,.3,.08,'sawtooth',.12);const q=$('qz');q.classList.remove('shake');void q.offsetWidth;q.classList.add('shake')}
 i++;if(i>=5)fresh=true;dots(-1,i-1);try{localStorage.setItem(SK,JSON.stringify(res))}catch(e){};setTimeout(show,ok?1300:1500)}
const tier=n=>n===0&&kstKey()!==key?'다음엔 꼭!':TIER[n]; // 날짜가 이미 바뀌었으면 '내일 다시 도전'을 뺀다('새 문제가 나왔어요'와 같이 나오지 않게)
const TIER=['다음엔 꼭! 내일 다시 도전','몸풀기 완료','감 잡았어요','절반은 넘겼다','초성 고수 · 하나만 더!','오늘의 초성 왕'];
function nextLine(){const e=$('nx');if(kstKey()!==key){const t=tier(res.reduce((a,b)=>a+b,0));if($('tier').textContent!==t)$('tier').textContent=t;if(!$('nw'))e.innerHTML='<button type="button" class="qz-new" id="nw">새 문제가 나왔어요 · 새로 고침</button>'}else e.textContent='내일 0시(한국 시간)에 새 문제가 나와요.'}
function finish(){if(window.Bonus&&fresh&&!finish.d)Bonus.played('chosung');const E=$('end');E.hidden=false;$('qz').hidden=true;document.documentElement.classList.add('qzd');const n=res.reduce((a,b)=>a+b,0),an=fresh&&!finish.d;finish.d=1;
 $('res').textContent='🔤 5락실 초성 퀴즈 · '+MD+' · 5문제 중 '+n+'개';
 $('wl').innerHTML=set.map((s,k)=>'<li class="'+(res[k]?'ok':'no')+'" style="--k:'+k+'"><span class="n">'+(k+1)+'</span><span class="c">'+s[0]+(res[k]?'':'<small>놓침</small>')+'</span><span class="w" style="--n:'+[...s[1]].length+'">'+[...s[1]].map(c=>'<i>'+c+'</i>').join('')+'</span></li>').join('');
 $('tier').textContent=tier(n);nextLine();E.classList.toggle('an',an);const sc=$('sc'),scb=$('scb');scb.classList.remove('pre');
 if(!an){sc.textContent=n;return}
 // 숫자를 세기 전(0~1.5초)에는 점수 줄을 숨긴다(자리는 그대로): 다 맞힌 사람이 '0 / 5'를 먼저 보지 않게
 // 0~2.3초: 낱말이 한 줄씩 뜨며 맞힘/놓침 소리 → 숫자가 하나씩 올라감 → 등급 문구 → 공유 버튼. 몇 개를 맞혔든 마무리 소리가 난다.
 sc.textContent=n?1:0;scb.classList.add('pre');res.forEach((x,k)=>{const t=.15+k*.26;if(x){tone(880,.09,.09,'triangle',t);tone(1319,.12,.07,'triangle',t+.05)}else tone(175,.12,.08,'square',t)});
 const t0=1500;setTimeout(()=>scb.classList.remove('pre'),t0+130);for(let j=1;j<=n;j++){setTimeout(()=>{sc.textContent=j;sc.classList.remove('tick');void sc.offsetWidth;sc.classList.add('tick')},t0+j*130);tone(520+j*90,.07,.08,'triangle',(t0+j*130)/1000)}
 const te=(t0+n*130+180)/1000;(n>=4?[523,659,784,1047,1319]:n>=1?[523,659,784]:[330,262]).forEach((f,k)=>tone(f,n>=4?.25:.2,.1,'triangle',te+k*.08));
 if(touched)setTimeout(()=>snap(E),60)}
setInterval(()=>{if(!$('end').hidden)nextLine()},15000);$('end').addEventListener('click',e=>{if(e.target.id==='nw')location.reload()});
// 버튼을 눌러도 입력 칸의 초점(=휴대폰 키보드)이 유지되게: 누르는 순간의 기본 동작(초점 이동)을 막고, 실행 뒤 바로 입력 칸에 초점
function hold(b,fn){let last=0;const go=()=>{const t=Date.now();if(t-last<350)return;last=t;const was=document.activeElement===ans;fn();if(i<5&&(was||!coarse||b.id==='ok'))try{ans.focus({preventScroll:true})}catch(e){}};
 b.addEventListener('pointerdown',e=>e.preventDefault());b.addEventListener('mousedown',e=>e.preventDefault());
 b.addEventListener('touchstart',e=>{e.preventDefault();b.classList.add('dn')},{passive:false});
 b.addEventListener('touchend',e=>{e.preventDefault();b.classList.remove('dn');const p=e.changedTouches[0],r=b.getBoundingClientRect();if(p&&p.clientX>=r.left-10&&p.clientX<=r.right+10&&p.clientY>=r.top-10&&p.clientY<=r.bottom+10)go()},{passive:false});
 b.addEventListener('touchcancel',()=>b.classList.remove('dn'));b.addEventListener('click',go)}
hold($('ok'),()=>answer(false));hold($('skip'),()=>answer(true));
// Enter: 한글 조합 중(isComposing 또는 keyCode 229)이면 표시만 해 두고 조합이 끝날 때 한 번만 채점. 조합 끝 신호가 안 오는 환경은 0.16초 뒤 한 번. 뒤따라오는 Enter 는 busy 가 막는다.
let pend=0;ans.addEventListener('keydown',e=>{ac();if(!(e.key==='Enter'||e.code==='Enter'||e.code==='NumpadEnter'||e.keyCode===13))return;
 if(e.isComposing||e.keyCode===229){if(!pend){pend=1;setTimeout(()=>{if(pend){pend=0;answer(false)}},160)}return}
 e.preventDefault();if(pend)return;answer(false)});
// 조합 입력 보호(2라운드 9번): 공개 중에 끝난 조합은 값을 공개 전으로 되돌리고(조합 글자는 beforeinput 으로 못 막음), 앞 문제에서 열려 있던 조합이 다음 문제에서 끝나면(carry) 그 글자를 지운다. 새 조합이 시작되면 carry 는 꺼진다.
ans.addEventListener('compositionstart',()=>{comp=true;carry=false});
ans.addEventListener('compositionend',()=>{comp=false;if(pend){pend=0;setTimeout(()=>answer(false),0);return}
 if(busy){const f=frozen;if(ans.value!==f)ans.value=f;setTimeout(()=>{if(busy&&ans.value!==f)ans.value=f},0)}
 else if(carry){carry=false;ans.value='';setTimeout(()=>{if(!busy&&!comp){ans.value='';feel()}},0);feel()}});
ans.addEventListener('beforeinput',e=>{if(busy&&e.cancelable)e.preventDefault()});
ans.addEventListener('input',e=>{if(!e.isComposing)comp=false;if(busy){if(ans.value!==frozen)ans.value=frozen;return}ac();feel();if(touched)snap()});
// 탭 도중에 화면을 움직이면 탭이 취소되므로(초점이 안 감) 누르는 순간엔 표시만 하고, 초점이 간 뒤·탭이 끝난 뒤에 판을 올린다
const snaps=()=>{if(!touched)return;snap();setTimeout(snap,320);setTimeout(snap,700)};ans.addEventListener('pointerdown',()=>{touched=true;ac()});ans.addEventListener('touchstart',()=>{touched=true},{passive:true});
ans.addEventListener('focus',snaps);ans.addEventListener('click',snaps);
const refit=()=>{if(touched&&(document.activeElement===ans||!$('end').hidden))setTimeout(()=>snap($('end').hidden?$('qz'):$('end')),80)};addEventListener('resize',refit);if(window.visualViewport)visualViewport.addEventListener('resize',refit);
$('sh').onclick=()=>{const n=res.reduce((a,b)=>a+b,0);shareText($('res').textContent+'\n'+tier(n)+' · 오늘 문제는 모두 같아요. 몇 개 맞힐 수 있어요?\n'+location.href)};show();
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy=()=>{try{return i>0&&$('end').hidden}catch(e){return false}};
