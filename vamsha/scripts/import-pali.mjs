/* The Pāli canon: writes data/pali/<book>.json.gz (the Pāli, the English and the
 * translator's notes) and data/pali/<book>-c.json.gz (the commentary) for the
 * books in data/pali/catalogue.json.
 *
 *   node vamsha/scripts/import-pali.mjs BILARA_DIR VRI_DIR [KEY…]
 *
 * BILARA_DIR: a clone of github.com/suttacentral/bilara-data
 * VRI_DIR:    the romn/ folder of github.com/vipassanatech/tipitaka-xml
 *             (or its UTF-8 copies, named the same)
 *
 * The text is SuttaCentral's Mahāsaṅgīti edition, cut into segments; their
 * html files say which segments make a paragraph, a verse or a heading, and
 * their reference files give each paragraph's number in the Sixth Council
 * edition (msdiv). The Vipassana Research Institute's commentaries carry the
 * same numbers, and that is how a passage of commentary finds the passage it
 * explains. A number that the canon does not have goes to the nearest one
 * before it; what stands before the first number of a discourse goes to that
 * discourse's beginning, and a commentator's preface to a page of its own.
 *
 * What is written (all strings are plain text but for <b> <i> <em>, "\n"
 * between lines of verse, and [[uid#segment|words]] for a link):
 *
 *   <book>.json    { pages: [{ id, group, units: [{ uid, no, pi, en, by, blocks }] }] }
 *     block        { t: "p" | "v" | "h2".."h6" | "li" | "end", s: segment, pi, en?, n?: notes }
 *   <book>-c.json  { pages: { <page id or "intro">: [{ at: "uid#segment" | "uid" | "", n, p: [[type, text]] }] } }
 *
 * The .gz is only to keep the site small; nothing here is edited by hand. */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "data", "pali");
const [BILARA, VRI, ...only] = process.argv.slice(2);
if (!BILARA || !VRI) { console.error("usage: import-pali.mjs BILARA_DIR VRI_DIR [KEY…]"); process.exit(2); }
const catalogue = JSON.parse(fs.readFileSync(path.join(out, "catalogue.json"), "utf8"));
const json = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null);
const write = (f, d) => fs.writeFileSync(path.join(out, f), zlib.gzipSync(JSON.stringify(d), { level: 9 }));

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const natural = new Intl.Collator("en", { numeric: true }).compare;

