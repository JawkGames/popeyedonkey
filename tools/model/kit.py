"""Model kit: distance-field parts -> light meshes with exact normals, colour, material and baked ambient occlusion.
A model is a tree of nodes; every node is one draw-ready mesh. All models go into web/assets/models.bin (see src/view/models.js)."""
import json, sys, numpy as np, fast_simplification, trimesh
from sdf import *
from sdf import smooth as sstep

def hexc(c): c = c.lstrip('#'); c = ''.join(x * 2 for x in c) if len(c) == 3 else c; return np.array([int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)], f32)
def mixc(a, b, t): return a + (b - a) * np.clip(t, 0, 1)[:, None]
def union(*fs): return lambda p: np.minimum.reduce([f(p) for f in fs])
def blend(k, *fs):
    def g(p):
        d = fs[0](p)
        for f in fs[1:]: d = fuse(d, f(p), k)
        return d
    return g
def rot(a, axis='x'):
    c, s = np.cos(a), np.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis], f32)
def at(f, pos=(0, 0, 0), R=None):
    P = V(*pos); return (lambda p: f(p - P)) if R is None else (lambda p: f((p - P) @ R))
def sph(c, r): C = V(*c); return lambda p: np.linalg.norm(p - C, axis=-1) - r
def tor(p, R, r): return np.hypot(np.hypot(p[:, 0], p[:, 2]) - R, p[:, 1]) - r
def cyl(p, r, h, e=.01): d = np.stack([np.hypot(p[:, 0], p[:, 2]) - r + e, np.abs(p[:, 1]) - h + e], -1); return np.minimum(d.max(-1), 0) + np.linalg.norm(np.maximum(d, 0), axis=-1) - e
def path(p, pts, radii):                      # chain of round cones
    d = None
    for a, b, ra, rb in zip(pts[:-1], pts[1:], radii[:-1], radii[1:]):
        e = cone(p, a, b, ra, rb); d = e if d is None else fuse(d, e, min(ra, rb) * .7)
    return d
def noise(p, f=6., seed=0):
    r = np.random.RandomState(seed); o = 0
    for i in range(4):
        k = r.normal(size=3); k = k / np.linalg.norm(k) * f * (1 + i * .55); o = o + np.sin(p @ k.astype(f32) + r.rand() * 6.3) / (1 + i * .6)
    return o * .4

class Part:
    def __init__(s, fn, lo, hi, tris, col, h=None, rough=.6, metal=0., glow=0., slot=0, flat=False):
        lo, hi = np.array(lo, float), np.array(hi, float); h = h or float(np.max(hi - lo)) / 72
        v, f = surface(fn, lo - h * 2, hi + h * 2, h)
        if len(f) > tris: v, f = fast_simplification.simplify(v.astype(f32), f.astype(np.int32), target_count=int(tris), agg=3)
        v = v.astype(f32)
        for _ in range(2): v = v - np.clip(fn(v), -h, h)[:, None] * grad(fn, v, h * .4)
        n = grad(fn, v, h * .55)
        t = v[f]; fn_ = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); keep = np.linalg.norm(fn_, axis=1) > 1e-10; f = f[keep]
        if np.mean((fn_[keep] * n[f].mean(1)).sum(1)) < 0: f = f[:, ::-1]
        s.v, s.f, s.n = v, f.astype(np.int64), n.astype(f32); s.paint(col); k = len(v)
        ev = lambda x: np.broadcast_to(np.asarray(x(v) if callable(x) else x, f32), (k,)).copy()
        s.rough, s.metal, s.glow, s.slot = ev(rough), ev(metal), ev(glow), np.full(k, slot)
    def paint(s, col): s.c = np.broadcast_to(np.asarray(col(s.v) if callable(col) else hexc(col), f32), (len(s.v), 3)).copy()
class Raw(Part):
    def __init__(s, v, f, n, c, rough=.6, metal=0., glow=0., slot=0):
        s.v, s.f, s.n = np.asarray(v, f32), np.asarray(f, np.int64), np.asarray(n, f32); k = len(s.v); s.c = np.broadcast_to(np.asarray(c, f32), (k, 3)).copy()
        s.rough, s.metal, s.glow, s.slot = np.full(k, rough, f32), np.full(k, metal, f32), np.full(k, glow, f32), np.full(k, slot)
class Node:
    def __init__(s, name, parts, pivot=(0, 0, 0), parent=None):
        s.name, s.parent, s.pivot = name, parent, V(*pivot); s.parts = parts if isinstance(parts, list) else [parts]; s.skin = None
    def join(s):
        o = 0; F = []
        for p in s.parts: F.append(p.f + o); o += len(p.v)
        s.F = np.concatenate(F)
        for k in ('v', 'n', 'c', 'rough', 'metal', 'glow', 'slot'): setattr(s, k.upper(), np.concatenate([getattr(p, k) for p in s.parts]))

