"""Popeye Donkey: the other two faces (Bluto, Olive), barrels, the tar drum, spinach, prizes and far rocks.
All original shapes made from distance fields. Heads are built in body units around the head joint (see hero.J['head']),
pivot = that joint, so they hang straight on the 'head' bone. 1 unit = 1 game unit, +z looks at the camera."""
from kit import *

def tone(a, b, axis=1, lo=0., hi=1., n=.0, f=6):
    A, B_ = hexc(a), hexc(b)
    return lambda v: mixc(np.tile(A, (len(v), 1)), B_, sstep(v[:, axis], lo, hi) + (noise(v, f, 7) * n if n else 0))
def eye(c, r, look=(0, 0, 1), pupil=.52, white='#fbfaf4', iris='#17181c', rough=.12):
    d = unit(look); C = V(*c)
    def col(v): q = (v - C) / r; k = q @ d; hl = unit(d + V(-.35, .5, .1)); a = mixc(np.tile(hexc(white), (len(v), 1)), hexc(iris), sstep(k, 1 - pupil * .62, 1 - pupil * .48)); return mixc(a, V(1, 1, 1), sstep(q @ hl, .955, .97))
    return Part(sph(c, r), C - r, C + r, 620, col, r / 11, rough=rough)
def limb(pts, rad, col, tris=320, **k): P_ = np.array(pts, float); m = max(rad); return Part(lambda p: path(p, [V(*q) for q in pts], rad), P_.min(0) - m, P_.max(0) + m, tris, col, **k)
def blob(c, r, col, tris=600, **k): c, r = np.array(c, float), np.array(r, float); return Part(lambda p: ell(p, tuple(c), tuple(r)), c - r, c + r, tris, col, **k)
H0 = V(0, 1.13, 0)                                                     # head joint of the shared body (hero.J['head'])
def at0(f): return lambda p: f(p - H0)                                 # write heads around the joint
SKIN = '#f0b391'
def skin_tone(v, base=SKIN, deep='#d98a6a'): return mixc(np.tile(hexc(base), (len(v), 1)), hexc(deep), .25 + .35 * noise(v, 9, 2))

# ---- Bluto: broad skull, heavy brows, a great black beard, navy sailor cap --------------------------------------------------
def bluto_head():
    lo, hi = H0 + V(-.42, -.25, -.38), H0 + V(.42, .7, .48); B = '#17120f'
    skull = at0(lambda p: blend(.09, lambda q: ell(q, (0, .27, -.01), (.25, .27, .26)), lambda q: ell(q, (0, .17, .07), (.24, .19, .22)))(p))
    beard = at0(lambda p: blend(.08, lambda q: ell(q, (0, .07, .12), (.29, .2, .2)), lambda q: ell(q, (0, -.04, .14), (.24, .17, .16)), *[(lambda q, s=s: ell(q, (s * .2, .13, .06), (.12, .17, .16))) for s in (1, -1)])(p) + .016 * noise(p, 26, 3) + .01 * np.sin(p[:, 1] * 90 + p[:, 0] * 30))
    beard_cut = at0(lambda p: ell(p, (0, .16, .3), (.11, .055, .1)))   # the mouth opens out of the beard
    P = [Part(skull, lo, hi, 2600, lambda v: skin_tone(v, '#e9a985'), .012, rough=.55),
         Part(lambda p: cut(beard(p), beard_cut(p), .03), lo, hi, 3600, lambda v: mixc(np.tile(hexc(B), (len(v), 1)), hexc('#3a2c24'), .3 + .4 * noise(v, 30, 4)), .012, rough=.92),
         Part(at0(lambda p: ell(p, (0, .165, .265), (.085, .035, .05))), lo, hi, 500, '#9a2f2a', .008, rough=.4),
         Part(at0(lambda p: rbox(p - V(0, .175, .28), (.06, .012, .02), .01)), lo, hi, 300, '#fbf4e4', .006, rough=.25),
         blob(tuple(H0 + V(0, .26, .25)), (.085, .07, .08), lambda v: skin_tone(v, '#e39276', '#c86e55'), 700, rough=.45),
         blob(tuple(H0 + V(0, .3, .225)), (.05, .04, .04), lambda v: skin_tone(v, '#e39276', '#c86e55'), 300, rough=.45)]
    for s in (1, -1):
        P += [eye(tuple(H0 + V(s * .085, .34, .215)), .036, (s * .05, -.05, 1), pupil=.55),
              limb([tuple(H0 + V(s * .025, .4, .25)), tuple(H0 + V(s * .1, .425, .24)), tuple(H0 + V(s * .17, .41, .2))], [.04, .05, .03], B, 420, rough=.9),
              blob(tuple(H0 + V(s * .245, .27, -.01)), (.04, .07, .05), lambda v: skin_tone(v, '#e39276'), 300, rough=.5)]
    # navy cap with a short peak, worn low
    cap = at0(lambda p: (lambda q: fuse(np.maximum(ell(q, (0, .46, -.02), (.27, .14, .28)), .41 - q[:, 1]), np.maximum(np.maximum(np.abs(q[:, 1] - .43) - .02, np.hypot(q[:, 0], q[:, 2] - .05) - .29), -q[:, 2] - .0), .02))((p) @ rot(-.12, 'x')))
    band = at0(lambda p: (lambda q: np.maximum(np.abs(np.hypot(q[:, 0] / 1.05, q[:, 2] + .02) - .262) - .018, np.abs(q[:, 1] - .44) - .03))(p @ rot(-.12, 'x')))
    P += [Part(cap, lo, hi, 1800, '#1c2742', .01, rough=.75), Part(band, lo, hi, 900, '#f3efe4', .008, rough=.6)]
    return Node('head', P, tuple(H0))

