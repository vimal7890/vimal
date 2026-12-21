/* Adds checked English translations to data/upanisad/<key>-en.json. Run by hand:
 *
 *   node vamsha/scripts/merge-upanisad-en.mjs DIR
 *
 * DIR holds one file per part, KEY.PART.json: {"key": "katha", "part": 1,
 * "verses": {"v1": "…", …}}, as the translation was written (see the Upaniṣads
 * section of attributions.html). A part is taken only if it has exactly the
 * passages of data/upanisad/<key>.json, each with its English; anything else
 * stops the merge before anything is written. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = process.argv[2];
if (!dir) { console.error("usage: node vamsha/scripts/merge-upanisad-en.mjs DIR"); process.exit(1); }
const data = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "upanisad");
const files = fs.readdirSync(dir).filter((f) => /^[a-z]+\.\d+\.json$/.test(f));
const out = {};
const problems = [];
let parts = 0, passages = 0;
for (const f of files.sort()) {
    const [key, n] = f.replace(/\.json$/, "").split(".");
    const textFile = path.join(data, `${key}.json`);
    if (!fs.existsSync(textFile)) { problems.push(`${f}: no data/upanisad/${key}.json`); continue; }
    const text = JSON.parse(fs.readFileSync(textFile, "utf8"));
    const part = text.parts.find((p) => p.n === +n);
    if (!part) { problems.push(`${f}: ${key} has no part ${n}`); continue; }
    let got;
    try { got = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch (e) { problems.push(`${f}: ${e.message}`); continue; }
    if (got.key !== key || +got.part !== +n) problems.push(`${f}: says it is ${got.key} ${got.part}`);
    const want = part.verses.map((v) => v.id);
    const have = Object.keys(got.verses || {});
    const missing = want.filter((id) => !(typeof got.verses[id] === "string" && got.verses[id].trim()));
    const extra = have.filter((id) => !want.includes(id));
    if (missing.length) problems.push(`${f}: no English for ${missing.join(", ")}`);
    if (extra.length) problems.push(`${f}: passages the Sanskrit does not have: ${extra.join(", ")}`);
    const bad = have.filter((id) => /\b(?:thee|thou|thy|hath|verily)\b/i.test(got.verses[id]) || /\d3|3\s*iti\b/.test(got.verses[id]));
    if (bad.length) problems.push(`${f}: archaism or a pluti 3 left in ${bad.join(", ")}`);
    (out[key] ||= {})[n] = Object.fromEntries(want.map((id) => [id, (got.verses[id] || "").trim().replace(/\s+/g, " ")]));
    parts++; passages += want.length;
}
if (problems.length) { console.error(`Nothing merged:\n  ${problems.join("\n  ")}`); process.exit(1); }
for (const [key, ps] of Object.entries(out)) {
    const file = path.join(data, `${key}-en.json`);
    const en = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { _about: "The English translation, made for this site by Claude (an AI model) from GRETIL's Sanskrit, passage by passage; added part by part with scripts/merge-upanisad-en.mjs. Keyed by part, then by passage id as in <key>.json.", key, parts: {} };
    for (const [n, vs] of Object.entries(ps)) en.parts[n] = vs;
    en.parts = Object.fromEntries(Object.entries(en.parts).sort((a, b) => a[0] - b[0]));
    fs.writeFileSync(file, JSON.stringify(en, null, 1) + "\n");
}
console.log(`Merged ${parts} part(s), ${passages} passages.`);
