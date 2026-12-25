// The steel frame of a board (beams, ladders, belts, lifts, rivets), the pier under it and the shipyard behind it.
// Everything static is merged into a few meshes; moving parts (belt marks, lift cars, rivet plates) stay separate.
import { T, scene, GFX } from "./core.js";
import { clay } from "./clay.js";
import { model } from "./models.js";
import { paintGeo, merge, block, cyl, ball } from "./parts.js";
import { random, TAU, clamp, abs } from "../sim/util.js";

// colours of the steel on each board
export const STEEL = {
  girders: { beam: "#c8452f", beam2: "#a83726", ladder: "#7fd3e3", frame: "#5b6470", deck: "#b98455" },
  cannery: { beam: "#2f7f8f", beam2: "#24626f", ladder: "#f0c64a", frame: "#56616c", deck: "#a8744a" },
  crane: { beam: "#e3a52a", beam2: "#b9801c", ladder: "#d8dde2", frame: "#3d4650", deck: "#8f6a4a" },
  rivets: { beam: "#b8503a", beam2: "#8e3a2a", ladder: "#9fd6c8", frame: "#4b5560", deck: "#9a6c45" },
};
const yAt = (f, x) => f.y0 + ((f.y1 - f.y0) * (x - f.x0)) / (f.x1 - f.x0 || 1);
const DEPTH = 0.9; // beams are this deep (z), Popeye walks on their middle