/* ---- the canon ---- */
const TAGS = /<(\/?)(b|em|i)(?: [^>]*)?>/g;
const clean = (s) => s
    .replace(/ṁ/g, "ṃ").replace(/Ṁ/g, "Ṃ")
    .replace(/<a href='https:\/\/suttacentral\.net\/([^/'#]+)(?:\/[^'#]*)?(?:#([^']*))?'>(.*?)<\/a>/g, (m, uid, seg, t) => `[[${uid}${seg ? `#${seg}` : ""}|${t}]]`)
    .replace(TAGS, "\u0001$1$2\u0002").replace(/<j>/g, " ").replace(/<[^>]*>/g, "").replace(/\u0001/g, "<").replace(/\u0002/g, ">")
    .replace(/[ \t]+/g, " ").trim();
const verseClean = (s) => s.split("<j>").map(clean).join("\n");

/** One text file: its headings (as in its <header>) and its blocks. */
function readText(b, file) {
    const rel = path.relative(path.join(BILARA, "root/pli/ms"), file);
    const uid = path.basename(file).split("_")[0];
    const pli = json(file);
    const html = json(path.join(BILARA, "html/pli/ms", rel.replace("_root-pli-ms", "_html"))) || {};
    const refs = json(path.join(BILARA, "reference/pli/ms", rel.replace("_root-pli-ms", "_reference"))) || {};
    let eng = null, by = "";
    for (const who of b.trans) {
        eng = json(path.join(BILARA, "translation/en", who, rel.replace("_root-pli-ms", `_translation-en-${who}`)));
        if (eng) { by = who; break; }
    }
    const notes = (by && json(path.join(BILARA, "comment/en", by, rel.replace("_root-pli-ms", `_comment-en-${by}`)))) || {};
    const head = [];
    const blocks = [];
    let inHead = false, title = null, cur = null, lastSect = "";
    const id = b.strip ? uid.replace(b.strip, "") : uid;
    for (const [seg, raw] of Object.entries(pli)) {
        const s = seg.split(":");
        // a file without its html: a paragraph for each numbered section, a heading for each .0
        const sect = s[1].replace(/\.\d+$/, ""), t = html[seg] ?? (/^0/.test(s[1]) ? "<header><li>{}</li></header>" : /\.0$/.test(s[1]) ? "<h3>{}</h3>" : sect !== lastSect ? "<p>{}" : "{}");
        lastSect = /\.0$/.test(s[1]) ? null : sect;
        // a range (an1.1-10) numbers its segments by the discourse: an1.1:1.2
        const anchor = s[0] === uid ? s[1] : `${s[0]}:${s[1]}`;
        const before = t.slice(0, t.indexOf("{}"));
        const isTitle = /<h1/.test(before);
        const pi = raw === "~ " || raw === "~" ? "" : raw, en = eng?.[seg] || "";
        if (/<header/.test(before)) inHead = true;
        if (inHead) {
            const rec = { pi: clean(pi), en: clean(en) };
            if (isTitle) title = rec; else if (rec.pi) head.push(rec);
            if (notes[seg]) (title ??= rec, title.n = [...(title.n || []), ...notes[seg].split(" | ").map(clean)]);
            if (/<\/header>/.test(t)) inHead = false;
            continue;
        }
        const opens = [...before.matchAll(/<(p|h[1-6]|li|dt|dd|blockquote)\b([^>]*)>/g)];
        const line = /verse-line/.test(before);
        if (opens.length || !cur) {
            const h = opens.find((o) => /^h/.test(o[1])), last = opens.at(-1)?.[0] || "";
            const type = h ? (h[1] === "h1" ? "h2" : h[1]) : line ? "v" : opens.some((o) => /^(li|dt|dd)$/.test(o[1])) ? "li" : /class='(end\w*|uddana-intro|namo)/.test(last) ? "end" : "p";
            cur = { t: type, s: anchor, pi: "", en: "", ms: [], vns: [], n: [] };
            blocks.push(cur);
        }
        const join = (a, x, verse) => (a && x ? a + (verse ? "\n" : a.endsWith("—") ? "" : " ") + x : a || x);
        const br = /<br/.test(before);
        cur.pi = join(cur.pi, clean(pi), cur.t === "v" || br);
        cur.en = join(cur.en, cur.t === "v" ? verseClean(en) : clean(en), cur.t === "v" || br);
        for (const m of (refs[seg] || "").matchAll(/\b(msdiv|vns)(\d+)/g)) (m[1] === "vns" ? cur.vns : cur.ms).push(+m[2]);
        if (notes[seg]) cur.n.push(...notes[seg].split(" | ").map(clean).filter(Boolean));
    }
    return { uid: id, full: uid, head, title: title || { pi: uid, en: "" }, by, blocks: blocks.filter((x) => x.pi || x.en) };
}

function readBook(b) {
    const dir = path.join(BILARA, "root/pli/ms", b.dir);
    let files = b.only ? b.only.map((u) => path.join(dir, `${u}_root-pli-ms.json`)) : walk(dir).filter((f) => f.endsWith(".json"));
    const rank = (f) => { const m = /-([a-z]+)\d[\d.-]*_/.exec(path.basename(f)); return b.order ? b.order.indexOf(m?.[1]) : 0; };
    if (!b.only) files.sort((x, y) => rank(x) - rank(y) || natural(path.basename(x), path.basename(y)));
    if (b.order && files.some((f) => rank(f) < 0)) throw new Error(`${b.key}: a section is missing from "order"`);
    const names = json(path.join(BILARA, "root/misc/site/name", b.dir.startsWith("sutta") ? "sutta" : b.dir.split("/")[0], `${path.basename(b.dir)}-name_root-misc-site.json`)) || {};
    const namesEn = json(path.join(BILARA, "translation/en/sujato/name", b.dir.startsWith("sutta") ? "sutta" : b.dir.split("/")[0], `${path.basename(b.dir)}-name_translation-en-sujato.json`)) || {};
    const nameOf = (uid) => { const k = Object.keys(names).find((x) => x.replace(/^[^:]*:\d+\./, "") === uid); return k ? { pi: clean(names[k]), en: clean(namesEn[k] || "") } : null; };
    const size = (u) => u.blocks.reduce((a, x) => a + x.pi.length, 0);
    // where the texts do not say which vagga they are in, the list of names does
    const under = {};
    if (b.names) {
        let path = [], wasHead = false;
        for (const [k, v] of Object.entries(names)) {
            const uid = k.replace(/^[^:]*:\d+\./, ""), rec = { pi: clean(v), en: clean(namesEn[k] || "") };
            if (/\d$/.test(uid)) { under[uid] = [...path]; wasHead = false; continue; }
            path = /pannasa$/.test(uid) ? [rec] : wasHead || path.length === 2 ? [path[0], rec] : [rec];
            wasHead = true;
        }
    }
    const pages = [];
    for (const f of files) {
        const u = readText(b, f);
        const no = b.order ? u.uid.slice(b.key.length + 1) : u.uid.replace(/^\D*?(?=\d)/, "") || u.uid;
        if (b.titles) u.title = { pi: b.titles[u.uid][0], en: b.titles[u.uid][1] };
        const lis = u.head.slice(1); // the first is the book's own name
        const sam = b.key === "sn" || b.key === "an" ? no.split(".")[0] : "";
        if (b.names) lis.splice(0, lis.length, ...under[u.full]);
        if (b.depth) lis.splice(b.depth);
        const group = sam ? [nameOf(`${b.key}${sam}`) || { pi: `${b.pi} ${sam}`, en: "" }, ...lis] : lis;
        const key = JSON.stringify(group.map((g) => g.pi));
        const last = pages.at(-1);
        const unit = { uid: u.uid, full: u.full, no, pi: u.title.pi, en: u.title.en, by: u.by, n: u.title.n, ref: u.head[0]?.pi || "", blocks: u.blocks };
        if (b.page === "group" && last && last.key === key && (lis.length || !sam) && (!b.limit || (last.size += size(u)) < b.limit)) last.units.push(unit);
        else pages.push({ key, group, size: size(u), units: [unit] });
    }
    for (const p of pages) {
        const a = p.units[0].uid, z = p.units.at(-1).no.split(".").at(-1).split("-").at(-1);
        p.id = p.units.length === 1 ? a : `${a.split("-").slice(0, /\d-\d/.test(a) ? -1 : undefined).join("-")}-${z}`;
        delete p.key; delete p.size;
    }
    const ids = pages.map((p) => p.id);
    if (new Set(ids).size !== ids.length) throw new Error(`${b.key}: two pages with one id: ${ids.filter((x, i) => ids.indexOf(x) !== i)}`);
    return pages;
}

/* ---- the commentary ---- */
const vriFile = (name) => {
    for (const f of [path.join(VRI, `${name}.att.xml`), path.join(VRI, `${name}.a.xml`)]) if (fs.existsSync(f)) {
        const buf = fs.readFileSync(f);
        return new TextDecoder(buf[0] === 0xff && buf[1] === 0xfe ? "utf-16le" : "utf-8").decode(buf);
    }
    throw new Error(`no ${name} in ${VRI}`);
};
const vriText = (s) => s
    .replace(/<pb [^>]*\/>/g, "").replace(/<note>(.*?)<\/note>/gs, " [$1]").replace(/<hi rend="(paranum|dot)">.*?<\/hi>/gs, "")
    .replace(/<hi rend="bold">(.*?)<\/hi>/gs, "\u0001b\u0002$1\u0001/b\u0002").replace(/<[^>]*>/g, "").replace(/\u0001/g, "<").replace(/\u0002/g, ">")
    .replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&lt;|&gt;/g, "")
    .replace(/‘‘/g, "“").replace(/’’/g, "”").replace(/\s+/g, " ").replace(/ ([,;.?!”’])/g, "$1").trim();

