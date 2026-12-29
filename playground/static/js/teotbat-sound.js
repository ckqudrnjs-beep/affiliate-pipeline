/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 할머니 텃밭 — 소리. 음원 파일 없이 전부 여기서 만든다(가락도 이 파일에서 새로 지음). teotbat-art.js 의 SND 를 그 자리에서 갈아 끼운다.
   길: 손소리·말소리·배경음·바깥소리 → 눌러 주는 칸(limiter) → 천장(ceil) → 음소거 손잡이(master)
   쓰는 법: SND.sfx(이름,세기) · SND.cue(이야기 신호) · SND.voice(사람,멀리,글자) · SND.story(step) · SND.bgm(켬,곡) · SND.tick()
   배경음은 SND.scene() 이 알려 주는 {mode,f,sky,hush,day,end,sc} 를 보고 스스로 고른다. hush 면 배경·바깥소리가 모두 멎는다(11일·23일)
   날이 갈수록 악기가 한 겹씩 는다(6·12·18일). 11·19·23일 밤과 24일 마루·점심은 피리 하나만 남고, 1장 끝은 끝 가락이 돌 때마다 잦아든다.
   크기는 tools 없이 OfflineAudioContext 로 잰 값에 맞춰 LV 표에서 고른다(재는 법·표: 5raksil-farm/소리-점검.md) */
(function(){'use strict';
const SND=window.TBArt&&window.TBArt.SND;if(!SND)return;
const CEIL=.86,VOL=.7,BUS={sfx:1.55,vox:2.1,bgm:.36,amb:.42},rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
SND.vox=0;SND.scene=null;SND.stat={play:0,skip:0};
let live=[],last={},bus=null,cur='',amb={},lastVox=0,tel=0,hushed=false,outN=null,ng={},rec={},voxF=0,voxT=-9,lp=null;
const now=()=>SND.ctx.currentTime;

// ───────── 길 놓기. 시험할 때는 OfflineAudioContext 를 넣는다
SND.build=function(c){SND.ctx=c;live=[];last={};cur='';amb={};hushed=false;lastVox=-9;ng={};rec={};outN=null;voxT=-9;
 const G=v=>{const g=c.createGain();g.gain.value=v;return g},mix=G(1),lim=c.createDynamicsCompressor(),cl=c.createWaveShaper(),N=2049,cv=new Float32Array(N);
 lim.threshold.value=-15;lim.knee.value=8;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.14;
 for(let i=0;i<N;i++){const x=i/(N-1)*2-1,a=Math.abs(x);cv[i]=Math.sign(x)*(a<.6?a:.6+(CEIL-.6)*Math.tanh((a-.6)/(CEIL-.6)))}
 cl.curve=cv;SND.master=G(SND.muted?0:VOL);mix.connect(lim);lim.connect(cl);cl.connect(SND.master);SND.master.connect(c.destination);
 bus={mix};for(const k in BUS){bus[k]=G(BUS[k]);bus[k].connect(mix)}
 bus.duck=G(1);bus.duck.connect(bus.bgm);SND.bgmG=G(0);SND.bgmG.connect(bus.duck);
 const len=c.sampleRate*3|0,b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);let s=1;for(let i=0;i<len;i++){s=(s*16807)%2147483647;d[i]=s/1073741823-1}for(let i=0;i<2000;i++){const q=i/2000;d[len-2000+i]=d[len-2000+i]*(1-q)+d[i]*q}SND.noiseBuf=b;return c};
SND.init=function(){if(SND.ctx)return;try{const A=window.AudioContext||window.webkitAudioContext;SND.build(new A())}catch(e){SND.ctx=null}};
SND.resume=function(){SND.init();if(SND.ctx&&SND.ctx.state!=='running'&&SND.ctx.resume)try{SND.ctx.resume().catch(()=>{})}catch(e){}};
SND.setMute=function(m){SND.muted=m;if(SND.master)SND.master.gain.setTargetAtTime(m?0:VOL,now(),.03)};
document.addEventListener('visibilitychange',()=>{const c=SND.ctx;if(!c||!c.suspend)return;try{if(document.hidden)c.suspend().catch(()=>{});else if(SND.timer||!SND.muted)c.resume().catch(()=>{})}catch(e){}});

// ───────── 소리 낱알
const env=(g,t,v,a,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0005,t+Math.max(d,a+.01))};
SND.tone=function(f,d,type,vol,f2,at,out,a){const c=SND.ctx;if(!c)return;const t=now()+(at||0),o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);env(g,t,vol||.2,a||.004,d);o.connect(g);g.connect(out||outN||bus.sfx);o.start(t);o.stop(t+d+.03);
 if(!out&&f<140&&o.type==='sine')SND.tone(f*2,d*.8,'triangle',(vol||.2)*.5,f2?Math.max(f2*2,180):null,at,null,a)};
