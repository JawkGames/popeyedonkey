"""Popeye's body: lighthouse keeper's oilskin, rolled sleeves, big forearms. One skin, 17 bones. The head is the shared
head model (popeye-kafa.glb). Colours of the five cloth slots come from the outfit (src/config.js)."""
from kit import *
# joints (his left = +x, looking along +z), game units
J = dict(hips=(0, .63, 0), spine=(0, .77, 0), chest=(0, .92, 0), neck=(0, 1.08, -.005), head=(0, 1.13, 0),
         armL=(.205, 1.03, -.005), foreL=(.385, .845, .0), handL=(.545, .625, .055), legL=(.108, .6, 0), shinL=(.128, .36, .012), footL=(.135, .115, -.01),
         armR=(-.205, 1.03, -.005), foreR=(-.385, .845, .0), handR=(-.545, .625, .055), legR=(-.108, .6, 0), shinR=(-.128, .36, .012), footR=(-.135, .115, -.01))
PARENT = dict(hips=None, spine='hips', chest='spine', neck='chest', head='neck', armL='chest', foreL='armL', handL='foreL', armR='chest', foreR='armR', handR='foreR', legL='hips', shinL='legL', footL='shinL', legR='hips', shinR='legR', footR='shinR')
B = list(J); S, E, W_, H, K, A = (V(*J[k]) for k in ('armL', 'foreL', 'handL', 'legL', 'shinL', 'footL'))
COAT, KNIT, PANTS, BOOT, TRIM = 1, 2, 3, 4, 5

def torso(p, g=0.):
    return loft(p, (0, 0, 0), (0, 1, 0), [(.56, .2, .165), (.63, .2, .17), (.71, .193, .165, 0, .004), (.78, .194, .165, 0, .008), (.87, .21, .17, 0, .008), (.96, .222, .168, 0, .002), (1.03, .2, .145, 0, -.006), (1.08, .15, .12, 0, -.01), (1.13, .115, .105, 0, -.008)], power=2.2) - g
def sleeve(p, g=0.):
    d = cone(p, S - V(.05, -.005, 0), E + unit(E - S) * .012, .098, .083); u = unit(E - S); t = (p - S) @ u; r = p - S - t[:, None] * u
    fold = np.sin(t * 70 + 1.6 * np.sin(np.arctan2(r[:, 2], r[:, 0]) * 2 + 1)) * .0045 * sstep(t, .03, .14)
    return d - g + fold
def skirt(p, g=0.):
    a = np.arctan2(p[:, 0], p[:, 2]); flare = np.clip(.66 - p[:, 1], 0, .3)
    d = loft(p, (0, 0, 0), (0, 1, 0), [(.4, .258, .222, 0, -.006), (.5, .238, .202, 0, -.002), (.6, .214, .18), (.7, .196, .17, 0, .004), (.78, .194, .166, 0, .008)], power=2.15)
    d = d + (np.sin(a * 7 + 1.2) * .016 + np.sin(a * 11) * .006) * flare * 3.4 - g
    return np.maximum(d, .405 - p[:, 1] + np.sin(a * 5) * .006)
def coat(p):
    q = mirror(p); d = fuse(torso(p, .022), sleeve(q, .014), .05)
    a = np.arctan2(p[:, 0], p[:, 2]); d = d + np.sin(p[:, 1] * 58 + 2.2 * np.sin(a * 2 + .7)) * .0032 * bell(p[:, 1] - .76, .07) + np.sin(p[:, 1] * 40 + a * 5) * .0022 * bell(p[:, 1] - .93, .08)
    d = fuse(d, skirt(p, .014), .03)
    d = cut(d, torso(p, -.004), .006)                                                    # hollow
    d = np.where(p[:, 1] < .7, np.maximum(d, -skirt(p, -.012)), d)
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    vee = np.abs(x + .012) - np.clip((y - .9) * .62, 0, .2)                              # open collar
    d = np.where(z > 0, np.maximum(d, np.where(y > .9, -vee * .85, -1)), d)
    slit = np.abs(x + .03) - np.clip((.6 - y) * .45, 0, .2); d = np.where(z > 0, np.maximum(d, np.where(y < .6, -slit * .9, -1)), d)
    d = np.maximum(d, -(cone(q, E - unit(E - S) * .02, E + unit(E - S) * .1, .066, .07)))
    return np.maximum(d, y - 1.115)