# ---- Olive: long oval face, big eyes, long nose, black hair with a low bun -------------------------------------------------------
def olive_head():
    lo, hi = H0 + V(-.3, -.15, -.4), H0 + V(.3, .65, .45)
    face = at0(lambda p: blend(.07, lambda q: ell(q, (0, .27, 0), (.165, .24, .175)), lambda q: ell(q, (0, .13, .07), (.1, .13, .11)))(p))
    hair = at0(lambda p: np.minimum(np.maximum(ell(p, (0, .3, -.03), (.185, .245, .19)), .23 - p[:, 1] + .25 * np.clip(p[:, 2], 0, 1) - .2 * np.clip(-p[:, 2], 0, 1)), sph((0, .25, -.21), .095)(p)) + .006 * np.sin(p[:, 0] * 140 + p[:, 1] * 40))
    P = [Part(face, lo, hi, 2400, lambda v: skin_tone(v, '#f6c6a5', '#e8a080'), .01, rough=.5),
         Part(hair, lo, hi, 2600, lambda v: mixc(np.tile(hexc('#121014'), (len(v), 1)), hexc('#3a3040'), .25 + .3 * noise(v, 30, 5)), .01, rough=.35),
         Part(at0(lambda p: cone(p, (0, .28, .15), (0, .2, .3), .04, .028)), lo, hi, 600, lambda v: skin_tone(v, '#f3b090', '#de8a6c'), .007, rough=.45),
         Part(at0(lambda p: (lambda q: np.maximum(np.abs(np.hypot(q[:, 0] * .8, q[:, 1] - .2) - .07) - .01, np.maximum(q[:, 1] - .18, np.abs(q[:, 2] - .16) - .03)))(p)), lo, hi, 500, '#c8324a', .006, rough=.3)]
    for s in (1, -1):
        P += [eye(tuple(H0 + V(s * .065, .34, .135)), .048, (s * .04, 0, 1), pupil=.45), limb([tuple(H0 + V(s * .03, .41, .16)), tuple(H0 + V(s * .08, .425, .155)), tuple(H0 + V(s * .12, .41, .13))], [.012, .014, .008], '#121014', 160),
              blob(tuple(H0 + V(s * .095, .22, .13)), (.035, .025, .015), '#f39a9a', 160, rough=.6)]
    return Node('head', P, tuple(H0))

