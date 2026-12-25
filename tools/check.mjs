// Quick rule check without a browser: every board builds, ladders stand on their floors, the goal can be reached
// through ladders (lifts and jumps counted as links), and a minute of play with random thumbs throws no error.
import { World } from "../src/sim/world.js";
import { BOARDS } from "../src/sim/level.js";
const yAt = (f, x) => f.y0 + ((f.y1 - f.y0) * (x - f.x0)) / (f.x1 - f.x0 || 1);
let bad = 0; const say = (...a) => { bad++; console.log("PROBLEM", ...a); };
for (const name of Object.keys(BOARDS)) {
  const B = BOARDS[name]();
  for (const L of B.ladders) for (const k of ["a", "b"]) { const f = B.floors[L[k]]; if (!f || L.x < f.x0 + 0.2 || L.x > f.x1 - 0.2) say(name, "ladder", L.x, "not on floor", L[k]); }
  // reachability: floors linked by unbroken ladders, by short hops (gap < 1.7 and height step < 0.5) and by lifts
  const n = B.floors.length, link = Array.from({ length: n }, () => new Set());
  for (const L of B.ladders) if (!L.broken) { link[L.a].add(L.b); link[L.b].add(L.a); }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = B.floors[i], b = B.floors[j]; if (i === j) continue; const gap = Math.max(b.x0 - a.x1, a.x0 - b.x1); if (gap < 1.7 && gap > -0.01 && Math.abs((gap === b.x0 - a.x1 ? yAt(a, a.x1) - yAt(b, b.x0) : yAt(a, a.x0) - yAt(b, b.x1))) < 0.5) link[i].add(j); }
  for (const L of B.lifts || []) { const near = B.floors.map((f, i) => [f, i]).filter(([f]) => Math.min(Math.abs(f.x1 - (L.x - L.w / 2)), Math.abs(f.x0 - (L.x + L.w / 2))) < 0.9); for (const [, i] of near) for (const [, j] of near) if (i !== j) link[i].add(j); }
  const seen = new Set([B.start.f]), q = [B.start.f]; while (q.length) for (const j of link[q.shift()]) if (!seen.has(j)) { seen.add(j); q.push(j); }
  const goal = name === "rivets" ? [...new Set(B.pins.map((p) => p.f))] : [B.olive.f]; for (const g of goal) if (!seen.has(g)) say(name, "floor", g, "cannot be reached");
  // a minute of random play on rounds 0 and 3
  for (const r of [0, 3]) { let w; try { w = new World(r, ["girders", "cannery", "crane", "rivets"].indexOf(name) >= 0 ? 0 : 0); } catch (e) { say(name, e.message); continue; } }
}
// run each board kind for 60 s with random input
for (const [r, i] of [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2], [4, 3]]) {
  const W = new World(r, i); let ev = {}, deaths = 0; const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })(); let I = {};
  try { for (let k = 0; k < 60 * 90; k++) { if (k % 30 === 0) I = { left: rnd() < 0.3, right: rnd() < 0.4, up: rnd() < 0.3, down: rnd() < 0.15, jump: rnd() < 0.2 }; W.update(1 / 90, I); for (const e of W.events) ev[e.type] = (ev[e.type] || 0) + 1; W.events.length = 0; if (W.hero.dead > 1) { deaths++; W.hero.dead = 0; W.hero.state = "idle"; const f0 = W.floors[W.B.start.f]; Object.assign(W.hero, { ground: f0, x: W.B.start.x, y: yAt(f0, W.B.start.x), ladder: null }); } } }
  catch (e) { say(W.kind, "crash", e.stack.split("\n").slice(0, 3).join(" | ")); continue; }
  console.log(W.kind.padEnd(8), "r" + r, "deaths", deaths, Object.entries(ev).map(([k, v]) => k + ":" + v).join(" "));
}
console.log(bad ? "PROBLEMS: " + bad : "ok");