def collar(p):
    q = mirror(p); x, y, z = q[:, 0], q[:, 1], q[:, 2]
    band = np.abs(np.hypot(x / 1.12, z + .012) - (.152 + (1.12 - y) * .3)) - .0125; top = 1.142 + .02 * (-z) / .15
    d = np.maximum(np.maximum(band, y - top), 1.045 - y); d = np.maximum(d, np.where(z > 0, .052 + (1.14 - y) * .1 - x, -1))
    lap = rbox((q - V(.108, 1.0, .152)) @ rot(-.52, 'z') @ rot(-.32, 'x'), (.036, .088, .008), .007)
    return fuse(d, lap, .018)
def cuffs(p): q = mirror(p); u = unit(E - S); F = frame(u); r = (q - (E - u * .008)) @ F.T; w = np.arctan2(r[:, 0], r[:, 2]); return tor(r * V(1, .5, 1), .089, .0225 + 0.) + np.sin(w * 6 + r[:, 1] * 60) * .0022
def buttons(p):
    d = None
    for y in (.72, .82, .9):
        for x in (-.075, .052): c = V(x, y, .0); e = np.linalg.norm((p - V(x, y, .196 if y > .75 else .2)) * V(1, 1, 1.6), axis=1) - .0145; d = e if d is None else np.minimum(d, e)
    return d
def belt(p): d = np.abs(skirt(p, .03)) - .009; return np.maximum(d, np.abs(p[:, 1] - .725) - .026) - .003
def buckle(p): q = p - V(-.012, .725, .213); return np.maximum(rbox(q, (.045, .038, .01), .008), -rbox(q, (.026, .02, .03), .004))
def knit(p): d = torso(p, .004); a = np.arctan2(p[:, 0], p[:, 2]); return np.maximum(fuse(d, loft(p, (0, 0, 0), (0, 1, 0), [(1.06, .125, .115), (1.13, .108, .108), (1.165, .112, .112)]), .02), np.maximum(p[:, 1] - 1.158, .74 - p[:, 1])) + np.sin(a * 46) * .0014
def pants(p):
    q = mirror(p); d = loft(p, (0, 0, 0), (0, 1, 0), [(.5, .15, .125), (.58, .178, .15), (.68, .178, .15), (.74, .17, .145)], power=2.2)
    l = cone(q, H - V(.005, .01, 0), K, .102, .084); s = cone(q, K, A + V(0, .1, 0), .084, .078); d = fuse(d, fuse(l, s, .03), .05)
    return d + np.sin(q[:, 1] * 64 + q[:, 0] * 20) * .0036 * bell(q[:, 1] - .34, .07)
def boot(p):
    q = mirror(p) - V(A[0], 0, A[2]); leg = loft(q, (0, .1, 0), (0, .3, 0), [(0, .072, .076), (.4, .078, .08), (.8, .09, .09), (1, .096, .096), (1.02, .09, .09)])
    foot = blend(.05, lambda x: ell(x, (.008, .07, .11), (.088, .066, .115)), lambda x: ell(x, (0, .072, -.01), (.077, .075, .09)))(q)
    d = fuse(leg, foot, .05); return np.maximum(d, .024 - q[:, 1])
def bootrim(p): q = mirror(p) - V(A[0], 0, A[2]); return np.minimum(tor((q - V(0, .3, 0)) * V(1, .8, 1), .087, .0135), 9)
def sole(p): q = mirror(p) - V(A[0], 0, A[2]); foot = np.minimum(np.linalg.norm((q[:, [0, 2]] - V(.008, .11)) / V(.098, .125), axis=1) - 1, np.linalg.norm((q[:, [0, 2]] - V(0, -.012)) / V(.086, .1), axis=1) - 1) * .09; h = np.abs(q[:, 1] - .0215) - .0215; return np.hypot(np.maximum(foot + .006, 0), np.maximum(h + .006, 0)) + np.minimum(np.maximum(foot, h) + .006, 0) - .006
def skin(p):
    q = mirror(p); u = unit(W_ - E); d = loft(q, E, W_, [(-.28, .052, .052), (0, .064, .064), (.14, .09, .088), (.32, .118, .112, 0, .004), (.5, .124, .117, 0, .004), (.68, .106, .1), (.86, .078, .074), (1, .062, .058), (1.1, .058, .055)], front=(0, .3, 1))
    F = frame(u, (0, .3, 1)); L = np.linalg.norm(W_ - E); c = lambda t, x, z: tuple(E + V(x, t * L, z) @ F); d = fuse(d, cone(q, c(.12, .045, .03), c(.52, .062, .045), .05, .064), .05)
    r = (q - W_ - u * .075) @ F.T                                                            # fist
    d = fuse(d, rbox(r, (.066, .06, .056), .042), .035)
    for i in range(4): x = -.045 + i * .03; d = fuse(d, cone(r, (x, .062, .034), (x, .018, .07), .0215, .0205), .011); d = fuse(d, cone(r, (x, .018, .07), (x * .95, -.02, .05), .0205, .018), .009)
    return fuse(d, path(r, [V(-.055, -.035, .02), V(-.078, .005, .055), V(-.04, .03, .083)], [.026, .024, .021]), .012)

