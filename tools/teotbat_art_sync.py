# 화가 그림 → 저장소 사본. 원본은 읽기만 하고, 게임에 붙이는 몇 줄은 여기서 자동으로 넣는다(그림이 바뀌면 다시 돌리면 끝).
# 붙일 자리 글이 바뀌었으면 '못 찾음'으로 멈추고 아무 파일도 쓰지 않는다. 쓰는 법: teotbat_art_sync.sh [장소 그림 폴더] [장터 그림 폴더] [밭 그림 폴더]
# 한 파일만: ONLY=mk teotbat_art_sync.sh '' 장터폴더 (field·art·people·mk·face·place 중 쉼표로)
import os,sys
G='/mnt/project-files/5raksil-farm/';a=(sys.argv[1:]+['','',''])[:3];T=(a[0] or G+'새그림-3').rstrip('/')+'/';M=(a[1] or G+'새그림-장터').rstrip('/')+'/';N=(a[2] or G+'새그림').rstrip('/')+'/'
J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','playground/static/js/');OUT={}
def put(n,s):OUT[n]=s
B=open(J+'teotbat-draw.js').read().split('\n')[0]+'\n'
def ed(s,*prs):
    for a,b in prs:
        assert s.count(a)==1,('못 찾음',s.count(a),a[:90]); s=s.replace(a,b)
    return s
