// 어부·정비공: 받은 모델(뼈 56개, 손가락 편 손, 2048 그림) → 게임용(뼈 22개, 총 쥔 손, 삼각형 약 8천4백, 1024 그림)
// 쓰는 법: npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp 한 빈 폴더에서 node isle_char_build.mjs fisher|mechanic 원본.glb 나온것.glb 8400
import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS, EXTTextureWebP, KHRMeshQuantization} from '@gltf-transform/extensions';
import {prune, dedup} from '@gltf-transform/functions'; import {MeshoptSimplifier as MS} from 'meshoptimizer'; import sharp from 'sharp';
const [,, id, src, out, tgt='8400'] = process.argv;
const SQX=+(process.env.SQX||0.18), SQZ=+(process.env.SQZ||0.14);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS); await MS.ready;
const d=await io.read(src), r=d.getRoot();
const V={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nm:a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]}};
const rot=(v,n,a)=>{const c=Math.cos(a),s=Math.sin(a),k=V.dot(n,v)*(1-c),x=V.cr(n,v);return[v[0]*c+x[0]*s+n[0]*k,v[1]*c+x[1]*s+n[1]*k,v[2]*c+x[2]*s+n[2]*k]};
const skin=r.listSkins()[0], J=skin.listJoints(), nm=J.map(j=>j.getName().replace('mixamorig:','')), at={}; J.forEach((j,i)=>at[nm[i]]=j.getWorldTranslation());
const mesh=r.listMeshes()[0], pr=mesh.listPrimitives()[0], arr=s=>Float32Array.from(pr.getAttribute(s).getArray());
let P=arr('POSITION'),N=arr('NORMAL'),U=arr('TEXCOORD_0'),ji=Uint16Array.from(pr.getAttribute('JOINTS_0').getArray()),jw=arr('WEIGHTS_0'),I=Uint32Array.from(pr.getIndices().getArray()),n=P.length/3;
// 쉬는 자세 = 묶은 자세인지 확인
{const ib=skin.getInverseBindMatrices();let mx=0;J.forEach((j,k)=>{const w=j.getWorldMatrix(),m=ib.getElement(k,[]);for(let c=0;c<4;c++)for(let q=0;q<4;q++){let s=0;for(let e=0;e<4;e++)s+=w[e*4+q]*m[c*4+e];mx=Math.max(mx,Math.abs(s-(c===q?1:0)))}});console.log('bind err',mx.toFixed(5))}
// ── 1. 손가락을 총 쥔 모양으로 굽혀 굳힘
const K={Index:[0.55,0.75,0.45],Middle:[0.75,0.95,0.6],Ring:[0.85,1.0,0.65],Pinky:[0.9,1.05,0.65]};
for(const [S,sx] of [['Left',1],['Right',-1]]){
  const h=at[S+'Hand'],mid=at[S+'HandMiddle1'],al=V.nm(V.sub(mid,h)),pl0=[-sx,0,0],palm=V.nm(V.sub(pl0,V.mul(al,V.dot(al,pl0)))),ax=V.nm(V.cr(al,palm));   // al → palm 쪽으로 굽힘
  const F={}; for(const f in K){let ps=[1,2,3].map(k=>at[S+'Hand'+f+k]);F[f]=ps}
  const pose=(f,k,v,isN)=>{const ps=F[f];for(let q=k;q>=0;q--){if(isN)v=rot(v,ax,K[f][q]);else v=V.add(rot(V.sub(v,ps[q]),ax,K[f][q]),ps[q])}return v};
  const th=[1,2,3].map(k=>at[S+'HandThumb'+k]),tA=[0.15,0.45,0.35],tax=V.nm(V.cr(V.nm(V.sub(th[2],th[0])),V.nm(V.add(palm,V.mul(al,-0.2)))));
  const tpose=(k,v,isN)=>{for(let q=k;q>=0;q--){if(isN)v=rot(v,tax,tA[q]);else v=V.add(rot(V.sub(v,th[q]),tax,tA[q]),th[q])}return v};
  const hi=nm.indexOf(S+'Hand'); let cnt=0;
  for(let i=0;i<n;i++){
    let p=[0,0,0],q=[0,0,0],any=false; const v=[P[i*3],P[i*3+1],P[i*3+2]],w=[N[i*3],N[i*3+1],N[i*3+2]];
    for(let k=0;k<4;k++){const wt=jw[i*4+k];if(!wt)continue;const m=nm[ji[i*4+k]].match(/^(Left|Right)Hand(Index|Middle|Ring|Pinky|Thumb)([123])$/);let a=v,b=w;if(m&&m[1]===S){any=true;const kk=+m[3]-1;a=m[2]==='Thumb'?tpose(kk,v):pose(m[2],kk,v);b=m[2]==='Thumb'?tpose(kk,w,1):pose(m[2],kk,w,1)}p=V.add(p,V.mul(a,wt));q=V.add(q,V.mul(b,wt))}
    if(any){cnt++;const s=jw[i*4]+jw[i*4+1]+jw[i*4+2]+jw[i*4+3];P.set(V.mul(p,1/s),i*3);N.set(V.nm(q),i*3)}
  }
  console.log(S,'fingers verts',cnt);
}
// ── 2. 뼈 줄이기
const keep=nm.filter(x=>!/Hand(Index|Middle|Ring|Pinky|Thumb)|Toe_End|HeadTop|headfront/.test(x)), to=nm.map(x=>keep.includes(x)?keep.indexOf(x):keep.indexOf(/Toe_End/.test(x)?x.slice(0,x.indexOf('Toe'))+'ToeBase':/HeadTop|headfront/.test(x)?'Head':x.match(/^(Left|Right)Hand/)[0]));
{const A=new Uint16Array(n*4),W=new Float32Array(n*4);for(let i=0;i<n;i++){const m=new Map();for(let k=0;k<4;k++)if(jw[i*4+k]>0){const t=to[ji[i*4+k]];m.set(t,(m.get(t)||0)+jw[i*4+k])}const L=[...m].sort((a,b)=>b[1]-a[1]).slice(0,4),s=L.reduce((a,b)=>a+b[1],0);L.forEach(([t,w],k)=>{A[i*4+k]=t;W[i*4+k]=w/s})}ji=A;jw=W}
// ── 3. 그림 읽기
const tex=r.listTextures()[0], T0=await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({resolveWithObject:true}),TW=T0.info.width,TH=T0.info.height,TD=T0.data;
const texAt=(u,v)=>{const x=Math.min(TW-1,Math.max(0,Math.floor(u*TW))),y=Math.min(TH-1,Math.max(0,Math.floor(v*TH))),o=(y*TW+x)*3;return[TD[o],TD[o+1],TD[o+2]]};
const hsv=(R,G,B)=>{const mx=Math.max(R,G,B),mn=Math.min(R,G,B),c=mx-mn;let h=0;if(c)h=mx===R?((G-B)/c+6)%6:mx===G?(B-R)/c+2:(R-G)/c+4;return[h*60,mx?c/mx:0,mx/255]};
const push=(o,off)=>{const a=n++;return a};
// ── 4. 어부 모자 챙 밑면(없던 면): 챙 삼각형을 뒤집어 4mm 아래에 한 겹 더
let hat=0;
if(id==='fisher'){
  const hd=at.Head, sel=[]; let y1=0; for(let i=0;i<n;i++)y1=Math.max(y1,P[i*3+1]);
  for(let t=0;t<I.length;t+=3){const c=[0,0,0],uv=[0,0];for(let k=0;k<3;k++){const i=I[t+k];for(let q=0;q<3;q++)c[q]+=P[i*3+q]/3;uv[0]+=U[i*2]/3;uv[1]+=U[i*2+1]/3}
    const [h,s]=hsv(...texAt(...uv)); if(c[1]>hd[1]+0.02&&h>140&&h<200&&s>0.35){const rr=Math.hypot(c[0]-hd[0],c[2]-hd[2]);if(rr>0.135||c[1]<y1-0.13)sel.push(t)}}
  const map=new Map(),add=[]; const PP=[...P],NN=[...N],UU=[...U],JJ=[...ji],WW=[...jw];
  for(const t of sel){const v=[I[t],I[t+2],I[t+1]].map(i=>{if(!map.has(i)){map.set(i,PP.length/3);PP.push(P[i*3]-N[i*3]*0.004,P[i*3+1]-N[i*3+1]*0.004,P[i*3+2]-N[i*3+2]*0.004);NN.push(-N[i*3],-N[i*3+1],-N[i*3+2]);UU.push(U[i*2],U[i*2+1]);for(let k=0;k<4;k++){JJ.push(ji[i*4+k]);WW.push(jw[i*4+k])}}return map.get(i)});add.push(...v)}
  P=Float32Array.from(PP);N=Float32Array.from(NN);U=Float32Array.from(UU);ji=Uint16Array.from(JJ);jw=Float32Array.from(WW);I=Uint32Array.from([...I,...add]);n=P.length/3;hat=sel.length;
}
console.log('hat brim tris',hat,'tris',I.length/3);
// ── 4-1. 우비에 덮인 바지(엉덩이·허벅지 위)는 1.6cm 안으로: 기거나 앉을 때 우비 뒷자락을 뚫지 않게
if(id==='fisher'){const y0=at.LeftUpLeg[1]-(at.LeftUpLeg[1]-at.LeftLeg[1])*0.45;let c=0;const hz=at.Hips[2];
  for(let i=0;i<n;i++){const y=P[i*3+1];if(y<y0||y>at.Spine1[1])continue;const [h,s,v]=hsv(...texAt(U[i*2],U[i*2+1]));if(!(h>195&&h<245&&s>0.3&&v<0.6))continue;const side=Math.abs(P[i*3]),z=P[i*3+2]-hz;if(z>0.03&&side<0.13)continue;
    const k=0.016*Math.min(1,(y-y0)/0.05);for(let q=0;q<3;q++)P[i*3+q]-=N[i*3+q]*k;c++}
  console.log('pants tucked',c)}