SND.noise=function(d,vol,fr,type,at,q,out,f2,a){const c=SND.ctx;if(!c)return;const t=now()+(at||0),s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=SND.noiseBuf;f.type=type||'lowpass';f.frequency.setValueAtTime(fr||1000,t);if(f2)f.frequency.exponentialRampToValueAtTime(f2,t+d);f.Q.value=q||.8;env(g,t,(vol||.2)*(out?1:1.5),a||.002,d);s.connect(f);f.connect(g);g.connect(out||outN||bus.sfx);s.start(t,Math.random()*2);s.stop(t+d+.03)};
const T=(...a)=>SND.tone(...a),N=(...a)=>SND.noise(...a);

// ───────── 손소리. 같은 소리는 아주 짧은 사이엔 한 번만, 한꺼번에는 여덟까지
const GAP={ui:.05,step:.09,shake:.07,rub:.075,coin:.06,root:.06,drop:.04,crumble:.06},SFX={
 hoe(){N(.09,.32,700);T(112,.12,'triangle',.3,60);N(.05,.12,2400,'bandpass',.03,2)},
 thunk(){T(96,.14,'sine',.42,48);N(.03,.24,340)},
 crumble(){for(let i=0;i<5;i++)N(.035,.11-i*.016,rnd(420,1500),'bandpass',.02+i*.034+rnd(0,.012),1.4)},
 water(){N(.5,.2,3200,'bandpass',0,1.1,null,1200,.04);for(let i=0;i<6;i++)T(rnd(800,1500),.05,'sine',.07,rnd(1500,2300),.06+i*.062)},
 drop(){T(rnd(900,1200),.06,'sine',.12,1900)},
 press(){T(210,.05,'sine',.2,150);N(.025,.1,900)},
 root(q){const f=150+q*170;T(f,.07,'sawtooth',.035+.03*q,f*1.12);N(.06,.1+.1*q,420+q*700,'bandpass',0,1.6)},
 ready(){T(784,.07,'triangle',.12);T(1175,.1,'triangle',.1,null,.05)},
 pull(){T(180,.09,'sine',.42,560);N(.05,.32,1500,'bandpass',.015,1);T(880,.13,'triangle',.17,1320,.075);T(1760,.1,'sine',.06,null,.13);for(let i=0;i<4;i++)N(.03,.08,rnd(600,1700),'bandpass',.12+i*.045,1.5)},
 shake(){N(.06,.16,700,'bandpass',0,1);T(170,.05,'sine',.05,140)},
 give(){N(.12,.13,2100,'bandpass',0,.8,null,900,.02);T(523,.1,'triangle',.13,null,.06);T(784,.16,'triangle',.13,null,.13)},
 coin(){T(1318,.07,'square',.04);T(1318,.18,'sine',.15);T(1976,.26,'sine',.13,null,.06)},
 magpie(){for(let i=0;i<2;i++){T(1900,.07,'sawtooth',.05,1100,i*.13);N(.05,.07,3000,'bandpass',i*.13,3)}},
 shoo(){N(.2,.2,2400,'bandpass',0,.5,null,1100);T(600,.14,'triangle',.09,300)},
 step(){N(.04,.11,rnd(700,1000),'bandpass',0,.7)},
 ui(){const k=now()-voxT<6&&voxF?clamp(Math.pow(voxF/226,.32),.78,1.3):1;T(660*k,.06,'triangle',.1);T(990*k,.06,'triangle',.055,null,.035)},
 plant(){T(420,.09,'triangle',.15,680);N(.06,.13,620,'lowpass',.02);T(130,.08,'sine',.15,80)},
 pump(){T(150,.12,'square',.04,90);T(520,.09,'sawtooth',.018,680,.02);N(.2,.14,800,'lowpass',.05)},
 frost(){[1318.5,1568,1760,2093,2349].forEach((f,i)=>T(f,.4,'sine',.034,null,i*.07))},
 happy(){[523,659,784,1046].forEach((f,i)=>{T(f,.24,'triangle',.12,null,i*.07);T(f*2,.12,'sine',.025,null,i*.07)})},
 nope(){T(330,.12,'triangle',.08,280);T(277,.14,'triangle',.06,247,.09)},
 talk(){SND.voice('me')},
 bounce(){T(190,.12,'sine',.32,105);N(.04,.1,500)},
 // 부엌 손놀림·작은 놀이
 rub(q){N(.09,.13+.07*q,rnd(900,1500)+q*700,'bandpass',0,.9,null,700,.012);T(rnd(150,190),.06,'sine',.08,120)},
 bubble(){for(let i=0;i<3;i++)T(rnd(240,420),.07,'sine',.11,rnd(520,760),i*.055)},
 sizzle(){N(.3,.12,5200,'bandpass',0,.6,null,3400,.02);for(let i=0;i<4;i++)N(.012,.12,rnd(3000,7000),'bandpass',rnd(0,.24),2)},
 flip(){N(.13,.16,900,'bandpass',0,.8,null,2600,.03);T(300,.12,'sine',.12,620);T(110,.12,'sine',.3,60,.3);N(.34,.17,4800,'bandpass',.3,.6,null,3000)},
 lidup(){T(1480,.3,'sine',.07);T(2210,.24,'sine',.045);N(.4,.15,1600,'bandpass',.03,.6,null,3800,.06)},
 catch(){N(.1,.24,1800,'bandpass',0,.7,null,3600);T(330,.08,'triangle',.15,520)},
 cut(){N(.03,.26,2600,'bandpass',0,1.4);T(170,.07,'sine',.28,90,.01)},
 brush(){N(.13,.15,2500,'bandpass',0,.5,null,1400,.03)},
 nice(){[784,988,1175,1568].forEach((f,i)=>{T(f,.3,'triangle',.1,null,i*.045);T(f*2,.16,'sine',.025,null,i*.045)})},
 gust(q){N(.55,.05+.13*q,420+q*520,'bandpass',0,.6,null,900+q*900,.18);if(q>.6)N(.3,.05*q,2600,'bandpass',.1,.7,null,1500,.1)},
 puff(){N(.34,.1,1500,'bandpass',0,.6,null,600,.05)},
 near(){T(392,.07,'triangle',.09,440);T(494,.09,'triangle',.07,523,.06)},
 note(i){const f=[523.3,587.3,659.3,784,880,1046.5,1174.7,1318.5,1568][Math.min(8,i|0)];T(f,.24,'triangle',.13);T(f*2,.12,'sine',.03)},
 // 밭일 리듬: 이어서 할수록 한 음씩 오른다. 십의 자리 0 심기 1 물 2 뽑기 3 괭이
 tune(q){const n=q%10,k=q/10|0,f=[392,440,523.3,587.3,659.3,784,880,1046.5,1174.7][Math.min(8,n)],v=.07+n*.006;if(k===1){T(f*1.5,.16,'sine',v*1.3,f*2);T(f*3,.07,'sine',.03,null,.05)}else if(k===2){T(f,.2,'triangle',v*1.3);T(f*1.5,.2,'triangle',v*.8,null,.06)}else if(k===3)T(f*.5,.16,'triangle',v*1.5);else{T(f,.16,'triangle',v);T(f*2,.08,'sine',.03)}},
 flip2(){T(260,.09,'sine',.16,520);N(.07,.14,900,'bandpass',.02,1);T(120,.09,'sine',.26,75,.15)},
 sim(q){N(.42,.045*q+.012,5000,'bandpass',0,.6,null,4200,.06);if(q>.6)N(.012,.06,rnd(3500,6500),'bandpass',rnd(0,.3),2)},
 bubble2(q){for(let i=0;i<1+q*3;i++)T(rnd(220,360),.06,'sine',.035+.03*q,rnd(460,640),i*.09)},
 poof(){T(74,.4,'sine',.55,34);N(.34,.5,1700,'lowpass',0,.7,null,300);for(let i=0;i<9;i++)N(.025,.13,rnd(1800,4200),'bandpass',.1+i*.035,2)}
};
// 크기 고름표(잰 값으로 맞춤: 가장 큰 50ms 가 배경음 큰 대목 -24dB 의 -8~+5dB 안에 들게). '#' 은 이야기 신호
const LV={step:5,root:3.5,shake:3.5,crumble:2.2,drop:2,press:1.6,rub:1.6,catch:1.4,tune:1.25,magpie:1.3,poof:.7,flip:.75,flip2:.75,coin:.8,happy:.72,nice:.8,lidup:.8,sizzle:.85,
 '#rain':.62,'#two_shadow':.55,'#ballkick':.7,'#bus':.75,'#slam':.8,'#slip_fit':.8,'#knock':.8,'#sign_up':.8,'#gate_open':.8,'#pop':.7,'#foot_marks':2.5,'#crinkle':1.4,'#scrape':1.8,'#dial':1.5};