/** A riveted truss beam of length len, top at y = 0, centred on x = 0. */
function truss(len, c, c2, { flat = false } = {}) {
  const out = [], add = (g, col, o = {}) => out.push(paintGeo(g, col, { rough: 0.48, metal: 0.45, ...o })), n = Math.max(2, Math.round(len / 0.72)), s = len / n;
  add(block(len, 0.12, DEPTH, 0.03).translate(0, -0.06, 0), c);
  if (!flat) {
    add(block(len, 0.1, DEPTH * 0.7, 0.03).translate(0, -0.52, 0), c2);
    for (let i = 0; i <= n; i++) add(block(0.09, 0.42, 0.09).translate(-len / 2 + i * s, -0.29, DEPTH * 0.32), c2, { ao: 0.8 });
    for (let i = 0; i < n; i++) { const g = block(Math.hypot(s, 0.4) * 0.98, 0.07, 0.07); g.rotateZ((i % 2 ? 1 : -1) * Math.atan2(0.4, s)).translate(-len / 2 + (i + 0.5) * s, -0.29, DEPTH * 0.32); add(g, c2, { ao: 0.75 }); }
    for (let i = 0; i < n * 2; i++) add(ball(0.03, 5).translate(-len / 2 + (i + 0.5) * (s / 2), -0.06, DEPTH / 2 + 0.005), "#d9d4c8", { metal: 0.8, rough: 0.3 });
  } else add(block(len, 0.22, DEPTH * 0.9, 0.03).translate(0, -0.23, 0), c2);
  return out;
}
const placed = (list, f, x0, x1) => { const a = Math.atan2(f.y1 - f.y0, f.x1 - f.x0), cx = (x0 + x1) / 2, cy = yAt(f, cx); return list.map((g) => g.rotateZ(a).translate(cx, cy, 0)); };
function ladder(x, y0, y1, broken, col) {
  const out = [], add = (g) => out.push(paintGeo(g, col, { rough: 0.35, metal: 0.6 })), seg = (a, b) => { for (const s of [-1, 1]) add(block(0.07, b - a, 0.07, 0.02).translate(x + s * 0.3, (a + b) / 2, -0.12)); for (let y = a + 0.22; y < b - 0.05; y += 0.36) add(cyl(0.032, 0.032, 0.62, 6).rotateZ(Math.PI / 2).translate(x, y, -0.12)); };
  if (!broken) seg(y0, y1); else { const h = y1 - y0; seg(y0, y0 + h * 0.42); seg(y0 + h * 0.72, y1); }
  return out;
}
// The pier under the bottom floor; x1 ends it where the board has open sea (crane).
function pierGeo(c, x0 = -9, x1 = 9) {
  const out = [], r = random(7), add = (g, col, o = {}) => out.push(paintGeo(g, col, { rough: 0.85, ...o })), n = Math.round((x1 - x0) / 0.72);
  for (let i = 0; i < n; i++) add(block(0.68, 0.18, 7, 0.04).translate(x0 + 0.36 + i * 0.72, -0.12, -1.6), i % 3 ? c : "#9a6a40", { shade: () => 0.85 + r() * 0.15 });
  const posts = Math.max(2, Math.round((x1 - x0) / 4.3) + 1);
  for (let i = 0; i < posts; i++) for (const z of [1.6, -1.6, -4.8]) add(cyl(0.22, 0.24, 4.2, 10).translate(x0 + 0.4 + ((x1 - x0 - 0.8) * i) / (posts - 1), -2.3, z), "#5a3d26", { ao: 0.7 });
  for (const x of [x0 + 0.8, x1 - 0.8]) { add(cyl(0.18, 0.22, 0.5, 12).translate(x, 0.2, 1.4), "#2d3238", { metal: 0.7, rough: 0.4 }); add(cyl(0.26, 0.26, 0.08, 12).translate(x, 0.47, 1.4), "#2d3238", { metal: 0.7, rough: 0.4 }); }
  return merge(out);
}
// The shipyard behind: a big hull on the slipway, a gantry crane each side, sheds.
function yardGeo(kind) {
  const out = [], add = (g, col, o = {}) => out.push(paintGeo(g, col, { rough: 0.7, ...o })), r = random(3);
  const hull = new T.Shape(); hull.moveTo(-17, 10); hull.lineTo(17, 10); hull.quadraticCurveTo(15, 0, 10, -2); hull.lineTo(-12, -2); hull.quadraticCurveTo(-17, 2, -17, 10);
  const hg = new T.ExtrudeGeometry(hull, { depth: 6, bevelEnabled: false, curveSegments: 10 }); hg.translate(0, 0, -3);
  add(hg.translate(2, 2, -24), "#3c4652", { shade: (x, y) => (y < 4 ? 0.55 : 0.95), ao: (x, y) => (y < 3.2 ? 0.7 : 1) });
  add(block(36, 0.5, 6.4, 0.1).translate(2, 12.1, -24), "#2c333c"); add(block(34, 1.6, 6.2, 0.1).translate(2, 4.0, -24), "#8e2f2a");
  for (let i = 0; i < 9; i++) add(cyl(0.32, 0.32, 0.2, 12).rotateX(Math.PI / 2).translate(-10 + i * 2.6, 9.4, -20.9), "#d6e2ea", { glow: kind === "rivets" ? 0.6 : 0.05, metal: 0.5 });
  for (const sx of [-1, 1]) { // gantry towers
    const x = sx * 16; for (const dx of [-1.2, 1.2]) add(block(0.5, 34, 0.5).translate(x + dx, 15, -14), "#d9a43a", { metal: 0.3 });
    for (let y = 0; y < 34; y += 2.4) { const g = block(3.1, 0.16, 0.16); g.rotateZ((y / 2.4) % 2 ? 0.6 : -0.6).translate(x, y + 1.2, -14); add(g, "#c08f2a"); }
    add(block(4, 1.4, 2.4).translate(x, 34.5, -14), "#d9a43a"); add(block(26, 0.8, 0.8).translate(x - sx * 9, 35.6, -14), "#c08f2a"); add(block(1.6, 1.4, 1.6).translate(x - sx * 14, 34.6, -14), "#2c333c");
  }
  for (let i = 0; i < 5; i++) { const w = 7 + r() * 4, h = 4 + r() * 3, x = -40 + i * 18 + r() * 5; add(block(w, h, 6).translate(x, h / 2 - 0.5, -42), i % 2 ? "#7b8794" : "#9aa5ae"); add(block(w + 0.4, 0.5, 6.4).rotateZ(0.08).translate(x, h, -42), "#5b6672"); }
  return merge(out);
}
export class Board {
  constructor(W) {
    this.W = W; const k = W.kind, S = STEEL[k], mat = (this.mat = clay()); this.group = new T.Group(); scene.add(this.group); this.t = 0;
    const parts = [];
    for (const f of W.floors) {
      if (f.kind === "belt") continue;
      const pins = W.pins.filter((p) => this.W.floors[p.f] === f).sort((a, b) => a.x - b.x); let x = f.x0;
      for (const p of pins) { parts.push(...placed(truss(p.x - 0.34 - x, S.beam, S.beam2), f, x, p.x - 0.34)); x = p.x + 0.34; }
      parts.push(...placed(truss(f.x1 - x, S.beam, S.beam2, { flat: f.kind === "top" }), f, x, f.x1));
    }
    for (const L of W.ladders) parts.push(...ladder(L.x, yAt(W.floors[L.a], L.x), yAt(W.floors[L.b], L.x), L.broken, S.ladder));
    // side columns of the frame, behind everything
    const top = W.B.top + 1.2; for (const x of [-7.35, 7.35]) { parts.push(paintGeo(block(0.34, top + 0.5, 0.34).translate(x, top / 2 - 0.25, -0.75), S.frame, { metal: 0.5, rough: 0.5 })); for (let y = 1.7; y < top; y += 3.4) parts.push(paintGeo(block(0.12, 3.6, 0.12).rotateZ(0.5 * Math.sign(x)).translate(x - Math.sign(x) * 0.6, y, -0.75), S.frame, { metal: 0.5, ao: 0.7 })); }
    this.add(new T.Mesh(merge(parts), mat), true);
    const f0 = W.floors[W.B.start.f]; this.add(new T.Mesh(W.B.sea != null ? pierGeo(S.deck, -9, f0.x1 + 0.1) : pierGeo(S.deck), mat), true);
    this.add(new T.Mesh(yardGeo(k), clay({ env: 0.6, rim: 0.5 })), false);
    // belts: frame + rubber + rollers; moving marks are instances
    const belts = W.floors.filter((f) => f.kind === "belt");
    if (belts.length) {
      const g = []; let marks = 0;
      for (const f of belts) { const len = f.x1 - f.x0, cx = (f.x0 + f.x1) / 2; g.push(...truss(len, S.beam, S.beam2, { flat: true }).map((q) => q.translate(cx, f.y0 - 0.1, 0)), paintGeo(block(len, 0.1, DEPTH * 0.86, 0.03).translate(cx, f.y0 - 0.05, 0), "#26272b", { rough: 0.9 }));
        for (const x of [f.x0, f.x1]) g.push(paintGeo(cyl(0.2, 0.2, DEPTH * 0.92, 14).rotateX(Math.PI / 2).translate(x, f.y0 - 0.2, 0), "#9aa3ab", { metal: 0.85, rough: 0.3 })); marks += Math.floor(len / 0.6); }
      this.add(new T.Mesh(merge(g), mat), true);
      const mg = paintGeo(block(0.12, 0.02, 0.55, 0.01).translate(0, 0.005, 0), "#f2c23a", { rough: 0.6 }); this.marks = new T.InstancedMesh(mg, mat, marks); this.group.add(this.marks); this.belts = belts;
    }
    // lift cars and shafts
    this.cars = [];
    for (const L of W.lifts) {
      const g = []; for (const s of [-1, 1]) g.push(paintGeo(block(0.14, L.hi - L.lo + 2.4, 0.14).translate(L.x + s * (L.w / 2 + 0.15), (L.hi + L.lo) / 2 + 0.2, -0.55), S.frame, { metal: 0.6, rough: 0.4 }));
      for (const y of [L.lo - 0.9, L.hi + 1.2]) g.push(paintGeo(cyl(0.36, 0.36, 0.2, 16).rotateX(Math.PI / 2).translate(L.x, y, -0.55), "#c9ced3", { metal: 0.9, rough: 0.3 }));
      g.push(paintGeo(cyl(0.025, 0.025, L.hi - L.lo + 2.1, 4).translate(L.x - 0.32, (L.hi + L.lo) / 2 + 0.15, -0.5), "#30353a", { metal: 0.7 }), paintGeo(cyl(0.025, 0.025, L.hi - L.lo + 2.1, 4).translate(L.x + 0.32, (L.hi + L.lo) / 2 + 0.15, -0.5), "#30353a", { metal: 0.7 }));
      this.add(new T.Mesh(merge(g), mat), true);
      const car = merge([paintGeo(block(L.w, 0.24, DEPTH, 0.04).translate(0, -0.12, 0), S.beam, { metal: 0.4, rough: 0.45 }), ...Array.from({ length: 5 }, (_, i) => paintGeo(block(L.w / 5 * 0.5, 0.245, DEPTH * 1.01).translate(-L.w / 2 + (i + 0.5) * (L.w / 5), -0.12, 0), "#1d1f22"))]);
      for (const p of L.plats) { const m = new T.Mesh(car, mat); m.castShadow = true; this.group.add(m); this.cars.push([m, p]); }
    }
    // rivet plates (they drop out when pulled)
    this.pins = W.pins.map((p) => { const m = new T.Mesh(merge([paintGeo(block(0.66, 0.14, DEPTH, 0.03).translate(0, -0.07, 0), "#f2c23a", { metal: 0.6, rough: 0.35 }), paintGeo(cyl(0.12, 0.12, 0.12, 10).translate(0, 0.02, 0.25), "#ffe07a", { metal: 0.8, rough: 0.25 }), paintGeo(block(0.1, 0.42, 0.1).translate(0, -0.3, 0.25), "#d9a83a", { metal: 0.7 })]), mat); m.position.set(p.x, p.y, 0); m.castShadow = true; this.group.add(m); return { m, p, vy: 0, spin: 0 }; });
    // tar drum, fire pot, Bluto's barrel stack
    if (W.drum) { this.drum = model("drum"); this.drum.position.set(W.drum.x, W.drum.y, 0.1); this.group.add(this.drum); this.drumFire = this.flame(this.drum, 1.2); this.drumFire.visible = W.drum.lit; }
    if (W.fire) { const d = model("drum"); d.position.set(W.fire.x, W.fire.y - 0.95, 0); this.group.add(d); this.add(new T.Mesh(merge([paintGeo(block(2.1, 0.2, DEPTH).translate(W.fire.x, W.fire.y - 1.05, 0), S.beam2, { metal: 0.4 }), paintGeo(block(0.25, W.fire.y - 1.1, 0.25).translate(W.fire.x, (W.fire.y - 1.1) / 2, -0.2), S.frame, { metal: 0.5 })]), mat), true); this.potFire = this.flame(d, 1.25); }
    if (W.B.stack) { const f = W.floors[W.B.stack.f], y = yAt(f, W.B.stack.x); [[0, 0], [0.78, 0], [0.39, 0.82]].forEach(([dx, dy]) => { const b = model("barrel"); b.position.set(W.B.stack.x - 0.25 + dx, y + 0.42 + dy, -0.2); this.group.add(b); }); }
  }
  flame(parent, y) { const g = new T.Group(); for (let i = 0; i < 3; i++) { const m = model("flame"); m.scale.setScalar(0.9 - i * 0.18); m.position.set((i - 1) * 0.18, 0, (i % 2) * 0.1); m.castShadow = false; g.add(m); } g.position.y = y; parent.add(g); if (GFX.level > 0) { const l = new T.PointLight("#ff9a3c", 9, 7, 1.6); l.position.y = 0.8; g.add(l); g.userData.light = l; } return g; }
  add(m, shadow) { m.castShadow = shadow; m.receiveShadow = true; this.group.add(m); }
  update(dt) {
    this.t += dt; const W = this.W;
    if (this.marks) { const M = new T.Matrix4(); let i = 0; for (const f of this.belts) { const len = f.x1 - f.x0, n = Math.floor(len / 0.6), off = ((((this.t * f.v) % 0.6) + 0.6) % 0.6); for (let k = 0; k < n; k++) { M.makeTranslation(f.x0 + ((k * 0.6 + off) % len), f.y0, 0); this.marks.setMatrixAt(i++, M); } } this.marks.instanceMatrix.needsUpdate = true; }
    for (const [m, p] of this.cars) m.position.set(m.position.x || W.lifts.find((L) => L.plats.includes(p)).x, p.y, 0);
    for (const q of this.pins) { if (!q.p.out) continue; if (!q.fall) { q.fall = true; q.vy = 2; } if (q.m.visible) { q.vy -= 18 * dt; q.m.position.y += q.vy * dt; q.m.rotation.z += dt * 6; if (q.m.position.y < -4) q.m.visible = false; } }
    if (this.drumFire) { this.drumFire.visible = W.drum.lit; this.burn(this.drumFire); }
    if (this.potFire) this.burn(this.potFire);
  }
  burn(g) { g.children.forEach((m, i) => { if (m.isPointLight) { m.intensity = 8 + Math.sin(this.t * 23) * 2 + Math.sin(this.t * 9) * 2; return; } const k = 1 + Math.sin(this.t * (11 + i * 3) + i) * 0.14; m.scale.set((0.9 - i * 0.18) * (2 - k), (0.9 - i * 0.18) * k * 1.2, 0.9 - i * 0.18); }); }
  dispose() { scene.remove(this.group); this.group.traverse((m) => { if (m.isMesh && m.geometry && !m.geometry.userData.shared) m.geometry.dispose?.(); }); }
}