s=open(N+'field.js').read()
s=ed(s,
 ("function scarecrow(f = 0) {","function scarecrow(f = 0, hat = '') {"),
 ("  s.part(ell(28 + d, 10, 14, 3.4), P.straw, { r: 2, fn: x => (x % 3 === 0 ? -.14 : 0) }); s.part((x, y) => ell(28 + d, 8, 7.6, 7)(x, y) && y < 10, P.straw, { r: 3, base: .6 }); s.box(21 + d, 8, 15, 2, P.green.c[1]); return s.outline(); }",
  "  if (hat === 'none') { for (const a of [-4, -1, 2, 5]) s.part(cap(28 + d + a * .6, 9, 28 + d + a * 1.4, 4, .8, .5), P.straw, { r: 1, base: .6 }); } else if (hat === 'hknit' || hat === 'hred') { const H = hat === 'hred' ? P.red : P.must; s.part((x, y) => ell(28 + d, 11, 8.4, 8)(x, y) && y < 11, H, { r: 3, base: .6 }); s.part(rr(20 + d, 9, 17, 4, 2), hat === 'hred' ? P.white : P.cream, { r: 1, base: .7 }); s.part(ell(28 + d, 3, 2.6, 2.6), hat === 'hred' ? P.white : P.red, { r: 1, base: .7 }); }\n"
  "  else { s.part(ell(28 + d, 10, 14, 3.4), P.straw, { r: 2, fn: x => (x % 3 === 0 ? -.14 : 0) }); s.part((x, y) => ell(28 + d, 8, 7.6, 7)(x, y) && y < 10, P.straw, { r: 3, base: .6 }); s.box(21 + d, 8, 15, 2, P.green.c[1]); } return s.outline(); }"),
 ("  const sc = [0, 1].map(i => scarecrow(i)),","  if (!F.GAME) { const sc = [0, 1].map(i => scarecrow(i)),"),
 ("g => g.drawImage(sci[0].sh, sx - 28, sy));","g => g.drawImage(sci[0].sh, sx - 28, sy)); }"),
 ("  { const m = [0, 1, 2].map(i => Goods.magpie(i).cv())","  if (!F.GAME) { const m = [0, 1, 2].map(i => Goods.magpie(i).cv())"),
 ("  const S = { W, H, SW: L.SW","  const at = i => (i < 12 || !L.bed2 ? [fx + (i % 4) * CW, fy + Math.floor(i / 4) * CH] : [L.bed2.x + ((i - 12) % L.bed2.cols) * CW, L.bed2.y + Math.floor((i - 12) / L.bed2.cols) * CH]);   // 틀 연결: 12칸째부터는 셋째 고랑\n  const LV = sp => Math.round(Math.max(0, Math.min(1, sp)) * 7) / 7;\n  const S = { prep(sp) { const lv = LV(sp); if (!made[lv]) { made[lv] = build(kind, lv); } for (const k in made) if (+k !== lv && Object.keys(made).length > 2) delete made[k]; return made[lv]; }, has: sp => !!made[LV(sp)], W, H, SW: L.SW"),
 ("const ox = -Math.round((W - vw) / 2), oy = -Math.round((H - vh) / 2)","const ox = st.cam ? st.cam[0] : -Math.round((W - vw) / 2), oy = st.cam ? st.cam[1] : -Math.round((H - vh) / 2)"),
 ("    st.plots.forEach((p, i) => { const x = fx + (i % 4) * CW, y = fy + Math.floor(i / 4) * CH,","    if (st.plots.length > 12 && L.bed2) { const q = memo('bed2' + lv + kind, () => { const b = L.bed2, w = b.cols * CW + 18, h = Math.ceil(6 / b.cols) * CH + 14, s = new Px(w, h); s.part(rr(0, 0, w, h, 7), P.soil, { r: 3, k: 1.6, base: .34, line: false }); return s.cv(); }); g.drawImage(q, L.bed2.x - 9, L.bed2.y - 7); }\n    st.plots.forEach((p, i) => { const [x, y] = at(i), dx = p.dx || 0, up = p.lift || 0,"),
 ("lv].join(), () => soil(k, i % 5, 1 - lv).cv()), x, y); if (p.s === 2)","lv].join(), () => soil(k, i % 5, 1 - lv).cv()), x, y); if (p.s === 0 && p.h) g.drawImage(memo(['soc', 'till', i % 5, lv].join(), () => soil('till', i % 5, 1 - lv).cv()), 0, 0, CW, 24, x, y, CW, 24); if (p.s === 2)"),
 ("g.drawImage(q.c, 0, 0, 66, 22, x - 4, yf - 37, 66, 22); g.drawImage(q.c, 0, 22, 66, 18, x - 5, yf - 15, 66, 18); } else g.drawImage(q.c, x - 5, yf - 37); }","g.drawImage(q.c, 0, 0, 66, 22, x - 4 + dx, yf - 37 - up, 66, 22); g.drawImage(q.c, 0, 22, 66, 18, x - 5 + dx, yf - 15 - up, 66, 18); } else g.drawImage(q.c, x - 5 + dx, yf - 37 - up); }"),
 ("add(y, g => { g.drawImage(b.c, x - 25, y - 32);","const [nx, ny] = st.ngm && st.ngm[i] || [0, 0]; add(y, g => { g.drawImage(b.c, x - 25 + nx, y - 32 - ny);"),
 ("    L.ng.forEach(([x, y], i) => { if (!st.ng","    (st.ngp || L.ng).forEach(([x, y], i) => { if (!st.ng"),
 ("    ents.sort((a, b) => a.y - b.y || a.i - b.i);","    if (st.ents) for (const e of st.ents) add(e.y, e.draw, e.shadow);\n    ents.sort((a, b) => a.y - b.y || a.i - b.i);"),
 ("    /* 화면 틀: 창 모서리에 붙인다.","    if (st.noUI) return;                                           // 게임은 자기 화면 틀을 그린다\n    /* 화면 틀: 창 모서리에 붙인다."),
 ("LAYF, PLANT, CELL: [CW, CH] });","LAYF, PLANT, ICON, uiTool: tool, uiBtn: btn, uiDrop: drop, CELL: [CW, CH] });"),
)
put('teotbat-fa-field.js',B+s)
for n in ('art','people'): put('teotbat-fa-%s.js'%n,B+open(N+n+'.js').read())
# 장터 장면을 게임이 몰 수 있게 끼우는 몇 줄(opt.game). 원본 값은 그대로고, 게임일 때만 다르게 움직인다. 연결은 teotbat-mkskin.js
def mkGame(q):
    def opt(q,a,b):                                                # 없어도 게임은 도는 것: 못 찾으면 알리고 넘어간다
        if q.count(a)!=1: print('건너뜀(장터 그림이 바뀜)',a[:70]); return q
        return q.replace(a,b)
    i=q.index('draw(g, t, vw = W, vh = H) {'); h,d=q[:i],q[i:]
    n=d.count('of ents) if ('); assert n>=4,('못 찾음',n,'draw 의 ents 돌기'); d=d.replace('of ents) if (','of all) if (')
    d=ed(d,
     ("const [ox, oy] = S.view(vw, vh);","const [ox, oy] = S.cam || S.view(vw, vh), all = S.dyn && S.dyn.length ? [...ents, ...S.dyn].sort((a, b) => a.y - b.y || (a.i || 0) - (b.i || 0)) : ents;"),
     ("    if (D.goods === 'basket') { const lx = bx[0]","    if (S.top) S.top(g, t);\n    if (D.goods === 'basket' && !opt.game) { const lx = bx[0]"),
     (" ui(g, vw, vh); } });"," if (!opt.game) ui(g, vw, vh); } });"),
     ("p.dx = p.dy = 0;","p.dx = p.mx || 0; p.dy = 0;"),
    )
    h=ed(h,
     ("  else deck.map(","  else if (opt.game && D.goods === 'basket') add(ty + 25, g => { for (let i = 0; i < 3; i++) if (S.deck) S.deck(g, i, bx[i], ty); });\n  else deck.map("),
     ("if (mgHide || D.umb) return; const q = tm % 5;","if (mgHide || S.noMag || D.umb) return; const q = tm % 5;"),
     ("people.push(me); add(y, g => { ","people.push(me); add(y, g => { if (me.off) return; "),
     ("g => g.drawImage(actorP(n, me.pose).idle[0].sh,","g => me.off || g.drawImage(actorP(n, me.pose).idle[0].sh,"),
     ("  return Object.assign(S, { W, H, kind, ents,","  Object.assign(S, { clerk, people, geo: { mx, my, mw, ty, bx, gy, lane: L.lane, back: L.back, phone } });\n  return Object.assign(S, { W, H, kind, ents,"),
    )
    h=opt(h,"add(ty + 25, g => { g.fillStyle = '#7f4b38'; g.fillRect(mx + dx - 14","add(ty + 25, g => { if (S.gone > i) return; g.fillStyle = '#7f4b38'; g.fillRect(mx + dx - 14")
    h=opt(h,"if (n === 'grandpa') {","if (n === 'grandpa' || n === 'dogman') {")
    h=opt(h,"cloth: 'green', tarp: 'sky', back","cloth: 'green', tarp: opt.tarp || 'sky', back")
    # 한 장 비용: 뒤쪽(그림자·먼 사람·빛 섞기)과 앞쪽 띠는 세 장에 나눠 뒤집어 그린다. 손님 이름난 그림(f)은 늘 매 장 새로
    a,b,c,e='    sl.clearRect(0, 0, W, H);','    drips(g); flags(g);',"    g.globalCompositeOperation = 'saturation';",'g.drawImage(gAir, 0, 0);'
    i0,i1,i2=d.index(a),d.index(b),d.index(c); i3=d.index(e,i2)+len(e); t1,t2,t3=d[i0:i1],d[i1:i2],d[i2:i3]
    n0=d.index('    ng.clearRect(0, 0, W, H);'); n1=d.index('g.drawImage(near, 0, 0);',n0); nr=d[n0:n1]
    t1=ed(t1,('if (e.shadow) e.shadow(sl)','if (e.shadow && !(e.live && e.f)) e.shadow(sl)'))
    stg=('    { const go = i => { const g = S.lay[1 - S.li].getContext(\'2d\'); if (i === 0) { g.globalAlpha = 1; g.drawImage(bg, 0, 0);\n'+t1+' } else if (i === 1) {\n'+t2+' } else {\n'+t3+'\n S.li = 1 - S.li; } };\n'
      '      if (!S.lay) { S.lay = [mk(W, H), mk(W, H)]; S.li = 0; S.st = 0; S.sync = 1; } if (S.sync) { S.sync = 0; go(0); go(1); go(2); S.st = 0; S.nr = 1; } else { go(S.st); S.st = (S.st + 1) % 3; }\n'
      '      g.drawImage(S.lay[S.li], 0, 0); g.globalAlpha = D.shadow; for (const e of all) if (e.live && e.f && e.shadow) e.shadow(g); g.globalAlpha = 1; }\n')
    d=d[:i0]+stg+d[i3:n0]+'    if (S.nr || S.st === 1) { S.nr = 0;\n'+nr+'}\n    '+d[n1:]
    d=ed(d,('g.imageSmoothingEnabled = false; g.drawImage(bg, 0, 0);','g.imageSmoothingEnabled = false;'))
    q=h+d
    return ed(q,("G.FarmArt = { P, C, PAL,","G.FarmArt = { PF, walkSideG, castShadow, text, mat, dim, bold, P, C, PAL,"))
