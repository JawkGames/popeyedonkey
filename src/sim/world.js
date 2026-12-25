// The rules of one board: Popeye, ladders, barrels, fire sprites, crates, anchors, lifts, rivets, spinach and score.
// No drawing here: the view reads the state and turns this.events into effects and sounds.
import { build as buildBoard, WIDTH } from "./level.js";
import { HERO, SCORE } from "../config.js";
import { abs, min, max, sign, clamp, random, sin } from "./util.js";

const yAt = (f, x) => f.y0 + ((f.y1 - f.y0) * (x - f.x0)) / (f.x1 - f.x0 || 1);
const downhill = (f) => (f.y1 < f.y0 - 0.01 ? 1 : f.y1 > f.y0 + 0.01 ? -1 : 0);
const inGap = (f, x) => !!f.gaps && f.gaps.some(([a, b]) => x > a && x < b);
const onFloor = (f, x, pad = 0) => x >= f.x0 - pad && x <= f.x1 + pad && !inGap(f, x);
const G = 21; // gravity of everything that falls

export class World {
  constructor(round, index, { score = 0, lives = 3, lifeGiven = false } = {}) {
    const B = (this.B = buildBoard(round, index));
    this.kind = B.kind; this.diff = B.diff; this.r = random(round * 97 + index * 13 + 5);
    this.floors = B.floors.map((f, i) => ({ ...f, i, gaps: [] })); this.ladders = B.ladders.map((l) => ({ ...l, x0: l.x }));
    this.events = []; this.t = 0; this.score = score; this.lives = lives; this.lifeGiven = lifeGiven; this.bonus = B.bonus; this.tick = 0; this.done = 0; this.win = false;
    this.barrels = []; this.flames = []; this.crates = []; this.anchors = []; this.lifts = []; this.pops = [];
    const f0 = this.floors[B.start.f];
    this.hero = { x: B.start.x, y: yAt(f0, B.start.x), vx: 0, vy: 0, dir: 1, vs: 0, state: "idle", ground: f0, ladder: null, peak: 0, spinach: 0, punch: 0, combo: 1, over: new Set(), dead: 0, inv: 0, hurt: 0, golden: 0, squash: 0, climbT: 0, why: "" };
    const fb = this.floors[B.bluto.f]; this.bluto = { x: B.bluto.x, y: yAt(fb, B.bluto.x), state: "idle", t: 0, next: 1.7, thrown: 0, fall: 0, vy: 0 };
    const fo = this.floors[B.olive.f]; this.olive = { x: B.olive.x, y: yAt(fo, B.olive.x), state: "help" };
    this.drum = B.drum ? { x: B.drum.x, y: yAt(this.floors[B.drum.f], B.drum.x), lit: false } : null;
    this.fire = B.fire ? { ...B.fire, lit: true } : null;
    this.cans = B.cans.map((c) => ({ x: c.x, y: yAt(this.floors[c.f], c.x) + 1.15, taken: false }));
    this.items = B.items.map((c) => ({ ...c, y: yAt(this.floors[c.f], c.x), taken: false }));
    this.pins = (B.pins || []).map((p) => ({ ...p, y: yAt(this.floors[p.f], p.x), out: false, wait: false }));
    for (const L of B.lifts || []) { const plats = []; for (let k = 0; k < L.n; k++) plats.push({ y: L.lo + ((L.hi - L.lo) * k) / L.n }); this.lifts.push({ ...L, plats }); }
    this.liftFloors = this.lifts.flatMap((L) => L.plats.map((p) => { const f = { x0: L.x - L.w / 2, x1: L.x + L.w / 2, y0: p.y, y1: p.y, kind: "lift", v: L.v, lift: true, gaps: [] }; p.f = f; return f; }));
    // fire sprites that are already out when the board starts
    if (this.kind === "crane") { this.spawnFlame(1, -1.0); if (this.diff > 0.5) this.spawnFlame(2, 4.2); }
    if (this.kind === "cannery") this.flameT = 2;
    if (this.kind === "rivets") this.flameT = 1.5;
    this.maxFlames = { girders: min(5, 1 + Math.floor(this.diff * 3)), cannery: min(5, 2 + Math.floor(this.diff * 2)), crane: 2, rivets: min(5, 2 + Math.floor(this.diff * 2.4)) }[this.kind];
    this.belt = 0; this.crateT = 1.2; this.anchorT = 1.4;
  }
  emit(type, x, y, data) { this.events.push({ type, x, y, data }); }
  give(n, x, y) { this.score += n; this.emit("score", x, y, n); if (!this.lifeGiven && this.score >= SCORE.life) { this.lifeGiven = true; this.lives++; this.emit("life", x, y); } }
  get allFloors() { return this.liftFloors.length ? this.floors.concat(this.liftFloors) : this.floors; }
  /** The floor something falling from y0 to y1 at x lands on (the highest one crossed), or null. */
  land(x, y0, y1, list = this.allFloors) { let best = null, by = -1e9; for (const f of list) { if (!onFloor(f, x)) continue; const fy = yAt(f, x); if (y0 >= fy - 0.04 && y1 <= fy && fy > by) { best = f; by = fy; } } return best; }
  ladderAt(x, f, up) { for (const L of this.ladders) if (abs(L.x - x) < 0.34 && (up ? this.floors[L.a] === f : this.floors[L.b] === f && !L.broken)) return L; return null; }
  ladderTop(L) { const a = yAt(this.floors[L.a], L.x), b = yAt(this.floors[L.b], L.x); return L.broken ? a + (b - a) * 0.42 : b; }
  // ---- one step -----------------------------------------------------------------------------------------------------------
  update(dt, I) {
    this.t += dt; const h = this.hero;
    if (!h.dead && !this.win) { this.tick += dt; if (this.tick >= 2) { this.tick -= 2; this.bonus = max(0, this.bonus - 100); if (this.bonus === 0) this.kill("time"); else if (this.bonus <= 1000) this.emit("hurry", h.x, h.y); } }
    if (h.dead) { h.dead += dt; h.state = "dead"; if (h.dead < 0.6) { h.y += (h.vy -= G * dt * 0.5) * dt * 0.5; } return; }
    if (this.win) { this.ending(dt); return; }
    this.machines(dt); this.move(dt, I); this.blutoAct(dt); this.hazards(dt); this.touch();
  }
  // ---- lifts and belts --------------------------------------------------------------------------------------------------------------
  machines(dt) {
    const h = this.hero;
    for (const L of this.lifts) for (const p of L.plats) {
      const was = p.y; p.y += L.v * dt; let wrap = false;
      if (L.v > 0 && p.y > L.hi) { p.y = L.lo; wrap = true; } if (L.v < 0 && p.y < L.lo) { p.y = L.hi; wrap = true; }
      p.f.y0 = p.f.y1 = p.y;
      if (h.ground === p.f) { if (wrap) { h.ground = null; h.state = "fall"; h.vy = 0; h.vx = 0; h.peak = was; this.emit("creak", h.x, was); } else h.y = p.y; }
    }
    for (const f of this.floors) if (f.kind === "belt" && f.flip) { f.t = (f.t || 0) + dt; if (f.t > f.flip * (1.1 - this.diff * 0.25)) { f.t = 0; f.v = -f.v; this.emit("belt", (f.x0 + f.x1) / 2, f.y0); } }
  }
  // ---- Popeye ------------------------------------------------------------------------------------------------------------------------
  move(dt, I) {
    const h = this.hero, d = (I.right ? 1 : 0) - (I.left ? 1 : 0), sp = HERO.walk * (h.spinach > 0 ? 0.85 : 1);
    if (h.spinach > 0) { h.spinach -= dt; h.golden = h.spinach; h.punch -= dt; if (h.punch <= 0) { h.punch = 0.24; h.combo = h.combo === 1 ? 2 : 1; this.emit("swing", h.x, h.y + 1); } if (h.spinach <= 0) { h.spinach = 0; h.golden = 0; this.emit("spinachEnd", h.x, h.y); } }
    if (h.squash > 0) h.squash -= dt;
    if (h.state === "climb") {
      const L = h.ladder, bot = yAt(this.floors[L.a], L.x), top = this.ladderTop(L), dy = (I.up ? 1 : 0) - (I.down ? 1 : 0);
      h.y = clamp(h.y + dy * HERO.climb * dt, bot, top); h.climbT += abs(dy) * dt; h.vs = 0;
      if (dy > 0 && h.y >= top && !L.broken) { h.state = "idle"; h.ground = this.floors[L.b]; h.ladder = null; h.y = yAt(h.ground, h.x); this.emit("step", h.x, h.y); }
      else if (dy < 0 && h.y <= bot) { h.state = "idle"; h.ground = this.floors[L.a]; h.ladder = null; h.y = bot; }
      else if (d && h.y - bot < 0.05) { h.state = "idle"; h.ground = this.floors[L.a]; h.ladder = null; } // stepping off at the foot
      return;
    }
    if (h.ground) {
      const f = h.ground; if (d) h.dir = d;
      if (h.spinach <= 0 && (I.up || I.down)) {
        const L = this.ladderAt(h.x, f, !!I.up);
        if (L) { h.state = "climb"; h.ladder = L; h.x = L.x; h.vs = 0; if (I.up) h.y = yAt(f, L.x); return; }
      }
      if (I.jump && h.spinach <= 0) { h.ground = null; h.state = "jump"; h.vy = HERO.jump; h.vx = d * sp; h.peak = h.y; h.over.clear(); this.emit("jump", h.x, h.y); return; }
      h.x += d * sp * dt + (f.kind === "belt" ? f.v * dt : 0); h.vs = abs(d * sp);
      h.x = clamp(h.x, -WIDTH + 0.25, WIDTH - 0.25);
      if (!onFloor(f, h.x, 0.18)) { h.ground = null; h.state = "fall"; h.vx = d * sp * 0.7; h.vy = 0; h.peak = h.y; return; }
      h.y = yAt(f, clamp(h.x, f.x0, f.x1)); h.state = h.spinach > 0 ? "smash" : d ? "run" : "idle";
      if (d) h.step = (h.step || 0) + dt * sp; if (h.step > 0.62) { h.step = 0; this.emit("step", h.x, h.y); }
      this.pinCheck(h);
      return;
    }
    // in the air
    const y0 = h.y; h.vy -= G * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.peak = max(h.peak, h.y);
    if (abs(h.x) > WIDTH - 0.25) { h.x = sign(h.x) * (WIDTH - 0.25); h.vx = -h.vx * 0.3; }
    if (h.vy < 0) h.state = h.state === "jump" && h.peak - h.y < 0.8 ? "jump" : "fall";
    if (h.vy < 0) for (const b of [...this.barrels, ...this.crates]) if (!h.over.has(b) && abs(b.x - h.x) < 0.5 && h.y > b.y + b.r * 2 - 0.1 && h.y < b.y + 2.4) h.over.add(b);
    const f = h.vy < 0 && this.land(h.x, y0, h.y);
    if (f) {
      const fy = yAt(f, h.x), drop = h.peak - fy;
      h.y = fy; h.ground = f; h.vy = 0; h.squash = 0.15; h.state = "idle"; this.emit("land", h.x, fy, drop);
      if (drop > HERO.fall) return this.kill("fall");
      if (h.over.size) { const n = h.over.size; this.give(n > 1 ? SCORE.jump2 : SCORE.jump, h.x, h.y + 2); this.emit("over", h.x, h.y, n); h.over.clear(); }
      return;
    }
    if (h.y < (this.B.sea ?? -3)) this.kill("sea");
  }
  pinCheck(h) {
    for (const p of this.pins) {
      if (p.out || h.ground !== this.floors[p.f]) continue;
      if (!p.wait && abs(h.x - p.x) < 0.24) { p.wait = true; this.give(SCORE.pin, p.x, p.y + 1.6); this.emit("pin", p.x, p.y); }
      if (p.wait && abs(h.x - p.x) > 0.5) { p.out = true; p.wait = false; this.floors[p.f].gaps.push([p.x - 0.34, p.x + 0.34]); this.emit("gap", p.x, p.y); if (this.pins.every((q) => q.out)) { this.give(this.bonus, h.x, h.y + 2); this.emit("bonus", h.x, h.y, this.bonus); this.victory(); } }
    }
  }
  kill(why) { const h = this.hero; if (h.dead || this.win) return; h.dead = 0.0001; h.why = why; h.vy = 4; h.spinach = h.golden = 0; this.emit("dead", h.x, h.y, why); }
  victory() { if (this.win) return; this.win = true; this.done = 0; const h = this.hero; h.state = "win"; h.vs = 0; h.spinach = h.golden = 0; this.barrels = []; this.flames = []; this.crates = []; this.anchors = [];
    this.emit("win", h.x, h.y); if (this.kind === "rivets") { this.bluto.state = "fall"; this.bluto.vy = 4; } else this.bluto.state = "grab"; }
  ending(dt) {
    this.done += dt; const b = this.bluto, o = this.olive;
    if (this.kind === "rivets") { if (this.done > 0.6) { b.vy -= G * 0.6 * dt; b.y += b.vy * dt; } if (b.y < -6 && !b.landed) { b.landed = true; this.emit("thud", b.x, 0); } o.state = this.done > 1.2 ? "hug" : "help"; return; }
    o.state = "happy"; if (this.done > 1.4) { b.state = "carry"; b.y += dt * 7; o.y += dt * 7; o.state = "carried"; }
  }
  // ---- Bluto -------------------------------------------------------------------------------------------------------------------------
  blutoAct(dt) {
    const b = this.bluto; b.t += dt; b.next -= dt;
    if (b.state === "lift" && b.t > 0.55) { b.state = "roll"; b.t = 0; this.throwThing(); }
    else if (b.state === "roll" && b.t > 0.4) { b.state = "idle"; b.t = 0; }
    else if (b.state === "chest" && b.t > 1.2) { b.state = "idle"; b.t = 0; }
    if (b.state === "idle" && b.next <= 0 && (this.kind === "girders" || this.kind === "crane")) { b.state = "lift"; b.t = 0; b.next = max(this.kind === "crane" ? 1.5 : 1.15, (this.kind === "crane" ? 3.4 : 3.3) - this.diff * 1.5 + this.r() * 1.2); }
    if (b.state === "idle" && b.t > 4 && this.r() < dt * 0.6) { b.state = "chest"; b.t = 0; this.emit("roar", b.x, b.y); }
  }
  throwThing() {
    const b = this.bluto, f = this.floors[this.B.bluto.f];
    if (this.kind === "crane") { this.anchors.push({ x: b.x + 0.9, y: b.y + 0.5, base: b.y, cy: 0.5, vx: 2.5 + this.diff * 0.7, vy: 0, t: 0, drop: false, r: 0.45 }); this.emit("throw", b.x, b.y); return; }
    b.thrown++;
    if (b.thrown === 1) { this.barrels.push(this.barrel(-6.6, b.y + 1.2, { mode: "drop", tar: true })); this.emit("throw", b.x, b.y); return; } // the first one goes straight down into the drum
    const wild = this.B.round > 0 && this.r() < 0.1 + this.diff * 0.12, tar = b.thrown % 6 === 0;
    const k = this.barrel(b.x + 0.9, yAt(f, b.x + 0.9), { mode: wild ? "wild" : "roll", tar, f, dir: 1 }); if (wild) { k.vx = 1.6; k.vy = 1; } this.barrels.push(k); this.emit("throw", b.x, b.y);
  }
  barrel(x, y, o) { return { x, y, r: 0.36, spin: 0, dir: 1, v: 2.9 + this.diff * 1.5, vx: 0, vy: 0, f: null, mode: "roll", tar: false, tried: new Set(), last: null, ...o }; }
  // ---- everything that hurts -------------------------------------------------------------------------------------------------------
  hazards(dt) {
    const h = this.hero, keep = (x) => abs(x.x) < WIDTH + 1.2 && x.y > -4 && !x.gone;
    for (const k of this.barrels) this.rollBarrel(k, dt);
    for (const c of this.flames) this.wander(c, dt);
    this.cannery(dt); this.craneAnchors(dt); this.spawnFlames(dt);
    this.barrels = this.barrels.filter(keep); this.crates = this.crates.filter(keep); this.anchors = this.anchors.filter(keep); this.flames = this.flames.filter((c) => !c.gone);
    // hit tests (spinach smashes instead)
    const x0 = h.x - HERO.w, x1 = h.x + HERO.w, y0 = h.y, y1 = h.y + HERO.h;
    const hits = (o, r = o.r) => { const cy = o.y + (o.cy ?? r); return o.x + r > x0 && o.x - r < x1 && cy + r * 0.85 > y0 && cy - r * 0.85 < y1; };
    const reach = (o, r = o.r) => { const cy = o.y + (o.cy ?? r), fx = h.x + h.dir * 0.65; return (abs(o.x - fx) < 0.7 + r && cy > h.y - 0.4 && cy < h.y + 2.1) || (abs(o.x - h.x) < 0.55 + r && cy > h.y + 1.2 && cy < h.y + 2.6); };
    if (h.spinach > 0) {
      for (const list of [this.barrels, this.flames, this.crates]) for (const o of list) if (!o.gone && reach(o)) { o.gone = true; const n = SCORE.smash[(this.r() * 3) | 0]; this.give(n, o.x, o.y + 1.4); this.emit("smash", o.x, o.y + (o.cy ?? o.r), list === this.flames ? "fire" : list === this.crates ? "crate" : o.tar ? "tar" : "wood"); }
      this.flames = this.flames.filter((c) => !c.gone); this.barrels = this.barrels.filter((c) => !c.gone); this.crates = this.crates.filter((c) => !c.gone);
    } else {
      for (const o of this.barrels) if (hits(o)) return this.kill("barrel");
      for (const o of this.crates) if (hits(o)) return this.kill("crate");
      for (const o of this.flames) if (hits(o, 0.3)) return this.kill("fire");
    }
    for (const o of this.anchors) if (hits(o)) return this.kill("anchor");
    const b = this.bluto; if (abs(b.x - h.x) < 0.95 && h.y > b.y - 1 && h.y < b.y + 2) return this.kill("bluto");
    if (this.fire && abs(h.x - this.fire.x) < 0.8 && h.y < this.fire.y + 1.2 && h.y > this.fire.y - 1.6) return this.kill("fire");
    if (this.drum && this.drum.lit && abs(h.x - this.drum.x) < 0.75 && abs(h.y - this.drum.y) < 1) return this.kill("fire");
  }
  rollBarrel(k, dt) {
    k.spin += (k.vx || k.dir * k.v) * dt / k.r;
    if (k.mode === "drop") { // falls straight past every beam into the drum
      k.vy -= G * dt; k.y += k.vy * dt; if (this.drum && k.y <= this.drum.y + 1.15) { k.gone = true; this.ignite(false); } return; }
    if (k.mode === "wild") {
      const y0 = k.y; k.vy -= G * 0.8 * dt; k.x += k.vx * dt; k.y += k.vy * dt;
      if (abs(k.x) > WIDTH - 0.4) { k.vx = -k.vx; k.x = sign(k.x) * (WIDTH - 0.4); }
      const f = k.vy < 0 && this.land(k.x, y0, k.y, this.floors); if (f && f !== k.last) { k.last = f; k.y = yAt(f, k.x); k.vy = 3.6; k.vx = (this.r() < 0.5 ? -1 : 1) * (1.3 + this.r() * 1.4); this.emit("bounce", k.x, k.y); if (f.i === 0) { k.mode = "roll"; k.f = f; k.dir = downhill(f) || -1; } }
      return;
    }
    if (k.mode === "ladder") { k.y -= 2.7 * dt; const fa = this.floors[k.L.a], fy = yAt(fa, k.x); if (k.y <= fy) { k.y = fy; k.mode = "roll"; k.f = fa; k.dir = downhill(fa) || k.dir; this.emit("bounce", k.x, k.y); } return; }
    if (k.mode === "fall") {
      const y0 = k.y; k.vy -= G * dt; k.x += k.vx * dt; k.y += k.vy * dt;
      const f = k.vy < 0 && this.land(k.x, y0, k.y, this.floors);
      if (f) { k.y = yAt(f, k.x); k.f = f; if (k.vy < -5) { k.vy = 2.6; this.emit("bounce", k.x, k.y); } else { k.mode = "roll"; k.vy = 0; } k.dir = downhill(f) || -k.dir; k.vx = k.dir * k.v * 0.5; }
      return;
    }
    // rolling on a beam
    const f = k.f; k.x += k.dir * k.v * dt; k.vx = 0;
    if (this.drum && f.i === 0 && k.x <= this.drum.x + 0.7) { k.gone = true; if (k.tar || this.r() < this.diff * 0.25) this.ignite(true); else this.emit("drum", this.drum.x, this.drum.y); return; }
    if (!onFloor(f, k.x)) { k.mode = "fall"; k.vx = k.dir * k.v * 0.55; k.vy = 0.4; return; }
    k.y = yAt(f, k.x);
    for (const L of this.ladders) {
      if (L.broken || this.floors[L.b] !== f || k.tried.has(L) || abs(L.x - k.x) > 0.12) continue; k.tried.add(L);
      const h = this.hero, below = !h.dead && h.y < k.y - 0.5 && h.y > yAt(this.floors[L.a], L.x) - 1.2, p = 0.16 + this.diff * 0.14 + (below && abs(h.x - L.x) < 3.5 ? 0.3 * min(1, this.diff + 0.3) : 0);
      if (this.r() < p) { k.mode = "ladder"; k.L = L; k.x = L.x; this.emit("roll", k.x, k.y); return; }
    }
  }
  ignite(spawn) {
    const d = this.drum; if (!d) return;
    if (!d.lit) { d.lit = true; this.emit("ignite", d.x, d.y + 1.2); }
    else this.emit("flare", d.x, d.y + 1.2);
    if (spawn !== false && this.flames.length < this.maxFlames) { const c = this.flame(0, d.x + 0.2); c.y = d.y + 1.3; c.mode = "hop"; c.vx = 1.6; c.vy = 5; this.flames.push(c); }
  }
  flame(f, x) { const fl = this.floors[f]; return { x, y: yAt(fl, x), f: fl, r: 0.3, cy: 0.32, dir: this.r() < 0.5 ? -1 : 1, v: 0.95 + this.diff * 0.55, t: 0, turn: 1 + this.r() * 2, mode: "walk", L: null, vx: 0, vy: 0, tried: null }; }
  spawnFlame(f, x) { const c = this.flame(f, x); this.flames.push(c); this.emit("spark", c.x, c.y); return c; }
  wander(c, dt) {
    c.t += dt; const h = this.hero;
    if (c.mode === "hop") { const y0 = c.y; c.vy -= G * dt; c.x += c.vx * dt; c.y += c.vy * dt; const f = c.vy < 0 && this.land(c.x, y0, c.y, this.floors); if (f) { c.f = f; c.y = yAt(f, c.x); c.mode = "walk"; c.dir = 1; } else if (c.y < -4) c.gone = true; return; }
    if (c.mode === "climb") { const L = c.L, top = this.ladderTop(L), bot = yAt(this.floors[L.a], L.x); c.y += c.climb * 1.1 * dt; if (c.climb > 0 && c.y >= top) { c.y = yAt(this.floors[L.b], L.x); c.f = this.floors[L.b]; c.mode = "walk"; } else if (c.climb < 0 && c.y <= bot) { c.y = bot; c.f = this.floors[L.a]; c.mode = "walk"; } return; }
    const f = c.f; c.turn -= dt;
    if (c.turn <= 0) { c.turn = 1.2 + this.r() * 2.2; const chase = h.ground === f && this.r() < 0.35 + this.diff * 0.3; c.dir = chase ? sign(h.x - c.x) || c.dir : this.r() < 0.5 ? -c.dir : c.dir; }
    const nx = c.x + c.dir * c.v * (0.75 + 0.25 * abs(sin(c.t * 6))) * dt;
    if (!onFloor(f, nx, -0.15) || abs(nx) > WIDTH - 0.3 || (this.fire && abs(nx - this.fire.x) < 1.3 && abs(yAt(f, nx) - this.fire.y) < 0.5)) c.dir = -c.dir; else c.x = nx;
    c.y = yAt(f, c.x);
    for (const L of this.ladders) {
      if (L.broken || abs(L.x - c.x) > 0.06 || c.tried === L) continue; c.tried = L;
      const up = this.floors[L.a] === f, down = this.floors[L.b] === f; if (!up && !down) continue;
      const want = h.y > c.y + 1 ? up : h.y < c.y - 1 ? down : false;
      if (this.r() < (want ? 0.55 + this.diff * 0.2 : 0.18)) { c.mode = "climb"; c.L = L; c.x = L.x; c.climb = up ? 1 : -1; return; }
    }
  }
  spawnFlames(dt) {
    if (this.kind !== "cannery" && this.kind !== "rivets") return;
    this.flameT -= dt; if (this.flameT > 0 || this.flames.length >= this.maxFlames) return;
    this.flameT = max(2.5, 7 - this.diff * 3) + this.r() * 3;
    if (this.kind === "cannery") { const c = this.flame(0, 0); c.x = this.fire.x; c.y = this.fire.y + 0.6; c.mode = "hop"; c.vx = (this.r() < 0.5 ? -1 : 1) * 1.8; c.vy = 6; this.flames.push(c); this.emit("flare", this.fire.x, this.fire.y + 0.8); return; }
    // rivets: they come up out of the pier at the side away from Popeye
    const f = 1 + ((this.r() * 3) | 0), fl = this.floors[f], x = (this.hero.x > 0 ? -1 : 1) * (fl.x1 - 0.8); this.spawnFlame(f, x);
  }
  cannery(dt) {
    if (this.kind !== "cannery") return;
    this.crateT -= dt;
    if (this.crateT <= 0) { this.crateT = max(1.2, 3.4 - this.diff * 1.4) + this.r(); const belts = this.floors.filter((f) => f.kind === "belt" && f.i !== 6), f = belts[(this.r() * belts.length) | 0], x = f.v > 0 ? f.x0 + 0.35 : f.x1 - 0.35; this.crates.push({ x, y: f.y0, f, r: 0.34, vy: 0, mode: "ride", spin: 0 }); }
    for (const c of this.crates) {
      if (c.mode === "ride") { c.x += c.f.v * dt; if (!onFloor(c.f, c.x)) { c.mode = "fall"; c.vy = 0; c.vx = c.f.v * 0.6; } continue; }
      c.vy -= G * dt; c.y += c.vy * dt; c.x += c.vx * dt; c.spin += dt * 4 * sign(c.vx || 1);
      if (this.fire && abs(c.x - this.fire.x) < 1.3 && c.y < this.fire.y + 0.4) { c.gone = true; this.emit("burn", this.fire.x, this.fire.y + 0.6); }
      else if (c.y < c.f.y0 - 1.6) c.gone = true;
    }
  }
  craneAnchors(dt) {
    if (this.kind !== "crane") return; const drop = this.B.anchors.drop;
    for (const a of this.anchors) {
      a.t += dt;
      if (!a.drop) { a.x += a.vx * dt; a.y = a.base + abs(sin(a.t * 5.6)) * 1.25; if (a.t > 0.1 && abs(sin(a.t * 5.6)) < 0.08 && !a.tick) { a.tick = true; this.emit("clank", a.x, a.base); } if (abs(sin(a.t * 5.6)) > 0.3) a.tick = false; if (a.x >= drop) { a.drop = true; a.vy = 0; this.emit("whoosh", a.x, a.y); } }
      else { a.vy -= G * 0.85 * dt; a.y += a.vy * dt; if (a.y < (this.B.sea ?? -3) && !a.splash) { a.splash = true; a.gone = true; this.emit("splash", a.x, this.B.sea ?? -3); } }
    }
  }
  // ---- pick-ups and the goal -----------------------------------------------------------------------------------------------------------
  touch() {
    const h = this.hero; if (h.dead) return;
    for (const c of this.cans) if (!c.taken && abs(c.x - h.x) < 0.55 && c.y > h.y - 0.3 && c.y < h.y + 2.2) { c.taken = true; h.spinach = HERO.spinach; h.golden = h.spinach; h.punch = 0; this.emit("spinach", c.x, c.y); }
    for (const i of this.items) if (!i.taken && abs(i.x - h.x) < 0.55 && abs(i.y - h.y) < 0.9) { i.taken = true; const n = SCORE.item[min(2, this.B.round)]; this.give(n, i.x, i.y + 1.4); this.emit("item", i.x, i.y + 0.5, i.kind); }
    if (this.B.goal === "top" && h.ground && h.ground.kind === "top") { this.give(this.bonus, h.x, h.y + 2); this.emit("bonus", h.x, h.y, this.bonus); this.victory(); }
  }
}
