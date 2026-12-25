// Single place for version, package, ads and game rules (the Android build reads this file too).
export const SURUM = "v0.1";
export const PAKET = "com.jawk.popeyedonkey";
export const ADS = {
  app: "ca-app-pub-7983529419004158~1917127290",
  interstitial: "ca-app-pub-7983529419004158/8019501214", // donkeygecis
  rewardedInterstitial: "ca-app-pub-7983529419004158/6921721169", // donkeyodullugecis
  rewarded: "ca-app-pub-7983529419004158/4215987571", // donkeyodullu
};
export const AD_RULES = {
  gap: 110, // seconds between two interstitials (and before the first one)
  quiet: 60, // no interstitial this long after a rewarded ad
  freeStages: 2, // no interstitial before this many boards are cleared
};
// Popeye: walk / climb speed, jump, the highest drop he survives, body box, spinach seconds.
export const HERO = { walk: 3.3, climb: 2.4, jump: 6.3, fall: 2.4, w: 0.26, h: 1.5, spinach: 9 };
export const SCORE = { jump: 100, jump2: 300, smash: [300, 500, 800], item: [300, 500, 800], pin: 100, life: 7000 };
export const LIVES = 3, CONTINUES = 2; // continues = rewarded "keep playing" per game
// The three faces: colours of coat, sweater, trousers, boots, trim (body slots) + hat model and body shape.
export const LOOKS = {
  popeye: { c: ["#1f2a44", "#c8352f", "#2f5fae", "#2c1f18", "#f4efe2"], hat: "sailor", head: "popeye", scale: [1, 1, 1], fore: 1 },
  bluto: { c: ["#26324f", "#f2efe6", "#e9e4d8", "#1b1716", "#c8a24a"], hat: null, head: "bluto", scale: [1.5, 1.42, 1.45], fore: 1.12 },
  olive: { c: ["#c83a3e", "#b02e34", "#1a1a1f", "#141416", "#f2d9cf"], hat: null, head: "olive", scale: [0.72, 1.14, 0.76], fore: 0.48 },
};
