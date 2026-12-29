// 에잇섬 1인칭 왼손을 총 표면에 맞추는 도구(12/22 BK '총열에 손이 왜 완벽하게 안 붙지?').
// 총 모양을 바꾼 뒤 다시 돌려 island.js 의 LEFT_GRIP 값을 갈아 끼운다(결과는 꼭 그림으로 확인).
//   1) playground/static 을 http 로 띄움:  python3 -m http.server 8866
//   2) NODE_PATH=$(npm root -g) node tools/isle_grip_fit.mjs dump 8866 guns.json      ← 게임에서 총 삼각형 꺼내기
//   3) CFG='{"smg":{"zo":[0,0.01]}}' node tools/isle_grip_fit.mjs fit guns.json out.json [총,총]
// 방법: 총 둘레 거리장(1.5mm 칸)을 만들고 손바닥을 닿을 때까지 밀어 넣은 뒤 손가락 마디를 하나씩 닿을 때까지 굽힌다. 엄지는 격자로 찾는다.
// CFG(총별): phi 손바닥 기울기, psi 손가락을 앞으로 눕힌 각, s 옆 자리, zo 앞뒤 자리, tw 엄지가 볼 쪽, zmin 엄지가 넘지 말 앞쪽 끝, ymax 엄지 끝이 넘지 말 높이(m, 총 배율 곱한 값: 조준선을 가리지 않게). fa = 아래팔 방향(손목이 꺾이지 않게)
// 12/22 저녁(사수 눈에 '쥔 손'으로 읽히게 손바닥을 왼옆으로 돌리고 엄지를 총 옆면에 세움) CFG: fa [.45,.1,-.88], 총마다 phi .65~.95 · psi .8~1 · s -.02~.01, 엄지 tw [.3,.5,-.8](산탄·저격·물총새) / [.55,.75,-.35](파도·벌떼·너울).
//   점수 1등이 아니라 화면에서 엄지가 옆면 위로 보이는 것을 고름(너울 엄지는 손으로 다듬음). 쥐는 자리를 옮기려면 dump 한 guns.json 의 rest 를 바꿔 잼
// 손 치수는 island.js HAND_SPEC, 손 배율 K 는 HAND_K 와 같아야 한다(GF·GT = 장갑 두께 배율, GA·GP = island.js GRIP_AL·GRIP_PA).
import * as T from '../playground/static/duel-app/vendor/three.module.js';
import fs from 'fs';
import { createRequire } from 'module';
async function dumpGuns(port, file) {
 const { chromium } = createRequire(import.meta.url)('playwright'), ws = process.env.WS || 'rifle,smg,battle,carbine,shotgun,sniper', b = await chromium.launch();
 const p = await (await b.newContext({ viewport: { width: 900, height: 500 } })).newPage();
 await p.goto(`http://localhost:${port}/duel-app/island.html?seed=3&autostart=1&q=high&v=day&mode=ffa`,{timeout:180000});
await p.waitForFunction(()=>window.__isle&&__isle.state().ready,null,{timeout:400000});
await p.evaluate(()=>{__isle.start();__isle.botsOff();__isle.setQuality(1)});await p.waitForTimeout(2000);const out={};
for(const w of ws.split(',')){await p.evaluate(w=>{__isle.freeze(false);__isle.give(w);},w);await p.waitForTimeout(3000);await p.evaluate(()=>{__isle.freeze(true);for(let i=0;i<60;i++)__isle.advance(1/60);});
 out[w]=await p.evaluate(()=>{const d=__isle._dbg(),T=d.THREE,vm=d.vm(),k=vm.userData.ik,S=vm.scale.x;vm.updateMatrixWorld(true);const inv=vm.matrixWorld.clone().invert(),zc=k.L.o.userData.rest.z*S,tris=[],p=new T.Vector3();
  vm.traverse(o=>{if(!o.isMesh||o.isSprite)return;let q=o,ok=true;while(q&&q!==vm){if(q.userData.adsShow||!q.visible)ok=false;q=q.parent;}if(!ok||!o.geometry.attributes.position)return;const g=o.geometry,a=g.attributes.position,ix=g.index,n=ix?ix.count:a.count,m=inv.clone().multiply(o.matrixWorld);
   for(let i=0;i+2<n;i+=3){const v=[];for(let j=0;j<3;j++){p.fromBufferAttribute(a,ix?ix.getX(i+j):i+j).applyMatrix4(m).multiplyScalar(S);v.push(+p.x.toFixed(5),+p.y.toFixed(5),+p.z.toFixed(5));}const z0=Math.min(v[2],v[5],v[8]),z1=Math.max(v[2],v[5],v[8]);if(z1<zc-.2||z0>zc+.2)continue;tris.push(v);}});
  const cam=d.camera.position.clone().applyMatrix4(new T.Matrix4());const cw=d.camera.getWorldPosition(new T.Vector3()).applyMatrix4(inv).multiplyScalar(S);
  return {S,rest:k.L.o.userData.rest.toArray(),restR:k.R.o.userData.rest.toArray(),fore:vm.userData.fore||null,cam:cw.toArray(),tris};});console.log(w,out[w].tris.length,out[w].rest,out[w].cam);}
fs.writeFileSync(file, JSON.stringify(out)); await b.close();
}
const [, , cmd, a1, a2, a3] = process.argv;
if (cmd === 'dump') { await dumpGuns(a1, a2); process.exit(0); }
if (cmd !== 'fit') { console.log('dump PORT guns.json | fit guns.json out.json [총,총]'); process.exit(1); }
const G=JSON.parse(fs.readFileSync(a1)),CFG=JSON.parse(process.env.CFG||'{}'),only=(a3||'').split(',').filter(Boolean),out={};
const H=.0015,K=+(process.env.K||1.08),GA=.062*K/.92,GP=.03+.017*(K-.92),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
function sdf(g){const S=g.S,zc=g.rest[2]*S,yc=(g.rest[1]+.029)*S;const lo=[-.11,yc-.13,zc-.14],n=[147,154,187].map((x,i)=>i===1?160:x);const N=n[0]*n[1]*n[2],d=new Float32Array(N).fill(.05);const id=(i,j,k)=>i+n[0]*(j+n[1]*k),B=.009;const tr=new T.Triangle(),q=V(),cp=V();
 for(const t of g.tris){tr.a.set(t[0],t[1],t[2]);tr.b.set(t[3],t[4],t[5]);tr.c.set(t[6],t[7],t[8]);if(tr.getArea()<1e-10)continue;const a=[0,1,2].map(c=>Math.max(0,Math.ceil((Math.min(t[c],t[c+3],t[c+6])-B-lo[c])/H))),b=[0,1,2].map(c=>Math.min(n[c]-1,Math.floor((Math.max(t[c],t[c+3],t[c+6])+B-lo[c])/H)));const nn=V();tr.getNormal(nn);const pd=nn.dot(tr.a);
  for(let k=a[2];k<=b[2];k++)for(let j=a[1];j<=b[1];j++)for(let i=a[0];i<=b[0];i++){q.set(lo[0]+i*H,lo[1]+j*H,lo[2]+k*H);if(Math.abs(nn.dot(q)-pd)>B)continue;const I=id(i,j,k);tr.closestPointToPoint(q,cp);const e=cp.distanceTo(q);if(e<d[I])d[I]=e;}}
 // 바깥 채우기
 const o=new Uint8Array(N),st=[];const push=(i,j,k)=>{if(i<0||j<0||k<0||i>=n[0]||j>=n[1]||k>=n[2])return;const I=id(i,j,k);if(o[I]||d[I]<.0014)return;o[I]=1;st.push(i,j,k);};for(let j=0;j<n[1];j++)for(let k=0;k<n[2];k++){push(0,j,k);push(n[0]-1,j,k);}
 while(st.length){const k=st.pop(),j=st.pop(),i=st.pop();push(i-1,j,k);push(i+1,j,k);push(i,j-1,k);push(i,j+1,k);push(i,j,k-1);push(i,j,k+1);}
 let ins=0;for(let I=0;I<N;I++)if(!o[I]&&d[I]>=.0014){d[I]=-d[I];ins++;}
 // 벽 칸: 바깥 이웃이 없으면 안쪽
 return {zc,yc,ins,at:p=>{const x=(p.x-lo[0])/H,y=(p.y-lo[1])/H,z=(p.z-lo[2])/H,i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);if(i<0||j<0||k<0||i>=n[0]-1||j>=n[1]-1||k>=n[2]-1)return .05;const fx=x-i,fy=y-j,fz=z-k;let s=0;for(let c=0;c<8;c++){s+=d[id(i+(c&1),j+(c>>1&1),k+(c>>2&1))]*((c&1)?fx:1-fx)*((c>>1&1)?fy:1-fy)*((c>>2&1)?fz:1-fz);}return s;}};}
