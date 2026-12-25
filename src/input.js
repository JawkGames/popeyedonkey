// Touch pad (one thumb slides over ◀ ▶ ▲ ▼, diagonals too), jump button and keyboard → one input object per frame.
import { $ } from "./view/core.js";
const held = { left: false, right: false, up: false, down: false, jump: false }, edge = { jump: false };
const keys = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", Space: "jump", KeyJ: "jump", KeyK: "jump", Enter: "jump" };
const BTN = { left: "bl", right: "br", up: "bu", down: "bd", jump: "bj" };
export const input = {
  take() { const i = { left: held.left, right: held.right, up: held.up, down: held.down, jump: edge.jump }; edge.jump = false; return i; },
  reset() { for (const k in held) held[k] = false; edge.jump = false; for (const b of Object.values(BTN)) $(b).classList.remove("on"); },
  init(onKey) {
    const set = (k, v) => { if (v && !held[k] && k in edge) edge[k] = true; held[k] = v; $(BTN[k]).classList.toggle("on", v); };
    const pad = $("pad"); let id = null;
    const steer = (e) => {
      const r = pad.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), dead = r.width * 0.09;
      const hx = Math.abs(dx) > dead && Math.abs(dx) > Math.abs(dy) * 0.55, vy = Math.abs(dy) > dead && Math.abs(dy) > Math.abs(dx) * 0.55;
      set("left", hx && dx < 0); set("right", hx && dx > 0); set("up", vy && dy < 0); set("down", vy && dy > 0);
    };
    pad.addEventListener("pointerdown", (e) => { id = e.pointerId; pad.setPointerCapture?.(id); steer(e); }); pad.addEventListener("pointermove", (e) => { if (e.pointerId === id) steer(e); });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) pad.addEventListener(t, (e) => { if (e.pointerId === id) { id = null; for (const k of ["left", "right", "up", "down"]) set(k, false); } });
    const j = $("bj"); j.addEventListener("pointerdown", (e) => { j.setPointerCapture?.(e.pointerId); set("jump", true); }); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) j.addEventListener(t, () => set("jump", false));
    addEventListener("keydown", (e) => { if (e.repeat) return; const k = keys[e.code]; if (k) { set(k, true); e.preventDefault(); } else onKey(e.code); }); addEventListener("keyup", (e) => { const k = keys[e.code]; if (k) set(k, false); });
    addEventListener("blur", () => this.reset()); addEventListener("contextmenu", (e) => e.preventDefault());
  },
};
