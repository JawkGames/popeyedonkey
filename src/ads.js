// AdMob through the Android shell (window.JawkAds, see android/). In a browser a short TEST curtain stands in for the ad.
import { AD_RULES } from "./config.js";
import { SAVE } from "./save.js";
import { sound } from "./audio.js";
let pending = null, lastShown = performance.now(), lastReward = -1e9;
const bridge = () => window.JawkAds;
export const ready = (kind) => { const b = bridge(); try { return b ? !!b.ready(kind) : true; } catch { return false; } };
window.__adDone = (kind, granted) => {
  sound.mute(false); const now = performance.now();
  if (granted) { lastShown = now; if (kind !== "interstitial") lastReward = now; }
  const cb = pending; pending = null; cb?.(!!granted);
};
function curtain(kind) {
  const el = document.createElement("div"); el.id = "testad"; el.innerHTML = `<small>TEST</small><b>${{ interstitial: "GEÇİŞ REKLAMI", rewarded: "ÖDÜLLÜ REKLAM", rewardedInterstitial: "ÖDÜLLÜ GEÇİŞ" }[kind]}</b><i></i>`;
  document.body.append(el); setTimeout(() => { el.remove(); window.__adDone(kind, true); }, 1300);
}
/** cb(true) when the reward was earned (interstitial: always). One ad at a time. */
export function show(kind, cb) {
  if (pending) return;
  if (!ready(kind)) return cb(kind === "interstitial");
  pending = cb; sound.mute(true);
  if (!bridge()) return curtain(kind);
  if (!bridge().show(kind)) window.__adDone(kind, false);
}
/** Interstitial between two screens, if one is due and loaded; otherwise straight on. */
export function between(cb) {
  const now = performance.now();
  if (pending || SAVE.cleared < AD_RULES.freeStages || now - lastShown < AD_RULES.gap * 1000 || now - lastReward < AD_RULES.quiet * 1000 || !ready("interstitial")) return cb();
  show("interstitial", () => cb());
}
export const busy = () => !!pending;
export const privacy = { needed: () => { try { return !!bridge()?.privacyRequired(); } catch { return false; } }, open: () => bridge()?.privacy() };