// 손 뼈대(왼손 sx=1)
const root=new T.Object3D(),hand=new T.Object3D();hand.scale.setScalar(K);root.add(hand);
const SP=[[-.0255,.060,.0078,[.024,.017,.013]],[-.0085,.063,.0081,[.026,.019,.014]],[.0085,.061,.0077,[.024,.017,.013]],[.0245,.056,.0068,[.019,.014,.011]]],GF=1.1,GT=1.06,SC=[1,.92,.84],SPR=[.05,.01,-.02,-.05];
const F=SP.map(([x,z,r,l])=>{const a=new T.Object3D(),b=new T.Object3D(),c=new T.Object3D();a.position.set(x,.003,z);hand.add(a);b.position.z=l[0]+r*.95;a.add(b);c.position.z=l[1]+r*.85;b.add(c);return [a,b,c];});
const th=[new T.Object3D(),new T.Object3D(),new T.Object3D()];th[0].position.set(-.032,-.005,.02);hand.add(th[0]);th[1].position.z=.025;th[0].add(th[1]);th[2].position.z=.023;th[1].add(th[2]);const TR=[.0098,.009,.0082].map(r=>r*GT/GF),TL=[.018,.017,.013];
const PP=[];{const add=(cx,cy,cz,rx,ry,rz)=>{for(let u=0;u<=8;u++)for(let v=0;v<16;v++){const t=Math.PI*(.5+.5*u/8),p=v/16*Math.PI*2;PP.push(V(cx+rx*Math.sin(t)*Math.cos(p),cy+ry*Math.cos(t),cz+rz*Math.sin(t)*Math.sin(p)));}};add(0,.001,.028,.0355,.017,.0392);add(-.026,-.005,.022,.01445,.01224,.0221);}
const q=V();
const press=.0015;
function fit(sd,phi,psi,s,zo){const pa=V(Math.sin(phi),Math.cos(phi),0),t=V(Math.cos(phi),-Math.sin(phi),0),al=t.clone().multiplyScalar(Math.cos(psi)).add(V(0,0,-Math.sin(psi)));root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(al,pa),pa.clone().negate(),al));
 const c0=V(0,sd.yc+.02,sd.zc+zo).addScaledVector(pa,-.12).addScaledVector(t,s).addScaledVector(al,-.028*K);
 const pp=PP.map(p=>p.clone().multiplyScalar(K).applyQuaternion(root.quaternion));let u=0;const mn=()=>{let m=9;for(const p of pp){q.copy(c0).addScaledVector(pa,u).add(p);const e=sd.at(q);if(e<m)m=e;}return m;};
 let m=mn();while(m>-press){u+=Math.max(.0005,Math.min(.004,m*.7));if(u>.2)return null;m=mn();}
 root.position.copy(c0).addScaledVector(pa,u);root.updateMatrixWorld(true);const pd=pp.map(p=>sd.at(q.copy(root.position).add(p)));const area=pd.filter(x=>x<.0035).length/pd.length,deep=-Math.min(...pd);
 const sg=(o,r,l,f)=>{let mm=9;for(let i=0;i<=4;i++){q.set(0,0,l*i/4).applyMatrix4(o.matrixWorld);mm=Math.min(mm,sd.at(q)-r*K*f*GF);}return mm;};
 const f=[],fd=[];for(let i=0;i<4;i++){const ch=F[i],[,,r,l]=SP[i],a=[-.35,.12,.08],lim=[1.45,1.7,1.1];ch[0].rotation.set(a[0],SPR[i],0);ch[1].rotation.set(a[1],0,0);ch[2].rotation.set(a[2],0,0);
  for(let j=0;j<3;j++)for(;;){ch[0].updateMatrixWorld(true);let hit=false;for(let k=j;k<3;k++)if(sg(ch[k],r,l[k],SC[k])<=-press*(k===2?1:.8))hit=true;if(hit||a[j]>=lim[j])break;a[j]+=.02;ch[j].rotation.x=a[j];}
  f.push(a.map(x=>+x.toFixed(2)));fd.push([0,1,2].map(k=>+(sg(ch[k],r,l[k],SC[k])*1000).toFixed(1)));}
 return {zc:sd.zc,phi,psi,s,zo,pa,al,W:root.position.clone(),area,deep,f,fd,sg};}