/** The commentary's paragraphs in order: {t: type, n: [from, to] | null, x: text}. */
function readCommentary(name) {
    const paras = [];
    for (const m of vriFile(name).matchAll(/<(p|head)\b([^>]*)>(.*?)<\/\1>/gs)) {
        const rend = /rend="(\w+)"/.exec(m[2])?.[1] || "", num = /\bn="(\d+)(?:-(\d+))?/.exec(m[2]);
        let x = vriText(m[3]), t = /^gatha/.test(rend) ? "v" : /^(book|title|chapter|subhead|subsubhead)$/.test(rend) ? "h" : rend === "nikaya" ? "" : rend === "centre" ? "c" : "p";
        // the Jātaka commentary sets its headings as plain paragraphs
        if (t === "p" && x.length < 90 && /^\[?\d+\]?[\s.\]].*(vaṇṇanā|jātaka[ṃm]?)\.?$/.test(x)) t = "h";
        if (!t || (!x && !num)) continue;
        if (rend === "book" || (t === "c" && /^\.? ?Namo tassa/.test(x))) continue;
        paras.push({ t, rend, n: num && +num[1] ? [+num[1], +(num[2] || num[1])] : null, x });
    }
    return paras;
}

/** Passages: from one number (or one discourse's heading) to the next. */
function passages(paras) {
    const list = [];
    let cur = null, heads = [];
    const start = (n, unit) => { cur = { n, unit, p: heads.map((h) => ["h", h]) }; heads = []; list.push(cur); };
    for (const q of paras) {
        if (q.t === "h") {
            // a discourse's own heading: "10. Satipaṭṭhānasuttavaṇṇanā", "5-6. …"
            const u = /^\[?(\d+)\]?(?:-(\d+))?\.? ?(?:\([\d ]+\)\.? )?\D/.exec(q.x);
            if (u && !/vagg[oa]\b|nipāt[oa]\b|paṇṇāsak/.test(q.x)) { heads.push(q.x); cur = null; pendingUnit = [+u[1], +(u[2] || u[1])]; } else if (cur && !/vagg[oa]\b|nipāt[oa]\b|paṇṇāsak|saṃyutta/.test(q.x) && !heads.length) cur.p.push(["h", q.x]);
            else { heads.push(q.x); cur = null; }
            continue;
        }
        if (q.n) {
            // verses quoted one by one before they are explained make one passage
            const onlyVerse = cur && cur.n && cur.quote && q.rend === "hangnum";
            if (onlyVerse) cur.n = [cur.n[0], Math.max(cur.n[1], q.n[1])];
            else { start(q.n, pendingUnit); cur.quote = q.rend === "hangnum"; }
            pendingUnit = null;
        } else if (!cur) { start(null, pendingUnit); pendingUnit = null; }
        if (!q.x) continue;
        if (q.t !== "v") cur.quote = false;
        if (q.t === "v" && cur.p.at(-1)?.[0] === "v" && !/gatha1/.test(q.rend)) cur.p.at(-1)[1] += "\n" + q.x;
        else cur.p.push([q.t === "c" ? "p" : q.t, q.x]);
    }
    return list;
}
let pendingUnit = null;

