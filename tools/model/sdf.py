"""Shared tools: signed distance shapes, meshing, Loop subdivision, quick previews. Game space: x right, y up, z to the camera."""
import numpy as np, scipy.sparse as sp
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes
f32 = np.float32
def V(*a): return np.array(a, f32)
def unit(a): a = np.asarray(a, float); return (a / np.linalg.norm(a)).astype(f32)
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def bell(x, w): return np.exp(-(x / w) ** 2)
def fuse(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25
def cut(a, b, k): return -fuse(-a, b, k)          # a without b
def ell(p, c, r):
    q = (p - V(*c)) if len(c) == 3 else p - c
    r = V(*r); k = np.linalg.norm(q / r, axis=-1); g = np.linalg.norm(q / r / r, axis=-1)
    return k * (k - 1) / np.maximum(g, 1e-6)
def cone(p, a, b, ra, rb):                          # round cone
    a, b = V(*a), V(*b); d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def frame(axis, front=(0, 0, 1)):                   # columns: side, axis, front
    y = unit(axis); z = np.asarray(front, float) - np.dot(front, y) * y; z = unit(z); return np.stack([np.cross(y, z), y, z]).astype(f32)
def loft(p, a, b, rows, front=(0, 0, 1), power=2.):
    """Tube from a to b; rows: t, side radius, front radius, side shift, front shift."""
    a, b = V(*a), V(*b); L = np.linalg.norm(b - a); F = frame(b - a, front); q = (p - a) @ F.T
    R = np.array([list(r) + [0] * (5 - len(r)) for r in rows], float); t = q[..., 1] / L; tc = np.clip(t, R[0, 0], R[-1, 0])
    ra, rb, sx, sz = [PchipInterpolator(R[:, 0], R[:, i])(tc).astype(f32) for i in range(1, 5)]
    x, z = np.abs(q[..., 0] - sx) / ra, np.abs(q[..., 2] - sz) / rb
    k = (x ** power + z ** power) ** (1 / power); d = (k - 1) * np.minimum(ra, rb); cap = (np.abs(t - tc) * L).astype(f32)
    return np.where(cap > 0, np.hypot(np.maximum(d, 0), cap) + np.minimum(np.maximum(d, -cap), 0) * 0, d)
def rbox(p, half, r):
    q = np.abs(p) - (V(*half) - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def mirror(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q
def grid_eval(fn, lo, hi, h):
    ax = [np.arange(l, u + h, h, dtype=f32) for l, u in zip(lo, hi)]; out = np.empty([len(a) for a in ax], f32)
    for i in range(0, len(ax[0]), 24):
        g = np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing='ij'), -1); out[i:i + 24] = fn(g.reshape(-1, 3)).reshape(g.shape[:3])
    return out
def surface(fn, lo, hi, h, level=0., project=2):
    v, f, _, _ = marching_cubes(grid_eval(fn, lo, hi, h), level, spacing=(h,) * 3); v = (v + np.array(lo)).astype(f32); f = f[:, ::-1] if False else f
    for _ in range(project): v = v - (fn(v) - level)[:, None] * grad(fn, v, h * .5)
    n = normals(v, f); g = grad(fn, v, h * .5)
    if np.mean((n * g).sum(1)) < 0: f = f[:, ::-1]
    return v, f.astype(np.int64)
def grad(fn, v, e):
    g = np.stack([fn(v + e * d) - fn(v - e * d) for d in np.eye(3, dtype=f32)], 1); return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-8)
def normals(v, f):
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; n = np.cross(b - a, c - a); o = np.zeros_like(v, dtype=float)
    for i in range(3): o += np.stack([np.bincount(f[:, i], n[:, k], len(v)) for k in range(3)], 1)
    return (o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-12)).astype(f32)
def edges(f):
    e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, inv, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True); return u, inv.ravel(), cnt
def border(f): u, _, c = edges(f); return u[c == 1]
def adjacency(f, n): u, _, _ = edges(f); A = sp.coo_matrix((np.ones(len(u)), (u[:, 0], u[:, 1])), (n, n)).tocsr(); return A + A.T
def relax(v, f, times=5, k=.5, mask=None):
    A = adjacency(f, len(v)); D = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)); M = D @ A; m = 1 if mask is None else mask.reshape(-1, *[1] * (v.ndim - 1))
    for _ in range(times): v = v + k * m * (M @ v - v)
    return v
def loop(f, n):
    """One Loop subdivision step: (matrix old->new vertices, faces). Borders follow the cubic curve rule."""
    u, inv, cnt = edges(f); m = len(u); F = len(f); opp = np.concatenate([f[:, 2], f[:, 0], f[:, 1]])
    inner = cnt[inv] == 2; r = np.concatenate([np.arange(m), np.arange(m), inv[inner]]); c = np.concatenate([u[:, 0], u[:, 1], opp[inner]])
    w = np.concatenate([np.where(cnt == 2, .375, .5)] * 2 + [np.full(inner.sum(), .125)]); odd = sp.coo_matrix((w, (r, c)), (m, n))
    A = adjacency(f, n); deg = np.asarray(A.sum(1)).ravel(); beta = np.where(deg == 3, 3 / 16, 3 / (8 * np.maximum(deg, 1)))
    even = sp.diags(1 - deg * beta) + sp.diags(beta) @ A
    be = u[cnt == 1]
    if len(be):
        b = np.zeros(n, bool); b[be] = True; B = sp.coo_matrix((np.ones(len(be)), (be[:, 0], be[:, 1])), (n, n)).tocsr(); B = B + B.T
        even = sp.diags((~b).astype(float)) @ even + sp.diags(np.where(b, .75, 0)) + sp.diags(np.where(b, .125, 0)) @ B
        s = np.asarray(even.sum(1)).ravel(); even = sp.diags(1 / s) @ even
    e = inv.reshape(3, F).T + n; a, b_, c_ = f.T
    nf = np.concatenate([np.stack([a, e[:, 0], e[:, 2]], 1), np.stack([b_, e[:, 1], e[:, 0]], 1), np.stack([c_, e[:, 2], e[:, 1]], 1), e])
    return sp.vstack([even.tocsr(), odd.tocsr()]).tocsr(), nf
def refine(f, times, *attrs):
    n = len(attrs[0])
    for _ in range(times): M, f = loop(f, n); attrs = [M @ a for a in attrs]; n = M.shape[0]
    return (f, *attrs)
def keep(v, f, mask, *attrs):
    """Drop vertices outside mask."""
    f = f[mask[f].all(1)]; used = np.unique(f); m = np.full(len(v), -1); m[used] = np.arange(len(used)); return (v[used], m[f], *[a[used] for a in attrs])
def join(parts):
    v = np.concatenate([p[0] for p in parts]); off = np.cumsum([0] + [len(p[0]) for p in parts])[:-1]; return v, np.concatenate([p[1] + o for p, o in zip(parts, off)])