function thumb(e,c0){let best=null;const W=V(...(c0.tw||CFG.tw||[0,.42,-.9])).normalize(),al=e.al,sg=e.sg,d=V();
 for(let rx=-1;rx<=1.21;rx+=.1)for(let ry=-1.6;ry<=1.61;ry+=.1){th[0].rotation.set(rx,ry,0);th[1].rotation.set(0,0,0);th[2].rotation.set(0,0,0);th[0].updateMatrixWorld(true);const q0=sg(th[0],TR[0],TL[0],1);if(q0<-.0045)continue;const an=Math.acos(Math.min(1,d.set(0,0,1).transformDirection(th[0].matrixWorld).dot(al)));if(an>1.3)continue;
  for(let a1=-.4;a1<=.71;a1+=.1)for(let b1=-.6;b1<=.61;b1+=.1){th[1].rotation.set(a1,b1,0);th[1].updateMatrixWorld(true);const q1=sg(th[1],TR[1],TL[1],1);if(q1<-.003||q1>.006)continue;const w1=d.set(0,0,1).transformDirection(th[1].matrixWorld).dot(W);
   for(let a2=-.2;a2<=.71;a2+=.1){const b2=b1*.5;th[2].rotation.set(a2,b2,0);th[2].updateMatrixWorld(true);const q2=sg(th[2],TR[2],TL[2],1);if(q2<-.0025||q2>.004)continue;const w2=d.set(0,0,1).transformDirection(th[2].matrixWorld).dot(W);if(c0.ymax!=null&&q.set(0,0,TL[2]).applyMatrix4(th[2].matrixWorld).y>c0.ymax)continue;if(c0.zmin!=null&&q.set(0,0,TL[2]).applyMatrix4(th[2].matrixWorld).z<e.zc+c0.zmin)continue;
    const c=Math.abs(q2+.001)*350+Math.abs(q1+.001)*250+Math.max(0,q0)*50+(1-w2)*1.6+(1-w1)*1.1+(Math.abs(a1)+Math.abs(b1)+Math.abs(a2))*.25+Math.max(0,an-.9)*.8;if(!best||c<best.c)best={c:+c.toFixed(3),tr:[[rx,ry,0],[a1,b1,0],[a2,b2,0]].map(x=>x.map(y=>+y.toFixed(2)+0)),d:[q0,q1,q2].map(x=>+(x*1000).toFixed(1)),an:+an.toFixed(2),tip:q.set(0,0,TL[2]).applyMatrix4(th[2].matrixWorld).toArray().map(x=>+x.toFixed(4))};}}}
 return best;}