def shade(base, amp=.12, f=5): return lambda v: np.clip(1 - amp * .5 + amp * noise(v, f, 4), 0, 1.0)[:, None] * np.ones(3, f32) * base
def skincol(v):
    c = np.tile(hexc('#f0b391'), (len(v), 1)); q = mirror(v); t = (q - E) @ unit(W_ - E) / np.linalg.norm(W_ - E)
    c = mixc(c, hexc('#e08f70'), sstep(t, .95, 1.35) * .55); return mixc(c, hexc('#d98a6a'), bell(t - .02, .12) * .5)
def build(scale=1):
    lo, hi = (-.62, .4, -.3), (.62, 1.17, .3); n = lambda k: k * scale
    P = [Part(coat, lo, hi, n(8200), shade(.97), .0085, rough=.42, slot=COAT), Part(collar, (-.22, .9, -.2), (.22, 1.17, .22), n(1500), shade(.9), .006, rough=.45, slot=COAT), Part(cuffs, (-.5, .72, -.14), (.5, .98, .14), n(1500), shade(.88), .0065, rough=.5, slot=COAT),
         Part(buttons, (-.1, .69, .15), (.09, .93, .22), n(420), '#ffffff', .0042, rough=.28, metal=.9, slot=TRIM), Part(belt, (-.27, .68, -.24), (.27, .77, .24), n(1000), '#5b3a22', .006, rough=.55), Part(buckle, (-.07, .68, .19), (.05, .77, .235), n(260), '#ffffff', .0035, rough=.25, metal=.95, slot=TRIM),
         Part(knit, (-.24, .74, -.18), (.24, 1.17, .19), n(1700), shade(.95), .0085, rough=.92, slot=KNIT), Part(pants, (-.24, .2, -.18), (.24, .75, .18), n(2300), shade(.93, .18, 8), .0085, rough=.85, slot=PANTS),
         Part(boot, (-.26, .02, -.13), (.26, .33, .23), n(2300), shade(.95), .0075, rough=.3, slot=BOOT), Part(bootrim, (-.26, .28, -.13), (.26, .32, .12), n(700), '#ffffff', .0055, rough=.4, slot=TRIM), Part(sole, (-.26, -.005, -.14), (.26, .05, .25), n(700), '#d8cdb4', .006, rough=.7),
         Part(skin, (-.7, .47, -.12), (.7, .92, .2), n(6200), skincol, .0068, rough=.55)]
    node = Node('body', P); node.join(); node.skin = weights(node.V, P); return node