# ---- props ------------------------------------------------------------------------------------------------------------------------
def staves(p, r0, h):                                                  # bulging barrel with stave grooves; lies along y
    r = r0 * (1 + .14 * (1 - (p[:, 1] / h) ** 2)); a = np.arctan2(p[:, 0], p[:, 2]); return np.maximum(np.hypot(p[:, 0], p[:, 2]) - r + .006 * np.abs(np.sin(a * 9)) ** 8, np.abs(p[:, 1]) - h)
def barrel(wood='#9b6a3c', wood2='#6e4523', hoop='#3d3a38', glow=0.):
    h, r = .4, .32; body = lambda p: np.maximum(staves(p, r, h), -np.maximum(np.hypot(p[:, 0], p[:, 2]) - r * .86, -np.abs(p[:, 1]) + h - .03))
    hoops = lambda p: np.min([np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - r * (1 + .14 * (1 - (y / h) ** 2)) - .01) - .018, np.abs(p[:, 1] - y) - .03) for y in (-.33, -.13, .13, .33)], 0)
    lid = lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - r * .9, np.abs(np.abs(p[:, 1]) - h + .045) - .018)
    col = lambda v: mixc(np.tile(hexc(wood), (len(v), 1)), hexc(wood2), .35 + .45 * noise(v * V(4, .6, 4), 7, 3) + .3 * (np.abs(np.sin(np.arctan2(v[:, 0], v[:, 2]) * 9)) ** 6))
    return [Part(body, (-.45, -.45, -.45), (.45, .45, .45), 2600, col, .012, rough=.7, glow=glow), Part(hoops, (-.45, -.42, -.45), (.45, .42, .45), 1600, hoop, .009, rough=.35, metal=.85),
            Part(lid, (-.35, -.45, -.35), (.35, .45, .35), 900, lambda v: mixc(np.tile(hexc(wood2), (len(v), 1)), hexc(wood), .4 + .4 * np.sin(v[:, 0] * 40) ** 2), .01, rough=.75)]
def drum():                                                            # steel tar drum, open at the top (flames come out)
    r, h = .48, .62; shell = lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - r) - .025, np.abs(p[:, 1] - h) - h)
    ribs = lambda p: np.min([np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - r - .012) - .02, np.abs(p[:, 1] - y) - .028) for y in (.06, .42, .82, 1.2)], 0)
    tar = lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - r + .02, np.abs(p[:, 1] - 1.12) - .04)
    band = lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - r - .006) - .008, np.abs(p[:, 1] - .62) - .16)
    paint = lambda v: mixc(mixc(np.tile(hexc('#2c4f7a'), (len(v), 1)), hexc('#7a4a2a'), sstep(noise(v, 5, 9), .35, .7) * .7), hexc('#1d2a3a'), sstep(v[:, 1], 1.0, 1.24) * .6)
    return [Part(shell, (-.55, -.02, -.55), (.55, 1.26, .55), 2600, paint, .014, rough=.45, metal=.55), Part(ribs, (-.56, 0, -.56), (.56, 1.25, .56), 1500, '#26384f', .01, rough=.4, metal=.7),
            Part(band, (-.52, .44, -.52), (.52, .8, .52), 900, lambda v: np.where((np.abs(v[:, 1] - .62) < .055)[:, None], hexc('#1b1b1f'), hexc('#f2c23a')), .008, rough=.5),
            Part(tar, (-.48, 1.06, -.48), (.48, 1.18, .48), 700, '#0c0b0c', .012, rough=.08, glow=.0)]