function matchCommentary(b, pages, report) {
    const c = b.c;
    // the canon's numbers, in order: {n, at, page, unit}
    const units = pages.flatMap((p) => p.units.map((u) => ({ p, u })));
    const spots = [];
    units.forEach(({ p, u }, ui) => {
        if (c.num === "unit") { spots.push({ n: +u.no, at: u.uid, p, ui }); return; }
        for (const bl of u.blocks) for (const n of c.num === "vns" ? bl.vns : bl.ms) spots.push({ n, at: `${u.uid}#${bl.s}`, p, ui });
    });
    // cut where the numbering starts again
    const starts = Array.isArray(c.runs) ? c.runs.map((r) => units.findIndex(({ u }) => u.no === String(r) || u.no.startsWith(`${r}.`) || (/^[a-z]/.test(r) && u.uid.endsWith(`-${r}`)) || u.no.split(/[.-]/)[0] === String(r))) : null;
    if (starts?.includes(-1)) throw new Error(`${b.key}: a run in the catalogue does not start at a text`);
    const runs = [];
    let hi = 0;
    for (const s of spots) {
        const fresh = !runs.length || (starts ? starts.includes(s.ui) && runs.at(-1).ui !== s.ui && !runs.some((r) => r.ui === s.ui) : c.runs === "each" ? runs.at(-1).ui !== s.ui : c.runs === "one" || !c.runs ? false : s.n < hi - 20 && s.n < 30);
        if (fresh) { runs.push({ ui: s.ui, list: [] }); hi = 0; }
        runs.at(-1).list.push(s); hi = Math.max(hi, s.n);
    }
    const result = {};
    const put = (page, at, q) => { (result[page] ??= []).push({ at, ...(q.n ? { n: q.n[0] === q.n[1] ? `${q.n[0]}` : `${q.n[0]}–${q.n[1]}` } : {}), p: q.p }); };
    let r = c.first || 0, miss = 0, total = 0, strays = 0, held = [], lastSpot = null, unit = -1, vagga = null;
    const nearest = (list, n) => { let spot = null; for (const s of list) if (s.n <= n && (!spot || s.n > spot.n)) spot = s; return spot || list[0]; };
    const unitAt = (q) => ({ p: units[unit].p, at: units[unit].u.uid });
    c.files.forEach((file, fi) => {
        pendingUnit = null;
        let paras = readCommentary(file);
        if (c.section) { const [a, z] = c.section.map((x) => paras.findIndex((q) => q.x === x)); paras = paras.slice(a + 1, z < 0 ? undefined : z); }
        let list = passages(paras);
        if (c.skip && fi === 0) { // numbered lists inside the preface are not the canon's numbers
            let k = 0, prev = 0;
            for (const q of list) { if (!q.n) continue; if (q.n[0] < prev) k++; prev = q.n[0]; if (k < c.skip) q.n = null; else break; }
        }
        if (c.from) { const k = list.findIndex((q) => q.n && q.n[0] >= c.from); let s = k; while (s > 0 && !list[s - 1].n && list[s - 1].unit) s--; list = list.slice(s); }
        if (c.until) { const k = list.findIndex((q) => q.n && q.n[0] > c.until[fi]); if (k >= 0) list = list.slice(0, k); }
        if (c.inner) for (const q of list.filter((x) => x.n).slice(c.inner[0], c.inner[0] + c.inner[1])) q.n = null; // a numbered list of its own
        const nums = list.filter((q) => q.n);
        if (c.fileRuns) r = c.fileRuns[fi];
        else if (fi && nums[0].n[0] < 40 && r + 1 < runs.length) r++;
        let lastN = 0;
        for (const q of list) {
            if (c.map) { // the numbers differ here, so whole sections go by their headings
                for (const [t, x] of q.p) if (t === "h") { const m = c.map.find(([a]) => x.startsWith(a)); if (m) unit = units.findIndex(({ u }) => u.uid === m[1]); }
                if (q.n) total++;
                put(unit < 0 ? "intro" : units[unit].p.id, unit < 0 ? "" : unitAt().at, q);
                continue;
            }
            if (c.head) { // the discourse is named by its heading
                const h = q.p.find(([t, x]) => t === "h" && /vaṇṇanā/.test(x) && /^\d/.test(x));
                if (h && c.head === "number" && +/^\d+/.exec(h[1])[0] === unit + 2) unit++;
                if (c.head === "vagga") for (const [t, x] of q.p) if (t === "h") {
                    // "2. Sīhāsaniyavaggo", then "1. Sīhāsanadāyaka…"; the first vagga has "3-1. Sāriputta…" for its third to twelfth
                    const m = /^(\d+)(?:-(\d+))?\. ?.*(vagg|vaṇṇanā)/.exec(x);
                    if (!m) continue;
                    if (m[3] === "vagg") { vagga = pages[m[1] - 1]; continue; }
                    const k = vagga && units.findIndex(({ u }) => u === vagga.units[vagga === pages[0] && m[1] === "3" ? 1 + +(m[2] || 1) : m[1] - 1]);
                    if (k >= 0) { unit = k; total++; } else miss++;
                }
                if (unit < 0) { put("intro", "", q); continue; }
                const own = spots.filter((s) => s.ui === unit);
                if (q.n && own.length && c.head === "number") { total++; lastSpot = nearest(own, q.n[0]); put(units[unit].p.id, lastSpot.at, q); } else if (h || !lastSpot || lastSpot.ui !== unit) put(units[unit].p.id, unitAt().at, q);
                else put(units[unit].p.id, lastSpot.at, q);
                continue;
            }
            const newRun = c.runHead && q.p.map(([t, x]) => t === "h" && new RegExp(`^(\\d+)\\. .*${c.runHead}`).exec(x)).find(Boolean);
            if (newRun) { r = newRun[1] - 1; lastN = 0; }
            if (!q.n) {
                // a story or preface: to the next numbered passage if a discourse begins here
                if (q.unit || !lastSpot || held.length) held.push(q); else put(lastSpot.p.id, lastSpot.at, q);
                continue;
            }
            total++;
            if (q.n[0] < lastN - 5) {
                // the numbers start again, unless this one is a stray
                const i = nums.indexOf(q), after = nums.slice(i + 1, i + 6);
                if (after.filter((x) => x.n[0] < lastN).length >= Math.min(3, after.length) && r + 1 < runs.length && q.n[0] < 40) { r++; lastN = q.n[0]; } else { strays++; if (process.env.DEBUG) console.log(`    ${file} stray ${q.n} after ${lastN}`); for (const h of held) put(lastSpot.p.id, lastSpot.at, h); held = []; put(lastSpot.p.id, lastSpot.at, q); continue; }
            }
            lastN = Math.max(lastN, q.n[0]);
            const run = runs[r].list, spot = nearest(run, q.n[0]);
            if (spot.n !== q.n[0]) { miss++; if (process.env.DEBUG) console.log(`    ${file} ${q.n} → ${spot.at} (${spot.n}, run ${r})`); }
            const first = !lastSpot;
            for (const h of held) {
                if (first && !h.unit) put("intro", "", h);
                else put(spot.p.id, units[spot.ui].u.uid, h);
            }
            held = [];
            put(spot.p.id, spot.at, q);
            lastSpot = spot;
        }
        for (const h of held) put(lastSpot.p.id, lastSpot.at, h);
        held = [];
    });
    report.push(`  commentary ${c.pi}: ${total} numbered passages in ${r + 1}/${runs.length} runs, ${miss} on a neighbour, ${strays} strays; ${Object.keys(result).length} of ${pages.length} pages; intro ${result.intro?.length || 0}`);
    return result;
}

for (const b of catalogue.books) {
    if (only.length && !only.includes(b.key)) continue;
    const report = [];
    const pages = readBook(b);
    if (b.c) write(`${b.key}-c.json.gz`, { pages: matchCommentary(b, pages, report) });
    let en = 0, blocks = 0, all = 0;
    for (const p of pages) for (const u of p.units) {
        all++; if (u.by) en++;
        for (const k of ["full", "ref"]) if (k === "ref" || u.full === u.uid) delete u[k];
        if (!u.n) delete u.n;
        for (const x of u.blocks) { blocks++; delete x.ms; delete x.vns; if (!x.en) delete x.en; if (!x.n.length) delete x.n; }
    }
    if (!b.reader) write(`${b.key}.json.gz`, { pages });
    console.log(`${b.key}: ${pages.length} pages, ${all} texts, ${en} in English, ${blocks} blocks`);
    for (const l of report) console.log(l);
}
