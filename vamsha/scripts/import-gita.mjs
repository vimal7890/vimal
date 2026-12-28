/* Builds data/gita/*.json from downloaded sources. Run by hand, not in CI:
 *
 *   node vamsha/scripts/import-gita.mjs SOURCE_DIR
 *
 * SOURCE_DIR must hold:
 *   besant-1.json … besant-18.json
 *       English Wikisource, action=parse&prop=text&formatversion=2&format=json for
 *       "Bhagavad-Gita (Besant 4th)/Discourse N": Annie Besant's translation (1922
 *       edition), public domain, with the Sanskrit verse as printed in it.
 *   sa_bhagavadgItA-4comm.xml, sa_bhagavadgItA-comm.xml, sa_rAmAnuja-bhagavadgItAbhASya.xml
 *       GRETIL (gretil.sub.uni-goettingen.de/gretil/corpustei/), CC BY-NC-SA 4.0: the
 *       commentaries of Śrīdhara, Madhusūdana, Viśvanātha and Baladeva; Śaṅkara
 *       (chapters 1–17); Rāmānuja. Kept in IAST, as GRETIL has them; the build shows
 *       them in Devanagari.
 *
 * The verses and their numbering are Besant's. A commentary passage is attached to
 * the verse or verses it follows in its source; nothing is attached by guesswork,
 * and the import stops if a source's verse numbers do not fit Besant's. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mend, unused } from "./mend.mjs";
import { toIAST } from "./translit.mjs";

const src = process.argv[2];
if (!src) { console.error("usage: node vamsha/scripts/import-gita.mjs SOURCE_DIR"); process.exit(1); }
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "gita");
fs.mkdirSync(out, { recursive: true });

const decode = (s) => s
    .replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const text = (html) => decode(html.replace(/<[^>]+>/g, "")).replace(/[\u200b\u00ad]/g, "").replace(/\s+/g, " ").trim();
const DEV = "०१२३४५६७८९";
const devNum = (s) => +[...s].map((c) => (DEV.includes(c) ? DEV.indexOf(c) : c)).join("");

/* ---------- Besant (Wikisource) ---------- */

function divEnd(html, start) {
    const re = /<div\b|<\/div>/g;
    re.lastIndex = start;
    let depth = 0, m;
    while ((m = re.exec(html))) {
        if (m[0] === "</div>") { depth -= 1; if (depth === 0) return re.lastIndex; } else depth += 1;
    }
    throw new Error("unbalanced div");
}