// 같은 소리가 꼬리가 남은 채 또 나면 겹칠수록 작게(연타해도 커지지 않는다)
const chan=(k,tail)=>{const t=now(),r=rec[k]=(rec[k]||[]).filter(e=>e>t),v=(LV[k]||1)*Math.pow(.6,Math.min(4,r.length));let g=ng[k];if(!g){g=ng[k]=SND.ctx.createGain();g.gain.value=v;g.connect(bus.sfx)}if(r.length)g.gain.setTargetAtTime(v,t,.004);else g.gain.setValueAtTime(v,t);r.push(t+tail);return g};
const busy=()=>{const t=now();live=live.filter(e=>e>t);return live.length};
SND.sfx=function(n,q){if(!SND.ctx||SND.muted||!SFX[n])return false;const t=now(),g=GAP[n]||.04;if(last[n]!=null&&t-last[n]<g&&t>=last[n]||busy()>=8){SND.stat.skip++;return false}last[n]=t;live.push(t+.22);SND.stat.play++;outN=chan(n,.3);try{SFX[n](q||0)}finally{outN=null}return true};

// ───────── 이야기 신호
const duck=(v,d)=>{if(!bus)return;const g=bus.duck.gain,t=now();g.cancelScheduledValues(t);g.setTargetAtTime(v,t,.04);g.setTargetAtTime(1,t+d,.35)};
const paper=(at,v)=>{for(let i=0;i<4;i++)N(rnd(.02,.05),v*rnd(.5,1),rnd(2600,5600),'bandpass',at+i*.045,1)},clink=(f,at,v)=>{T(f,.22,'sine',v,null,at);T(f*2.71,.12,'sine',v*.5,null,at);T(f*4.1,.05,'sine',v*.25,null,at)};
const CUE={
 knock(){[0,.19,.4].forEach((a,i)=>{T(168,.1,'sine',.42-i*.05,96,a);N(.035,.3,900,'bandpass',a,1.2);T(410,.04,'triangle',.08,330,a)})},
 slam(){T(82,.3,'sine',.55,38);N(.16,.46,900,'lowpass',0,.7,null,180);N(.05,.12,2200,'bandpass',.09,2);T(230,.12,'triangle',.06,190,.1)},
 ballkick(){[0,.56,1.1].forEach((a,i)=>{T(186,.14,'sine',.42-i*.07,84,a);N(.03,.16,1100,'bandpass',a,1);T(320,.05,'triangle',.06,210,a)})},
 frog(){for(let i=0;i<4;i++){const a=i*.34+(i%2)*.05,f=i%2?196:244;for(let k=0;k<5;k++)T(f*(1+k*.03),.026,'sawtooth',.075*(i>2?.6:1),f*1.25,a+k*.03);N(.15,.045,f*4,'bandpass',a,5)}},
 slipper(){for(let i=0;i<6;i++){const v=Math.pow(.72,i),a=i*.4;N(.17,.22*v,1500*Math.pow(.82,i),'bandpass',a,.7,null,620*Math.pow(.88,i),.05);T(120,.06,'sine',.16*v,80,a+.17);N(.03,.14*v,700,'lowpass',a+.17)}},
 spoon(){[0,.13,.34,.44].forEach((a,i)=>clink([2093,2349,1976,2217][i],a,.085-i*.012));N(.12,.05,3400,'bandpass',.2,1)},
 rain(){N(1.5,.17,1900,'bandpass',0,.45,null,1300,.25);N(1.4,.09,700,'bandpass',.05,.6,null,null,.3);for(let i=0;i<12;i++)T(rnd(900,1700),.045,'sine',.045,rnd(1500,2300),.1+rnd(0,1.2))},
 pop(){SFX.poof()},
 hangup(){N(.02,.22,1900,'bandpass',0,2);T(240,.05,'sine',.2,150);if(!hushed)[.32,.72].forEach(a=>T(420,.2,'sine',.05,null,a,null,.02))},
 dial(){N(.02,.14,2300,'bandpass',0,2);T(300,.05,'sine',.12,200,.01)},
 lid(){for(let i=0;i<5;i++){const a=[0,.09,.21,.28,.44][i];T(1240+i%2*160,.07,'triangle',.09,1120,a);T(3050,.03,'sine',.03,null,a);N(.025,.1,2600,'bandpass',a,2)}N(.6,.06,1700,'bandpass',.1,.6,null,3000,.2)},
 bus(){T(62,1.2,'sawtooth',.1,48,0,null,.15);T(93,1.1,'triangle',.1,72,0,null,.15);N(1,.13,260,'lowpass',0,.7,null,150,.12);N(.38,.17,3800,'bandpass',1.05,.6,null,1500,.02)},
 slip_fall(){N(.16,.08,3600,'bandpass',0,1,null,2000,.05);N(.035,.24,1700,'bandpass',.24,1);T(190,.05,'sine',.16,120,.24);paper(.27,.08)},
 slip_fit(){paper(0,.09);[392,523.3,659.3].forEach((f,i)=>T(f,1.9,'sine',.075,null,.7+i*.28,null,.12))},
 tear(){paper(0,.13);N(.2,.09,2600,'bandpass',.12,1,null,4600)},
 bojagi(){N(.28,.13,1300,'bandpass',0,.7,null,2300,.08);N(.24,.11,1800,'bandpass',.24,.7,null,900,.06);paper(.5,.05)},
 photo_old(){paper(0,.06);[523.3,440,392].forEach((f,i)=>T(f,1,'sine',.07,null,.2+i*.32,null,.05))},
 sign_up(){[0,.3,.6].forEach((a,i)=>{T(290+i*22,.07,'triangle',.2,190,a);N(.03,.26,2400,'bandpass',a,1.6);T(130,.08,'sine',.24,85,a)})},
 lights(){[392,440,523.3,587.3,659.3,784].forEach((f,i)=>{T(f,.7,'sine',.07,null,i*.3,null,.02);N(.015,.07,2200,'bandpass',i*.3,2)})},
 cushions(){for(let i=0;i<6;i++){N(.11,.17,520+i*40,'lowpass',i*.2);T(130+i*8,.07,'sine',.13,90,i*.2)}},
 two_shadow(){[196,293.7,392].forEach((f,i)=>T(f,2.2,'sine',.09,null,i*.12,null,.3))},
 flower_road(){[392,523.3,587.3,659.3,784,1046.5].forEach((f,i)=>T(f,.8,'triangle',.07,null,i*.16,null,.02));N(1.2,.05,900,'bandpass',0,.6,null,1600,.4)},
 gate_open(){T(310,.42,'sawtooth',.026,430,0,null,.06);T(445,.2,'sawtooth',.02,360,.36,null,.03);N(.4,.05,1500,'bandpass',0,3,null,2100,.08);T(140,.08,'sine',.26,85,.6);N(.04,.16,900,'bandpass',.6,1)},
 foot_marks(){N(.12,.12,500,'lowpass');N(.12,.1,420,'lowpass',.3)},
 crinkle(){paper(0,.11);paper(.24,.08)},
 board(){for(let i=0;i<6;i++){const a=i*.13+(i>2?.12:0);T(240,.045,'triangle',.13,170,a);N(.02,.14,1700,'bandpass',a,1.5)}},
 whistle(){const c=SND.ctx,t=now(),o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(1175,t);o.frequency.linearRampToValueAtTime(1568,t+.18);o.frequency.setValueAtTime(1568,t+.36);o.frequency.linearRampToValueAtTime(1319,t+.6);env(g,t,.09,.05,.8);o.connect(g);g.connect(bus.sfx);o.start(t);o.stop(t+.85)},
 scrape(){for(let i=0;i<3;i++)N(.12,.07,2900,'bandpass',i*.22,3,null,2000,.03)}
};
const CLEN={slipper:2.6,slip_fit:3.2,two_shadow:2.4,lights:2.4,rain:1.6,bus:1.5};
SND.cue=function(n){if(!CUE[n])return false;if(!SND.ctx||SND.muted)return true;const t=now(),k='#'+n;if(last[k]!=null&&t>=last[k]&&t-last[k]<.25)return true;last[k]=t;duck(.35,CLEN[n]||1.1);outN=chan(k,CLEN[n]||1);try{CUE[n]()}finally{outN=null}SND.stat.play++;return true};
// 지문에 소리가 적혀 있으면 그 소리도 낸다. 전화는 첫 말에 받는 소리, 장면이 끝나면 끊는 소리
const LINE=[[/숟가락.*(소리|달그락)/,'spoon'],[/그릇 긁는/,'scrape'],[/공 차는 소리/,'ballkick'],[/문 닫는 소리.*쾅/,'slam'],[/바스락/,'crinkle'],[/도마 소리/,'board'],[/휘파람.*소리가 난다/,'whistle']];
SND.story=function(s){if(!s){if(tel){tel=0;SND.cue('hangup')}return}if(s.tel&&!tel){tel=1;SND.cue('dial')}if(s.k==='act')for(const [r,n] of LINE)if(r.test(s.t||'')){SND.cue(n);break}};

