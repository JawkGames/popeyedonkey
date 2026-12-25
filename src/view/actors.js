// Everything that moves on a board apart from Popeye: Bluto, Olive, barrels, fire sprites, crates, anchors, spinach and prizes.
// Each thing of the rules gets one mesh; the mesh goes away with it.
import { T, scene, GFX } from "./core.js";
import { clay } from "./clay.js";
import { model } from "./models.js";
import { paintGeo, merge, block } from "./parts.js";
import { Toon } from "./toon.js";
import { sin, cos, abs, TAU, clamp } from "../sim/util.js";

let bluto = null, olive = null; // made once, reused on every board
const crateGeo = () => merge([paintGeo(block(0.68, 0.62, 0.62, 0.04), "#b98455", { rough: 0.8 }), ...[-0.2, 0, 0.2].map((y) => paintGeo(block(0.7, 0.05, 0.64).translate(0, y, 0), "#8a5a34", { rough: 0.8 })), paintGeo(block(0.3, 0.16, 0.01).translate(0, 0, 0.325), "#e8e1cf", { rough: 0.6 }), paintGeo(block(0.16, 0.06, 0.01).translate(0.02, 0, 0.332), "#3d7fb0", { rough: 0.6 })]);
let crateShape = null;
export class Actors {
  constructor(W) {
    this.W = W; this.group = new T.Group(); scene.add(this.group); this.map = new Map(); this.t = 0;
    bluto ||= new Toon("bluto"); olive ||= new Toon("olive");
    this.bluto = bluto; this.olive = olive; scene.add(bluto.root, olive.root); bluto.root.visible = olive.root.visible = true;
    this.cans = W.cans.map((c) => { const m = model("spinach"); m.position.set(c.x, c.y, 0.2); this.group.add(m); return [m, c]; });
    this.items = W.items.map((i) => { const m = model(i.kind); m.position.set(i.x, i.y + (i.kind === "parasol" ? 0.5 : 0.05), 0.2); m.scale.setScalar(i.kind === "hat" ? 0.9 : 1); this.group.add(m); return [m, i]; });
    this.hearts = [];
  }
  mesh(o, make) { let m = this.map.get(o); if (!m) { m = make(); this.map.set(o, m); this.group.add(m); } m.userData.seen = this.t; return m; }
  update(dt) {
    this.t += dt; const W = this.W, t = this.t;
    // Bluto: big, on his beam; Olive up top
    const b = W.bluto, o = W.olive, hb = { state: b.state, dir: 1, yaw: 0.15, vy: b.vy };
    this.bluto.root.position.set(b.x, b.y, -0.15);
    this.bluto.update(dt, hb, b.state === "idle" ? "idle" : b.state === "fall" ? "fallen" : b.state);
    if (b.state === "carry") this.bluto.root.rotation.y = 0;
    this.olive.root.position.set(o.x + (o.state === "carried" ? 0.7 : 0), o.y + (o.state === "carried" ? 1.4 : 0), o.state === "carried" ? 0.3 : -0.1);
    this.olive.update(dt, { state: o.state, dir: W.hero.x > o.x ? 1 : -1, yaw: 0.35 }, o.state);
    // barrels roll, tar barrels are dark
    for (const k of W.barrels) {
      const m = this.mesh(k, () => { const g = new T.Group(), q = model(k.tar ? "tarbarrel" : "barrel"); q.rotation.x = Math.PI / 2; q.scale.setScalar(k.r / 0.36); g.add(q); g.userData.q = q; return g; });
      const q = m.userData.q; m.position.set(k.x, k.y + k.r, 0.15);
      m.rotation.set(0, 0, k.mode === "ladder" || k.mode === "drop" ? -k.y * 2.5 : -k.spin);
    }
    for (const c of W.flames) {
      const m = this.mesh(c, () => { const g = new T.Group(), f = model("flame"); f.scale.set(0.62, 0.72, 0.62); g.add(f); g.userData.f = f; if (GFX.level > 1) { const l = new T.PointLight("#ff8a2e", 4, 4, 1.8); l.position.y = 0.5; g.add(l); } const eyes = new T.Mesh(merge([-1, 1].map((s) => paintGeo(block(0.07, 0.11, 0.02, 0.02).translate(s * 0.09, 0.36, 0.2), "#2a0d05", { rough: 0.5 }))), clay()); g.add(eyes); return g; });
      const k = 1 + sin(t * 17 + c.x) * 0.1; m.userData.f.scale.set(0.62 * (2 - k), 0.72 * k, 0.62); m.position.set(c.x, c.y + abs(sin(c.t * 7)) * 0.12, 0.25); m.rotation.y = c.dir * 0.3;
    }
    for (const c of W.crates) { const m = this.mesh(c, () => new T.Mesh((crateShape ||= crateGeo()), clay())); m.castShadow = true; m.position.set(c.x, c.y + 0.31, 0.12); m.rotation.z = c.spin || 0; }
    for (const a of W.anchors) { const m = this.mesh(a, () => { const g = model("anchor"); g.scale.setScalar(0.55); return g; }); m.position.set(a.x, a.y, 0.25); m.rotation.z = a.drop ? a.t * 3 : sin(a.t * 11) * 0.3; }
    for (const [m, i] of this.map) if (m.userData.seen !== t) { this.group.remove(m); this.map.delete(i); }
    for (const [m, c] of this.cans) { m.visible = !c.taken; m.rotation.y = t * 1.6; m.position.y = c.y + sin(t * 3 + c.x) * 0.08; }
    for (const [m, i] of this.items) { m.visible = !i.taken; m.rotation.y = sin(t * 1.3 + i.x) * 0.6; }
    // hearts above the couple when the board is won
    if (W.win && W.done > 0.4 && this.hearts.length < 1) { const h = model("heart"); h.scale.setScalar(0.01); this.group.add(h); this.hearts.push(h); }
    for (const h of this.hearts) { const k = clamp(W.done - 0.4, 0, 1); h.scale.setScalar(0.7 * k * (1 + sin(t * 8) * 0.08)); h.position.set((W.hero.x + o.x) / 2, Math.max(W.hero.y, o.y) + 2.8 + sin(t * 2) * 0.1, 0.4); h.rotation.y = sin(t * 2) * 0.4; }
  }
  dispose() { scene.remove(this.group); this.bluto.root.visible = this.olive.root.visible = false; }
}