function besantChapter(n) {
    let h = JSON.parse(fs.readFileSync(path.join(src, `besant-${n}.json`), "utf8")).parse.text;
    h = h.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<link[^>]*>/g, "")
        .replace(/<span><span class="pagenum[\s\S]*?<\/span><\/span><\/span>/g, "")
        .replace(/<div class="ws-noexport[\s\S]*?<\/div>/g, "");
    // footnotes: <li id="cite_note-K"> … <span class="reference-text">…</span>
    const notes = {};
    // Wikisource writes the ids with an encoded underscore: cite&#95;note-1
    for (const m of h.matchAll(/<li id="cite(?:_|&#95;)note-([\w-]+)"[^>]*>([\s\S]*?)<\/li>/g)) {
        const body = (m[2].match(/<span class="reference-text">([\s\S]*?)<\/span>\s*$/) || [, m[2]])[1];
        notes[m[1]] = text(body);
    }
    h = h.replace(/<div class="mw-references-wrap[\s\S]*$/, "").replace(/<ol class="references[\s\S]*$/, "");
    const blocks = [];
    const re = /<div class="wst-lang" lang="sa"[^>]*>/g;
    let m;
    while ((m = re.exec(h))) {
        const end = divEnd(h, m.index);
        blocks.push({ start: m.index, end, inner: h.slice(m.index + m[0].length, end - 6) });
    }
    const verses = [];
    let colophon = null;
    let carry = { speaker: "", lines: [] };
    for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        const speakerM = b.inner.match(/<div class="wst-center[^"]*">\s*<p>([\s\S]*?)<\/p>\s*<\/div>/);
        const speaker = speakerM ? text(speakerM[1]).replace(/\s*।\s*$/, "") : "";
        const rest = speakerM ? b.inner.replace(speakerM[0], "") : b.inner;
        // lines come wrapped in <p>, or bare and followed by a paragraph-break div
        const lines = decode(rest.replace(/<div class="paragraphbreak"[^>]*><\/div>|<br\s*\/?>|<\/?p>/g, "\n").replace(/<[^>]+>/g, ""))
            .split("\n").map((l) => l.replace(/[\u200b\u00ad]/g, "").replace(/\s+/g, " ").trim()).filter(Boolean);
        const after = h.slice(b.end, i + 1 < blocks.length ? blocks[i + 1].start : h.length);
        const last = lines[lines.length - 1] || "";
        const num = last.match(/॥\s*([०-९]+)\s*॥\s*$/);
        // the English that follows: an optional "X said:" line, then paragraphs ending in (n)
        const enSpeakerM = after.match(/<div class="wst-center[^"]*">\s*<p>([\s\S]*?)<\/p>\s*<\/div>/);
        const enSpeaker = enSpeakerM ? text(enSpeakerM[1]) : "";
        const paras = [];
        for (const p of (enSpeakerM ? after.replace(enSpeakerM[0], "") : after).matchAll(/<p>([\s\S]*?)<\/p>/g)) {
            let body = p[1];
            let span = null;
            body = body.replace(/<span class="wst-floatright"[^>]*>([\s\S]*?)<\/span><\/span>|<span class="wst-floatright"[^>]*>([\s\S]*?)<\/span>/g, (all, a, b2) => {
                span = text(a || b2 || ""); return "";
            });
            body = body.replace(/<sup[^>]*class="reference"[^>]*>\s*<a href="#cite_note-([\w-]+)"[\s\S]*?<\/a>\s*<\/sup>/g, (all, k) => `[[note:${k}]]`);
            const t = text(body);
            if (t) paras.push({ t, span });
        }
        // the closing colophon ("इति … ऽध्यायः", chapter 18's numbered १८); other unnumbered
        // blocks, such as the closing benediction, are not verses and are left out
        if (/इति[\s\S]*ध्याय/.test(lines.join(" "))) {
            // its English closes on the chapter's title, set as a centred line
            colophon ||= { sa: (speaker ? speaker + " " : "") + lines.join(" "), en: paras.map((p) => p.t).join(" "), title: enSpeaker };
            continue;
        }
        // a verse broken by a page break comes as two blocks: carry the first half forward
        if (!num) { carry = { speaker: carry.speaker || speaker, lines: [...carry.lines, ...lines] }; continue; }
        const whole = [...carry.lines, ...lines];
        verses.push({ v: devNum(num[1]), speaker: carry.speaker || speaker, lines: whole.map((l) => l.replace(/\s*॥\s*[०-९]+\s*॥\s*$/, " ॥").trim()), enSpeaker, paras });
        carry = { speaker: "", lines: [] };
    }
    return { verses, notes, colophon };
}

/* Misnumbered English in the Wikisource text, each checked against the verse it
 * follows: chapter.verse of the last verse in the run → the numbers it should carry. */
const BESANT_FIXES = {
    "17.19": "(19)", // "That austerity done under a deluded understanding…" is 17.19, printed (20)
    "18.14": "(14)", // "The body, the actor, the various organs…" is 18.14, printed (15)
};

/* Evident misprints in the Sanskrit verses of the Wikisource text, each checked against the
 * verse in GRETIL's commentary files. Real differences of reading (2.3, 7.11, 12.14 and
 * others) are Besant's text and are left alone. */
const VERSE_FIXES = {
    "2.3": ["त्यक्त्वोत्तिष्ट", "त्यक्त्वोत्तिष्ठ"],
    "2.6": ["जिजीविषाम: तेऽवस्थिताः", "जिजीविषामस्तेऽवस्थिताः"],
    "2.41": ["व्ययसायात्मिका", "व्यवसायात्मिका"],
    "2.64": ["रागद्वेषवियुक्तैस्तुं", "रागद्वेषवियुक्तैस्तु"],
    "4.6": ["स्वामधिष्टाय", "स्वामधिष्ठाय"],
    "6.24": ["सङ्कल्पप्रभावान्", "सङ्कल्पप्रभवान्"],
    "12.18": ["मानपमानयोः", "मानापमानयोः"],
    "13.33": ["तथाऽऽमा", "तथाऽऽत्मा"],
    "15.2": ["शाखाः गुण", "शाखा गुण"],
    "15.8": ["गृहित्वैतानि", "गृहीत्वैतानि"],
    "16.9": ["एतव दृष्टि", "एतां दृष्टि"],
    "17.11": ["विधिदृष्टोय", "विधिदृष्टो य"],
    "18.51": ["नियस्य च", "नियम्य च"],
    "18.73": ["स्मूतिर्", "स्मृतिर्"],
};