// ───────── 말소리: 사람마다 높이·빠르기·목청이 다르고, 글자의 홀소리(ㅏㅓㅗㅜ…)를 따라 입 모양이 바뀐다
//  [높이, 빠르기(다음 소리까지), 길이, 결, 크기, 입 크기, 끝 억양, 숨소리]
//  크기는 한 문장을 그 사람 빠르기로 말하게 해서 잰 평균이 서로 ±1dB 안에 들게 맞춘 값. 톱니 결(순자·만석·미경)은 리미터에 걸려 올려도 안 커지므로 나머지를 내려 맞췄다
const WHO={me:[262,.095,.07,'triangle',.129,1.05,1.03,0],sunja:[205,.1,.085,'sawtooth',.2,1,.86,.029],halmae:[226,.15,.13,'triangle',.128,1,.93,.019],manseok:[112,.12,.095,'sawtooth',.22,.84,.9,.021],mikyung:[312,.078,.06,'sawtooth',.21,1.1,1.1,0],
 bonggu:[134,.17,.14,'triangle',.198,.86,.96,.02],doyun:[466,.066,.048,'triangle',.089,1.3,1.16,0],jiyoung:[294,.105,.08,'triangle',.129,1.1,1.02,.015],junho:[156,.09,.07,'triangle',.2,.94,.95,0],jeongho:[122,.135,.11,'triangle',.208,.88,.97,.014],guest:[218,.1,.075,'triangle',.154,1,1,0]};
