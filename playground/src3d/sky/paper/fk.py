import json, struct, sys, numpy as np
def load(p):
    b = open(p, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + jl]); bo = 20 + jl + 8; return J, b[bo:]
CT = {5126: ('f', 4)}; NC = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}
def acc(J, B, i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; n = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(B, '<f4', a['count'] * n, o).reshape(a['count'], n)
def qmat(q):
    x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def slerp(a, b, t):
    d = float(np.dot(a, b));
    if d < 0: b = -b; d = -d
    if d > .9995: q = a + t * (b - a); return q / np.linalg.norm(q)
    th = np.arccos(d); return (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.sin(th)
def sample(p, ts):
    J, B = load(p); N = J['nodes']; par = {}
    for i, n in enumerate(N):
        for c in n.get('children', []): par[c] = i
    an = J['animations'][0]; ch = {}
    dur = 0
    for c in an['channels']:
        s = an['samplers'][c['sampler']]; T = acc(J, B, s['input'])[:, 0]; V = acc(J, B, s['output']); ch[(c['target']['node'], c['target']['path'])] = (T, V); dur = max(dur, float(T[-1]))
    def val(i, path, t, d):
        k = (i, path)
        if k not in ch: return np.array(N[i].get(path, d), float)
        T, V = ch[k]; j = int(np.searchsorted(T, t)); 
        if j <= 0: return V[0].astype(float)
        if j >= len(T): return V[-1].astype(float)
        u = (t - T[j - 1]) / max(1e-9, T[j] - T[j - 1])
        return slerp(V[j - 1].astype(float), V[j].astype(float), u) if path == 'rotation' else V[j - 1] * (1 - u) + V[j] * u
    out = []
    for f in ts:
        t = f * dur; W = {}
        def world(i):
            if i in W: return W[i]
            M = np.eye(4); M[:3, :3] = qmat(val(i, 'rotation', t, [0, 0, 0, 1])) * val(i, 'scale', t, [1, 1, 1]); M[:3, 3] = val(i, 'translation', t, [0, 0, 0])
            if i in par: M = world(par[i]) @ M
            W[i] = M; return M
        out.append({n['name']: world(i)[:3, 3].round(4).tolist() for i, n in enumerate(N) if 'name' in n})
    return dur, out
if __name__ == '__main__':
    d, o = sample(sys.argv[1], [0])
    print(d, list(o[0].keys()))
