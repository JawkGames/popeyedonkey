// Every language must have every key (the keyboard line is browser-only and may stay English).
import { DICT } from "../src/lang/index.js";
const keys = Object.keys(DICT.en); let bad = 0;
for (const [c, d] of Object.entries(DICT)) { const miss = keys.filter((k) => k !== "keys" && !d[k]), extra = Object.keys(d).filter((k) => !keys.includes(k)), hole = keys.filter((k) => d[k] && DICT.en[k].includes("{n}") !== d[k].includes("{n}")); if (miss.length || extra.length || hole.length) { bad++; console.log(c, "missing", miss, "extra", extra, "{n}", hole); } }
console.log(bad ? "PROBLEM" : `${Object.keys(DICT).length} languages, ${keys.length} texts each: ok`); process.exitCode = bad ? 1 : 0;
