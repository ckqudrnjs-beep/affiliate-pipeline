# 에잇섬 탈것 만들기 도구(Blender 파이썬 모듈 bpy): 모양을 코드로 짓고 → 무늬 자리(UV)를 펴고 → 색·거칠기·법선을 구워 → 작은 glb + 그림으로 내보냄.
# 좌표는 게임과 같음(m, x 오른쪽 · y 위 · z 뒤, 앞 = -z). 낮은 모양(LOW)에 붙임 조각(틈·볼트·바느질, FLOAT)을 얹어 굽는 흔한 게임 제작 방식. 바깥 자료 없음.
import bpy, bmesh, math, json, struct, os, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

def G2B(p): return Vector((p[0], -p[2], p[1]))
def B2G(p): return (p[0], p[2], -p[1])
def V(*a): return np.array(a, float)
def nrm(v): v = np.asarray(v, float); return v / (np.linalg.norm(v) or 1)

class Kit:
    def __init__(s, name, q):
        s.name, s.q, s.parts, s.fl = name, q, [], []   # q=1 PC · 0 폰
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False
        w = bpy.data.worlds.new('w'); sc.world = w
        s.mats = {}
    # ── 조각 더하기: P 점들(게임 좌표) · F 면 · mat · grp(그리는 묶음) · mir(좌우 쌍) · uvs(무늬 배율) · low=False 면 굽기에만
    def add(s, P, F, mat, grp='body', mir=True, uvs=1.0, low=True, smooth=50, flat=False, hide=False, nohi=False, to=None):
        bm = bmesh.new(); vs = [bm.verts.new(G2B(p)) for p in P]
        for f in F:
            try: bm.faces.new([vs[i] for i in f])
            except ValueError: pass
        if to is not None:
            bm.normal_update(); bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if f.normal.dot(G2B(to)) < 0])
        s.addbm(bm, mat, grp, mir, uvs, low, smooth, flat, fixn=to is None, hide=hide, nohi=nohi)
    def addbm(s, bm, mat, grp='body', mir=True, uvs=1.0, low=True, smooth=50, flat=False, fixn=True, hide=False, nohi=False):
        if fixn: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if hide: low = False
        me = bpy.data.meshes.new(mat); bm.to_mesh(me); bm.free()
        s.parts.append(dict(me=me, mat=mat, grp=grp, mir=mir, uvs=uvs, low=low, smooth=0 if flat else smooth, nohi=nohi))
    def bevel(s, bm, w, seg=1, ang=35):
        if w <= 0: return
        es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(ang)]
        bmesh.ops.bevel(bm, geom=es, offset=w, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    # 상자: 가운데 c · 크기 s · 돌림 r(도, x→y→z) · 모서리 깎기 b
    def box(s, c, sz, mat, r=(0, 0, 0), b=0.0, seg=1, taper=None, skip='', **k):
        if b > 0 and max(sz) < 0.30 and not k.get('hide') and not k.pop('lb', False):   # 작은 상자: 깎은 모서리는 굽기에만(삼각형 아낌)
            kk = {a: v for a, v in k.items() if a not in ('uvs', 'hide')}; s.box(c, sz, mat, r, 0.0, 1, taper, skip, nohi=True, **k); s.box(c, sz, mat, r, b, 1, taper, skip, hide=True, **kk); return
        x, y, z = [v / 2 for v in sz]; t = taper or (1, 1)
        P = [V(sx * x * (t[0] if sy > 0 else 1), sy * y, zz * z * (t[1] if sy > 0 else 1)) for sy in (-1, 1) for sx, zz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        R = rot(r); P = [R @ p + np.array(c, float) for p in P]
        F = {'-y': (0, 1, 2, 3), '+y': (7, 6, 5, 4), '-z': (4, 5, 1, 0), '+x': (5, 6, 2, 1), '+z': (6, 7, 3, 2), '-x': (7, 4, 0, 3)}
        bm = bmesh.new(); vs = [bm.verts.new(G2B(p)) for p in P]
        fs = {n: bm.faces.new([vs[i] for i in f]) for n, f in F.items()}
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        dead = [fs[n] for n in fs if n in skip.split(',')]
        if b > 0 and s.q >= 1 or b >= 0.03: s.bevel(bm, b, seg if s.q else 1)
        if dead: bmesh.ops.delete(bm, geom=[f for f in dead if f.is_valid], context='FACES')
        s.addbm(bm, mat, fixn=False, **k)
    # 옆모양(축에 수직인 2D 다각형)을 a0→a1 로 밀어 냄. ax='x': (z,y) · 'z': (x,y) · 'y': (x,z)
    def prism(s, prof, a0, a1, mat, ax='x', b=0.0, seg=1, only=None, caps='ab', M=None, off=(0, 0, 0), **k):
        def pt(q, a): return V(a, q[1], q[0]) if ax == 'x' else V(q[0], q[1], a) if ax == 'z' else V(q[0], a, q[1])
        n = len(prof); o = np.array(off, float); T = (lambda p: (M @ p if M is not None else p) + o)
        bm = bmesh.new(); A = [bm.verts.new(G2B(T(pt(q, a0)))) for q in prof]; B = [bm.verts.new(G2B(T(pt(q, a1)))) for q in prof]
        fa = bm.faces.new(A); fb = bm.faces.new(B[::-1])
        for i in range(n): bm.faces.new([A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if b > 0 and (s.q or b >= 0.03):
            es = [e for e in bm.edges if e.calc_face_angle(0) > math.radians(50 if only is None else 50)]
            if only == 'b': sb = set(B); es = [e for e in es if e.verts[0] in sb and e.verts[1] in sb]
            bmesh.ops.bevel(bm, geom=es, offset=b, segments=seg if s.q else 1, profile=0.5, affect='EDGES', clamp_overlap=True)
        dd = [f for f, c in ((fa, 'a'), (fb, 'b')) if c not in caps and f.is_valid]
        if dd: bmesh.ops.delete(bm, geom=dd, context='FACES')
        s.addbm(bm, mat, fixn=False, **k)
    # 관: 점들을 잇는 둥근 관(반지름 r 또는 점마다). sh=(가로,세로) 배율이면 납작한 관
    def tube(s, path, r, mat, seg=8, cap=True, closed=False, sh=None, up=(0, 1, 0), a0=0.0, **k):
        P = [np.array(p, float) for p in path]; n = len(P); rr = r if hasattr(r, '__len__') else [r] * n
        T = []
        for i in range(n):
            if closed: d = P[(i + 1) % n] - P[i - 1]
            else: d = nrm(P[min(i + 1, n - 1)] - P[i]) + nrm(P[i] - P[max(i - 1, 0)])
            T.append(nrm(d))
        u = np.array(up, float); u = u - T[0] * u.dot(T[0])
        if np.linalg.norm(u) < 0.05: u = V(1, 0, 0) - T[0] * T[0][0]
        u = nrm(u); rings = []; bm = bmesh.new()
        for i in range(n):
            u = nrm(u - T[i] * u.dot(T[i])); w = np.cross(T[i], u); ring = []
            m = 1.0
            if 0 < i < n - 1 or closed: m = 1 / max(0.6, abs(T[i].dot(nrm(P[(i + 1) % n] - P[i]))))
            for j in range(seg):
                a = 2 * math.pi * (j + 0.5) / seg + a0; ring.append(bm.verts.new(G2B(P[i] + (u * math.cos(a) * (sh[1] if sh else 1) + w * math.sin(a) * (sh[0] if sh else 1)) * rr[i] * m)))
            rings.append(ring)
        for i in range(n if closed else n - 1):
            A, B = rings[i], rings[(i + 1) % n]
            for j in range(seg): bm.faces.new([A[j], A[(j + 1) % seg], B[(j + 1) % seg], B[j]])
        if cap and not closed: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
        s.addbm(bm, mat, **k)
    # 돌린 모양: prof = [(반지름, 축 위 자리)...] · axis 방향 · c 가운데 · wob(j, i) 반지름 더하기
    def lathe(s, prof, c, axis, mat, seg=16, wob=None, up=None, a0=0.0, arc=1.0, **k):
        ax = nrm(axis); u = np.array(up, float) if up is not None else (V(0, 1, 0) if abs(ax[1]) < 0.9 else V(0, 0, 1)); u = nrm(u - ax * u.dot(ax)); w = np.cross(ax, u); c = np.array(c, float)
        bm = bmesh.new(); rings = []
        for i, (r, h) in enumerate(prof):
            if r < 1e-5: rings.append([bm.verts.new(G2B(c + ax * h))]); continue
            rings.append([bm.verts.new(G2B(c + ax * (h if wob is None else h + wob(j, i)[1]) + (u * math.cos(a) + w * math.sin(a)) * (r if wob is None else r + wob(j, i)[0]))) for j in range(seg if arc >= 1 else seg + 1) for a in [2 * math.pi * arc * j / seg + a0]])
        n = seg
        for A, B in zip(rings, rings[1:]):
            for j in range(n):
                j1 = (j + 1) % len(A) if len(A) > 1 else 0; k1 = (j + 1) % len(B) if len(B) > 1 else 0
                q = [A[j if len(A) > 1 else 0], A[j1], B[k1], B[j if len(B) > 1 else 0]]
                q = [v for i, v in enumerate(q) if v not in q[:i]]
                if len(q) > 2: bm.faces.new(q)
        bm.normal_update(); sgn = 0.0   # 바깥 = (dh, -dr): 테두리는 안→밖→안, 접시는 밖→가운데 순서로 적음
        for i, (A, B) in enumerate(zip(rings, rings[1:])):
            dr, dh = prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]; f = [f for f in A[0].link_faces if any(v in B for v in f.verts)][0]; m = sum((V(*B2G(v.co)) for v in f.verts), V(0, 0, 0)) / len(f.verts) - c; rad = nrm(m - ax * m.dot(ax)); sgn += float(V(*B2G(f.normal)).dot(rad * dh - ax * dr)) * f.calc_area()
        if sgn < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        s.addbm(bm, mat, fixn=False, **k)
    # 줄 세운 단면(같은 점 수)을 이음
    def loft(s, secs, mat, closed=True, cap=True, **k):
        bm = bmesh.new(); R = [[bm.verts.new(G2B(p)) for p in sec] for sec in secs]; n = len(R[0])
        for A, B in zip(R, R[1:]):
            for j in range(n if closed else n - 1):
                try: bm.faces.new([A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]])
                except ValueError: pass
        if cap and closed: bm.faces.new(R[0][::-1]); bm.faces.new(R[-1])
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        s.addbm(bm, mat, **k)
    # ── 붙임 조각(굽기에만): 지금까지의 모양 겉에 맞춰 붙임
    def tree(s):
        P, F = [], []
        for p in s.parts:
            if p['mat'] in ('seam',) or p.get('fl'): continue
            for m in ((1, -1) if p['mir'] else (1,)):
                o = len(P); P += [Vector((v.co.x * m, v.co.y, v.co.z)) for v in p['me'].vertices]; F += [[o + i for i in f.vertices] for f in p['me'].polygons]
        return BVHTree.FromPolygons(P, F)
    def snap(s, p, d, reach=0.12):
        if not hasattr(s, '_t') or s._tn != len([1 for p_ in s.parts if not p_.get('fl')]): s._t = s.tree(); s._tn = len([1 for p_ in s.parts if not p_.get('fl')])
        o, dd = G2B(p), G2B(nrm(d)); h = s._t.ray_cast(o + dd * reach, -dd, reach * 2.2)
        if h[0] is None: return np.array(p, float), nrm(d)
        n = V(*B2G(h[1])); n = n if n.dot(nrm(d)) > 0 else -n
        return V(*B2G(h[0])), n
    def seam(s, pts, d, w=0.007, mat='seam', step=0.03, mir=True, closed=False, h=0.0015, raised=False, reach=0.12, grp='body'):
        pts = [np.array(p, float) for p in pts]; pts = pts + [pts[0]] if closed else pts; Q = []
        for a, b in zip(pts, pts[1:]):
            n = max(1, int(np.linalg.norm(b - a) / step)); Q += [a + (b - a) * i / n for i in range(n)]
        Q.append(pts[-1]); H = [s.snap(q, d, reach) for q in Q]; P, F = [], []
        for i, (q, n) in enumerate(H):
            t = nrm(H[min(i + 1, len(H) - 1)][0] - H[max(i - 1, 0)][0]); u = nrm(np.cross(n, t))
            lo, hi = (0.0006, h) if raised else (h, 0.0002)
            P += [q - u * w / 2 + n * lo, q + n * hi, q + u * w / 2 + n * lo]
            if i: k = i * 3; F += [(k - 3, k - 2, k + 1, k), (k - 2, k - 1, k + 2, k + 1)]
        s.float_(P, F, mat, mir, d, grp)
    def float_(s, P, F, mat, mir, d, grp='body', smooth=20):
        bm = bmesh.new(); vs = [bm.verts.new(G2B(p)) for p in P]
        for f in F: bm.faces.new([vs[i] for i in f])
        bm.normal_update(); dd = G2B(nrm(d))
        for f in bm.faces:
            if f.normal.dot(dd) < 0: f.normal_flip()
        me = bpy.data.meshes.new('fl'); bm.to_mesh(me); bm.free()
        s.parts.append(dict(me=me, mat=mat, grp=grp, mir=mir, uvs=1, low=False, smooth=smooth, fl=True))
    # 볼트 머리(육각 또는 둥근)
    def bolt(s, p, d, r=0.009, mat='bolt', n=6, h=0.004, mir=True, washer=True, reach=0.12, dome=False):
        q, nn = s.snap(p, d, reach); t = nrm(np.cross(nn, V(0.3, 1, 0.2))); u = np.cross(nn, t); P, F = [], []
        def ring(rr, hh, m): o = len(P); P.extend(q + (t * math.cos(2 * math.pi * j / m) + u * math.sin(2 * math.pi * j / m)) * rr + nn * hh for j in range(m)); return o
        if washer:
            a, b = ring(r * 1.7, 0.0004, 12), ring(r * 1.6, 0.0016, 12); F += [(a + j, a + (j + 1) % 12, b + (j + 1) % 12, b + j) for j in range(12)]; F.append(tuple(range(b, b + 12)))
        a, b = ring(r, 0.001, n), ring(r * (0.55 if dome else 0.86), h, n); F += [(a + j, a + (j + 1) % n, b + (j + 1) % n, b + j) for j in range(n)]; F.append(tuple(range(b, b + n)))
        s.float_(P, F, mat, mir, nn)
    # 얕은 판(손잡이·이름판 자리·살): 겉에 붙인 작은 상자
    def plate(s, p, d, w, h, t, mat, upd=(0, 1, 0), mir=True, b=0.2, reach=0.12):
        q, n = s.snap(p, d, reach); v = np.array(upd, float); v = nrm(v - n * v.dot(n)); u = np.cross(v, n); P, F = [], []
        for hh, k in ((0.0004, 1.0), (t, 1 - b)):
            for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1)): kx = 1 - (1 - k) * min(1, h / w); ky = 1 - (1 - k) * min(1, w / h); P.append(q + u * a * w / 2 * kx + v * c * h / 2 * ky + n * hh)
        F = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]
        s.float_(P, F, mat, mir, n)
    def disc(s, p, d, prof, mat, n=20, mir=True, reach=0.12):   # 둥근 붙임(계기판·등·마개): prof = [(반지름, 높이)]
        q, nn = s.snap(p, d, reach); t = nrm(np.cross(nn, V(0.3, 1, 0.2))); u = np.cross(nn, t); P, F = [], []
        for i, (r, h) in enumerate(prof):
            P += [q + (t * math.cos(2 * math.pi * j / n) + u * math.sin(2 * math.pi * j / n)) * r + nn * h for j in range(n)]
            if i: a, b = (i - 1) * n, i * n; F += [(a + j, a + (j + 1) % n, b + (j + 1) % n, b + j) for j in range(n)]
        F.append(tuple(range(len(P) - n, len(P)))); s.float_(P, F, mat, mir, nn, smooth=35)
    # ───────── 재질(굽는 색) ─────────
    # kind 별 값: base 색 · rough · wear(모서리 벗겨짐) · chip · dust(먼지) · mud(아래 흙) · bump
    def mat(s, name, base, rough=0.6, wear=0.0, wcol=(0.30, 0.29, 0.27), wrough=0.38, chip=0.0, dust=0.3, mud=0.0, y0=0.45, y1=1.15, streak=0.0, bump=0.0, bscale=30.0, fade=0.0, var=0.12, rust=0.0, weave=0.0, dcol=(0.36, 0.28, 0.185), ao=0.75, wrinkle=0.0, ringc=None):
        m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
        def nd(t, **kw):
            n = N.new(t)
            for k_, v in kw.items(): setattr(n, k_, v)
            return n
        def lk(a, b): L.new(a, b)
        def val(x, sock):
            if hasattr(x, 'links') or hasattr(x, 'is_output'): lk(x, sock)
            else: sock.default_value = x
        def mth(op, a, b=0.0, c=0.0, clamp=False):
            n = nd('ShaderNodeMath', operation=op, use_clamp=clamp); val(a, n.inputs[0]); val(b, n.inputs[1]); val(c, n.inputs[2]); return n.outputs[0]
        def step(x, a, b): n = nd('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); val(x, n.inputs['Value']); n.inputs['From Min'].default_value = a; n.inputs['From Max'].default_value = b; return n.outputs['Result']
        def mixc(f, a, b):
            n = nd('ShaderNodeMix', data_type='RGBA'); val(f, n.inputs[0])
            for x, i in ((a, 6), (b, 7)): val(x if hasattr(x, 'is_output') else (*x, 1), n.inputs[i])
            return n.outputs[2]
        def mixf(f, a, b): n = nd('ShaderNodeMix', data_type='FLOAT'); val(f, n.inputs[0]); val(a, n.inputs[2]); val(b, n.inputs[3]); return n.outputs[0]
        geo = nd('ShaderNodeNewGeometry'); P = geo.outputs['Position']; sep = nd('ShaderNodeSeparateXYZ'); lk(P, sep.inputs[0]); Y = sep.outputs['Z']
        def noise(sc, det=4, st=(1, 1, 1), off=0.0, rgh=0.55):
            mp = nd('ShaderNodeMapping'); lk(P, mp.inputs[0]); mp.inputs['Scale'].default_value = st; mp.inputs['Location'].default_value = (off, off * 1.7, off * 0.6)
            n = nd('ShaderNodeTexNoise'); lk(mp.outputs[0], n.inputs['Vector']); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = rgh; return n.outputs[0]
        bev = nd('ShaderNodeBevel', samples=6); bev.inputs['Radius'].default_value = 0.011
        dot = nd('ShaderNodeVectorMath', operation='DOT_PRODUCT'); lk(bev.outputs[0], dot.inputs[0]); lk(geo.outputs['Normal'], dot.inputs[1]); edge = mth('SUBTRACT', 1.0, dot.outputs['Value'])
        aoB = nd('ShaderNodeAmbientOcclusion', samples=12); aoB.inputs['Distance'].default_value = 0.45; aoS = nd('ShaderNodeAmbientOcclusion', samples=8); aoS.inputs['Distance'].default_value = 0.035
        A, C = aoB.outputs['AO'], aoS.outputs['AO']
        sn = nd('ShaderNodeSeparateXYZ'); lk(geo.outputs['Normal'], sn.inputs[0]); up = step(sn.outputs['Z'], 0.25, 0.95); side = mth('SUBTRACT', 1.0, mth('ABSOLUTE', sn.outputs['Z']))
        n1, n2, n3 = noise(2.2, 3), noise(9, 5, off=3.1), noise(55, 4, off=7.7)
        col = (*base, 1); k = mth('ADD', 1 - var, mth('MULTIPLY', mth('ADD', mth('MULTIPLY', n1, 1.2), mth('MULTIPLY', n2, 0.8)), var))
        rgb = nd('ShaderNodeRGB'); rgb.outputs[0].default_value = col
        def mulc(c, f): n = nd('ShaderNodeVectorMath', operation='SCALE'); lk(c, n.inputs[0]); val(f, n.inputs['Scale']); return n.outputs[0]
        c = mulc(rgb.outputs[0], k); r = mth('ADD', rough, mth('MULTIPLY', mth('SUBTRACT', n2, 0.5), 0.28 * min(1.0, rough / 0.35)))
        if fade: f = mth('MULTIPLY', mth('MULTIPLY', up, step(n1, 0.3, 0.7)), fade); g = [min(1, 0.22 + b * 1.15) for b in base]; c = mixc(f, c, g); r = mth('ADD', r, mth('MULTIPLY', f, 0.2))
        if weave:   # 천: 씨실·날실 결 + 때 탄 자리
            w1 = noise(420, 1, st=(1, 0.12, 0.12), off=1.3); w2 = noise(420, 1, st=(0.12, 1, 1), off=5.3); c = mulc(c, mth('ADD', 1 - weave * 0.5, mth('MULTIPLY', mth('ADD', w1, w2), weave * 0.5))); c = mixc(mth('MULTIPLY', step(n2, 0.5, 0.75), 0.35), c, [b * 0.45 for b in base])
        if rust: f = mth('MULTIPLY', step(mth('ADD', mth('MULTIPLY', n2, 0.7), mth('MULTIPLY', n3, 0.3)), 0.62 - rust * 0.2, 0.74 - rust * 0.15), 0.85); c = mixc(f, c, mixc(n3, (0.10, 0.038, 0.016), (0.20, 0.085, 0.032))); r = mixf(f, r, 0.88)
        if chip:   # 잔 벗겨짐: 작은 조각 + 가는 긁힘
            f = mth('MULTIPLY', step(mth('ADD', n3, mth('MULTIPLY', mth('SUBTRACT', n2, 0.5), 0.55)), 0.715 - 0.06 * chip, 0.735 - 0.06 * chip), step(n1, 0.35, 0.55)); c = mixc(f, c, wcol); r = mixf(f, r, wrough)
            sc = mth('MAXIMUM', step(noise(26, 2, st=(1, 0.05, 1.4), off=2.2, rgh=0.4), 0.70, 0.72), step(noise(30, 2, st=(1.3, 1, 0.045), off=8.2, rgh=0.4), 0.715, 0.735)); f = mth('MULTIPLY', mth('MULTIPLY', sc, step(n2, 0.45, 0.6)), 0.55 * chip); c = mixc(f, c, [min(1, b * 1.6 + 0.10) for b in base])
        if wear:
            e = mth('MULTIPLY', step(edge, 0.010, 0.07), step(C, 0.55, 0.85)); f = step(mth('ADD', mth('MULTIPLY', e, 0.62), mth('MULTIPLY', mth('ADD', n2, n3), 0.42)), 1.02 - 0.22 * wear, 1.12 - 0.22 * wear); f = mth('MULTIPLY', f, e); c = mixc(f, c, wcol); r = mixf(f, r, wrough)
            f2 = mth('MULTIPLY', e, 0.22); c = mixc(f2, c, [min(1, b * 1.7 + 0.05) for b in base])
        if streak: st = noise(16, 3, st=(1, 1, 0.07), off=4.4); f = mth('MULTIPLY', mth('MULTIPLY', step(st, 0.5, 0.72), side), streak); c = mixc(f, c, mulc(mixc(0.5, c, dcol), 0.55))
        cav = mth('SUBTRACT', 1.0, step(C, 0.35, 0.95))
        if dust: f = mth('ADD', mth('MULTIPLY', mth('MULTIPLY', up, step(mth('ADD', mth('MULTIPLY', n1, 0.55), mth('MULTIPLY', n2, 0.45)), 0.38, 0.66)), dust), mth('ADD', mth('MULTIPLY', cav, dust * 0.7), dust * 0.12), clamp=True); c = mixc(f, c, dcol); r = mixf(f, r, 0.95)
        if mud:   # 아래로 갈수록 흙: 옅은 먼지 + 튄 흙 알갱이
            g = mth('SUBTRACT', 1.0, step(Y, y0, y1)); f = mth('MULTIPLY', mth('MULTIPLY', g, mth('ADD', 0.35, n2)), mud, clamp=True); c = mixc(f, c, dcol); r = mixf(f, r, 0.96)
            sp = step(mth('ADD', mth('ADD', mth('MULTIPLY', noise(38, 3, off=9.1, rgh=0.7), 0.7), mth('MULTIPLY', n2, 0.3)), mth('MULTIPLY', g, 0.16 * min(1.2, mud))), 0.635, 0.675); f = mth('MULTIPLY', mth('MULTIPLY', sp, step(g, 0.05, 0.5)), 0.85); c = mixc(f, c, [d * 0.62 for d in dcol]); r = mixf(f, r, 0.97)
        am = mth('ADD', 1 - ao, mth('MULTIPLY', mth('MULTIPLY', step(A, 0.0, 0.92), mth('ADD', 0.45, mth('MULTIPLY', C, 0.55))), ao)); c = mulc(c, am)
        eC = nd('ShaderNodeEmission'); lk(c, eC.inputs[0]); eR = nd('ShaderNodeEmission'); lk(r if hasattr(r, 'is_output') else r, eR.inputs[0])
        nn = bev.outputs[0]
        def bmp(h, dist, st_):
            nonlocal nn; b = nd('ShaderNodeBump'); lk(h, b.inputs['Height']); b.inputs['Distance'].default_value = dist; b.inputs['Strength'].default_value = st_; lk(nn, b.inputs['Normal']); nn = b.outputs[0]
        if wrinkle: bmp(noise(7, 4, st=(1, 1.6, 0.8), off=6.6, rgh=0.6), 0.03, wrinkle)
        if bump: bmp(noise(bscale, 4, off=2.9), 0.004, bump)
        if fade: bmp(noise(2.6, 2, off=1.9), 0.02, 0.35)   # 얇은 철판의 아주 얕은 굴곡
        dif = nd('ShaderNodeBsdfDiffuse'); lk(nn, dif.inputs['Normal']); out = nd('ShaderNodeOutputMaterial'); lk(dif.outputs[0], out.inputs[0])
        s.mats[name] = dict(m=m, C=eC, R=eR, N=dif, out=out)
        return m
    # ───────── 굽기 ─────────
    def _obj(s, parts, name, mirror):
        bm = bmesh.new(); fl = bm.faces.layers.int.new('part'); names = sorted(s.mats)
        for i, p in s_enum(parts):
            for m in ((1, -1) if (mirror and p['mir']) else (1,)):
                b2 = bmesh.new(); b2.from_mesh(p['me'])
                if m < 0:
                    for v in b2.verts: v.co.x *= -1
                    for f in b2.faces: f.normal_flip()
                b2.normal_update(); vm = [bm.verts.new(v.co) for v in b2.verts]; sm = p['smooth']
                for f in b2.faces:
                    try: nf = bm.faces.new([vm[v.index] for v in f.verts])
                    except ValueError: continue
                    nf[fl] = i; nf.material_index = names.index(p['mat']); nf.smooth = sm > 0
                bm.edges.ensure_lookup_table(); b2.free()
        bm.normal_update()
        for e in bm.edges:
            sm = parts[e.link_faces[0][fl]]['smooth'] if e.link_faces else 50
            e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(3.2) < math.radians(sm)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        for n in names: me.materials.append(s.mats[n]['m'])
        return o
    def tris(s, big=False):
        if big:
            for i, p in enumerate(s.parts):
                n = sum(len(f.vertices) - 2 for f in p['me'].polygons) * (2 if p['mir'] else 1)
                if p['low'] and n > 50: v = p['me'].vertices[0].co; print(n, p['mat'], [round(x, 2) for x in B2G(v)])
        T = {}
        for p in s.parts:
            if p['low']: k = p['grp'] + ':' + p.get('tag', p['mat']); T[k] = T.get(k, 0) + sum(len(f.vertices) - 2 for f in p['me'].polygons) * (2 if p['mir'] else 1)
        print(sum(T.values()), sorted(T.items(), key=lambda x: -x[1]))
    def bake(s, size, out, samples=12, margin=0.0035, ext=0.006):
        low = [p for p in s.parts if p['low']]; s.low = low; lo = s._obj(low, 'low', False); hi = s._obj([p for p in s.parts if not p.get('nohi')], 'hi', True); s.lo = lo
        C = bpy.context; vl = C.view_layer
        for o in (hi,): o.select_set(False)
        vl.objects.active = lo; lo.select_set(True)
        md = lo.modifiers.new('wn', 'WEIGHTED_NORMAL'); md.keep_sharp = True; bpy.ops.object.modifier_apply(modifier='wn')
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(52), island_margin=0.0, area_weight=0.6, correct_aspect=True)
        bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
        me = lo.data; uv = me.uv_layers.active.data; att = me.attributes['part'].data
        for f in me.polygons:
            k = low[att[f.index].value]['uvs']
            if k != 1:
                for li in f.loop_indices: uv[li].uv = uv[li].uv * k
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=margin, shape_method='CONCAVE' if s.q else 'AABB'); bpy.ops.object.mode_set(mode='OBJECT')
        me = lo.data; uv = me.uv_layers.active.data; a = 0.0
        for f in me.polygons:
            q = [uv[li].uv for li in f.loop_indices]; a += abs(sum(q[i].x * q[(i + 1) % len(q)].y - q[(i + 1) % len(q)].x * q[i].y for i in range(len(q)))) / 2
        print(s.name, 'uv fill', round(a, 3), 'low tris', sum(len(f.vertices) - 2 for f in me.polygons))
        sc = C.scene; sc.cycles.samples = samples; b = sc.render.bake; b.use_selected_to_active = True; b.cage_extrusion = ext; b.max_ray_distance = ext * 3.2; b.margin = max(4, size // 170); b.normal_space = 'TANGENT'; b.use_clear = True
        res = {}; hi.select_set(True); vl.objects.active = lo
        for ps in ('C', 'R', 'N'):
            im = bpy.data.images.new(ps, size, size, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
            for d in s.mats.values():
                nt = d['m'].node_tree; tn = nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage'); tn.name = 'BK'; tn.image = im; nt.nodes.active = tn; tn.select = True; nt.links.new(d[ps].outputs[0], d['out'].inputs[0])
            sc.cycles.samples = samples if ps != 'R' else max(4, samples // 2)
            bpy.ops.object.bake(type='NORMAL' if ps == 'N' else 'EMIT')
            px = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(px); res[ps] = px.reshape(size, size, 4)[::-1, :, :3].copy(); bpy.data.images.remove(im)
        np.savez_compressed(out, **{k: v.astype(np.float16) for k, v in res.items()}); hi.hide_render = True
        return res
    # ───────── 내보내기: 묶음별 삼각형(좌우 쌍은 뒤집어 한 번 더) → 양자화 glb ─────────
    def groups(s, extra=None):
        me = s.lo.data; me.calc_loop_triangles(); uv = me.uv_layers.active.data; att = me.attributes['part'].data; cn = me.corner_normals; G = {}
        for t in me.loop_triangles:
            p = s.low[att[t.polygon_index].value]; rows = [(*B2G(me.vertices[me.loops[li].vertex_index].co), *B2G(cn[li].vector), uv[li].uv.x, 1 - uv[li].uv.y) for li in t.loops]
            G.setdefault(p['grp'], []).append(rows)
            if p['mir']: G[p['grp']].append([(-r[0], *r[1:3], -r[3], *r[4:]) for r in rows][::-1])
        return {k: np.array(v, float).reshape(-1, 8) for k, v in G.items()}

def s_enum(x): return enumerate(x)
def rot(r):
    if isinstance(r, np.ndarray): return r
    a, b, c = [math.radians(v) for v in r]
    X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]); Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return Z @ Y @ X
def arc(cz, cy, r, a0, a1, n):   # (z,y) 원호(도)
    return [(cz + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r, cy + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r) for i in range(n + 1)]

def xform(T, R=None, t=(0, 0, 0)):   # 묶음 옮기기(스페어 바퀴처럼 같은 모양 다시 쓰기)
    o = T.copy(); R = np.eye(3) if R is None else R; o[:, :3] = T[:, :3] @ R.T + np.array(t); o[:, 3:6] = T[:, 3:6] @ R.T; return o

def write_glb(path, groups):   # 자리 int16 · 법선 int8 · 무늬 uint16 (KHR_mesh_quantization, 디코더 없이 three.js 가 바로 읽음)
    buf = bytearray(); bv, ac, ms, nd = [], [], [], []
    def push(a, target, **acc):
        while len(buf) % 4: buf.append(0)
        bv.append(dict(buffer=0, byteOffset=len(buf), byteLength=a.nbytes, target=target, **({'byteStride': a.strides[0]} if target == 34962 else {}))); buf.extend(a.tobytes()); ac.append(dict(bufferView=len(bv) - 1, count=len(a), **acc)); return len(ac) - 1
    info = {}
    for name, T in groups.items():
        key = np.round(np.c_[T[:, :3] * 8000, T[:, 3:6] * 100, T[:, 6:] * 16000]).astype(np.int64); _, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); U = T[ix]
        c = (U[:, :3].max(0) + U[:, :3].min(0)) / 2; k = float(np.abs(U[:, :3] - c).max()) or 1
        p = np.zeros((len(U), 4), np.int16); p[:, :3] = np.round((U[:, :3] - c) / k * 32767); n = np.zeros((len(U), 4), np.int8); nn = U[:, 3:6] / np.maximum(1e-9, np.linalg.norm(U[:, 3:6], axis=1))[:, None]; n[:, :3] = np.round(nn * 127); t = np.round(np.clip(U[:, 6:8], 0, 1) * 65535).astype(np.uint16)
        idx = inv.astype(np.uint16 if len(U) < 65535 else np.uint32); f = idx.reshape(-1, 3); f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; idx = f.ravel()
        at = dict(POSITION=push(p, 34962, componentType=5122, normalized=True, type='VEC3', min=[-32767] * 3, max=[32767] * 3), NORMAL=push(n, 34962, componentType=5120, normalized=True, type='VEC3'), TEXCOORD_0=push(t, 34962, componentType=5123, normalized=True, type='VEC2'))
        ms.append(dict(primitives=[dict(attributes=at, indices=push(idx, 34963, componentType=5123 if idx.dtype == np.uint16 else 5125, type='SCALAR'), mode=4)])); nd.append(dict(name=name, mesh=len(ms) - 1, scale=[k] * 3, translation=[float(v) for v in c])); info[name] = len(f)
    while len(buf) % 4: buf.append(0)
    J = json.dumps(dict(asset=dict(version='2.0', generator='isle_veh'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(nd))))], nodes=nd, meshes=ms, accessors=ac, bufferViews=bv, buffers=[dict(byteLength=len(buf))]), separators=(',', ':')).encode()
    J += b' ' * (-len(J) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(buf)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
    print(path, os.path.getsize(path), info); return info

def mirror_view(K, c, w, h, d=(0, 0, 1), up=(0, 1, 0), mir=True):   # 거울에 비친 뒤 풍경(아주 흐린 하늘·숲 띠·땅): 가운데 c · 폭 w · 높이 h
    c, d, u = np.array(c, float), nrm(d), nrm(up)
    for y0, y1, m in ((-0.5, -0.17, 'mirg'), (-0.17, 0.0, 'mirt'), (0.0, 0.10, 'mirh')): K.plate(c + u * h * (y0 + y1) / 2, d, w, h * (y1 - y0) * 1.02, 0.0004, m, upd=tuple(u), mir=mir, b=0.0, reach=0.02)
    r = np.cross(u, d)
    for i in range(7): x = -0.44 + i * 0.147; K.plate(c + r * w * x + u * h * (0.01 + 0.028 * math.sin(i * 2.3)), d, w * 0.13, h * (0.06 + 0.03 * math.cos(i * 3.1)), 0.0006, 'mirt', upd=tuple(u), mir=mir, b=0.3, reach=0.02)
def mirror_mats(K):
    K.mat('mirg', (0.105, 0.088, 0.055), 0.16, dust=0.10, var=0.3, ao=0.2); K.mat('mirt', (0.030, 0.044, 0.018), 0.16, dust=0.06, var=0.5, ao=0.2); K.mat('mirh', (0.42, 0.46, 0.46), 0.12, dust=0.08, ao=0.2)
