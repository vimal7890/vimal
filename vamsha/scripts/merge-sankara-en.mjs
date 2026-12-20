/* Adds checked English translations of Śaṅkara's Gītābhāṣya to data/gita/sankara-en.json.
 * Run by hand:
 *
 *   node vamsha/scripts/merge-sankara-en.mjs DIR
 *
 * DIR holds one file per passage, KEY.json: {"key": "2.11-11", "paras": ["…", …]}, where
 * KEY is chapter.from-to as in data/gita/sankara.json, or "intro" for the introduction
 * (data/gita/intros.json). A passage is taken only if it has one English paragraph for
 * each Sanskrit one; anything else stops the merge. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = process.argv[2];
if (!dir) { console.error("usage: node vamsha/scripts/merge-sankara-en.mjs DIR"); process.exit(1); }
const data = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "gita");
const sankara = JSON.parse(fs.readFileSync(path.join(data, "sankara.json"), "utf8"));
const intros = JSON.parse(fs.readFileSync(path.join(data, "intros.json"), "utf8"));
const split = (t) => t.split(/\n\n+/).filter((p) => p.trim());
const source = { intro: split(intros.sankara) };
for (const [id, rec] of Object.entries(sankara)) source[`${id.split(".")[0]}.${rec.from}-${rec.to}`] = split(rec.text);
const file = path.join(data, "sankara-en.json");
const out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).passages : {};
let n = 0;
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const got = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const key = f.replace(/\.json$/, "");
    if (got.key !== key || !source[key]) throw new Error(`${f}: no such passage, or its key is ${got.key}`);
    if (!Array.isArray(got.paras) || got.paras.length !== source[key].length) throw new Error(`${key}: ${got.paras && got.paras.length} paragraphs for ${source[key].length}`);
    if (got.paras.some((p) => typeof p !== "string" || !p.trim() || /\n/.test(p))) throw new Error(`${key}: an empty paragraph, or line breaks in one`);
    out[key] = got.paras.map((p) => p.trim());
    n++;
}
const order = (k) => (k === "intro" ? [0, 0] : k.split(/[.-]/).map(Number));
const sorted = Object.fromEntries(Object.entries(out).sort((a, b) => { const x = order(a[0]), y = order(b[0]); return x[0] - y[0] || x[1] - y[1]; }));
fs.writeFileSync(file, JSON.stringify({
    _about: "Śaṅkara's Gītābhāṣya in English, translated for Vaṃśa by Claude, an AI model made by Anthropic, passage by passage from GRETIL's Sanskrit (sankara.json, intros.json); not checked by a scholar. As a translation of GRETIL's CC BY-NC-SA 4.0 text it is shared under the same licence. Keyed chapter.from-to, and intro; one string per paragraph of the Sanskrit. Written by scripts/merge-sankara-en.mjs.",
    passages: sorted,
}, null, 1) + "\n");
console.log(`merged ${n} passage(s); ${Object.keys(sorted).length} of ${Object.keys(source).length} now in English`);
