// Languages: the usual 16. Each file exports key → text; English fills a missing key. {n} = value.
import en from "./en.js"; import tr from "./tr.js"; import es from "./es.js"; import fr from "./fr.js"; import de from "./de.js"; import pt from "./pt.js"; import ru from "./ru.js"; import id from "./id.js";
import vi from "./vi.js"; import ja from "./ja.js"; import zh from "./zh.js"; import ko from "./ko.js"; import hi from "./hi.js"; import ar from "./ar.js"; import bn from "./bn.js"; import ur from "./ur.js";
export const LANGUAGES = [["en", "English", "🇬🇧"], ["tr", "Türkçe", "🇹🇷"], ["es", "Español", "🇪🇸"], ["fr", "Français", "🇫🇷"], ["de", "Deutsch", "🇩🇪"], ["pt", "Português (BR)", "🇧🇷"], ["ru", "Русский", "🇷🇺"], ["id", "Indonesia", "🇮🇩"], ["vi", "Tiếng Việt", "🇻🇳"], ["ja", "日本語", "🇯🇵"], ["zh", "简体中文", "🇨🇳"], ["ko", "한국어", "🇰🇷"], ["hi", "हिन्दी", "🇮🇳"], ["ar", "العربية", "🇸🇦"], ["bn", "বাংলা", "🇧🇩"], ["ur", "اردو", "🇵🇰"]];
export const DICT = { en, tr, es, fr, de, pt, ru, id, vi, ja, zh, ko, hi, ar, bn, ur };
let cur = "en";
export const lang = () => cur;
export function setLang(code) { cur = DICT[code] ? code : "en"; document.documentElement.lang = cur; document.documentElement.classList.toggle("rtl", cur === "ar" || cur === "ur"); }
export function deviceLang() { for (const raw of navigator.languages || [navigator.language]) { const c = String(raw || "").toLowerCase().split("-")[0]; if (DICT[c]) return c; } return "en"; }
export const t = (key, n) => { const s = DICT[cur][key] ?? en[key] ?? key; return n === undefined ? s : s.replace("{n}", n); };