def seg(p, a, b): d = b - a; t = np.clip((p - a) @ d / (d @ d), 0, 1); return np.linalg.norm(p - a - t[:, None] * d, axis=1), t
def weights(v, parts):
    """Analytic weights: along each limb the joints blend over a short stretch; the coat skirt follows hips and thighs."""
    n = len(v); W = np.zeros((n, len(B)), f32); ix = {b: i for i, b in enumerate(B)}; q = mirror(v); left = v[:, 0] >= 0; x, y, z = q.T
    kind = np.concatenate([np.full(len(p.v), i) for i, p in enumerate(parts)])
    arm_t = (q - S) @ unit(E - S); fore_t = (q - E) @ unit(W_ - E); LA = np.linalg.norm(E - S); LF = np.linalg.norm(W_ - E)
    def put(rows, bone, w): i = np.where(rows, ix[bone + 'L'] if bone + 'L' in ix else ix[bone], 0) if bone in ix else None
    side = lambda name: np.where(left, ix[name + 'L'], ix[name + 'R']); r = np.arange(n)
    is_arm = np.isin(kind, [2, 11]) | ((kind == 0) & (arm_t > -.02) & (seg(q, S, E)[0] < .15) & (y > .66) & (q[:, 0] > .165))
    free = np.where(kind == 0, sstep(torso(v), .03, .062), 1)                              # the flank of the coat stays on the body
    a = np.where(is_arm, sstep(arm_t, -.035, .075) * np.maximum(free, sstep(y, .985, 1.03) * sstep(q[:, 0], .17, .215)), 0); f = np.where(is_arm, sstep(fore_t, -.035, .045), 0); h = np.where(is_arm, sstep(fore_t - LF, -.03, .025), 0)
    f = np.where(kind == 2, f * .5, f)
    up, sp = sstep(y, .84, .93), sstep(y, .68, .78)
    legs = np.isin(kind, [7, 8, 9, 10]); th = np.where(legs, sstep(.62 - y, -.05, .06), 0); th = np.where(np.isin(kind, [0, 4]), sstep(.62 - y, .0, .2) * .72 * np.clip(x / .1, .35, 1), th)
    sh = np.where(legs, sstep(K[1] - y, -.04, .05), 0); ft = np.where(np.isin(kind, [8, 9, 10]), sstep(.15 - y, -.035, .035), 0); th = np.where(np.isin(kind, [8, 9, 10]), 1, th); sh = np.where(np.isin(kind, [8, 9, 10]), 1, sh)
    body = (1 - a) * (1 - th); neck = np.where(np.isin(kind, [1, 6]), sstep(y, 1.1, 1.17) * .35, 0)
    W[:, ix['hips']] += body * (1 - sp); W[:, ix['spine']] += body * sp * (1 - up); W[:, ix['chest']] += body * sp * up * (1 - neck); W[:, ix['neck']] += body * sp * up * neck
    W[r, side('arm')] += a * (1 - f); W[r, side('fore')] += a * f * (1 - h); W[r, side('hand')] += a * f * h
    W[r, side('leg')] += (1 - a) * th * (1 - sh); W[r, side('shin')] += (1 - a) * th * sh * (1 - ft); W[r, side('foot')] += (1 - a) * th * sh * ft
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); w = np.round(w * 255) / 255; w[:, 0] += 1 - w.sum(1); return o, w