def occlude(nodes, rays=96, far=.6, floor=None):
    """Ambient occlusion of the whole model in its rest pose (parts of moving nodes shade each other softly)."""
    V_ = np.concatenate([n.V for n in nodes]); o = 0; F = []
    for n in nodes: F.append(n.F + o); o += len(n.V)
    if floor is not None: k = len(V_); q = 9.; V_ = np.concatenate([V_, V([-q, floor, -q], ), ]) if False else np.concatenate([V_, np.array([[-q, floor, -q], [q, floor, -q], [q, floor, q], [-q, floor, q]], f32)]); F.append(np.array([[k, k + 2, k + 1], [k, k + 3, k + 2]]))
    mesh = trimesh.Trimesh(V_, np.concatenate(F), process=False); size = float(np.ptp(np.concatenate([n.V for n in nodes]), axis=0).max()); reach = far * size
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    R = RayMeshIntersector(mesh); rng = np.random.RandomState(3)
    u = (np.arange(rays) + .5) / rays; ph = np.arange(rays) * 2.39996; z = np.sqrt(1 - u); r = np.sqrt(u); D = np.stack([r * np.cos(ph), r * np.sin(ph), z], 1)
    for n in nodes:
        N = n.N / np.maximum(np.linalg.norm(n.N, axis=1, keepdims=True), 1e-9); a = np.where(np.abs(N[:, :1]) > .8, [[0, 1, 0]], [[1, 0, 0]]); X = np.cross(a, N); X /= np.linalg.norm(X, axis=1, keepdims=True); Y = np.cross(N, X)
        occ = np.zeros(len(N)); org = n.V + N * size * .004
        for d in D:
            w = X * d[0] + Y * d[1] + N * d[2]
            loc, ir, _ = R.intersects_location(org, w, multiple_hits=False)
            if len(ir): t = np.linalg.norm(loc - org[ir], axis=1); occ[ir] += np.clip(1 - t / reach, 0, 1) ** .7
        n.AO = np.clip(1 - occ / rays * 1.12, .12, 1)

class Pack:
    def __init__(s): s.models = {}; s.blob = bytearray()
    def put(s, a): 
        while len(s.blob) % 4: s.blob.append(0)
        o = len(s.blob); s.blob += a.tobytes(); return o
    def add(s, name, nodes, ao=True, bones=None, floor=None, far=.6):
        for n in nodes: n.join()
        if ao: occlude(nodes, floor=floor, far=far)
        out = []; total = 0
        for n in nodes:
            v = n.V - n.pivot; lo, hi = v.min(0), v.max(0); sc = float(max(np.abs(v).max(), 1e-6)); k = len(v); total += len(n.F)
            q = np.zeros((k, 4), np.int16); q[:, :3] = np.round(v / sc * 32767)
            nn = np.zeros((k, 4), np.int8); nn[:, :3] = np.round(np.clip(n.N, -1, 1) * 127)
            col = np.zeros((k, 4), np.uint8); col[:, :3] = np.round(np.clip(n.C, 0, 1) * 255); col[:, 3] = n.SLOT
            ao_ = n.AO if ao else np.ones(k); mat = np.stack([n.ROUGH, n.METAL, n.GLOW, ao_], 1); mat = np.round(np.clip(mat, 0, 1) * 255).astype(np.uint8)
            m = dict(n=n.name, k=k, i=len(n.F) * 3, s=round(sc, 6), p=[round(float(x), 5) for x in n.pivot], pos=s.put(q), nor=s.put(nn), col=s.put(col), mat=s.put(mat), idx=s.put(n.F.astype(np.uint16 if k < 65536 else np.uint32).ravel()))
            if n.parent: m['parent'] = n.parent
            if n.skin is not None: J, W = n.skin; m['jnt'] = s.put(J.astype(np.uint8)); m['wgt'] = s.put(np.round(W * 255).astype(np.uint8))
            out.append(m)
        s.models[name] = dict(nodes=out, **(dict(bones=bones) if bones else {})); print(f'{name:10s} {total:6d} tris  {len(nodes)} nodes', flush=True)
    def save(s, file):
        head = json.dumps(s.models, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
        open(file, 'wb').write(np.array([0x4C48504D, len(head)], np.uint32).tobytes() + head + bytes(s.blob)); print(file, round((len(head) + len(s.blob)) / 1024), 'KB')
