// Hard-edged parts made in code: chamfered blocks, lathes, merging; all carry the attributes of the clay material.
// All of them carry the attributes of the clay material (paint, mat).
import * as T from "three";
import { TAU } from "../sim/util.js";
const C = new T.Color();
/** Gives a geometry one colour and one surface. shade(x,y,z) can darken it; ao too. */
export function paintGeo(g, color, { rough = 0.7, metal = 0, glow = 0, ao = 1, shade, slot = 0 } = {}) {
  g = g.index ? g : index(g);
  for (const k of Object.keys(g.attributes)) if (!["position", "normal"].includes(k)) g.deleteAttribute(k);
  C.set(color).convertLinearToSRGB();
  const p = g.attributes.position, n = p.count, a = new Uint8Array(n * 4), m = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const s = shade ? shade(p.getX(i), p.getY(i), p.getZ(i)) : 1; a.set([C.r * 255 * s, C.g * 255 * s, C.b * 255 * s, slot], i * 4); m.set([rough * 255, metal * 255, glow * 255, (typeof ao === "function" ? ao(p.getX(i), p.getY(i), p.getZ(i)) : ao) * 255], i * 4); }
  g.setAttribute("paint", new T.BufferAttribute(a, 4, true)); g.setAttribute("mat", new T.BufferAttribute(m, 4, true));
  return g;
}
function index(g) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); return g; }
export function merge(list) {
  let n = 0, k = 0; for (const g of list) { n += g.attributes.position.count; k += g.index.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Uint8Array(n * 4), M = new Uint8Array(n * 4), I = n > 65535 ? new Uint32Array(k) : new Uint16Array(k); let o = 0, q = 0;
  for (const g of list) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); A.set(g.attributes.paint.array, o * 4); M.set(g.attributes.mat.array, o * 4); const x = g.index.array; for (let i = 0; i < x.length; i++) I[q + i] = x[i] + o; o += g.attributes.position.count; q += x.length; }
  const r = new T.BufferGeometry(); r.setAttribute("position", new T.BufferAttribute(P, 3)); r.setAttribute("normal", new T.BufferAttribute(N, 3)); r.setAttribute("paint", new T.BufferAttribute(A, 4, true)); r.setAttribute("mat", new T.BufferAttribute(M, 4, true)); r.setIndex(new T.BufferAttribute(I, 1));
  return r;
}
/** Box with chamfered edges; 24 vertices, the light rolls softly over the edges. */
export function block(w, h, d, b = 0.05) {
  const x = w / 2, y = h / 2, z = d / 2, P = [], N = [], I = [], id = {};
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (let a = 0; a < 3; a++) { id[[sx, sy, sz, a]] = P.length / 3; const v = [sx * (x - b), sy * (y - b), sz * (z - b)]; v[a] = [sx * x, sy * y, sz * z][a]; P.push(...v); const n = [0, 0, 0]; n[a] = [sx, sy, sz][a]; N.push(...n); }
  const quad = (a, b_, c, d_, out) => { const V = (i) => new T.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), n = V(b_).sub(V(a)).cross(V(c).sub(V(a))); if (n.dot(out) < 0) I.push(a, c, b_, a, d_, c); else I.push(a, b_, c, a, c, d_); };
  const O = new T.Vector3();
  for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, v = (a + 2) % 3; for (const s of [-1, 1]) { const k = (p, q) => { const t = [0, 0, 0]; t[a] = s; t[u] = p; t[v] = q; return id[[...t, a]]; }; O.set(0, 0, 0).setComponent(a, s); quad(k(-1, -1), k(1, -1), k(1, 1), k(-1, 1), O); }
    for (const p of [-1, 1]) for (const q of [-1, 1]) { const k = (e, f) => { const t = [0, 0, 0]; t[a] = e; t[u] = p; t[v] = q; return id[[...t, f]]; }; O.set(0, 0, 0).setComponent(u, p).setComponent(v, q); quad(k(-1, u), k(1, u), k(1, v), k(-1, v), O); } }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const [i, j, k] = [0, 1, 2].map((a) => id[[sx, sy, sz, a]]); sx * sy * sz > 0 ? I.push(i, j, k) : I.push(i, k, j); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setIndex(I);
  return g;
}
export const cyl = (r1, r2, h, n = 16) => new T.CylinderGeometry(r1, r2, h, n), cone = (r, h, n = 16) => new T.ConeGeometry(r, h, n), torus = (R, r, n = 20, m = 8) => new T.TorusGeometry(R, r, m, n), ball = (r, n = 14) => new T.SphereGeometry(r, n, Math.round(n * 0.7));
export const lathe = (pts, n = 24) => { const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), n); return g; };
/** Bends a flat part (x along the wall, z outwards from the walking line) onto the ring of radius R. */
export function bend(g, R) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i) / R, r = R + p.getZ(i), s = Math.sin(a), c = Math.cos(a), nx = n.getX(i), nz = n.getZ(i); p.setXYZ(i, s * r, p.getY(i), c * r); n.setXYZ(i, nx * c + nz * s, n.getY(i), -nx * s + nz * c); }
  return g;
}
const cache = new Map();
export const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
export const clearParts = () => { for (const g of cache.values()) g.dispose?.(); cache.clear(); };