const chapters = [];
const besant = {};
for (let n = 1; n <= 18; n++) {
    const { verses, notes, colophon } = besantChapter(n);
    // the English for a run of verses comes after the last of them, numbered "(4-6)" or "(4, 5)"
    let pending = [];
    for (const v of verses) {
        pending.push(v);
        if (!v.paras.length) continue;
        const spans = v.paras.map((p) => p.span).filter(Boolean);
        const lastSpan = BESANT_FIXES[`${n}.${v.v}`] || spans[spans.length - 1] || String(v.v);
        const nums = (lastSpan.match(/\d+/g) || []).map(Number);
        const from = Math.min(...nums), to = Math.max(...nums);
        if (from !== pending[0].v || to !== v.v) {
            throw new Error(`Besant ${n}: English numbered (${lastSpan}) after verses ${pending.map((x) => x.v).join(",")}`);
        }
        const usedNotes = [];
        const body = v.paras.map((p) => p.t.replace(/\[\[note:([\w-]+)\]\]/g, (all, k) => {
            usedNotes.push(notes[k] || "");
            return `[${usedNotes.length}]`;
        })).join("\n\n");
        const speaker = pending.find((x) => x.enSpeaker)?.enSpeaker || "";
        const rec = { from, to, speaker, text: body, notes: usedNotes };
        for (const x of pending) besant[`${n}.${x.v}`] = rec;
        pending = [];
    }
    if (pending.length) throw new Error(`Besant ${n}: verses ${pending.map((x) => x.v)} have no English`);
    const nums = verses.map((v) => v.v);
    nums.forEach((v, i) => { if (v !== i + 1) throw new Error(`Besant ${n}: verse ${i + 1} is numbered ${v}`); });
    const SMALL = new Set(["of", "the", "and", "by", "in", "to", "a", "from"]);
    const title = (colophon?.title || "").replace(/\.\s*$/, "").toLowerCase()
        .replace(/[a-zâîûêô]+/g, (w, i) => (i > 0 && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1)))
        .replace("Indesctructible", "Indestructible"); // chapter 8's title is misspelt in the Wikisource text
    chapters.push({ n, title, colophon, verses: verses.map((v) => ({ v: v.v, speaker: v.speaker, sa: v.lines })) });
}
for (const [id, [printed, right]] of Object.entries(VERSE_FIXES)) {
    const [c, n] = id.split("."), v = chapters[c - 1].verses[n - 1], i = v.sa.findIndex((l) => l.includes(printed));
    if (i < 0) throw new Error(`verse ${id}: ${printed} is not there to correct`);
    v.sa[i] = v.sa[i].replace(printed, right);
}
const count = (c) => chapters[c - 1].verses.length;

/* ---------- GRETIL ---------- */

function tei(file) {
    const xml = fs.readFileSync(path.join(src, file), "utf8");
    let body = xml.slice(xml.indexOf("<body"));
    body = body.replace(/<note\b[\s\S]*?<\/note>/g, "");
    const blocks = [];
    // an <l> standing outside any <lg> or <p> (the file of four commentaries has them, some
    // opening a commentator's part) is read as a paragraph of its own, not dropped
    for (const m of body.matchAll(/<(lg|p)(\s[^>]*)?>([\s\S]*?)<\/\1>|<l(\s[^>]*)?>([\s\S]*?)<\/l>/g)) {
        if (!m[1]) { blocks.push({ kind: "p", text: text(m[5]), attrs: m[4] || "" }); continue; }
        const attrs = m[2] || "";
        if (m[1] === "lg") {
            const lines = [...m[3].matchAll(/<l(?:\s[^>]*)?>([\s\S]*?)<\/l>/g)].map((x) => text(x[1]));
            blocks.push({ kind: "lg", lines, attrs });
        } else blocks.push({ kind: "p", text: text(m[3]), attrs });
    }
    return blocks;
}
const blockText = (b) => (b.kind === "lg" ? b.lines.join("\n") : b.text);
const NOISE = /^(=+|bhagavat-śaṅkarācārya-kṛta-bhāṣyam|upodghāṭaḥ|oṃ)$/i;
// not text: a printed ornament (Śaṅkara, chapter 5), the editor's English chapter headings
// ("Bhagavadgita 3") and one English note in the file of four commentaries
const APPARATUS = /^(-?\s*o\)O\(o\s*-?|Bhagavadgita \d+|Only found in Manu\..*|_{5,}|Verses ?\d+(-\d+)?|All the verses quoted here are found in .*)$/;
// "atha … prathamo 'dhyāyaḥ" and "iti … 'dhyāyaḥ": the a of adhyāyaḥ is often elided
// a short chapter heading, such as "tṛtīyo 'dhyāyaḥ śaṅkara-bhāṣyam" or "atha caturtho 'dhyāyaḥ (…)"
const isHeading = (t) => t.length < 100 && /^(atha\s+)?\S+\s+'?dhyāyaḥ/i.test(t.trim());
const isColophon = (t) => /^(iti|atha)\b[\s\S]*dhyāyaḥ\s*[|/]*\s*(\|\|\s*\d*\s*\|\|)?\s*$/i.test(t.replace(/\n/g, " "));

