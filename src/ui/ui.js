// Screens and the in-game display. Rules live elsewhere: this file only shows state and reports taps through `on`.
import { I } from "./icons.js";
import { t, LANGUAGES, lang, setLang } from "../lang/index.js";
import { SURUM } from "../config.js";
import { roundBoards, HEIGHT } from "../sim/level.js";
import { SAVE, persist, wipe } from "../save.js";
import { sound } from "../audio.js";
import { GFX, setQuality, NATIVE, $ } from "../view/core.js";
import { privacy } from "../ads.js";

const ui = $("ui"); let on = {}, back = null;
const el = (html) => { const d = document.createElement("template"); d.innerHTML = html.trim(); return d.content.firstElementChild; };
const tap = (b, f) => { if (b) b.onclick = (e) => { e.stopPropagation(); sound.play("click", 0.6); f(b); }; };
const num = (n) => String(n).padStart(6, "0");
function show(html, close) { ui.replaceChildren(el(html)); back = close || null; fit(); return ui.firstElementChild; }
/** Shrinks a card (text, buttons, gaps together) until all of it fits, whatever the window or language. */
function fit() {
  const veil = ui.querySelector(".veil"), card = veil?.querySelector(".card"); if (!card) return;
  veil.style.removeProperty("--u"); let u = parseFloat(getComputedStyle(card).paddingLeft) / 5;
  for (let i = 0; i < 5; i++) { const end = card.lastElementChild, over = Math.max(card.scrollHeight, end.offsetTop + end.offsetHeight + parseFloat(getComputedStyle(card).paddingBottom)) / card.clientHeight; if (over < 1.002) break; veil.style.setProperty("--u", (u *= Math.max(0.5, 0.985 / over)) + "px"); }
}
addEventListener("resize", () => fit());
export const goBack = () => { if (!back) return false; const f = back; f(); return true; };
export const clearUi = () => { ui.replaceChildren(); back = null; };
export function toast(text) { document.querySelectorAll(".toast").forEach((x) => x.remove()); const e = el(`<div class="toast">${text}</div>`); document.body.append(e); setTimeout(() => e.remove(), 1900); }
export function fade(f) { const i = $("iris"); i.classList.add("on"); setTimeout(() => { f(); requestAnimationFrame(() => requestAnimationFrame(() => i.classList.remove("on"))); }, 240); }
export function flash(kind) { const f = $("flash"); f.className = ""; void f.offsetWidth; f.className = kind; }
export const boardName = (round, i) => { const k = roundBoards(round)[i]; return `${t("k." + k)} · ${t("m", HEIGHT[k])}`; };

