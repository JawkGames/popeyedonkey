// The four boards and the order they come in. Pure data + a few helpers; the rules are in world.js.
// x runs left → right (-7…7), y up, 0 = the pier. A floor is a straight steel beam from (x0,y0) to (x1,y1).
import { min, max } from "./util.js";

export const WIDTH = 7; // half width of every board
const F = (x0, y0, x1, y1, o = {}) => ({ x0, y0, x1, y1, kind: "beam", ...o });
const L = (x, a, b, broken) => ({ x, a, b, broken: !!broken }); // ladder from floor a up to floor b (indices)

// ---- 1. Girders (Tersane): sloping beams, barrels roll down, a tar drum burns at the bottom ------------------------------------------
function girders() {
  const floors = [F(-7, 0, 7, 0.5), F(-7, 3.9, 6, 3.3), F(-6, 6.6, 7, 7.2), F(-7, 10.5, 6, 9.9), F(-6, 13.2, 7, 13.8), F(-7, 17.1, 6, 16.7), F(-3, 20.4, 1.3, 20.4, { kind: "top" })];
  const ladders = [L(3.2, 0, 1), L(-1.2, 0, 1, 1), L(-4.4, 1, 2), L(1.8, 1, 2), L(-0.6, 1, 2, 1), L(4.4, 2, 3), L(-2.6, 2, 3), L(1.2, 2, 3, 1), L(-4.4, 3, 4), L(0.4, 3, 4), L(3.0, 3, 4, 1), L(4.4, 4, 5), L(-1.6, 4, 5, 1), L(0.6, 5, 6)];
  return {
    kind: "girders", floors, ladders, start: { f: 0, x: -4.4 }, bluto: { f: 5, x: -5.2 }, olive: { f: 6, x: -1.6 }, drum: { f: 0, x: -6.2 },
    cans: [{ f: 1, x: -5.6 }, { f: 4, x: 4.9 }], items: [{ kind: "purse", f: 2, x: -4.9 }, { kind: "hat", f: 4, x: -3.4 }, { kind: "parasol", f: 5, x: 3.9 }],
    stack: { f: 5, x: -6.4 }, goal: "top",
  };
}
// ---- 2. Cannery (Konserve): conveyor belts carry fish crates into a fire pot ---------------------------------------------------------
function cannery() {
  const floors = [F(-7, 0, 7, 0), F(-7, 3.5, -1.15, 3.5, { kind: "belt", v: 1.4, flip: 7 }), F(1.15, 3.5, 7, 3.5, { kind: "belt", v: -1.4, flip: 7 }), F(-6.2, 7.0, 6.2, 7.0, { kind: "belt", v: 1.6, flip: 9 }),
    F(-7, 10.5, -1.2, 10.5), F(1.2, 10.5, 7, 10.5), F(-7, 14.0, 7, 14.0, { kind: "belt", v: -1.2, flip: 0 }), F(-2.6, 17.4, 2.6, 17.4, { kind: "top" })];
  const ladders = [L(-5.6, 0, 1), L(-2.4, 0, 1), L(2.4, 0, 2), L(5.6, 0, 2), L(-5.9, 1, 3, 1), L(-3.4, 1, 3), L(3.4, 2, 3), L(5.9, 2, 3, 1), L(-5.0, 3, 4), L(-2.0, 3, 4), L(2.0, 3, 5), L(5.0, 3, 5),
    L(-6.4, 4, 6), L(-3.0, 4, 6, 1), L(3.0, 5, 6, 1), L(6.4, 5, 6), L(-1.4, 6, 7)];
  return {
    kind: "cannery", floors, ladders, start: { f: 0, x: -6.2 }, bluto: { f: 6, x: -4.2 }, olive: { f: 7, x: 1.0 }, fire: { x: 0, y: 3.5 },
    cans: [{ f: 3, x: -5.4 }, { f: 2, x: 6.3 }], items: [{ kind: "hat", f: 5, x: 5.6 }, { kind: "purse", f: 0, x: 5.8 }, { kind: "parasol", f: 4, x: -5.8 }], goal: "top",
  };
}
// ---- 3. Crane (Vinç): lifts go up and down over the water, Bluto throws bouncing anchors ------------------------------------------------
function crane() {
  const floors = [F(-7, 0, -4.4, 0), F(-2.4, 7.0, 0.3, 7.0), F(2.5, 3.2, 7, 3.2), F(5.6, 7.2, 7, 7.2), F(5.6, 10.6, 7, 10.6), F(5.8, 13.8, 7, 13.8), F(-7, 13.8, 4.6, 13.8), F(-2.6, 17.2, 2.4, 17.2, { kind: "top" }), F(-7, 7.0, -5.4, 7.0)];
  const ladders = [L(-6.3, 0, 8), L(6.4, 2, 3), L(6.4, 3, 4), L(6.4, 4, 5), L(1.6, 6, 7), L(-6.3, 8, 6, 1)];
  return {
    kind: "crane", floors, ladders, start: { f: 0, x: -5.8 }, bluto: { f: 6, x: -5.0 }, olive: { f: 7, x: -1.2 }, sea: -2.6,
    lifts: [{ x: -3.25, w: 1.5, lo: -2.4, hi: 11.8, v: 1.25, n: 3 }, { x: 1.3, w: 1.5, lo: -2.4, hi: 11.8, v: -1.25, n: 3 }],
    anchors: { f: 6, from: -4.6, drop: 5.15 }, cans: [], items: [{ kind: "parasol", f: 1, x: -1.4 }, { kind: "purse", f: 4, x: 6.2 }, { kind: "hat", f: 8, x: -6.4 }], goal: "top",
  };
}
// ---- 4. Rivets (Perçin): pull all eight rivets and the whole frame comes down under Bluto -----------------------------------------------
function rivets() {
  const ys = [0, 3.5, 7.0, 10.5, 14.0], floors = ys.map((y, i) => F(-7 + i * 0.4, y, 7 - i * 0.4, y)); floors[0] = F(-7, 0, 7, 0); floors.push(F(-2.4, 17.5, 2.4, 17.5, { kind: "top" }));
  const ladders = [L(-6.0, 0, 1), L(0, 0, 1), L(6.0, 0, 1), L(-5.4, 1, 2), L(-1.2, 1, 2), L(5.4, 1, 2), L(-4.8, 2, 3), L(1.4, 2, 3), L(4.8, 2, 3), L(-4.2, 3, 4), L(4.2, 3, 4)];
  const pins = []; for (let f = 1; f <= 4; f++) for (const s of [-1, 1]) pins.push({ f, x: s * (3.3 - (f - 1) * 0.15) });
  return {
    kind: "rivets", floors, ladders, start: { f: 0, x: -3 }, bluto: { f: 4, x: 0 }, olive: { f: 5, x: -0.6 }, pins,
    cans: [{ f: 2, x: -3.0 }, { f: 3, x: 3.0 }], items: [{ kind: "hat", f: 1, x: 5.2 }, { kind: "purse", f: 3, x: -2.2 }, { kind: "parasol", f: 2, x: 2.4 }], goal: "pins",
  };
}
export const BOARDS = { girders, cannery, crane, rivets };
export const HEIGHT = { girders: 25, cannery: 50, crane: 75, rivets: 100 }; // the sign on the board, in metres like the old arcade
// Round r (0 = first) plays these boards in order; the fourth round and later play all four with a second girder board.
const ORDER = [["girders", "rivets"], ["girders", "crane", "rivets"], ["girders", "cannery", "crane", "rivets"]];
export const roundBoards = (r) => ORDER[r] || ["girders", "cannery", "girders", "crane", "rivets"];
/** Difficulty of a round: 0 → 1 over the first rounds, then slowly beyond 1. */
export const level = (r, i) => min(1.6, 0.2 + r * 0.26 + i * 0.03);
export function build(round, i) {
  const name = roundBoards(round)[i], b = BOARDS[name]();
  b.round = round; b.index = i; b.diff = level(round, i); b.height = HEIGHT[name];
  b.bonus = min(8000, 5000 + round * 1000);
  b.top = max(...b.floors.map((f) => max(f.y0, f.y1)));
  return b;
}