# 간판 글자(갈무리11, SIL OFL 1.1, © Lee Minseo quiple): 그림에 나오는 글자만 추려 파일 안에 넣는다. fonttools 가 없으면 전에 추린 것을 그대로 쓴다
def extra():
    import base64,re,subprocess,tempfile
    f=J+'teotbat-fa-mk.js'; old=re.findall(r"url\((data:font/woff2[^)]*)\)",open(f).read()) if os.path.exists(f) else []
    try:
        import fontTools.subset,brotli
        ch=''.join(sorted(set(re.findall('[가-힣]',''.join(re.findall("'[^'\\n]{1,14}'",open(M+'art.js').read()))+'영례네텃밭할머니와손주채소'+'초열스무하루이틀사흘나흘닷새엿이레여드레아흐레날'+''.join(re.findall(r'const BARK=\{.*?\n\s*const BK=',open(J+'teotbat-story.js').read(),re.S))))))+' !?.,·'
        u=[]
        for w in ('Galmuri11','Galmuri11-Bold'):
            o=tempfile.mktemp('.woff2'); subprocess.check_call([sys.executable,'-m','fontTools.subset',M+w+'.woff2','--text='+ch,'--flavor=woff2','--output-file='+o,'--layout-features=','--name-IDs=0,1,13,14'])
            u.append('data:font/woff2;base64,'+base64.b64encode(open(o,'rb').read()).decode()); os.remove(o)
    except ImportError:
        assert len(old)==2,'fonttools 와 brotli 가 필요해요(pip install fonttools brotli)'; u=old
    return "\nW2.FarmArt.fontReady=Promise.all([['400','url("+u[0]+")'],['700','url("+u[1]+")']].map(([w,u])=>{try{const f=new FontFace('Galmuri',u,{weight:w});document.fonts.add(f);return f.load().catch(()=>0)}catch(e){return 0}}));"
