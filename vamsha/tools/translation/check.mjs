/* Checks translations before they are merged:
 *
 *   node vamsha/tools/translation/check.mjs INPUT_FILE OUT_DIR
 *
 * INPUT_FILE is what the translator was given (made by input.mjs): passages of a commentary
 * ({key, paras}). OUT_DIR has one file for each. It looks for what is missing, extra,
 * malformed, or of a length that suggests a skipped or padded paragraph; it cannot say
 * whether a translation is right. */
import fs from "node:fs";
import path from "node:path";

const [inp, dir] = process.argv.slice(2);
if (!inp || !dir) { console.error("usage: node vamsha/tools/translation/check.mjs INPUT_FILE OUT_DIR"); process.exit(1); }
const items = JSON.parse(fs.readFileSync(inp, "utf8"));
let bad = 0, done = 0;
const say = (m) => { console.log(m); bad++; };
const count = (s) => s.split(/\s+/).filter(Boolean).length;

const paras = (it, o) => {
    if (!Array.isArray(o.paras) || o.paras.length !== it.paras.length) return say(`${it.key}: ${Array.isArray(o.paras) ? o.paras.length : "no"} English paragraphs for ${it.paras.length} Sanskrit ones`);
    o.paras.forEach((p, i) => {
        const at = `${it.key} para ${i + 1}`, sa = count(it.paras[i]);
        if (typeof p !== "string" || !p.trim()) say(`${at}: empty`);
        else if (/\n|\*\*|^#/.test(p)) say(`${at}: line breaks or markdown`);
        else if ((sa > 4 && count(p) < sa * 0.8) || count(p) > sa * 8 + 40) say(`${at}: ${count(p)} English words for ${sa} Sanskrit words; check it is the whole paragraph and only it`);
    });
};

for (const it of items) {
    const id = it.key;
    const f = path.join(dir, `${id}.json`);
    if (!fs.existsSync(f)) { console.log(`${id}: not written yet`); continue; }
    let o;
    try { o = JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { say(`${id}: not valid JSON: ${e.message}`); continue; }
    if (o.key !== id) say(`${id}: "key" is ${o.key}`);
    paras(it, o);
    done++;
}
console.log(bad ? `${bad} problem(s)` : `OK: ${done} of ${items.length} written and well formed`);
process.exit(bad ? 1 : 0);