def spinach():                                                         # opened can of spinach, leaves bursting out
    r, h = .2, .26; can = lambda p: np.maximum(np.maximum(np.hypot(p[:, 0], p[:, 2]) - r, np.abs(p[:, 1]) - h), -np.maximum(np.hypot(p[:, 0], p[:, 2]) - r + .018, -p[:, 1] + h - .05))
    rims = lambda p: np.min([tor((p - V(0, y, 0)), r, .016) for y in (-h + .01, h - .01)], 0)
    lab = lambda v: np.where((np.abs(v[:, 1]) < .17)[:, None], mixc(np.tile(hexc('#2f9a3a'), (len(v), 1)), hexc('#f4d23a'), sstep(np.abs(np.sin(np.arctan2(v[:, 0], v[:, 2]) * 1.5 + v[:, 1] * 6)), .82, .9)), hexc('#cfd6dc'))
    R = np.random.RandomState(4); leaves = []
    for i in range(9):
        a = i / 9 * 6.283 + R.rand() * .4; tip = V(np.cos(a) * (.12 + R.rand() * .1), h + .12 + R.rand() * .14, np.sin(a) * (.12 + R.rand() * .1)); base = V(np.cos(a) * .06, h - .05, np.sin(a) * .06); leaves.append((base, tip))
    leaf = lambda p: np.min([cone(p, b, t, .05, .035) + .012 * np.sin(np.linalg.norm(p - b, axis=1) * 60) for b, t in leaves], 0)
    return [Part(can, (-.23, -.28, -.23), (.23, .28, .23), 1600, lab, .008, rough=.35, metal=.5), Part(rims, (-.25, -.3, -.25), (.25, .3, .25), 700, '#e6eaee', .007, rough=.25, metal=.9),
            Part(leaf, (-.4, .1, -.4), (.4, .62, .4), 1800, tone('#1f6b28', '#6fcf5a', 1, .2, .55, .3, 9), .01, rough=.6)]
def hat():                                                             # Olive's straw hat with a ribbon
    crown = lambda p: np.maximum(ell(p, (0, .1, 0), (.2, .16, .2)), -p[:, 1] + .02); brim = lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - .42 + .02 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 7), np.abs(p[:, 1] - .03 + .1 * (np.hypot(p[:, 0], p[:, 2]) - .2) ** 2) - .02)
    rib = lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - .2) - .015, np.abs(p[:, 1] - .07) - .035)
    straw = lambda v: mixc(np.tile(hexc('#e7c77a'), (len(v), 1)), hexc('#b98e45'), .3 + .3 * np.sin(v[:, 0] * 80) * np.sin(v[:, 2] * 80))
    return [Part(lambda p: fuse(crown(p), brim(p), .03), (-.45, -.05, -.45), (.45, .3, .45), 1600, straw, .008, rough=.85), Part(rib, (-.23, .02, -.23), (.23, .12, .23), 500, '#d8324a', .006, rough=.5),
            blob((.2, .07, .04), (.06, .05, .03), '#d8324a', 200, rough=.5)]
def purse():
    bag = lambda p: rbox(p - V(0, .16, 0), (.22, .15, .08), .06); strap = lambda p: tor((p - V(0, .32, 0)) @ rot(np.pi / 2, 'x'), .13, .018)
    return [Part(bag, (-.3, -.02, -.15), (.3, .36, .15), 1200, tone('#b82f5e', '#e8578a', 1, 0, .3), .008, rough=.35), Part(lambda p: np.maximum(strap(p), .3 - p[:, 1]), (-.17, .28, -.04), (.17, .48, .04), 500, '#5a2030', .006, rough=.4),
            blob((0, .25, .08), (.04, .03, .02), '#f3c84a', 120, metal=.9, rough=.25)]
def parasol():
    canopy = lambda p: (lambda r, a: np.maximum(np.abs(p[:, 1] - .62 + .55 * r ** 1.6 - .025 * np.cos(a * 8) * r) - .018, r - .5))(np.hypot(p[:, 0], p[:, 2]), np.arctan2(p[:, 0], p[:, 2]))
    col = lambda v: np.where((np.cos(np.arctan2(v[:, 0], v[:, 2]) * 4) > 0)[:, None], hexc('#f4efe6'), hexc('#e8577a'))
    return [Part(canopy, (-.55, .25, -.55), (.55, .7, .55), 2000, col, .009, rough=.6), limb([(0, -.35, 0), (0, .66, 0)], [.018, .018], '#5a3a22', 200), limb([(0, -.35, 0), (0, -.45, .05), (0, -.42, .13)], [.022, .022, .02], '#5a3a22', 160)]