SND.WHO=WHO;
const VOW=[[800,1250],[650,1900],[800,1250],[650,1900],[560,950],[480,2050],[560,950],[480,2050],[450,800],[560,1100],[560,1800],[480,1700],[450,800],[340,900],[480,1100],[480,1900],[300,2200],[340,900],[340,1300],[320,2000],[290,2350]];
// 부르는 소리: 왼쪽(-1)·가운데·오른쪽(1)에서 들린다(안개 놀이)
SND.call=function(w,str,pan){if(!SND.ctx||SND.muted||SND.vox===2)return;const c=SND.ctx,o=c.createStereoPanner?c.createStereoPanner():c.createGain();if(o.pan)o.pan.value=pan||0;o.connect(bus.vox);[...str].forEach((h,i)=>setTimeout(()=>{lastVox=-9;SND.voice(w,0,h,o)},i*190));setTimeout(()=>{try{o.disconnect()}catch(e){}},1600)};
SND.voice=function(w,far,ch,out,at){if(!SND.ctx||SND.muted||SND.vox===2)return false;const v=WHO[w]||WHO.guest,c=SND.ctx,t=now()+(at||0);if(t>=lastVox&&t-lastVox<v[1]*.92)return false;lastVox=t;voxF=v[0];voxT=t;
 const k=ch?ch.charCodeAt(0)-0xac00:-1,vi=k>=0&&k<11172?Math.floor(k%588/28):Math.floor(Math.random()*21),F=VOW[vi],end=/[.?!…]/.test(ch||''),f=v[0]*rnd(.95,1.07),d=v[2]*rnd(.9,1.15),L=v[4]*(far?.3:1)*(SND.vox===1?.38:1),o=c.createOscillator(),g=c.createGain();
 o.type=v[3];o.frequency.setValueAtTime(f*1.04,t);o.frequency.exponentialRampToValueAtTime(f*(end?v[6]*.9:v[6]),t+d);env(g,t,L,.008,d);
 const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=far?700:2600*v[5];
 [[F[0]*v[5],1],[F[1]*v[5],.55]].forEach(([fr,a])=>{const b=c.createBiquadFilter(),ga=c.createGain();b.type='bandpass';b.frequency.value=fr;b.Q.value=2.2;ga.gain.value=a*1.7;o.connect(b);b.connect(ga);ga.connect(lp)});const dry=c.createGain();dry.gain.value=.4;o.connect(dry);dry.connect(lp);
 if(v[0]<170){const o2=c.createOscillator(),g2=c.createGain();o2.type='triangle';o2.frequency.setValueAtTime(f*2.08,t);o2.frequency.exponentialRampToValueAtTime(f*2*(end?v[6]*.9:v[6]),t+d);g2.gain.value=.55;o2.connect(g2);g2.connect(lp);o2.start(t);o2.stop(t+d+.03)}
 lp.connect(g);g.connect(out||bus.vox);o.start(t);o.stop(t+d+.03);if(v[7]&&!far)N(d*.8,v[7]*(SND.vox===1?.38:1),2400*v[5],'bandpass',at||0,.7,bus.vox,null,.01);
 if(!hushed){const q=bus.duck.gain;q.cancelScheduledValues(t);q.setTargetAtTime(.6,t,.08);q.setTargetAtTime(1,t+.5,.4)}return true};