// ── 4-2. 우비 품 줄이기(뛰거나 총을 들 때 윗팔이 옆구리 속으로 사라지던 것)와 밑단 뼈 무게(앉을 때 허벅지가 앞자락을 뚫던 것)
if(id==='fisher'){
  const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}, ai=keep.map(k=>/Arm|Hand/.test(k)?1:0), hd=keep.indexOf('Head'), ys=at.LeftArm[1], yh=at.Hips[1], hz=at.Spine1[2], cx=(at.LeftArm[0]+at.RightArm[0])/2;
  let c=0,m=0; const li=keep.indexOf('LeftUpLeg'),ri=keep.indexOf('RightUpLeg');
  for(let i=0;i<n;i++){const y=P[i*3+1];let wa=0;for(let k=0;k<4;k++)if(ai[ji[i*4+k]]||ji[i*4+k]===hd)wa+=jw[i*4+k];
    const f=ss(yh-0.17,yh+0.10,y)*(1-ss(ys-0.10,ys+0.03,y))*(1-Math.min(1,wa));
    if(f>0){P[i*3]=cx+(P[i*3]-cx)*(1-SQX*f);P[i*3+2]=hz+(P[i*3+2]-hz)*(1-SQZ*f);c++}
    const [h,s,v]=hsv(...texAt(U[i*2],U[i*2+1])); if(!(h>30&&h<58&&s>0.55&&v>0.35)||wa>0.2||y>yh+0.02)continue;   // 우비 밑단
    const sd=P[i*3]-cx, fr=ss(-0.05,0.10,P[i*3+2]-at.Hips[2]), w=(1-ss(yh-0.16,yh+0.02,y))*(0.30+0.62*fr), L=ss(-0.06,0.06,sd), M=new Map();
    for(let k=0;k<4;k++)if(jw[i*4+k]>0){const b=ji[i*4+k]===li||ji[i*4+k]===ri?-1:ji[i*4+k];if(b>=0)M.set(b,(M.get(b)||0)+jw[i*4+k])}
    let t=0;for(const x of M.values())t+=x;if(!t){M.set(keep.indexOf('Hips'),1);t=1}for(const [k,x] of M)M.set(k,x/t*(1-w));
    let old=0;for(let k=0;k<4;k++)if(ji[i*4+k]===li||ji[i*4+k]===ri)old+=jw[i*4+k]; if(old>w)continue;
    if(L>0)M.set(li,w*L);if(L<1)M.set(ri,w*(1-L));const Q=[...M].sort((a,b)=>b[1]-a[1]).slice(0,4),S=Q.reduce((a,b)=>a+b[1],0);for(let k=0;k<4;k++){ji[i*4+k]=Q[k]?Q[k][0]:0;jw[i*4+k]=Q[k]?Q[k][1]/S:0}m++}
  console.log('coat slim',c,'hem weights',m)}