const rg=(a,b,s)=>{const r=[];for(let x=a;x<=b+1e-9;x+=s)r.push(+x.toFixed(4));return r;};
for(const w of (only.length?only:Object.keys(G))){const t0=Date.now(),sd=sdf(G[w]),c=(CFG[w]||{}),res=[];
 for(const phi of c.phi||rg(.2,1.1,.15))for(const psi of c.psi||rg(.2,.8,.15))for(const s of c.s||rg(-.05,.02,.01))for(const zo of c.zo||[0]){const e=fit(sd,phi,psi,s,zo);if(!e)continue;const fl=e.fd.flat();e.touch=fl.filter(x=>x<1.2).length;e.tip=e.fd.filter(x=>x[2]<1.5).length;const FA=V(...(CFG.fa||[.55,.32,-.77])).normalize(),wr=Math.acos(e.al.dot(FA));e.wr=wr;e.sc=e.area*16-Math.max(0,wr-.75)*9+e.touch*.4+e.tip*.6-Math.max(0,e.deep-.004)*400-e.f.filter(x=>x[0]<-.3).length*1.2;res.push(e);}
 res.sort((a,b)=>b.sc-a.sc);const L=[];for(const r of res.slice(0,c.top||24)){const e=fit(sd,r.phi,r.psi,r.s,r.zo),t=thumb(e,c);L.push({phi:r.phi,psi:r.psi,s:r.s,zo:r.zo,sc:+r.sc.toFixed(2),tot:+(r.sc-(t?t.c*1.3:8)).toFixed(2),area:+r.area.toFixed(2),wr:+r.wr.toFixed(2),deep:+(r.deep*1000).toFixed(1),f:r.f,fd:r.fd,th:t,al:r.al.toArray().map(x=>+x.toFixed(3)),pa:r.pa.toArray().map(x=>+x.toFixed(3)),rest:r.W.clone().addScaledVector(r.al,GA).addScaledVector(r.pa,GP).divideScalar(G[w].S).toArray().map(x=>+x.toFixed(4))});}
 L.sort((a,b)=>b.tot-a.tot);out[w]=L;console.log(w,'ins',sd.ins,'cand',res.length,((Date.now()-t0)/1000).toFixed(1)+'s');for(const l of L.slice(0,4))console.log('  ',l.phi,l.psi,l.s,l.zo,'tot',l.tot,'area',l.area,'wr',l.wr,'fd',l.fd.join('|'),'th',JSON.stringify(l.th));}
fs.writeFileSync(a2,JSON.stringify(out));