// ───────── 배경음 다섯. 음은 솔라도레미 다섯 소리(0~9 = 낮은 솔 ~ 높은 미), '-' 늘임, '.' 쉼. 한 글자 = 한 칸
const SC=[196,220,261.6,293.7,329.6,392,440,523.3,587.3,659.3];
const SONG={
 morning:{bpm:132,n:6,mel:['2--4-5','4-----','3--2-1','2-----','2--4-5','7--6-5','4--3-2','3----.','5--7-6','5-----','4--5-4','3----.','2--3-4','5--4-3','2--1-0','2----.'],bass:[2,2,0,2,2,4,1,0,4,4,1,0,2,1,0,2],inst:'pluck',lead:.15,arp:1},
 day:{bpm:168,n:8,mel:['4-5-4-32','3---1-2-','3-4-5-43','2-----..','4-5-4-32','3-1-2-3-','4-32-1-0','2-----..','7-6-5-4-','5-6-5---','4-5-432-','3-----..','7-6-5-67','5-4-3-4-','5-43-2-1','2-----..'],bass:[2,0,1,2,2,0,1,2,2,4,1,0,2,1,0,2],inst:'pluck',lead:.15,tap:1},
 market:{bpm:330,n:12,mel:['4--5-47--6-5','4--3-24-----','3--4-35--4-3','2--1-22--...','7--7-67--5-6','5--4-35-----','4--5-43--2-1','2--2--2--...','5--5-67--9--','8--7-68-----','7--6-55--4-3','5-----5--...'],bass:[2,1,0,2,2,4,0,2,2,3,1,0],inst:'pluck',lead:.14,jang:.4,g:.95}   /* jang = 장구 쿵 소리 크기. 1 이면 가장 큰 50ms 가 다른 곡보다 3dB 커서 줄임 */,
 rain:{bpm:104,n:8,mel:['1---2-3-','4-------','3---2-1-','0-----..','1---3-4-','6---5-4-','3-2-----','1-----..','4---3-2-','3-----..','2---1-0-','1-----..'],bass:[1,2,0,0,1,4,2,1,2,0,0,1],inst:'soft',lead:.13,pad:1,g:.9},
 night:{bpm:84,n:8,mel:['4-------','5---4---','3-------','2-----..','1---2---','3---4---','2-------','........','7-------','6---5---','4---3---','........','2---3---','4---3---','2-------','........'],bass:[2,2,0,2,1,0,2,2,2,1,0,0,1,0,2,2],inst:'flute',lead:.12,pad:1,g:.62},
 // 1장 끝: 피리 혼자. 한 바퀴 돌 때마다 작아지고, 셋째 바퀴부터는 마디를 걸러 긴 소리만 남는다
 end:{bpm:150,n:8,mel:['7---6---','5-------','6---7---','9-------','8---7---','6---5---','4---5---','7-------','........'],bass:[2,2,0,2,1,0,0,2,2],inst:'flute',lead:.13,g:.72,solo:1}
};SND.SONG=SONG;
const pluck=(f,d,v,at,out)=>{T(f*1.012,d,'triangle',v,f,at,out,.004);T(f*2,d*.45,'sine',v*.3,null,at,out);T(f*3,d*.2,'sine',v*.13,null,at,out)};
const flute=(f,d,v,at,out)=>{const c=SND.ctx,t=now()+at,o=c.createOscillator(),l=c.createOscillator(),lg=c.createGain(),g=c.createGain();o.frequency.value=f;l.frequency.value=4.6;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.008,t+d*.7);l.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.09);g.gain.setValueAtTime(v,t+d*.55);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);g.connect(out);T(f*2,d*.6,'sine',v*.12,null,at,out,.09);for(const q of [o,l]){q.start(t);q.stop(t+d+.03)}};
function note(song,p,st,at,b,out){const S=SONG[song],bar=Math.floor(st/S.n)%S.mel.length,i=st%S.n,ch=S.mel[bar][i],rep=Math.floor(st/(S.n*S.mel.length)),soft=rep%3===2,solo=p.solo||S.solo,tier=p.tier;
 if(!solo){   // 받침: 낮은 음에는 한 옥타브 위를 얹어 휴대폰에서도 들리게. 18일부터는 따뜻한 긴 소리가 깔린다
  if(i===0){const r=SC[S.bass[bar]]/2,bd=b*S.n*.95;if(S.pad){T(r,bd,'sine',.09,null,at,out,.2);T(r*1.5,bd,'sine',.06,null,at,out,.35);T(r*2,bd,'sine',.055,null,at,out,.5)}
   else{T(r,bd,'triangle',.12,null,at,out,.01);T(r*2,bd*.6,'sine',.045,null,at,out,.01);if(tier>=3){T(r*2,bd,'sine',.04,null,at,out,.4);T(r*3,bd,'sine',.022,null,at,out,.6)}}}
  if(S.arp&&i%2===1&&(tier>=1||i%4===1))pluck(SC[(S.bass[bar]+i)%5]*1,b*2.4,.045,at,out);
  if(S.tap&&i%4===2){N(.04,.05,1900,'bandpass',at,3,out);if(i===6&&bar%2)N(.03,.035,2600,'bandpass',at+b/2,3,out)}
  if(S.tap&&i===4&&tier>=1)T(SC[S.bass[bar]]/2*1.5,b*2.5,'triangle',.08,null,at,out);
  if(S.jang){if(i===0||i===8&&bar%2){T(104,.16,'sine',.24*S.jang,64,at,out);T(208,.1,'triangle',.07*S.jang,128,at,out);N(.03,.09*S.jang,400,'lowpass',at,.7,out)}if(i===3||i===6||i===9||i===11)N(.035,i===6?.12:.07,2300,'bandpass',at,2.2,out)}}
 if(ch!=='.'&&ch!=='-'){let d=1;while(i+d<S.n&&S.mel[bar][i+d]==='-')d++;const f=SC[+ch],L=b*d;let v=S.lead*(soft?.7:1)*rnd(.9,1.05);
  if(song==='end'){v*=rep===0?1:rep===1?.6:.36;if(rep>=2&&bar%2)return}
  if(solo&&S.inst!=='flute'){if(i%4===0)flute(f*(f<300?2:1),Math.max(1,L*1.4),v*.58,at,out);return}   // 혼자 남는 장면: 가락의 뼈대만 피리로
  if(S.inst==='pluck'){if(soft&&i%4)return;pluck(f*(f<300?2:1),Math.min(1.5,Math.max(.32,L*1.25)),v,at,out);if(d>=5&&rep%2)pluck(f*1.5*(f<300?2:1),.5,v*.4,at+b*3,out);
   if(tier>=2&&d>=2&&i%4===0&&!soft)pluck(SC[Math.min(9,+ch+2)]*(f<300?2:1),.5,v*.32,at+b,out)}   // 12일부터: 가락 뒤를 두 음 위에서 받는 소리
  else if(S.inst==='flute')flute(f*(f<300?2:1),Math.max(.7,L*1.05),v,at,out);else pluck(f,Math.max(.9,L*1.5),v,at,out)}}
