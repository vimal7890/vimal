/* Adds checked English translations of a Gītā commentary to data/gita/<commentary>-en.json.
 * Run by hand:
 *
 *   node vamsha/scripts/merge-commentary-en.mjs COMMENTARY DIR
 *
 * COMMENTARY is a key of COMMENTARIES in scripts/gita.mjs (sankara, ramanuja, sridhara,
 * madhusudana, visvanatha, baladeva). DIR holds one file per passage, KEY.json:
 * {"key": "2.11-11", "paras": ["…", …]}, where KEY is chapter.from-to as in
 * data/gita/<commentary>.json, or "intro" for the introduction (data/gita/intros.json). A passage is taken only if it has one English paragraph for
 * each Sanskrit one; anything else stops the merge. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { COMMENTARIES } from "./gita.mjs";

const [key, dir] = process.argv.slice(2);
const cm = COMMENTARIES.find((c) => c.key === key);
if (!cm || !dir) { console.error("usage: node vamsha/scripts/merge-commentary-en.mjs COMMENTARY DIR"); process.exit(1); }
const data = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "gita");
const comm = JSON.parse(fs.readFileSync(path.join(data, `${key}.json`), "utf8"));
const intros = JSON.parse(fs.readFileSync(path.join(data, "intros.json"), "utf8"));
const split = (t) => t.split(/\n\n+/).filter((p) => p.trim());
const source = intros[key] ? { intro: split(intros[key]) } : {};
// Śaṅkara on chapter 18 comes from data/gita/sankara-18.json (transcribed; see its _about)
if (key === "sankara" && fs.existsSync(path.join(data, "sankara-18.json"))) Object.assign(comm, JSON.parse(fs.readFileSync(path.join(data, "sankara-18.json"), "utf8")).passages);
for (const [id, rec] of Object.entries(comm)) source[`${id.split(".")[0]}.${rec.from}-${rec.to}`] = split(rec.text);
const file = path.join(data, `${key}-en.json`);
const out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).passages : {};
let n = 0;
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const got = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const k = f.replace(/\.json$/, "");
    if (got.key !== k || !source[k]) throw new Error(`${f}: no such passage, or its key is ${got.key}`);
    if (!Array.isArray(got.paras) || got.paras.length !== source[k].length) throw new Error(`${k}: ${got.paras && got.paras.length} paragraphs for ${source[k].length}`);
    if (got.paras.some((p) => typeof p !== "string" || !p.trim() || /\n/.test(p))) throw new Error(`${k}: an empty paragraph, or line breaks in one`);
    out[k] = got.paras.map((p) => p.trim());
    n++;
}
const order = (k) => (k === "intro" ? [0, 0] : k.split(/[.-]/).map(Number));
const sorted = Object.fromEntries(Object.entries(out).sort((a, b) => { const x = order(a[0]), y = order(b[0]); return x[0] - y[0] || x[1] - y[1]; }));
fs.writeFileSync(file, JSON.stringify({
    _about: `${cm.name}'s ${cm.work} in English, translated for the Hindu Library by Claude, an AI model made by Anthropic, passage by passage from GRETIL's Sanskrit (${key}.json${intros[key] ? ", intros.json" : ""}); not checked by a scholar. As a translation of GRETIL's CC BY-NC-SA 4.0 text it is shared under the same licence. Keyed chapter.from-to${intros[key] ? ", and intro" : ""}; one string per paragraph of the Sanskrit. Written by scripts/merge-commentary-en.mjs.`,
    passages: sorted,
}, null, 1) + "\n");
console.log(`merged ${n} passage(s); ${Object.keys(sorted).length} of ${Object.keys(source).length} now in English`);