// ── 5. 삼각형 줄이기: 머리·손은 촘촘히 남김(잠금), 나머지에서 줄임
{
  const lock=new Uint8Array(n),hdI=keep.indexOf('Head'),hn=[keep.indexOf('LeftHand'),keep.indexOf('RightHand')];
  const at2=new Float32Array(n*5);for(let i=0;i<n;i++){at2[i*5]=N[i*3];at2[i*5+1]=N[i*3+1];at2[i*5+2]=N[i*3+2];at2[i*5+3]=U[i*2];at2[i*5+4]=U[i*2+1]}
  // 얼굴 앞은 잠금
  for(let i=0;i<n;i++){const b=ji[i*4];if(b===hdI&&P[i*3+2]>at.Head[2]+0.05&&P[i*3+1]<at.Head[1]+0.16)lock[i]=1}
  const [ix,err]=MS.simplifyWithAttributes(I,P,3,at2,5,[0.35,0.35,0.35,1.2,1.2],lock,+tgt*3,0.03,[]);
  console.log('simplify',I.length/3,'->',ix.length/3,'err',err.toFixed(4),'locked',lock.reduce((a,b)=>a+b,0)); I=ix;
}
{const mp=new Int32Array(n).fill(-1);let m=0;for(const i of I)if(mp[i]<0)mp[i]=m++;const g=(A,k,C)=>{const o=new C(m*k);for(let i=0;i<n;i++)if(mp[i]>=0)for(let q=0;q<k;q++)o[mp[i]*k+q]=A[i*k+q];return o};P=g(P,3,Float32Array);N=g(N,3,Float32Array);U=g(U,2,Float32Array);ji=g(ji,4,Uint16Array);jw=g(jw,4,Float32Array);I=I.map(i=>mp[i]);n=m}
// ── 6. 키 1.75m, 가운데 맞춤, 정수로
const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<n;i++)for(let q=0;q<3;q++){mn[q]=Math.min(mn[q],P[i*3+q]);mx[q]=Math.max(mx[q],P[i*3+q])}
const sc=1.75/(mx[1]-mn[1]),cx=(at.LeftArm[0]+at.RightArm[0])/2,c=[cx,(mn[1]+mx[1])/2,0],H=(mx[1]-mn[1])/2;
const p16=new Int16Array(n*3);for(let i=0;i<n;i++)for(let q=0;q<3;q++)p16[i*3+q]=Math.round(Math.max(-1,Math.min(1,(P[i*3+q]-c[q])/H))*32767);
const n8=new Int8Array(n*3);for(let i=0;i<n*3;i++)n8[i]=Math.round(N[i]*127);
const u16=new Uint16Array(n*2);for(let i=0;i<n*2;i++)u16[i]=Math.round(Math.min(1,Math.max(0,U[i]))*65535);
const w8=new Uint8Array(n*4);for(let i=0;i<n;i++){let s=0;for(let k=0;k<4;k++)s+=(w8[i*4+k]=Math.round(jw[i*4+k]*255));w8[i*4]+=255-s}
const buf=r.listBuffers()[0],acc=(a,t,nz)=>d.createAccessor().setType(t).setArray(a).setNormalized(nz).setBuffer(buf);
pr.setAttribute('TANGENT',null).setAttribute('POSITION',acc(p16,'VEC3',true)).setAttribute('NORMAL',acc(n8,'VEC3',true)).setAttribute('TEXCOORD_0',acc(u16,'VEC2',true)).setAttribute('JOINTS_0',acc(Uint8Array.from(ji),'VEC4',false)).setAttribute('WEIGHTS_0',acc(w8,'VEC4',true)).setIndices(acc(Uint16Array.from(I),'SCALAR',false));
// 뼈대: 자리 배율, 바닥이 0, 가운데 0
r.listAnimations().forEach(a=>{a.listChannels().forEach(x=>x.dispose());a.listSamplers().forEach(x=>x.dispose());a.dispose()});
const by=Object.fromEntries(J.map((j,i)=>[nm[i],j]));
for(const j of J)j.setTranslation(V.mul(j.getTranslation(),sc)); {const h=by.Hips,t=h.getTranslation();h.setTranslation([t[0]-cx*sc,t[1]-mn[1]*sc,t[2]])}
const old=new Set(J);skin.setInverseBindMatrices(null);J.forEach(j=>skin.removeJoint(j));keep.forEach(k=>skin.addJoint(by[k]));
const ibm=new Float32Array(keep.length*16);
const inv=m=>{const R=[m[0],m[4],m[8],m[1],m[5],m[9],m[2],m[6],m[10]],s2=1/(m[0]*m[0]+m[1]*m[1]+m[2]*m[2]);const o=new Array(16).fill(0);for(let q=0;q<3;q++)for(let e=0;e<3;e++)o[e*4+q]=m[q*4+e]*s2;const t=[m[12],m[13],m[14]];for(let q=0;q<3;q++)o[12+q]=-(o[q]*t[0]+o[4+q]*t[1]+o[8+q]*t[2]);o[15]=1;return o};
const G=[H*sc,0,0,0,0,H*sc,0,0,0,0,H*sc,0,0,H*sc,0,1];   // 기하 좌표(±1) → m, 발바닥 0
const mulM=(a,b)=>{const o=new Array(16).fill(0);for(let c=0;c<4;c++)for(let q=0;q<4;q++)for(let e=0;e<4;e++)o[c*4+q]+=a[e*4+q]*b[c*4+e];return o};
keep.forEach((k,i)=>ibm.set(mulM(inv(by[k].getWorldMatrix()),G),i*16));
skin.setInverseBindMatrices(acc(ibm,'MAT4',false));
for(const j of J)if(!keep.includes(nm[J.indexOf(j)]))j.dispose();
mesh.setName('char_'+id); r.listNodes().find(x=>x.getMesh()).setName('char_'+id);
// ── 7. 그림: 1024, 튀는 색 낮추기, 투명 칸 = 옷 무늬 자리표
const S=1024, small=await sharp(Buffer.from(tex.getImage())).removeAlpha().resize(S,S,{kernel:'lanczos3'}).raw().toBuffer(), o=Buffer.alloc(S*S*4), mk=Buffer.alloc(S*S);
const rgb=(h,s,v)=>{const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c,q=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return q.map(e=>Math.round((e+m)*255))};
for(let i=0;i<S*S;i++){let[h,s,v]=hsv(small[i*3],small[i*3+1],small[i*3+2]);let cloth=0;
  if(id==='fisher'){if(h>34&&h<56&&s>0.62&&v>0.4){cloth=1;h=h*0.55+42*0.45;s*=0.84;v*=0.74}else if(h>140&&h<200&&s>0.35){s*=0.82;v*=0.85}else if(s<0.25&&v>0.6)v*=0.84}
  else{if(h>8&&h<30&&s>0.66&&v>0.42){cloth=1;s*=0.82;v*=0.80}else if(h>28&&h<56&&s<0.45&&v>0.6){v*=0.80;s*=0.9}else if((h>340||h<8)&&s>0.6)v*=0.95}
  const q=rgb(h,s,v);o[i*4]=q[0];o[i*4+1]=q[1];o[i*4+2]=q[2];mk[i]=cloth?255:0}