# 장터 그림(FarmArt2)과 대화 얼굴(Portraits): 밭 그림 도구와 이름이 겹치지 않게 따로 가둔다
for n,p in (('mk',M+'art.js'),('face',M+'portraits.js')):
    q=open(p).read(); assert q.count('})(window);')>=1
    q=q.replace('})(window);','})(W2);')
    if n=='mk': q='var W2={};\n'+mkGame(q)+extra()+'\nwindow.FarmArt2=W2.FarmArt;'
    else: q='var W2={FarmArt:window.FarmArt2};\n'+q+'\nwindow.Portraits=W2.Portraits;'
    put('teotbat-fa-%s.js'%n,B+'(function(){\n'+q+'\n})();\n')

# 이야기 장소 그림(FarmArt3): 부엌·버스 정류장·마루의 밤·내 방 창·요리 여섯·옛 사진·물건. 무거워서 따로 두고 게임이 열린 뒤 뒤에서 불러온다
q='var W3={Portraits:window.Portraits};\n'
def pt(s,a,b,n=1):
    assert s.count(a)==n,('못 찾음',s.count(a),a[:70]); return s.replace(a,b)
for n in ('season','art','people','light','field','items','ui','screens','figures','places','moments'):
    if not os.path.exists(T+n+'.js'): continue
    t=open(T+n+'.js').read()
    if n=='screens': t=pt(t,'(r.ui && r.ui(g, t, vw, vh)) || []','(!F.NOUI && r.ui && r.ui(g, t, vw, vh)) || []')   # 그림 속 단추·대사창은 게임이 그린다
    if n=='places':
        # 부엌: 할머니 자리에 그 장면의 사람. 없으면 비움
        t=pt(t,"Z.who(pose(stand, 'halmoni', { turn: -1, mood: 'smile', arms: 'one' }), sx + 244, sy + 14, .8);","(o.who || []).slice(0, 2).forEach((n, i) => Z.who(pose(stand, n, { turn: -1, mood: 'smile', arms: 'one' }), sx + 244 + i * 44, sy + 14 + i * 8, .8, i * .3));")
        # 버스: 첫날은 눈 덮인 정류장에 기사님만
        t=pt(t,"Z.who(pose(stand, 'halmoni', { turn: -1, arms: 'one', mood: 'laugh' }), dx - 6, gy + 2, .7, .3); {","if (!o.snow) Z.who(pose(stand, 'halmoni', { turn: -1, arms: 'one', mood: 'laugh' }), dx - 6, gy + 2, .7, .3); {")
        t=pt(t,"return P.grass.c[n > .6 ? 4 : n > .3 ? 3 : 2]; }); });\n  const x0 = ph ? 0 : 60;","return (o.snow ? P.snow : P.grass).c[n > .6 ? 4 : n > .3 ? 3 : 2]; }); });\n  const x0 = ph ? 0 : 60;")
        t=pt(t,"if (fld && (y - hz) > 8) {","if (fld && !o.snow && (y - hz) > 8) {")
        t=pt(t,"withSnow(0, () => { { const R = ridges(W, hz + 10, 1, 4, 'day'); Z.top","withSnow(o.snow || 0, () => { { const R = ridges(W, hz + 10, o.snow ? 0 : 1, 4, 'day'); Z.top")
        t=pt(t,"F.petals(g, W, H, t, 30); if (t % 3 < 2) F.Fx.heart(g, dx - 40, gy - 56, (t % 3) / 2);","if (!o.snow) { F.petals(g, W, H, t, 30); if (t % 3 < 2) F.Fx.heart(g, dx - 40, gy - 56, (t % 3) / 2); }")
        # 마루의 밤: 전화 말고 다른 밤 장면에도 쓴다
        # 창: 남의 집 창(그림자 여럿)
        t=pt(t,"return c ? S : undefined; }); }), wx, wy);","return c ? S : undefined; }); if (o.sil) o.sil(s, ww, wh, S); }), wx, wy);")
        t=pt(t,"Z.who(pose(stand, 'me', { back: 1 }), ph ? 200 : 372, fl + (ph ? 120 : 38), .6);","if (!o.sil) Z.who(pose(stand, 'me', { back: 1 }), ph ? 200 : 372, fl + (ph ? 120 : 38), .6);")
        t=pt(t,"top(g, t) { F.petals(g, W, H, t, 12); }, ui","top(g, t) { if (!o.cold) F.petals(g, W, H, t, 12); }, ui")
    if n=='moments':
        # 첫날 버스는 눈 덮인 옛 그림, 24일은 할머니가 내리는 새 그림
        t=pt(t,"SC.bus = (kind, o = {}) => stage(","const bus0 = SC.bus; SC.bus = (kind, o = {}) => o.snow ? bus0(kind, o) : stage(")
    q+=t.replace('})(window);','})(W3);')+'\n'
q+='W3.FarmArt.NOUI=1;window.FarmArt3=W3.FarmArt;'
put('teotbat-fa-place.js',B+'(function(){\n'+q+'\n})();\n')
for n,x in OUT.items():
    if os.environ.get('ONLY') and n[11:-3] not in os.environ['ONLY'].split(','): continue
    p=J+n;old=open(p).read() if os.path.exists(p) else ''
    if old!=x: open(p,'w').write(x);print('바뀜',n,len(x)//1024,'KB')
print('끝')