# ---- hats: fitted to the head model, in head space (model units of popeye-kafa.glb) -------------------------------
HC = V(-.035, 1.28, -.13)                                                                      # centre of the skull
def skull(p, g=0.): return ell(p, tuple(HC), (.66 + g, .635 + g, .70 + g))
def tilt(p, a=-.12, b=0): return (p - HC) @ rot(a, 'x') @ rot(b, 'z')
def hats():
    out = {}
    def shell(q, g, y0, th=.03): d = ell(q, (0, 0, 0), (.66 + g, .635 + g, .70 + g)); return np.maximum(np.abs(d) - th, y0 - q[:, 1])
    # sou'wester: domed crown in panels, wide brim, long at the back
    def sou(p):
        q = tilt(p, -.1); a = np.arctan2(q[:, 0], q[:, 2]); r = np.hypot(q[:, 0], q[:, 2]); y = q[:, 1]
        crown = shell(q * V(1, .93, 1), .06, .13, .032) - .012 * np.abs(np.cos(a * 3)) ** 14
        back = sstep(np.abs(a), 1.0, 2.7); R = .92 + back * .36; droop = -.02 - (r - .68) * (.32 + .42 * back) + .03 * np.cos(a) * 1; brim = np.maximum(np.maximum(np.abs(y - .15 - droop + .02 * np.sin(a * 5) * (r - .6)) * .9 - .02, r - R), .64 - r)
        return fuse(crown, brim, .07)
    sew = lambda p: tor(((p - HC) @ rot(-.1, 'x') - V(0, .175, 0)) * V(1 / 1., 1, .955), .722, .028)
    out['souwester'] = [Part(sou, (-1.4, .55, -1.75), (1.3, 2.25, 1.1), 4200, shade(.97), .026, rough=.4, slot=COAT), Part(sew, (-.85, 1.25, -1), (.8, 1.65, .75), 700, shade(.84), .017, rough=.45, slot=COAT)]
    # sailor cap: soft white dixie
    def dixie(p): q = tilt(p, -.2, .08); r = np.hypot(q[:, 0], q[:, 2] / 1.04); wall = np.maximum(np.maximum(np.abs(r - .70 - (q[:, 1] - .3) * .16) - .034, q[:, 1] - .45), .16 - q[:, 1]); return fuse(wall, shell(q, .0, .26, .03), .03)
    out['sailor'] = [Part(dixie, (-1, 1.3, -1.1), (1, 2.1, .85), 4200, '#f6f3ea', .02, rough=.85)]
    # captain: white top, dark band, peak, gold badge
    def top(p): q = tilt(p, -.12); return ell(q, (0, .56, 0), (.86, .17, .88)) + .01 * np.sin(np.arctan2(q[:, 0], q[:, 2]) * 9) * sstep(np.hypot(q[:, 0], q[:, 2]), .4, .8)
    def band(p): q = tilt(p, -.12); r = np.hypot(q[:, 0], q[:, 2] / 1.05); return np.maximum(np.maximum(np.abs(r - .70) - .035, q[:, 1] - .5), .18 - q[:, 1])
    def peak(p): q = tilt(p, -.12); r = np.hypot(q[:, 0], q[:, 2] / 1.05); a = np.arctan2(q[:, 0], q[:, 2]); return np.maximum(np.maximum(np.abs(q[:, 1] - .2 + (r - .7) * .55) - .022, r - .70 - .3 * np.clip(np.cos(a * 1.25), 0, 1) ** .6), np.maximum(.68 - r, np.abs(a) - 1.25))
    out['captain'] = [Part(top, (-1, 1.6, -1.15), (.95, 2.1, .9), 1500, '#f7f4ec', .024, rough=.8), Part(band, (-.85, 1.3, -1), (.8, 1.95, .75), 2200, shade(.8), .02, rough=.7, slot=COAT), Part(peak, (-.9, 1.1, -.2), (.85, 1.65, 1.05), 900, '#14151a', .017, rough=.16),
                      Part(lambda p: at(lambda q: np.minimum(ell(q, (0, 0, 0), (.1, .1, .05)), tor((q - V(0, 0, .02)) @ rot(np.pi / 2, 'x'), .11, .024)), HC + V(0, .42, .70))(p), (-.2, 1.55, .48), (.13, 1.85, .72), 500, '#ffffff', .01, rough=.25, metal=1., slot=TRIM)]
    # tricorn
    def tric(p):
        q = tilt(p, -.1); r = np.hypot(q[:, 0], q[:, 2]); a = np.arctan2(q[:, 0], q[:, 2]); c = .5 + .5 * np.cos(a * 3); R = .86 + .38 * c ** 1.6; lift = .24 + (1 - c) ** .8 * .42 * sstep(r, .68, .98); brim = np.maximum(np.maximum(np.abs(q[:, 1] - lift) * .72 - .024, r - R), .62 - r)
        return fuse(shell(q, .05, .2, .032), brim, .06)
    out['tricorn'] = [Part(tric, (-1.35, 1.2, -1.45), (1.3, 2.2, 1.3), 5600, '#33262c', .026, rough=.7), Part(lambda p: tor((tilt(p, -.1) - V(0, .27, 0)) * V(1, .7, .955), .725, .034), (-.85, 1.35, -1), (.8, 1.75, .75), 700, '#ffffff', .018, rough=.35, metal=.8, slot=TRIM)]
    # fur hat
    def fur(p): q = tilt(p, -.08); d = np.minimum(np.maximum(np.maximum(np.abs(np.hypot(q[:, 0], q[:, 2] / 1.05) - .74) - .1, q[:, 1] - .46), .12 - q[:, 1]) - .03, 9); s = mirror(q); d = fuse(d, rbox((s - V(.75, -.18, -.02)), (.1, .34, .24), .08), .1); return d + .02 * noise(q, 30, 2) + .012 * noise(q, 55, 5)
    out['ushanka'] = [Part(lambda p: shell(tilt(p, -.08), .07, .2, .05), (-.85, 1.4, -1), (.8, 2.1, .75), 1400, shade(.9), .024, rough=.8, slot=COAT), Part(fur, (-1.05, .65, -1.1), (1, 1.95, .9), 4200, lambda v: mixc(np.tile(hexc('#e9e0d0'), (len(v), 1)), hexc('#bfae96'), .5 + .8 * noise(v, 26, 2)), .024, rough=.95)]
    # brass diving helmet, front open
    def helm(p): q = tilt(p, 0); d = np.abs(ell(q, (0, -.13, .02), (.98, .98, 1.0))) - .035; d = np.maximum(d, -.82 - q[:, 1]); f = q - V(0, -.22, .7); return np.maximum(d, .56 - np.hypot(f[:, 0], f[:, 1]) - 9 * (f[:, 2] < -.35))
    ring = lambda p: at(lambda q: tor(q @ rot(np.pi / 2, 'x'), .585, .06), HC + V(0, -.22, .80))(p)
    port = lambda p: (lambda s: np.minimum(tor((s - V(.98, -.05, -.1)) @ rot(np.pi / 2, 'z'), .22, .05), tor((s - V(0, .84, -.1)) @ rot(0., 'z'), .2, .045)))(mirror(p - HC))
    def bolts(p): d = 9.; q = p - HC - V(0, -.22, .855); return np.min([np.linalg.norm(q - V(.585 * np.cos(k * np.pi / 4), .585 * np.sin(k * np.pi / 4), 0), axis=1) - .055 for k in range(8)], 0)
    brass = lambda v: mixc(np.tile(hexc('#d99a3e'), (len(v), 1)), hexc('#8a5a2a'), .35 + .5 * noise(v, 7, 3)); out['helmet'] = [Part(helm, (-1.1, .3, -1.2), (1.05, 2.2, .95), 3600, brass, .028, rough=.32, metal=.85), Part(ring, (-.72, .4, .5), (.65, 1.75, .82), 1100, '#e9b85a', .019, rough=.25, metal=.95), Part(port, (-1.12, .9, -.55), (1.05, 2.25, .2), 1200, '#e9b85a', .019, rough=.25, metal=.95), Part(bolts, (-.72, .4, .62), (.65, 1.75, .82), 700, '#c98a2f', .014, rough=.3, metal=.95)]
    # storm hood
    def hood(p): q = tilt(p, .06); s = mirror(q); d = np.abs(ell(q, (0, -.02, -.1), (.80, .86, .92))) - .038; d = np.maximum(d, np.maximum(q[:, 2] - .38 + .12 * np.cos(q[:, 1] * 3), -.72 - q[:, 1])); return fuse(d, cone(q, (0, .72, -.35), (0, .84, -.86), .12, .03), .16)
    out['hood'] = [Part(hood, (-.95, .5, -1.35), (.9, 2.25, .5), 3400, shade(.95), .026, rough=.5, slot=COAT), Part(lambda p: np.maximum(np.abs(np.abs(ell(tilt(p, .06), (0, -.02, -.1), (.80, .86, .92))) - .03) - .03, np.abs(tilt(p, .06)[:, 2] - .36 + .12 * np.cos(tilt(p, .06)[:, 1] * 3)) - .035), (-.95, .5, -.1), (.9, 2.2, .52), 900, '#ffffff', .02, rough=.3, glow=.8, slot=TRIM)]
    # crown of light
    def crown(p): q = tilt(p, -.16, .1); r = np.hypot(q[:, 0], q[:, 2] / 1.05); a = np.arctan2(q[:, 0], q[:, 2]); return np.maximum(np.maximum(np.abs(r - .69 - (q[:, 1] - .3) * .12) - .032, q[:, 1] - .46 - .26 * np.abs(np.cos(a * 4)) ** 3), .26 - q[:, 1]) * .8
    out['crown'] = [Part(crown, (-.95, 1.35, -1.05), (.9, 2.2, .85), 3000, '#ffffff', .022, rough=.22, metal=1., slot=TRIM), Part(lambda p: np.min([np.linalg.norm(tilt(p, -.16, .1) - V(.735 * np.sin(k * np.pi / 4 + .39), .37, .77 * np.cos(k * np.pi / 4 + .39)), axis=1) - .06 for k in range(8)], 0), (-.95, 1.35, -1.05), (.9, 2, .85), 700, lambda v: np.where((np.round(np.arctan2(v[:, 0], v[:, 2]) * 4 / np.pi) % 2 == 0)[:, None], hexc('#e23b4e'), hexc('#2fa8ff')), .017, rough=.1, glow=.25)]
    return out
