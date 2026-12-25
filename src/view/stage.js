// Joins the rules (sim/world.js) with the picture: board, characters, camera, and an effect + sound for every event.
import { T, scene, camera, renderer, sun, view, onResize, GFX, $ } from "./core.js";
import { THEMES } from "./theme.js";
import { sky } from "./sky.js";
import { Board } from "./board.js";
import { Actors } from "./actors.js";
import { Toon } from "./toon.js";
import { puff, shock, stepFx, clearFx, glow } from "./fx.js";
import { model } from "./models.js";
import { clay } from "./clay.js";
import { sound } from "../audio.js";
import { SAVE } from "../save.js";
import { World } from "../sim/world.js";
import { WIDTH } from "../sim/level.js";
import { sin, cos, abs, min, max, clamp } from "../sim/util.js";

export let popeye = null; // one Popeye for the whole game
const LOOK = { girders: 0, cannery: 1, crane: 2, rivets: 3 };
const FEET = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0.4 } }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float k;varying vec2 u;void main(){float d=length(u-.5)*2.;gl_FragColor=vec4(0.,0.,.03,k*smoothstep(1.,.2,d));}" }));
FEET.renderOrder = 1;
// How much of the screen the board may use: the score bar on top, the thumbs at the bottom (portrait) or the sides (landscape).
const SAFE = { top: 0.1, bottom: 0.24, side: 0 };
export const cam = { x: 0, y: 10, d: 50, shake: 0, mode: "play", aim: new T.Vector3(), pose: null }; // pose: a fixed camera for ?shot pictures (mode "free")
export class Stage {
  constructor(round, index, carry = {}, menu = false) {
    clearFx(); this.menu = menu; this.t = 0;
    const W = (this.W = new World(round, index, carry)); this.th = { ...THEMES[LOOK[W.kind]], ring: 0.12 }; sky.use(this.th, 11);
    this.board = new Board(W); this.actors = new Actors(W);
    popeye ||= new Toon("popeye"); if (!popeye.root.parent) scene.add(popeye.root, FEET); popeye.root.visible = true;
    this.seaY = W.B.sea ?? -2.6; this.top = W.B.top + 2.6; cam.mode = menu ? "menu" : "play"; this.follow(0, true);
  }
  shot(name) { cam.mode = name; }
  update(dt, input, frozen = false) {
    this.t += dt; const W = this.W, h = W.hero;
    if (!frozen) { const n = Math.ceil(dt / 0.0112); for (let i = 0; i < n; i++) { W.update(dt / n, i ? { ...input, jump: false } : input); for (const e of W.events) this.event(e); W.events.length = 0; } }
    popeye.root.position.set(h.x, h.y, 0.32);
    popeye.update(dt, h, this.menu ? "idle" : frozen && h.state === "run" ? "idle" : h.state);
    if (this.menu) popeye.turn.rotation.y = 0.35;
    const f = h.ground; FEET.visible = !!f && !h.dead; if (f) { FEET.position.set(h.x, h.y + 0.02, 0.3); FEET.scale.setScalar(0.9); FEET.material.uniforms.k.value = GFX.level ? 0.2 : 0.45; }
    if (!frozen && h.state === "run" && Math.random() < dt * 7) puff(h.x - h.dir * 0.2, h.y + 0.05, 0.4, { shape: "smoke", color: "#e9dcc6", size: 0.1, to: 0.32, life: 0.35, up: 0.4, alpha: 0.3 });
    if (h.spinach > 0 && Math.random() < dt * 14) puff(h.x + (Math.random() - 0.5) * 0.8, h.y + 0.4 + Math.random() * 1.4, 0.5, { shape: "star", color: ["#7dff6a", "#d8ffb0", "#fff"], size: 0.16, to: 0, life: 0.5, up: 1, add: 0.8, spin: 6 });
    this.board.update(frozen ? 0 : dt); this.actors.update(frozen && !this.menu ? 0 : dt);
    this.follow(dt);
    sky.update(dt, { y: this.seaY, a: 0, look: cam.y, wind: this.th.weather === "rain" ? 2 : 0 });
    stepFx(dt);
  }
  /** Camera: the whole board in view, like the arcade screen, between the score bar and the thumbs. */
  follow(dt, snap) {
    const fov = (camera.fov * Math.PI) / 180, tv = Math.tan(fov / 2), A = view.aspect, wide = A > 1, top = this.top, bot = this.seaY + 1.2;
    const band = 1 - SAFE.top - (wide ? 0.04 : SAFE.bottom), sideCut = wide ? 0.3 : 0.02, needW = WIDTH * 2 + 1.6, needH = top - bot;
    let d = max(needW / 2 / (tv * A * (1 - sideCut)), needH / (2 * tv * band));
    let y = (top + bot) / 2, x = 0;
    if (cam.mode === "free") { const p = cam.pose; camera.position.set(p.x, p.y, p.d); camera.lookAt(p.lx, p.ly, 0); camera.updateMatrixWorld(); sun.position.set(-9, p.y + 22, 16); sun.target.position.set(0, p.ly - 2, 0); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); return; }
    if (cam.mode === "menu") { d *= 0.62; y = this.W.hero.y + 1.6; x = 0; }
    // the visible band sits under the score bar: move the aim down by the uneven margins
    const vis = 2 * tv * d, shift = ((wide ? 0.04 : SAFE.bottom) - SAFE.top) * vis * 0.5; y -= shift * (cam.mode === "menu" ? 0.6 : 1);
    const k = snap ? 1 : 1 - Math.exp(-dt * 3); cam.d += (d - cam.d) * k; cam.y += (y - cam.y) * k; cam.x += (x - cam.x) * k;
    cam.shake = max(0, cam.shake - dt * 2); const q = cam.shake ** 2 * 0.35, sx = sin(this.t * 71) * q, sy = cos(this.t * 83) * q;
    camera.position.set(cam.x + sx, cam.y + cam.d * 0.12 + sy, cam.d); camera.lookAt(cam.x + sx * 0.5, cam.y + sy * 0.5, 0); camera.updateMatrixWorld();
    sun.position.set(-9, cam.y + 22, 16); sun.target.position.set(0, cam.y - 2, 0); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 15, bottom: -15, near: 1, far: 70 }); sun.shadow.camera.updateProjectionMatrix();
  }
  shake(v) { cam.shake = min(1.1, max(cam.shake, v)); }
  buzz(ms) { try { if (SAVE.buzz) navigator.vibrate?.(ms); } catch { /* not allowed */ } }
  /** World point → screen pixels (for the floating score numbers). */
  screen(x, y) { const v = new T.Vector3(x, y, 0.3).project(camera); return [(v.x * 0.5 + 0.5) * view.w, (-v.y * 0.5 + 0.5) * view.h]; }
  pop(n, x, y) { const [sx, sy] = this.screen(x, y), e = document.createElement("div"); e.className = "pop"; e.textContent = n; e.style.left = sx + "px"; e.style.top = sy + "px"; document.body.append(e); setTimeout(() => e.remove(), 1100); }
  // ---- effect and sound of every event ----------------------------------------------------------------
  event(e) {
    const { x, y } = e, z = 0.4, h = this.W.hero;
    switch (e.type) {
      case "jump": sound.play("jump", 0.45, 0.95 + Math.random() * 0.1); puff(x, y + 0.05, z, { n: 4, shape: "smoke", color: "#fff", size: 0.14, to: 0.45, life: 0.3, v: 1.2, alpha: 0.5 }); break;
      case "land": sound.play("land", clamp(e.data / 6, 0.12, 0.45)); puff(x, y + 0.05, z, { n: 5, shape: "smoke", color: "#efe6d6", size: 0.14, to: 0.5, life: 0.35, v: 1.6, alpha: 0.5 }); break;
      case "step": sound.play("land", 0.08, 1.6 + Math.random() * 0.3); break;
      case "score": this.pop(e.data, x, y); break;
      case "over": sound.play("star", 0.6, e.data > 1 ? 1.25 : 1); break;
      case "life": sound.play("gold", 0.9); this.onLife?.(); break;
      case "swing": sound.play("swing", 0.32, 0.9 + Math.random() * 0.25); break;
      case "smash": sound.play(e.data === "fire" ? "pop" : "crate", 0.8); sound.play("punch" + (1 + (Math.random() * 2 | 0)), 0.6);
        puff(x, y, z, { n: 10, shape: e.data === "fire" ? "spark" : "dot", color: e.data === "fire" ? ["#ffcf4a", "#ff7a2e", "#fff"] : e.data === "tar" ? ["#2f3d57", "#4c5d7a", "#a9c3e0"] : ["#b9824c", "#8f6038", "#d9a96c"], size: 0.18, to: 0.04, life: 0.6, v: 4.5, g: 12, spin: 9, add: e.data === "fire" ? 0.8 : 0 });
        puff(x, y, z, { n: 7, shape: "star", color: ["#fff6c8", "#ffd24a"], size: 0.34, to: 0, life: 0.3, v: 4, add: 0.6, spin: 9 }); this.shake(0.25); this.buzz(25); break;
      case "spinach": sound.play("gold", 0.9); sound.play("heal", 0.6); shock(x, y, z, "#7dff6a", 2.6, 0.5); puff(x, y, z, { n: 20, shape: "dot", color: ["#2f9a3a", "#6fcf5a", "#d8ffb0"], size: 0.14, to: 0.03, life: 0.7, v: 4, g: 8 }); this.onSpinach?.(true); this.buzz(40); break;
      case "spinachEnd": sound.play("goldend", 0.6); this.onSpinach?.(false); break;
      case "item": sound.play("shell", 0.8); puff(x, y, z, { n: 14, shape: "star", color: ["#ffd257", "#fff1b0", "#ff9ab8"], size: 0.3, to: 0, life: 0.8, v: 3.4, add: 0.7, spin: 8 }); break;
      case "throw": sound.play("swish", 0.55, 0.7); break;
      case "roar": sound.play("roar", 0.5, 1.15); this.shake(0.15); break;
      case "roll": sound.play("creak", 0.3, 1.3); break;
      case "bounce": sound.play("crate", 0.18, 1.4 + Math.random() * 0.3); break;
      case "drum": sound.play("clang", 0.35, 0.8); break;
      case "ignite": sound.play("boom", 0.7); shock(x, y, z, "#ff9a3c", 2.5, 0.5); puff(x, y, z, { n: 16, shape: "soft", color: ["#ffd24a", "#ff7a2e"], size: 0.6, to: 0.1, life: 0.5, v: 3, up: 2, add: 0.9 }); break;
      case "flare": sound.play("steam", 0.3, 1.4); puff(x, y, z, { n: 8, shape: "spark", color: ["#ffd24a", "#ff7a2e"], size: 0.16, life: 0.4, v: 3, up: 3, add: 1 }); break;
      case "spark": puff(x, y + 0.3, z, { n: 6, shape: "spark", color: "#ffcf4a", size: 0.14, life: 0.3, v: 3, add: 1 }); break;
      case "burn": sound.play("steam", 0.25); puff(x, y, z, { n: 6, shape: "smoke", color: ["#6b6560", "#a59d92"], size: 0.3, to: 0.9, life: 0.7, up: 2, alpha: 0.6 }); break;
      case "belt": sound.play("creak", 0.3, 0.7); break;
      case "creak": sound.play("creak", 0.4); break;
      case "pin": sound.play("clang", 0.7, 1.3); puff(x, y + 0.1, z, { n: 8, shape: "spark", color: ["#ffe07a", "#fff"], size: 0.12, life: 0.3, v: 4, add: 1 }); this.shake(0.12); break;
      case "gap": sound.play("crumble", 0.4); break;
      case "clank": sound.play("clang", 0.3, 0.7 + Math.random() * 0.2); break;
      case "whoosh": sound.play("swish", 0.5, 0.6); break;
      case "splash": sound.play("splash", 0.5); puff(x, y, z, { n: 16, shape: "dot", color: ["#ffffff", "#bfeaf5"], size: 0.18, to: 0.04, life: 0.7, v: 3, up: 6, g: 16, spread: 0.3 }); break;
      case "hurry": if (!this.hurried) { this.hurried = true; sound.play("warn", 0.7); this.onHurry?.(); } break;
      case "dead": sound.play("hurt", 0.9); sound.play("dead", 0.8); this.shake(0.8); this.buzz(160); puff(x, y + 0.9, z, { n: 14, shape: "star", color: ["#ff5a4a", "#ffb0a0", "#fff"], size: 0.34, to: 0, life: 0.6, v: 5, add: 0.5 }); sound.music(""); break;
      case "bonus": sound.play("count", 0.8); break;
      case "win": sound.music(""); sound.play("fanfare", 1); this.shot("win"); if (this.W.kind === "rivets") this.shake(0.9); break;
      case "thud": sound.play("slam", 1); sound.play("boom", 0.7); this.shake(1); this.buzz(200); puff(x, 0.3, z, { n: 24, shape: "smoke", color: ["#e9dcc6", "#bfb19a"], size: 0.6, to: 1.6, life: 0.9, v: 4, alpha: 0.7 }); break;
    }
  }
  dispose() { this.board.dispose(); this.actors.dispose(); clearFx(); document.querySelectorAll(".pop").forEach((p) => p.remove()); }
}
/** Draws every material once behind the cover, so nothing stutters when it first appears in play. */
export function prewarm() {
  const g = new T.Group(), at = (o) => { o.position.set(0, cam.y, 0); o.traverse((x) => (x.frustumCulled = false)); g.add(o); };
  for (const n of ["barrel", "tarbarrel", "flame", "anchor", "spinach", "heart"]) at(model(n)); at(glow("#fff", 0.1)); at(new T.Mesh(new T.PlaneGeometry(0.1, 0.1), clay()));
  scene.add(g); shock(0, cam.y, 0); puff(0, cam.y, 0, { n: 3 }); stepFx(0.001); renderer.render(scene, camera); scene.remove(g); clearFx();
}
export const renderFrame = () => renderer.render(scene, camera);
