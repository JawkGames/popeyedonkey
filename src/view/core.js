// Renderer, camera, lights and the quality levels.
import * as T from "three";
export { T };
export const $ = (id) => document.getElementById(id);
export const NATIVE = navigator.userAgent.includes("JawkNative");
export const SHOT = new URLSearchParams(location.search).has("shot");
export const MOBILE = NATIVE || matchMedia("(pointer: coarse)").matches;
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };

// 2 = large shadow map, full resolution; 1 = small shadow map; 0 = blob shadows only.
export const GFX = { level: Math.max(0, Math.min(2, +(store("pl_gfx") ?? (MOBILE ? 1 : 2)) || 0)), auto: store("pl_gfx_auto") !== "0", ratio: [1, 1.4, 1.9], n: 0, t: 0 };
export const renderer = new T.WebGLRenderer({ canvas: $("world"), antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: SHOT });
renderer.toneMapping = T.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
export const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 0.5, 0.5, 900);
scene.matrixAutoUpdate = false;
export const sun = new T.DirectionalLight("#fff", 3), hemi = new T.HemisphereLight("#fff", "#667", 0.6);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -8.5, right: 8.5, top: 13, bottom: -11, near: 1, far: 46 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035;
scene.add(sun, sun.target, hemi);

export function setQuality(level, user) {
  GFX.level = level; GFX.n = GFX.t = 0;
  if (user !== undefined) { GFX.auto = !user; store("pl_gfx_auto", user ? "0" : "1"); }
  store("pl_gfx", level);
  sun.castShadow = level > 0;
  const size = level === 2 ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  resize();
}
export const view = { w: 1, h: 1, aspect: 0.5 };
const watchers = [];
export const onResize = (f) => { watchers.push(f); f(); };
export function resize() {
  view.w = innerWidth; view.h = innerHeight; view.aspect = view.w / view.h;
  renderer.setPixelRatio(Math.min(devicePixelRatio, SHOT ? 3 : GFX.ratio[GFX.level]));
  renderer.setSize(view.w, view.h, false);
  camera.aspect = view.aspect; camera.updateProjectionMatrix();
  watchers.forEach((f) => f());
}
addEventListener("resize", resize);
// Frame time watch: one step down when a phone cannot hold ~45 fps, never up again by itself.
export function autoQuality(dt) {
  if (!GFX.auto || SHOT || GFX.level === 0 || dt > 0.2) return;
  GFX.n++; GFX.t += dt;
  if (GFX.n === 90) GFX.t = 0; // the first frames after a load do not count
  if (GFX.n >= 330) { if (240 / GFX.t < 44) setQuality(GFX.level - 1); GFX.n = 90; GFX.t = 0; }
}