// ---- main menu ---------------------------------------------------------------------------------------------
export function menu() {
  const s = show(`<div style="position:absolute;inset:0"><div class="top"><button class="round" data-a="settings">${I.gear}</button><button class="round" data-a="sound">${I.sound[SAVE.sound]}</button><span></span></div>
  <h1 class="logo">POPEYE<b>DONKEY</b></h1>
  <div class="dock"><div class="hi"><small>${t("best")}</small><b>${num(SAVE.best)}</b></div>
  <button class="btn red big" data-a="play">${t("play")}</button>${SAVE.round > 0 ? `<button class="btn gold" data-a="cont">${I.play}${t("cont", SAVE.round + 1)}</button>` : ""}
  <button class="btn sea" data-a="how">${t("how")}</button></div><div class="ver">${SURUM}</div></div>`);
  const act = { settings: () => settings(() => menu()), sound: (b) => { sound.cycle(); b.innerHTML = I.sound[SAVE.sound]; toast(t("snd" + SAVE.sound)); }, play: () => on.play(0), cont: () => on.play(SAVE.round), how: () => how(() => menu()) };
  s.querySelectorAll("[data-a]").forEach((b) => tap(b, () => act[b.dataset.a](b)));
}
function how(close) {
  const rows = [["t.goal", I.heart(true)], ["t.move", I.right], ["t.climb", I.up], ["t.jump", I.jump], ["t.spinach", I.can], ["t.pins", I.lock], ["t.bonus", I.box]];
  const s = show(`<div class="veil"><div class="card"><button class="round close">${I.close}</button><h2>${t("how")}</h2><div class="rows how">${rows.map(([k, i]) => `<div class="row"><span class="ic">${i}</span><span>${t(k)}</span></div>`).join("")}</div></div></div>`, close);
  tap(s.querySelector(".close"), close);
}
// ---- settings and language -------------------------------------------------------------------------------
export function settings(close) {
  const cur = LANGUAGES.find((l) => l[0] === lang());
  const s = show(`<div class="veil"><div class="card"><button class="round close">${I.close}</button><h2>${t("settings")}</h2><div class="rows">
  <div class="row"><span>${t("language")}</span><button class="btn" data-a="lang">${cur[2]} ${cur[1]}</button></div>
  <div class="row"><span>${t("sound")}</span><button class="btn" data-a="sound">${t("snd" + SAVE.sound)}</button></div>
  <div class="row"><span>${t("gfx")}</span><button class="btn" data-a="gfx">${t("gfx" + GFX.level)}</button></div>
  <div class="row"><span>${t("buzz")}</span><button class="btn" data-a="buzz">${t(SAVE.buzz ? "on" : "off")}</button></div>
  ${privacy.needed() ? `<button class="btn" data-a="priv">${t("privacy")}</button>` : ""}<button class="btn" data-a="wipe">${t("wipe")}</button></div>${NATIVE ? "" : `<p style="font-size:.78em">${t("keys")}</p>`}</div></div>`, close);
  tap(s.querySelector(".close"), close); let sure = false;
  const act = { lang: () => languages(() => settings(close)), sound: (b) => { sound.cycle(); b.textContent = t("snd" + SAVE.sound); }, gfx: (b) => { setQuality((GFX.level + 1) % 3, true); b.textContent = t("gfx" + GFX.level); }, buzz: (b) => { SAVE.buzz = !SAVE.buzz; persist(); b.textContent = t(SAVE.buzz ? "on" : "off"); }, priv: () => privacy.open(), wipe: (b) => { if (sure) { wipe(); location.reload(); } else { sure = true; b.textContent = t("wipeSure"); } } };
  s.querySelectorAll("[data-a]").forEach((b) => tap(b, () => act[b.dataset.a](b)));
}
function languages(close) {
  const s = show(`<div class="veil"><div class="card"><button class="round close">${I.close}</button><h2>${t("language")}</h2><div class="list">${LANGUAGES.map(([c, n, f]) => `<button class="btn ${c === lang() ? "on" : ""}" data-l="${c}">${f} ${n}</button>`).join("")}</div></div></div>`, close);
  tap(s.querySelector(".close"), close); s.querySelectorAll("[data-l]").forEach((b) => tap(b, () => { setLang(b.dataset.l); SAVE.lang = b.dataset.l; persist(); paintPad(); close(); }));
}
// ---- in the game: pause, game over, round clear, gift ----------------------------------------------------------------------------
export function pause(title) {
  const s = show(`<div class="veil"><div class="card"><h2>${t("paused")}</h2><p>${title}</p><button class="btn red" data-a="resume">${I.play}${t("resume")}</button><button class="btn" data-a="restart">${I.redo}${t("restart")}</button><button class="btn" data-a="settings">${I.gear}${t("settings")}</button><button class="btn" data-a="menu">${I.home}${t("menu")}</button></div></div>`, () => on.resume());
  const act = { resume: () => on.resume(), restart: () => on.restart(), settings: () => settings(() => pause(title)), menu: () => on.quit() }; s.querySelectorAll("[data-a]").forEach((b) => tap(b, () => act[b.dataset.a]()));
}
export function over({ canAd, score, best, fresh }) {
  const s = show(`<div class="veil"><div class="card"><h2>${fresh ? t("newBest") : t("over")}</h2><div class="sum">${num(score)}</div><p>${t("best")} ${num(best)}</p>
  ${canAd ? `<button class="btn gold" data-a="ad">${I.film}<span>${t("contHere")}<small>${t("contHereS")}</small></span></button>` : ""}<div class="two"><button class="btn red" data-a="restart">${I.redo}${t("restart")}</button><button class="btn" data-a="menu">${I.home}${t("menu")}</button></div></div></div>`, () => on.quit());
  const act = { ad: () => on.ad("rewarded", (ok) => (ok ? on.revive() : toast(t("noAd")))), restart: () => on.restart(true), menu: () => on.quit() }; s.querySelectorAll("[data-a]").forEach((b) => tap(b, () => act[b.dataset.a]()));
}
export function cleared({ round, score }) {
  const s = show(`<div class="veil" style="background:linear-gradient(#0a1a3000,#0a1a30aa)"><div class="card"><h2>${t("roundClear")}</h2><p>${t("roundClearS")}</p><div class="sum">${num(score)}</div><button class="btn red" data-a="next">${t("next")} · ${t("round", round + 2)}</button><button class="btn" data-a="menu">${I.home}${t("menu")}</button></div></div>`, () => on.quit());
  const act = { next: () => on.next(), menu: () => on.quit() }; s.querySelectorAll("[data-a]").forEach((b) => tap(b, () => act[b.dataset.a]()));
}
/** Offer before a rewarded interstitial: says what comes and can be declined (AdMob rule). */
export function gift(seconds, yes, no) {
  let n = 5, done = false; const s = show(`<div class="veil"><div class="card"><h2>${t("gift")}</h2><p>${t("giftS", seconds)}</p><p class="cnt">${t("adIn", n)}</p><button class="btn gold" data-a="yes">${I.film}${t("watch")}</button><button class="btn" data-a="no">${t("no")}</button></div></div>`, () => end(no));
  const end = (f) => { if (done) return; done = true; clearInterval(k); clearUi(); f(); }, k = setInterval(() => { if (!s.isConnected) return clearInterval(k); n--; if (n <= 0) end(yes); else s.querySelector(".cnt").textContent = t("adIn", n); }, 1000);
  tap(s.querySelector('[data-a="yes"]'), () => end(yes)); tap(s.querySelector('[data-a="no"]'), () => end(no));
}
// ---- display during play ------------------------------------------------------------------------------------------
const hud = $("hud"), H = { score: $("score"), hi: $("hi"), bonus: $("bonus"), lives: $("lives"), where: $("where"), note: $("note"), hint: $("hint"), power: $("power"), gift: $("gift") }; let was = {};
function paintPad() { $("bl").innerHTML = I.left; $("br").innerHTML = I.right; $("bu").innerHTML = I.up; $("bd").innerHTML = I.down; $("bj").innerHTML = I.jump; }
async function full() { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await screen.orientation?.lock?.("portrait"); } } catch { /* not supported */ } }
export const display = {
  init(handlers) {
    on = handlers; paintPad(); $("pause").innerHTML = I.pause; H.gift.innerHTML = I.can; $("full").innerHTML = I.full;
    tap($("pause"), () => on.pause()); tap(H.gift, () => on.gift());
    $("full").hidden = NATIVE; tap($("full"), full); if (!NATIVE) addEventListener("keydown", (e) => { if (e.code === "KeyO" && !e.repeat) full(); });
  },
  start(W, round, index) { hud.hidden = false; was = {}; H.note.className = ""; H.hint.hidden = H.gift.hidden = H.power.hidden = true; H.where.textContent = `${t("round", round + 1)} · ${t("m", W.B.height)}`; void index; },
  hide() { hud.hidden = true; },
  update(W) {
    if (was.s !== W.score) { H.score.textContent = num((was.s = W.score)); }
    const hi = Math.max(SAVE.best, W.score); if (was.hi !== hi) H.hi.textContent = num((was.hi = hi));
    if (was.b !== W.bonus) { H.bonus.textContent = String((was.b = W.bonus)).padStart(4, "0"); H.bonus.classList.toggle("low", W.bonus <= 1000); }
    const lv = Math.max(0, W.lives - 1); if (was.l !== lv) { H.lives.innerHTML = Array.from({ length: Math.min(lv, 6) }, () => '<i class="life"></i>').join(""); was.l = lv; }
    const g = W.hero.spinach > 0 ? Math.round((W.hero.spinach / 9) * 60) / 60 : 0; if (was.g !== g) { H.power.hidden = !g; H.power.firstElementChild.style.transform = `scaleX(${(was.g = g)})`; }
  },
  note(big, small = "") { H.note.className = ""; void H.note.offsetWidth; H.note.innerHTML = big + (small ? `<small>${small}</small>` : ""); H.note.className = "on"; },
  hint(text) { H.hint.hidden = !text; if (text) H.hint.textContent = text; },
  gift(v) { H.gift.hidden = !v; },
};
