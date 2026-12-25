// Flow of the game: menu → boards of a round → next round, lives, continues, ads, first steps.
import { Stage, renderFrame } from "./view/stage.js";
import { roundBoards } from "./sim/level.js";
import { HERO, LIVES, CONTINUES } from "./config.js";
import { SAVE, persist } from "./save.js";
import { display, menu, pause, over, cleared, gift, clearUi, fade, flash, toast, goBack, boardName } from "./ui/ui.js";
import { input } from "./input.js";
import { sound } from "./audio.js";
import * as ads from "./ads.js";
import { t } from "./lang/index.js";
import { autoQuality } from "./view/core.js";

const MUSIC = { girders: "gull", cannery: "coral", crane: "iron", rivets: "storm" };
const G = { mode: "load", stage: null, round: 0, index: 0, score: 0, lives: LIVES, lifeGiven: false, used: 0, seen: {}, giftAt: 0, giftWait: 30 };
export { G };
function load(round, index, menuMode) {
  G.stage?.dispose(); input.reset();
  const s = (G.stage = new Stage(round, index, { score: G.score, lives: G.lives, lifeGiven: G.lifeGiven }, menuMode));
  s.onSpinach = (on) => { if (G.mode === "play") sound.music(on ? "boss" : MUSIC[s.W.kind]); if (on) flash("gold"); };
  s.onLife = () => { display.note(t("life")); flash("gold"); }; s.onHurry = () => display.note(t("hurry"));
  return s;
}
export function toMenu() {
  const go = () => { G.mode = "menu"; display.hide(); display.hint(""); load(0, 0, true); sound.music("menu"); menu(); };
  G.stage ? fade(go) : go();
}
/** A new game from round r (0 = the first). */
export function play(r) { Object.assign(G, { round: r, index: 0, score: 0, lives: LIVES, lifeGiven: false, used: 0 }); SAVE.plays++; persist(); board(); }
function board(note = true) {
  if (G.busy) return; G.busy = true;
  fade(() => {
    G.busy = false; G.mode = "play"; G.seen = {}; G.giftAt = 0; G.giftWait = 30; clearUi();
    const s = load(G.round, G.index); display.start(s.W, G.round, G.index); sound.music(MUSIC[s.W.kind]);
    if (note) display.note(t("m", s.W.B.height), `${t("round", G.round + 1)} · ${t("k." + s.W.kind)}`);
  });
}
const keep = (W) => { G.score = W.score; G.lives = W.lives; G.lifeGiven = W.lifeGiven; if (G.score > SAVE.best) { SAVE.best = G.score; persist(); } };
function won() {
  const W = G.stage.W; keep(W); SAVE.cleared++; G.index++;
  if (G.index >= roundBoards(G.round).length) { G.mode = "clear"; display.hide(); SAVE.round = Math.max(SAVE.round, G.round + 1); persist(); cleared({ round: G.round, score: G.score }); return; }
  persist(); G.mode = "between"; ads.between(() => board());
}
function died() {
  const W = G.stage.W; keep(W); G.lives = W.lives - 1;
  if (G.lives > 0) { G.mode = "between"; display.note(t("lives"), "♥ " + G.lives); setTimeout(() => board(false), 700); return; }
  G.mode = "dead"; display.hide(); display.hint(""); input.reset(); sound.play("lose");
  const fresh = G.score >= SAVE.best && G.score > 0; over({ canAd: G.used < CONTINUES, score: G.score, best: SAVE.best, fresh });
}
export const handlers = {
  play, menu: () => toMenu(),
  ad: (kind, cb) => ads.show(kind, cb),
  pause: () => { if (G.mode !== "play" || G.stage.W.win) return; G.mode = "pause"; input.reset(); display.hint(""); pause(boardName(G.round, G.index)); },
  resume: () => { clearUi(); G.mode = "play"; },
  restart: (ad) => { const go = () => play(G.round); ad ? ads.between(go) : go(); },
  quit: () => { clearUi(); ads.between(() => toMenu()); },
  next: () => { clearUi(); G.round++; G.index = 0; ads.between(() => board()); },
  revive: () => { G.used++; G.lives = 1; clearUi(); board(false); },
  gift: () => { if (G.mode !== "play") return; const sec = HERO.spinach; G.mode = "gift"; input.reset(); display.gift(false); gift(sec, () => ads.show("rewardedInterstitial", (ok) => { G.mode = "play"; G.giftAt = 0; G.giftWait = 90; if (ok) { const h = G.stage.W.hero; h.spinach = h.golden = sec; G.stage.W.emit("spinach", h.x, h.y + 1); } else toast(t("noAd")); }), () => { G.mode = "play"; G.giftAt = 0; G.giftWait = 70; }); },
};
// ---- first steps (only on the very first board) ----------------------------------------------------------------
function teach(dt, W) {
  if (SAVE.tutorial || G.round || G.index) return;
  const s = G.seen; s.t = (s.t || 0) + dt; const h = W.hero;
  const steps = [["story", () => s.t > 3.5], ["t.move", () => h.vs > 1], ["t.climb", () => h.state === "climb"], ["t.jump", () => h.state === "jump"], ["t.spinach", () => s.t > 4.5], ["t.goal", () => s.t > 4.5]];
  s.i ??= 0; if (s.i >= steps.length) { SAVE.tutorial = true; persist(); display.hint(""); return; }
  if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) { s.t = 0; s.shown = false; } return; }
  if (!s.shown && s.t > (s.i ? 0.2 : 1.2)) { s.shown = true; s.t = 0; display.hint(t(steps[s.i][0])); }
  if (s.shown && s.t > 0.9 && steps[s.i][1]()) { s.i++; s.wait = s.i < 4 ? 0.5 : 3; display.hint(""); }
}
// ---- frame ------------------------------------------------------------------------------------------------------
export function frame(dt) {
  const s = G.stage; if (!s) return;
  const running = G.mode === "play" || G.mode === "dead" || G.mode === "between", I = G.mode === "play" ? input.take() : {};
  s.update(dt, I, !running);
  const W = s.W;
  if (G.mode === "play") {
    display.update(W); teach(dt, W); autoQuality(dt);
    G.giftAt += dt; display.gift(!W.win && !W.hero.dead && W.hero.spinach <= 0 && G.giftAt > G.giftWait && G.giftAt < G.giftWait + 14 && ads.ready("rewardedInterstitial")); if (G.giftAt > G.giftWait + 14) { G.giftAt = 0; G.giftWait = 50; }
    if (W.win && W.done > (W.kind === "rivets" ? 3.6 : 3.2)) won();
    else if (W.hero.dead > 2.1) died();
  }
  renderFrame();
}
/** Android back key: true = handled here. */
export function back() { if (ads.busy()) return true; if (G.mode === "play") { handlers.pause(); return true; } return goBack(); }
