// The other languages are plain lists in the key order of en.js (one text per line; tools/diller.mjs checks the count).
import en from "./en.js";
const KEYS = Object.keys(en);
export const pack = (text) => Object.fromEntries(text.trim().split("\n").map((v, i) => [KEYS[i], v.trim()]));
