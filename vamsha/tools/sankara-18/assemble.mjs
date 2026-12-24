/* Śaṅkara on Gītā chapter 18, from the transcription to the site's data:
 *
 *   node vamsha/tools/sankara-18/assemble.mjs           # rebuild it and compare with data/gita/sankara-18.json
 *   node vamsha/tools/sankara-18/assemble.mjs --write   # write the text and the corrections there
 *
 * It joins transcription/part*.txt (GUIDE.md says how the pages were transcribed, and what the
 * marks mean), applies corrections.json to the words marked {sic}, sorts the comments under
 * their verses, sets the marks and a final m as in the other commentaries (scripts/mend.mjs and
 * slips.mjs), and checks the verses' numbers and letters against data/gita/verses.json.
 * A passage's "src" (which printed edition it is from) is kept as the data has it. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spaced } from "../../scripts/mend.mjs";
import { beforeVowel } from "../../scripts/slips.mjs";
import { toIAST } from "../../scripts/translit.mjs";
const here = path.dirname(fileURLToPath(import.meta.url)), data = path.join(here, "..", "..", "data", "gita");
const D = here + "/";
const parts = fs.readdirSync(D + "transcription").filter((f) => /^part\d+\.txt$/.test(f)).sort((a, b) => parseInt(a.slice(4)) - parseInt(b.slice(4)));
let raw = parts.map((f) => fs.readFileSync(D + "transcription/" + f, "utf8")).join("\n");
// join continuations across pages
raw = raw.replace(/<<\/?SRC[^>]*>>/g, "");
raw = raw.replace(/<<COLOPHON>>[\s\S]*?<<\/COLOPHON>>/g, ""); // colophons are left out, as in GRETIL
// a word broken across pages keeps its hyphen at the page end: join it whole
raw = raw.replace(/-\s*\n*<<P \d+>>\s*<<CONT>>\s*/g, "").replace(/\n*<<P \d+>>\s*<<CONT>>\s*/g, " ").replace(/<<P \d+>>\s*/g, "\n\n");
// a page break inside a verse block is only a page break
raw = raw.replace(/(<<V \d+[^>]*>>[\s\S]*?<<\/V>>)/g, (m) => m.replace(/\n\n+/g, "\n"));
const CORR = JSON.parse(fs.readFileSync(D + "corrections.json", "utf8"));
const applied = [];
raw = raw.replace(/अं-?\s*शुचिः\{sic\}/g, () => { applied.push(["अंशुचिः", "अशुचिः"]); return "अशुचिः"; });
raw = raw.replace(/([^\s।॥,;:?!‘’“”()\[\]—<>-]+)\{sic\}/g, (m, w) => {
    if (/^[०-९]+$/.test(w)) return w;            // a misprinted verse number: dropped with the verse block anyway
    if (w === "लभेत") return w;                 // marked, but a correct form
    if (!(w in CORR)) { console.log("  no correction for", w); return w; }
    applied.push([w, CORR[w]]); return CORR[w];
});
const marks = { unread: (raw.match(/\[\?[^\]]*\]/g) || []).length, sic: (raw.match(/\{sic\}/g) || []).length };
raw = raw.replace(/\{unnumbered\}/g, "");
const tokens = raw.split(/(<<V \d+\s*>>[\s\S]*?<<\/V>>|<<S [^>]*>>)/);
const verses = []; let pre = [];
let cur = null;
const paras = (t) => t.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
for (const tk of tokens) {
    let m;
    if ((m = /^<<V (\d+)\s*>>([\s\S]*?)<<\/V>>$/.exec(tk))) { cur = { v: +m[1], lines: m[2].trim().split(/\n/).map((l) => l.trim()).filter(Boolean), body: [] }; verses.push(cur); }
    else if (/^<<S /.test(tk)) { /* speaker: ignored, the site has the verse's speaker */ }
    else if (cur) cur.body.push(...paras(tk));
    else pre.push(...paras(tk));
}
// checks: numbering and verse text against the site's verses
const site = JSON.parse(fs.readFileSync(path.join(data, "verses.json"), "utf8")).chapters.find((c) => c.n === 18).verses;
const norm = (s) => s.replace(/\{[a-z]+\}/g, "").replace(/[।॥०-९\d\s,;:'"“”‘’—\-]/g, "").replace(/ं(?=[कखगघङ])/g, "ङ्").replace(/ं(?=[चछजझञ])/g, "ञ्").replace(/ं(?=[टठडढण])/g, "ण्").replace(/ं(?=[तथदधन])/g, "न्").replace(/ं(?=[पफबभम])/g, "म्");
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const seen = verses.map((x) => x.v);
const missing = site.map((x) => x.v).filter((v) => !seen.includes(v));
console.log(`${parts.length} part(s); ${verses.length} verses printed; missing: ${missing.join(", ") || "none"}; out of order: ${seen.filter((v, i) => i && v !== seen[i - 1] + 1).join(", ") || "none"}`);
for (const x of verses) {
    const s = site.find((y) => y.v === x.v); if (!s) { console.log(`  verse ${x.v}: not in the site's chapter 18`); continue; }
    const a = norm(x.lines.join("")), b = norm(s.sa.join("")); const d = lev(a, b);
    if (d > 0) console.log(`  verse ${x.v}: ${d} letter(s) differ from the site's verse\n     scan: ${x.lines.join(" ")}\n     site: ${s.sa.join(" ")}`);
}
console.log(`[?] marks: ${marks.unread}; {sic}: ${marks.sic}`);
const clean = (p) => p.replace(/\{sic\}/g, "").replace(/\[\?([^\]]+)\]/g, "$1").replace(/‘/g, "“").replace(/’/g, "”").replace(/\.{2,}/g, "…").replace(/\s+/g, " ").trim();
// group verses that have no comment of their own with the next one that has
const out = {}; let group = [];
for (const x of verses) {
    group.push(x);
    if (!x.body.length) continue;
    const from = group[0].v, to = x.v;
    let body = x.body;
    if (from === 1 && pre.length) body = [...pre, ...body];
    out[`18.${from}`] = { from, to, text: body.map((p) => beforeVowel(spaced(toIAST(clean(p))))).join("\n\n"), deva: body.map((p) => spaced(clean(p))).join("\n\n") };
    group = [];
}
if (group.length) console.log(`  verses ${group.map((x) => x.v).join(", ")} at the end have no comment`);
console.log(`${Object.keys(out).length} passages; ${Object.values(out).reduce((a, r) => a + r.text.split(/\s+/).length, 0)} words; ${applied.length} corrections`);
const file = path.join(data, "sankara-18.json"), now = JSON.parse(fs.readFileSync(file, "utf8"));
const next = { ...now, corrections: applied, passages: Object.fromEntries(Object.entries(out).map(([k, r]) => [k, { ...r, src: (now.passages[k] || {}).src || "srirangam1910" }])) };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const differ = [...new Set([...Object.keys(now.passages), ...Object.keys(next.passages)])].filter((k) => !same(now.passages[k], next.passages[k]));
if (!same(now.corrections, next.corrections)) differ.push("the list of corrections");
if (process.argv.includes("--write")) {
    fs.writeFileSync(file, JSON.stringify(next, null, 1) + "\n");
    console.log(`written; changed: ${differ.join(", ") || "nothing"}`);
} else {
    console.log(differ.length ? `differs from data/gita/sankara-18.json: ${differ.join(", ")}` : "the same as data/gita/sankara-18.json");
    process.exitCode = differ.length ? 1 : 0;
}