def heart():
    f = lambda p: (np.sqrt((p[:, 0] ** 2) + (p[:, 1] * 1.05 - np.sqrt(np.abs(p[:, 0]) + 1e-4) * .52 + .1) ** 2 + (p[:, 2] * 1.7) ** 2) - .36) * .6
    return Part(f, (-.45, -.55, -.26), (.45, .55, .26), 900, tone('#d81e3f', '#ff5a72', 1, -.3, .3), .018, rough=.15, glow=.15)
def flame():
    return Part(lambda p: loft(p, (0, 0, 0), (0, 1, 0), [(-.05, .05, .05), (.15, .24, .24), (.35, .27, .27, .02), (.6, .17, .17, -.03), (.85, .07, .07, .03), (1.02, .01, .01, .05)]), (-.32, -.1, -.32), (.32, 1.05, .32), 500, tone('#ff8a1f', '#fff6b0', 1, .05, .8), .024, glow=1.)
def anchor():
    return [Part(lambda p: np.minimum(np.minimum(cone(p, (0, .2, 0), (0, 1.6, 0), .075, .065), cone(p, (-.38, 1.3, 0), (.38, 1.3, 0), .055, .055)), tor((p - V(0, 1.78, 0)) @ rot(np.pi / 2, 'x'), .14, .045)), (-.5, .05, -.1), (.5, 2.0, .1), 900, '#59636f', .022, rough=.42, metal=.85),
            Part(lambda p: (lambda a, r: np.maximum(np.maximum(np.abs(r - .72) - .085 + .02 * np.abs(a), np.abs(p[:, 2]) - .075), np.abs(a) - 1.12))(np.arctan2(p[:, 0], -(p[:, 1] - .85)), np.hypot(p[:, 0], p[:, 1] - .85)), (-.85, .02, -.1), (.85, .8, .1), 700, '#59636f', .022, rough=.42, metal=.85),
            Part(lambda p: np.min([cone(p, (s * .5, .56, 0), (s * .78, .62, 0), .15, .02) for s in (1, -1)], 0), (-.85, .35, -.17), (.85, .8, .17), 500, '#6d7884', .022, rough=.4, metal=.85)]
def rock(seed, col, col2, sx=1., sy=.7, sz=1., tris=700):
    R = np.random.RandomState(seed); pl = [(unit(R.normal(size=3)), .62 + R.rand() * .3) for _ in range(16)]
    return Part(lambda p: (lambda q: np.max([q @ d - h for d, h in pl], 0) * min(sx, sy, sz) + .02 * noise(p, 7, seed))(p / V(sx, sy, sz)), (-sx * 1.35, -sy * 1.35, -sz * 1.35), (sx * 1.35, sy * 1.35, sz * 1.35), tris, tone(col, col2, 1, -.5 * sy, .7 * sy, .4, 5), rough=.7)

def build(P, want):
    one = lambda name, parts, **k: (want('props') or want(name)) and P.add(name, [Node('m', parts if isinstance(parts, list) else [parts])], **k)
    if want('heads') or want('head_bluto'): P.add('head_bluto', [bluto_head()], far=.3)
    if want('heads') or want('head_olive'): P.add('head_olive', [olive_head()], far=.3)
    one('barrel', barrel()); one('tarbarrel', barrel('#2f3d57', '#1a2232', '#a9c3e0', .0)); one('drum', drum()); one('spinach', spinach())
    one('hat', hat()); one('purse', purse()); one('parasol', parasol()); one('heart', heart(), ao=False); one('flame', flame(), ao=False); one('anchor', anchor())
    one('rock1', rock(1, '#5d5a58', '#a59d92')); one('rock2', rock(5, '#5a5654', '#958d84', 1.3, .6, .9)); one('rock3', rock(9, '#4c4a4c', '#8b867f', .8, 1.1, .8))
