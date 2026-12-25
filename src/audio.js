// Sound effects (one packed file) and music loops. Speaker button: 1st tap music off, 2nd tap everything off, 3rd tap all on.
import { SAVE, persist } from "./save.js";
const BASE = "assets/audio/", raw = new Map(), clips = new Map(), songs = new Map(), last = new Map();
let ctx = null, fx, music, tune = "", node = null, gain = null, adMute = false, hidden = false, ladder = 0, ladderAt = 0;
export async function loadSounds() {
  try {
    const b = await (await fetch(BASE + "sfx.bin")).arrayBuffer(), n = new DataView(b).getUint32(0, true), d = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
    for (const [k, [o, l]] of Object.entries(d)) raw.set(k, b.slice(4 + n + o, 4 + n + o + l));
  } catch { /* the game also runs without sound */ }
}
function levels() { if (ctx) { fx.gain.value = SAVE.sound === 2 ? 0 : 0.9; music.gain.value = SAVE.sound ? 0 : 0.42; } }
function state() { if (ctx) hidden || adMute ? ctx.suspend() : ctx.resume(); }
function unlock() {
  if (ctx) { if (ctx.state === "suspended") state(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC({ latencyHint: "interactive" }); fx = ctx.createGain(); music = ctx.createGain(); const c = ctx.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 5; fx.connect(c); music.connect(c); c.connect(ctx.destination); levels();
  for (const [k, b] of raw) ctx.decodeAudioData(b, (d) => clips.set(k, d), () => {});
  raw.clear(); if (tune) start(tune);
}
for (const e of ["pointerdown", "keydown", "touchend"]) addEventListener(e, unlock, { passive: true });
document.addEventListener("visibilitychange", () => { hidden = document.hidden; state(); });
async function song(name) { if (!songs.has(name)) songs.set(name, fetch(`${BASE}${name}.ogg`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).catch(() => null)); return songs.get(name); }
async function start(name) {
  const b = await song(name); if (tune !== name || !b) return; stop(0.5);
  node = ctx.createBufferSource(); node.buffer = b; node.loop = true; gain = ctx.createGain(); gain.gain.setValueAtTime(0.0001, ctx.currentTime); gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.6); node.connect(gain); gain.connect(music); node.start();
  if (songs.size > 3) for (const k of songs.keys()) if (k !== name && k !== "menu") { songs.delete(k); break; } // decoded music is large: keep a few
}
function stop(t) { if (!node) return; const n = node, g = gain; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(g.gain.value, ctx.currentTime); g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + t); setTimeout(() => { try { n.stop(); } catch { /* already stopped */ } }, t * 1000 + 60); node = null; }
export const sound = {
  play(name, vol = 1, rate = 1) {
    const b = clips.get(name); if (!b || SAVE.sound === 2 || !ctx) { if (ctx && (name === "fanfare" || name === "lose")) this.jingle(name); return; }
    const now = ctx.currentTime; if (now - (last.get(name) ?? -1) < 0.035) return; last.set(name, now);
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(fx); s.start();
  },
  async jingle(name) { if (SAVE.sound === 2) return; this.music(""); const b = await song(name); if (!b) return; const s = ctx.createBufferSource(); s.buffer = b; s.connect(fx); s.start(); },
  /** Pearls taken quickly one after another climb a scale. */
  pearl() { const now = performance.now(); ladder = now - ladderAt < 700 ? Math.min(ladder + 1, 14) : 0; ladderAt = now; this.play("pearl", 0.55, 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33][ladder] / 12) * 0.8); },
  music(name) { if (tune === name) return; tune = name; if (!ctx) return; if (name) start(name); else stop(0.35); },
  cycle() { SAVE.sound = (SAVE.sound + 1) % 3; persist(); levels(); return SAVE.sound; },
  mute(on) { adMute = on; state(); },
};
