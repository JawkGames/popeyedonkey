// Saved progress. Works without storage too (then nothing is kept).
const KEY = "pd_save_v1";
export const SAVE = { lang: "", sound: 0, best: 0, round: 0, plays: 0, cleared: 0, tutorial: false, buzz: true };
try { Object.assign(SAVE, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* damaged save */ }
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch { /* private mode */ } }
export function wipe() { try { localStorage.removeItem(KEY); } catch { /* nothing */ } }