// 바깥소리: 비·바람·장터 웅성거림은 이어지는 소리, 새·풀벌레·물방울은 가끔
const LOOP={rain:[1500,.4,'bandpass',.1],wind:[420,.8,'bandpass',.16],crowd:[520,.9,'bandpass',.075]};
function loops(want){const c=SND.ctx,t=now();for(const k in LOOP){const on=want.includes(k);if(on&&!amb[k]){const [f,q,ty,v]=LOOP[k],s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();s.buffer=SND.noiseBuf;s.loop=true;b.type=ty;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+1.2);l.frequency.value=k==='crowd'?.9:.17;lg.gain.value=v*.35;l.connect(lg);lg.connect(g.gain);s.connect(b);b.connect(g);g.connect(bus.amb);s.start(t);l.start(t);amb[k]={s,l,g,lg}}
  else if(!on&&amb[k]){const a=amb[k];delete amb[k];a.lg.gain.setValueAtTime(0,t);a.g.gain.cancelScheduledValues(t);a.g.gain.setTargetAtTime(0,t,.12);a.s.stop(t+1);a.l.stop(t+1)}}}
let ambT=0;
function chirps(song,at){const o=bus.amb;if(song==='morning'||song==='day'){if(Math.random()<(song==='day'?.35:.75)){const f=rnd(2500,3400),n=2+Math.floor(Math.random()*3);for(let i=0;i<n;i++)T(f*rnd(.95,1.05),.07,'sine',.07,f*rnd(1.12,1.3),at+i*.12,o,.012)}}
 else if(song==='night'){for(let i=0;i<4;i++)T(4100,.03,'sine',.035,4250,at+i*.055,o);if(Math.random()<.3)for(let k=0;k<4;k++)T(230,.03,'sawtooth',.02,280,at+.7+k*.035,o)}
 else if(song==='rain'){for(let i=0;i<3;i++)T(rnd(900,1500),.05,'sine',.05,rnd(1600,2200),at+rnd(0,1.4),o)}
 else if(song==='market'&&Math.random()<.5){const f=rnd(260,420);for(let i=0;i<3;i++)T(f*rnd(.9,1.1),.08,'triangle',.022,f*.9,at+i*.11,o,.02)}}