if(id==='fisher'){   // 맨손 → 목장갑: 손 뼈에 붙은 삼각형 자리를 크림색 실장갑으로(내 화면 장갑과 같게)
  const hs=[keep.indexOf('LeftHand'),keep.indexOf('RightHand')],G2=new Uint8Array(S*S),IN=new Uint8Array(S*S),wh=i=>{let s=0;for(let k=0;k<4;k++)if(hs.includes(ji[i*4+k]))s+=jw[i*4+k];return s};let c=0;
  // 손가락·손바닥은 붉은 코팅, 손등·손목은 크림색 실
  const cu=i=>{const S2=P[i*3]>at.Hips[0]?'Left':'Right',sx=S2==='Left'?1:-1,h=at[S2+'Hand'],m=at[S2+'HandMiddle1'],L=Math.hypot(...V.sub(m,h)),al=V.nm(V.sub(m,h)),pl0=[-sx,0,0],pm=V.nm(V.sub(pl0,V.mul(al,V.dot(al,pl0)))),v=[P[i*3]-h[0],P[i*3+1]-h[1],P[i*3+2]-h[2]],a=V.dot(v,al)/L;return Math.max(a-0.80,Math.min(a-0.25,V.dot([N[i*3],N[i*3+1],N[i*3+2]],pm)-0.15))};
  for(let t=0;t<I.length;t+=3){const a=[I[t],I[t+1],I[t+2]],w=a.map(wh),rd=a.map(cu);if(Math.max(...w)<0.5)continue;const p=a.map(i=>[U[i*2]*S,U[i*2+1]*S]),ar=(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[2][0]-p[0][0])*(p[1][1]-p[0][1]);if(!ar)continue;
    for(let y=Math.floor(Math.min(...p.map(e=>e[1])))-2;y<=Math.max(...p.map(e=>e[1]))+2;y++)for(let x=Math.floor(Math.min(...p.map(e=>e[0])))-2;x<=Math.max(...p.map(e=>e[0]))+2;x++){if(x<0||y<0||x>=S||y>=S)continue;const e=(i,j)=>((p[j][0]-p[i][0])*(y+.5-p[i][1])-(p[j][1]-p[i][1])*(x+.5-p[i][0]))/ar;const u0=e(1,2),u1=e(2,0),u2=e(0,1),pad=2.2*Math.max(...[[0,1],[1,2],[2,0]].map(([i,j])=>Math.hypot(p[j][0]-p[i][0],p[j][1]-p[i][1])))/Math.abs(ar);
      if(u0>-pad&&u1>-pad&&u2>-pad){const ww=u0*w[0]+u1*w[1]+u2*w[2];const rr=u0*rd[0]+u1*rd[1]+u2*rd[2];if(ww>0.5){const inn=u0>=0&&u1>=0&&u2>=0,q=y*S+x;if(inn||!IN[q]){G2[q]=ww<0.62?2:rr>0?3:1;if(inn)IN[q]=1}}else if(u0>=0&&u1>=0&&u2>=0){G2[y*S+x]=0;IN[y*S+x]=1}}}
    c++}
  let sum=0,cn=0;for(let i=0;i<S*S;i++)if(G2[i]){sum+=small[i*3]*.3+small[i*3+1]*.59+small[i*3+2]*.11;cn++} const av=sum/cn;
  for(let i=0;i<S*S;i++)if(G2[i]){const l=(small[i*3]*.3+small[i*3+1]*.59+small[i*3+2]*.11)/av,k=Math.max(.45,Math.min(1.2,.35+.65*l))*(G2[i]===2?.72:1)*(((i%S)+(i/S|0))%3?1:.93);if(G2[i]===3){o[i*4]=Math.min(255,146*k);o[i*4+1]=70*k;o[i*4+2]=52*k;mk[i]=0;continue}o[i*4]=Math.min(255,182*k);o[i*4+1]=Math.min(255,170*k);o[i*4+2]=Math.min(255,142*k);mk[i]=0}
  console.log('glove tris',c,'px',cn)}
