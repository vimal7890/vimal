/* Makes a translator's input file from the site's Sanskrit, in the format the style guides give:
 *
 *   node vamsha/tools/translation/input.mjs bhagavata 7.1-7.5 > in.json   # chapters of the Bhāgavata
 *   node vamsha/tools/translation/input.mjs ramanuja 3 > in.json          # a Gītā commentary's passages, by chapter
 *   node vamsha/tools/translation/input.mjs ramanuja intro > in.json      # …or its introduction
 *
 * The English comes back through check.mjs and then scripts/merge-*.mjs. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "data");
const read = (...f) => JSON.parse(fs.readFileSync(path.join(data, ...f), "utf8"));
const [text, range] = process.argv.slice(2);
if (!text || !range) { console.error("usage: node vamsha/tools/translation/input.mjs bhagavata B.C[-B.C] | COMMENTARY CHAPTER|intro"); process.exit(1); }
const split = (t) => t.split(/\n\n+/).filter((p) => p.trim());
let out;
if (text === "bhagavata") {
    const [a, z = a] = range.split("-").map((r) => r.split(".").map(Number));
    if (a[0] !== z[0]) throw new Error("one book at a time");
    out = read("bhagavata", `text-${String(a[0]).padStart(2, "0")}.json`).chapters
        .filter((ch) => ch.n >= a[1] && ch.n <= z[1])
        .map((ch) => ({ ref: `${a[0]}.${ch.n}`, verses: ch.verses }));
} else if (range === "intro") {
    out = [{ key: "intro", chapter: 0, verses: "intro", paras: split(read("gita", "intros.json")[text]) }];
} else {
    const comm = read("gita", `${text}.json`);
    if (text === "sankara") Object.assign(comm, read("gita", "sankara-18.json").passages);
    out = Object.entries(comm).filter(([id]) => id.split(".")[0] === range)
        .map(([, r]) => ({ key: `${range}.${r.from}-${r.to}`, chapter: +range, verses: `${range}.${r.from}${r.to > r.from ? `–${r.to}` : ""}`, paras: split(r.text) }));
}
if (!out.length) throw new Error(`nothing for ${text} ${range}`);
console.log(JSON.stringify(out, null, 1));
