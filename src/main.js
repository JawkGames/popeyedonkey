// Start: the cover turns from black-and-white to colour while everything loads, then the main menu opens directly.
import { $, NATIVE, SHOT, setQuality, GFX } from "./view/core.js";
import { loadModels } from "./view/models.js";
import { sky } from "./view/sky.js";
import { initFx } from "./view/fx.js";
import { loadSounds, sound } from "./audio.js";
import { SAVE, persist } from "./save.js";
import { setLang, deviceLang } from "./lang/index.js";
import { display } from "./ui/ui.js";
import { input } from "./input.js";
import { prewarm, cam, popeye } from "./view/stage.js";
import { renderer, camera, scene } from "./view/core.js";
import { G, handlers, frame, toMenu, back, play } from "./game.js";

let goal = 0.08, seen = 0, done = null;
const cover = $("cc"), step = (v) => { goal = Math.max(goal, v); };
const filled = new Promise((ok) => (done = ok));
(function paint() { seen += Math.max(0.004, (goal - seen) * 0.13); seen = Math.min(seen, goal); cover.style.clipPath = `inset(0 ${100 - seen * 100}% 0 0)`; if (seen > 0.995) return done(); requestAnimationFrame(paint); })();

async function start() {
  setLang(SAVE.lang || deviceLang()); setQuality(GFX.level);
  let n = 0; await Promise.all([loadModels("assets/", () => step(0.15 + ++n * 0.2)), loadSounds().then(() => step(0.3)), document.fonts?.ready]);
  step(0.7); await new Promise((r) => setTimeout(r, 40));
  sky.init(); initFx(); display.init(handlers); input.init((code) => { if (code === "Escape" || code === "KeyP") back(); });
  step(0.85); await new Promise((r) => setTimeout(r, 40));
  toMenu();
  let last = performance.now(); const loop = (now) => { requestAnimationFrame(loop); const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; if (!window.__hold) frame(dt); };
  frame(0.016); prewarm(); requestAnimationFrame(loop); step(1); await filled; $("load").style.opacity = 0; setTimeout(() => $("load").remove(), 320); document.body.classList.add("ready");
}
window.onBack = () => back();
document.addEventListener("visibilitychange", () => { if (document.hidden) { handlers.pause(); persist(); } });
if (SHOT) Object.assign(window, { PD: { G, handlers, frame, play, SAVE, input, sound, V: { cam, hero3d: () => popeye, renderer, camera, scene } } });
start().catch((e) => { console.error(e); const l = $("load"); if (l) l.insertAdjacentHTML("beforeend", `<pre style="position:absolute;inset:auto 0 0;color:#fff;font:12px monospace;white-space:pre-wrap">${e.message}</pre>`); });