let mb=await sharp(mk,{raw:{width:S,height:S,channels:1}}).median(5).blur(0.8).raw().toBuffer(); if(mb.length!==S*S){const k=mb.length/(S*S);mb=Buffer.from(Uint8Array.from({length:S*S},(_,i)=>mb[i*k]))}
for(let i=0;i<S*S;i++)o[i*4+3]=128+Math.round(mb[i]*127/255);
await sharp(o,{raw:{width:S,height:S,channels:4}}).png().toFile(`${process.env.OUTDIR||"/tmp"}/${id}-tex.png`); await sharp(mb,{raw:{width:S,height:S,channels:1}}).png().toFile(`${process.env.OUTDIR||"/tmp"}/${id}-mask.png`);
const wb=await sharp(o,{raw:{width:S,height:S,channels:4}}).webp({quality:80,alphaQuality:60,effort:6,smartSubsample:true}).toBuffer();
d.createExtension(EXTTextureWebP).setRequired(true); d.createExtension(KHRMeshQuantization).setRequired(true);
tex.setImage(wb).setMimeType('image/webp').setName('char_'+id); const mt=r.listMaterials()[0]; mt.listExtensions().forEach(e=>e.dispose());   // 덧붙은 재질 성질(반사율)은 뗌: 병사와 같은 셰이더를 써서 새 번역이 없음
 mt.setName('char_'+id).setRoughnessFactor(0.82).setMetallicFactor(0).setAlphaMode('OPAQUE');
await d.transform(prune({keepAttributes:true,keepLeaves:true}),dedup()); await io.write(out,d);
console.log(id,'verts',n,'tris',I.length/3,'bones',keep.length,'webp',wb.length,'file',(await import('fs')).statSync(out).size);