const SOLO=/^d(11_call|19_night|23_night|24_fit|24_lunch)$/;   // 피리 하나만 남는 장면
const pick=()=>{let q=null;try{q=SND.scene&&SND.scene()}catch(e){}if(!q){const m=SND.mode;return {song:m==='night'?'night':m==='market'?'market':'day',day:0,solo:false,tier:1,hush:false,loop:m==='market'?['crowd']:[]}}
 const day=q.day|0,song=q.end?'end':q.mode==='night'?'night':q.mode==='market'?'market':q.sky==='rain'?'rain':(q.f||0)<.36?'morning':'day',solo=!!q.end||SOLO.test(q.sc||'')||q.mode==='night'&&(day===11||day===19||day===23);
 return {song,day,solo,tier:!day?1:day>=18?3:day>=12?2:day>=6?1:0,hush:!!q.hush,loop:[q.sky==='rain'?'rain':'',q.sky==='wind'?'wind':'',song==='market'?'crowd':''].filter(Boolean)}};
SND.pick=pick;
function swap(song){const c=SND.ctx,t=now(),old=SND.bgmG;if(old){old.gain.cancelScheduledValues(t);old.gain.setTargetAtTime(0,t,.22);setTimeout(()=>{try{old.disconnect()}catch(e){}},2500)}const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.connect(bus.duck);SND.bgmG=g;cur=song;if(song)g.gain.linearRampToValueAtTime(SONG[song].g||1,t+(song==='end'?2.5:.9))}
SND.fill=function(until){const p=lp=pick(),t=now();if(p.hush){if(!hushed){hushed=true;swap('');loops([]);const g=bus.amb.gain;g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.1)}return}
 if(hushed){hushed=false;bus.amb.gain.cancelScheduledValues(t);bus.amb.gain.setTargetAtTime(BUS.amb,t,.5);cur=''}
 if(cur!==p.song){const first=!cur;swap(p.song);const S=SONG[p.song];SND.step=S.inst==='pluck'&&p.day%2?S.n*S.mel.length/2:0;/* 홀수 날은 뒤 절부터 */SND.nextT=t+(first?.1:.55);ambT=t+rnd(1,3)}loops(p.loop);
 if(SND.nextT<t-.2)SND.nextT=t+.08;const b=60/SONG[p.song].bpm;while(SND.nextT<until){note(p.song,p,SND.step++,Math.max(0,SND.nextT-t),b,SND.bgmG);SND.nextT+=b}
 while(ambT<until){chirps(p.song,Math.max(0,ambT-t));ambT+=p.song==='night'?rnd(1.2,2.2):p.song==='rain'?1.4:rnd(2.5,6)}};
SND.sched=function(){if(!SND.ctx||SND.muted||SND.ctx.state!=='running')return;SND.fill(now()+.45)};
SND.tick=function(){if(SND.timer)SND.sched()};
SND.bgm=function(on,mode){if(mode)SND.mode=mode;clearInterval(SND.timer);SND.timer=0;if(!SND.ctx)return;if(!on){if(cur)swap('');cur='';loops([]);tel=0;return}SND.timer=setInterval(SND.sched,110);SND.sched()};
// 지금 나는 것: 곡·멎음·겹(1~4)·피리 혼자인지. 시험과 점검에서 본다
SND.now=()=>({song:cur,hush:hushed,live:live.length,day:lp?lp.day:0,tier:lp?lp.tier:1,layers:lp?lp.tier+1:2,solo:!!(lp&&lp.solo||cur&&SONG[cur]&&SONG[cur].solo)});
})();