/* GRETIL's own reference tags (||BhGS_2.11||, // BhGR_3.10 //, a bare BhGR_2.) and its
 * "====" separators are apparatus, not text: drop them, keeping the closing daṇḍas. */
const clean = (t) => t
    .replace(/(\|\||\/\/)\s*Bh[A-Za-z]*_[\d.]*\*?\s*(\|\||\/\/)/g, "$1")
    .replace(/\s*\bBh[A-Za-z]*_[\d.]*\*?/g, "")
    .replace(/(^|\n)\s*={3,}\s*/g, "$1")
    .replace(/\s*_{4,}\s*/g, " ") // the editor's rules of underscores, as dividers
    .replace(/(?<=[a-z])Q/g, "ṝ") // Rāmānuja's file: a lost ṝ (pitQn for pitṝn)
    .replace(/\[kraītā (?=\d)/g, "[Gītā ") // Śaṅkara, chapter 3: the reference garbled
    .trim();

/** Commentary keyed "c.v": {from, to, text}; a passage after a run of verses goes to them all, and so does
 *  what follows it under some of them again ("BhG 1.20-23", and then "BhG 1.21-23"). */
function addPassage(map, c, from, to, paras) {
    const textOut = paras.map(clean).flatMap((p) => p.split(/\n\n+/)).filter((p) => p && !APPARATUS.test(p.trim())).join("\n\n");
    if (!textOut) return;
    if (map[`${c}.${from}`]) ({ from, to } = map[`${c}.${from}`]);
    const rec = { from, to, text: textOut };
    for (let v = from; v <= to; v++) {
        if (map[`${c}.${v}`]) map[`${c}.${v}`].text += "\n\n" + textOut;
        else map[`${c}.${v}`] = { ...rec };
    }
}

/* Sources number the verses their own way (GRETIL starts chapter 13 at "idaṃ śarīram",
 * which Besant numbers 13.2). So each source verse is matched to Besant's by its words:
 * the closest of Besant's verses near the same number, compared letter-pair by
 * letter-pair after removing spaces, punctuation and the "X uvāca" line. */
const norm = (s) => s.toLowerCase().normalize("NFC").split("\n")
    .filter((l) => !/uvāca\s*[-:|/]*\s*$/.test(l.trim())).join(" ")
    .replace(/\|\|[^|]*\|\||\/\/[^/]*\/\/|[|/]+/g, " ")
    .replace(/[ṃṁṅñṇm]/g, "n").replace(/[^a-zāīūṛṝḷḹṭḍśṣḥ]/g, "");
function dice(a, b) {
    a = a.slice(0, 60); b = b.slice(0, 60);
    const grams = (x) => { const m = new Map(); for (let i = 0; i < x.length - 1; i++) { const g = x.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
    const A = grams(a), B = grams(b);
    let both = 0;
    for (const [g, n] of A) both += Math.min(n, B.get(g) || 0);
    return (2 * both) / Math.max(1, a.length - 1 + b.length - 1);
}
const besantIAST = {};
function besantWords(c, v) {
    const k = `${c}.${v}`;
    if (!(k in besantIAST)) besantIAST[k] = norm(toIAST(chapters[c - 1].verses[v - 1].sa.join("\n")));
    return besantIAST[k];
}
const aligned = { exact: 0, moved: 0 };
const movedLog = [];
function alignVerse(name, c, v, words) {
    if (!(c >= 1 && c <= 18)) throw new Error(`${name}: chapter ${c}?`);
    const w = norm(words);
    const scores = [v, v + 1, v - 1, v + 2]
        .filter((cand) => cand >= 1 && cand <= count(c))
        .map((cand) => ({ v: cand, score: dice(w, besantWords(c, cand)) }));
    const same = scores.find((x) => x.v === v);
    const best = scores.reduce((a, b) => (b.score > a.score ? b : a));
    // keep the source's own number unless a neighbour is clearly closer (editions split
    // some half-verses differently, which lowers the score without moving the verse)
    let pick = null;
    if (best !== same && best.score >= 0.7 && (!same || best.score - same.score > 0.15)) pick = best;
    else if (same && same.score >= 0.3) pick = same;
    else if (best.score >= 0.6) pick = best;
    if (!pick) throw new Error(`${name}: ${c}.${v} matches none of Besant's verses (best ${best.v}, ${best.score.toFixed(2)}): ${words.slice(0, 80)}`);
    aligned[pick.v === v ? "exact" : "moved"] += 1;
    if (pick.v !== v) movedLog.push(`${name} ${c}.${v} → ${c}.${pick.v}`);
    return pick.v;
}


// Śaṅkara: verses end "||BhG_c.v||"; the bhāṣya follows the verse or run of verses it explains.
function sankara() {
    const map = {}, intro = [];
    let run = [], paras = [], open = false;
    const flush = () => {
        if (!run.length) { intro.push(...paras); paras = []; return; }
        const c = run[0][0];
        addPassage(map, c, run[0][1], run[run.length - 1][1], paras);
        run = []; paras = [];
    };
    for (const b of tei("sa_bhagavadgItA-comm.xml")) {
        const t = blockText(b);
        // a verse is an lg ending "||BhG_c.v||", or a p that runs a short lead-in ("kiṃ ca -")
        // straight into the verse; the lead-in is dropped with it
        const vm = t.match(/\|\|BhG_(\d+)\.(\d+)\|\|\s*$/);
        if (vm) {
            const words = b.kind === "p" ? t.split(/\s[-–—]+\s/).pop() : t;
            const c = +vm[1], v = alignVerse("Śaṅkara", +vm[1], +vm[2], words);
            if (open || (run.length && run[0][0] !== c)) { flush(); open = false; }
            run.push([c, v]);
            continue;
        }
        if (b.kind === "p" && /^BhG \d+$/.test(t)) continue;
        if (NOISE.test(t) || (isColophon(t) || isHeading(t))) continue;
        open = true;
        paras.push(t);
    }
    flush();
    return { map, intro: intro.join("\n\n") };
}

// Rāmānuja: verses are <lg xml:id="BhG_c.v">; the bhāṣya follows each verse.
function ramanuja() {
    const map = {}, intro = [];
    let cur = null, paras = [];
    const flush = () => {
        if (cur) addPassage(map, cur[0], cur[1], cur[1], paras); else intro.push(...paras);
        paras = [];
    };
    for (const b of tei("sa_rAmAnuja-bhagavadgItAbhASya.xml")) {
        const idm = b.attrs.match(/xml:id="BhG_(\d+)\.(\d+)"/);
        if (b.kind === "lg" && idm) {
            // one tag in the file is wrong: 10.12 is tagged BhG_1.10 (its comment is tagged
            // BhGR_10.12ab), and its first line is close enough to 1.10 to pass for it, so it is
            // named here; otherwise, when a tag breaks the running order and its words do not
            // fit, try the next verse in order instead
            const WRONG = { "1.10": [10, 12] };
            const fixed = WRONG[`${idm[1]}.${idm[2]}`] && cur && cur[0] === 10 ? WRONG[`${idm[1]}.${idm[2]}`] : null;
            if (fixed) movedLog.push(`Rāmānuja tag BhG_${idm[1]}.${idm[2]} → ${fixed[0]}.${fixed[1]}, as its comment's tag says`);
            let c = fixed ? fixed[0] : +idm[1], v;
            try { v = alignVerse("Rāmānuja", c, fixed ? fixed[1] : +idm[2], blockText(b)); }
            catch (err) {
                if (!cur) throw err;
                c = cur[0];
                v = alignVerse("Rāmānuja", c, cur[1] + 1, blockText(b));
                movedLog.push(`Rāmānuja tag BhG_${idm[1]}.${idm[2]} → ${c}.${v} by its words`);
            }
            flush();
            cur = [c, v];
            continue;
        }
        const t = blockText(b);
        if ((isColophon(t) || isHeading(t)) || NOISE.test(t)) continue;
        paras.push(t);
    }
    flush();
    return { map, intro: intro.join("\n\n") };
}

// The four Gauḍīya-edition commentaries: each verse group opens with <p>BhG c.v</p> or
// <p>BhG c.v-w</p>; each commentator's part opens with their name and a colon or dash.
function fourComm() {
    const KEYS = { "śrīdhara": "sridhara", "madhusūdana": "madhusudana", "viśvanātha": "visvanatha", "baladeva": "baladeva" };
    const maps = { sridhara: {}, madhusudana: {}, visvanatha: {}, baladeva: {} };
    // a part opens with the name, in the nominative (-aḥ) and a colon or dash, or bare and a colon or a
    // dash and a space ("baladevaḥ -- …", "Viśvanātha : …"); a hyphen joined to the bare name is a quotation of him ("madhusūdana-sarasvatī-pādāś ca vyācakṣate", 14.27), not a label
    const LABEL = /^(?:śrī-?)?(śrīdhara|madhusūdana|viśvanātha|baladeva)(?:ḥ\s*[:\-]+|[a-zāīūṛṝṃ]*(?:\s*:|\s+-+|-+(?=\s|$)))[:\-\s]*/i;
    const EMPTY = /^(nothing|none|no comment|see bhg[\s\d.]*)\.?\s*(\|\|\d+\|\|)?\s*$/i;
    let group = null, who = null, parts = {}, mula = null;
    const flush = () => {
        if (!group) return;
        for (const [k, paras] of Object.entries(parts)) addPassage(maps[k], group[0], group[1], group[2], paras);
        parts = {}; who = null;
    };
    // once (8.23) a commentator's part begins inside another's paragraph ("… dṛṣṭāntaḥ | viśvanāthaḥ --- nanu …"):
    // such a paragraph is split at the name, so each part goes to its own commentator
    const INLINE = /\s+(?=(?:śrīdharaḥ|madhusūdanaḥ|viśvanāthaḥ|baladevaḥ)\s*(?::|-{2,}))/;
    const blocks4 = tei("sa_bhagavadgItA-4comm.xml").flatMap((b) => (b.kind === "p" && INLINE.test(b.text.slice(1))
        ? b.text.split(INLINE).map((text) => ({ kind: "p", text, attrs: b.attrs })) : [b]));
    for (const b of blocks4) {
        // a paragraph that opens with the editor's "[*ENDNOTE]" is his note (on readings, sources), not commentary
        if (/^\s*\[\*ENDNOTE\]/.test(blockText(b))) continue;
        let t = blockText(b).replace(/\[\*[^\]]*\]/g, "").trim() // editorial markers such as [*ENDNOTE]
            // two names in the file are mistyped, so their parts were taken for the commentator before them
            .replace(/^ṃadhusūdanaḥ\s*:/, "madhusūdanaḥ:").replace(/^vīśvāṇaṭḥaḥ\s*:/, "viśvanāthaḥ:");
        if (b.kind === "lg") b.lines = b.lines.map((l) => l.replace(/\[\*[^\]]*\]/g, "").trim()).filter(Boolean);
        if (!t) continue;
        // "BhG 8.11" opens a verse group; once (8.11) the verse itself is inside that paragraph,
        // and once (13.34) the heading is the first line of the verse's own <lg>
        const gm = (b.kind === "p" || (b.kind === "lg" && /^BhG \d+\.\d+(?:-\d+)?$/.test(b.lines[0]))) && t.match(/^BhG (\d+)\.(\d+)(?:-(\d+))?(?:\s+([\s\S]*))?$/);
        if (gm) {
            flush();
            const c = +gm[1], v1 = +gm[2], v2 = gm[3] ? +gm[3] : v1;
            group = [c, v1, v2];
            mula = gm[4] && gm[4].trim() ? [gm[4].trim()] : [];
            continue;
        }
        if (!group) continue;
        // a verse group whose "BhG c.v" heading is missing (10.26): the next verse, numbered
        // ||v|| at its end, standing after the commentaries, opens its own group
        if (b.kind === "lg" && who && !mula) {
            const nm = b.lines[b.lines.length - 1].match(/\|\|\s*(\d+)\s*\|\|\s*$/);
            if (nm && +nm[1] === group[2] + 1) {
                let v = null;
                try { v = alignVerse("4comm", group[0], +nm[1], t); } catch (err) { v = null; }
                if (v === +nm[1]) {
                    flush();
                    group = [group[0], v, v];
                    mula = null;
                    movedLog.push(`4comm: verse ${group[0]}.${v} has no heading; its group opened at the verse`);
                    continue;
                }
            }
        }
        const first = b.kind === "lg" ? b.lines[0] : t;
        const lm = first.match(LABEL);
        if (!who && !lm) { if (mula) mula.push(t); continue; } // the verse itself (an lg, or a p in places)
        if (mula) {
            mula = mula.filter((m) => norm(m)); // a lone "saṃjaya uvāca" is not the verse
            if (!mula.length) throw new Error(`4comm ${group.join(".")}: no verse before the commentary`);
            const [c, v1, v2] = group;
            group = [c, alignVerse("4comm", c, v1, mula[0]), alignVerse("4comm", c, v2, mula[mula.length - 1])];
            mula = null;
        }
        if (lm) {
            who = KEYS[lm[1].toLowerCase()];
            t = b.kind === "lg" ? [first.replace(LABEL, ""), ...b.lines.slice(1)].filter((l) => l.trim()).join("\n") : t.replace(LABEL, "");
        }
        t = t.replace(/\bHERE\b/g, "").trim();
        if (!t || EMPTY.test(t) || (isColophon(t) || isHeading(t))) continue;
        (parts[who] ||= []).push(t);
    }
    flush();
    return maps;
}

const sk = sankara();
const ra = ramanuja();
const four = fourComm();
const commentaries = { sankara: sk.map, ramanuja: ra.map, ...four };

/* ---------- write ---------- */

/* The first half of 1.28 stands in the Wikisource text as a stray line at the end of 1.27's
 * English, before "Arjuna said": put it back in its verse, with the speaker's line after it
 * in both languages, as Besant's translation has it. */
{
    const HALF = "कृपया परयाऽऽविष्टो विषीदन्निदमब्रवीत् ।";
    const v = chapters[0].verses[27], before = besant["1.27"], after = besant["1.28"];
    if (!before.text.endsWith(`\n\n${HALF}`) || v.sa.length !== 1) throw new Error("1.28: the half-verse is not where it was");
    before.text = before.text.slice(0, -HALF.length - 2);
    v.sa = [HALF, `${v.speaker} ।`, ...v.sa];
    v.speaker = "";
    after.text = after.text.replace("\n\n", `\n\n${after.speaker}\n\n`);
    after.speaker = "";
}

const write = (name, data) => fs.writeFileSync(path.join(out, name), JSON.stringify(data, null, 1) + "\n");
write("verses.json", { chapters });
write("besant.json", besant);
for (const [k, map] of Object.entries(commentaries)) { for (const v of Object.values(map)) v.text = mend(`gita/${k}`, v.text); write(`${k}.json`, map); }
write("intros.json", { sankara: mend("gita/sankara", sk.intro), ramanuja: mend("gita/ramanuja", ra.intro) });
const idle = unused(...Object.keys(commentaries).map((k) => `gita/${k}`));
if (idle.length) { console.error(`scripts/mend.mjs has slips that are no longer in the files:\n  ${idle.join("\n  ")}`); process.exitCode = 1; }

const total = chapters.reduce((n, c) => n + c.verses.length, 0);
console.log(`verses: ${total} (${chapters.map((c) => c.verses.length).join(" ")})`);
console.log(`Besant: ${Object.keys(besant).length} verses translated`);
console.log(`commentary verses matched to Besant's numbering: ${aligned.exact} at the same number, ${aligned.moved} moved`);
const byChapter = {};
for (const m of movedLog) { const k = m.split(" ")[0] + " ch." + m.split(" ")[1].split(".")[0]; byChapter[k] = (byChapter[k] || 0) + 1; }
console.log("moved:", JSON.stringify(byChapter));
for (const [k, map] of Object.entries(commentaries)) {
    const covered = Object.keys(map).length;
    const chars = Object.values(map).reduce((n, r) => n + r.text.length, 0);
    console.log(`${k}: ${covered} verses, ${Math.round(chars / 1000)}k characters`);
}
