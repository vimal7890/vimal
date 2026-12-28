/* Builds data/texts/<key>.json for every work in data/texts/catalogue.json from
 * GRETIL's e-texts. Run by hand, not in CI:
 *
 *   node vamsha/scripts/import-texts.mjs SOURCE_DIR [KEY …]
 *
 * SOURCE_DIR must hold the files named by `file` in the catalogue, from
 * gretil.sub.uni-goettingen.de/gretil/corpustei/ (CC BY-NC-SA 4.0).
 *
 * Each file becomes {key, chapters: [{id, ref, verses: [{v, id, l, sp?}], notes?}]}:
 * a chapter is the first `depth` numbers of a verse's reference (1.2 of
 * 1.2.33), id its file name (1-2), v the rest; l, the lines in IAST; sp, the
 * speaker named before the verse ("maitreya uvāca").
 *
 * How a file marks its verses (`mode` in the catalogue):
 *   id     <lg xml:id="ViP_1,1.1"> or <p xml:id="…">; <note>s are left out, and of
 *          several readings of a word the first is taken
 *   mark   the number closes the verse: "… // KūrmP_1,1.3 //", or each line of
 *          it ("… /AP_189.013ab/")
 *   lead   the number opens it: "1.1.2 śāstre prakṛtatvāt", "(PB 1.1.2) devo …"
 *   bare   only "||4||" closes it, in a text of one chapter, or of several that
 *          each start again at 1 (`restart`)
 *
 * Nothing is guessed at silently. A verse tagged with another chapter's number in
 * the middle of a chapter stays where it stands; one number out of place in a run
 * (12, 31, 14, or 5.15, 5.18, 5.17) is mended; a line without a number goes with the verse after it, and a
 * whole verse without one stands unnumbered; a number that repeats keeps both
 * verses, the second anchored -2; and a chapter whose numbers skip or repeat says
 * so in `notes`, which the page shows. Slips of typing are put right one word at a time
 * (data/slips.json), or line by line from a printed edition (data/texts/fixes/<key>.json),
 * with what the file has. Where a file runs its words together, data/texts/divided/<key>.json has
 * its lines with the words set apart, in the same letters. In the catalogue stand `fix`, a slip in
 * one line, and `first`, what must be mended in the file before its verses can be told apart, or a
 * verse that it lacks. What the file sets outside its verses (headings, colophons, variants) is
 * left out, and counted in the report: run with REPORT=<file> to read all of it. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { avagraha } from "./mend.mjs";
import { count, left, level, right } from "./slips.mjs";

const [src, ...only] = process.argv.slice(2);
if (!src) { console.error("usage: node vamsha/scripts/import-texts.mjs SOURCE_DIR [KEY …]"); process.exit(1); }
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "texts");
const { works } = JSON.parse(fs.readFileSync(path.join(out, "catalogue.json"), "utf8"));

const decode = (s) => {
    for (let prev = ""; prev !== s;) { prev = s; s = s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'"); }
    return s;
};
const tidy = (s) => s.replace(/\s+/g, " ").trim();
/* A line as it will be shown: no daṇḍas at either end (the page sets its own) and
 * none of the metre's marks ($ % & between quarters). */
const line = (s) => tidy(s.normalize("NFC").replace(/[$%&]/g, " ")).replace(/^[|/\s]+/, "").replace(/[|/\s]+$/, "").trim();
/* Debris of typing and encoding that no edition prints: a digit inside a word (jña3na)
 * or before or after the line (its number, a footnote), "(20)", stray signs, and a
 * few letters in another encoding. Sung vowels (o3m) are kept where a text has them. */
const mend = (s, w) => {
    s = s.replace(/=B9/g, "'").replace(/\.R/g, "ṝ").replace(/\.L/g, "ḹ").replace(/\.ṅ(?=[th])/g, "ṇ").replace(/\.ṅ(?=d)/g, "ṇ").replace(/ṇth/g, "ṇṭh").replace(/ṇd(?=i)/g, "ṇḍ").replace(/l̥/g, "ḷ").replace(/ê(?=k)/g, "ṅ").replace(/âü/g, "au").replace(/[äå]/g, "").replace(/aM:/g, "aṃ");
    s = s.replace(/\(\s*\d+\s*\)/g, "").replace(/\((?:RV|ṚV|ŚB|TS|AV)[^()]*\)/g, "").replace(/\(\?\)/g, "").replace(/[#\\_]/g, "").replace(/^\d+\.\d+\s+/, "").replace(/\s+\d+\.\d+$/, "");
    if (!w.pluti) s = s.replace(/([a-zāīūṛṝḷṃḥṅñṭḍṇśṣ'])\d+(?=[a-zāīūṛṝḷṃḥṅñṭḍṇśṣ'\s,.-]|$)/gi, "$1").replace(/(^|\s)\d+(?=[a-zāīū])/g, "$1");
    if (!w.numerals) s = s.replace(/^\s*\d+\s+/, "").replace(/[\s|/.]*\s\d+[.*)\]\s]*$/, "");
    return avagraha(s).replace(/([|/])\s*\d+[\d,\s]*\*?\)?$/, "$1").replace(/\s*\/[.ṭ]$/, "").toLowerCase();
};
const SPEAKER = /^(?:[^/|]{0,28}(?:[uo]vāca|uvācaḥ|[uū]cuḥ|ūcuś ca|ūcatuḥ|prāha)\s*[!:.|/-]*|\S{3,20}ḥ\s*-{2,})$/;
/* What stands between verses and is not text: colophons, headings, the editors' marks. */
const JUNK = /^\s*Chapter\s|(?<!m)adhyāy|dhyāyaḥ|^\s*(?:iti|ity)\s.*(?:purāṇ|khaṇḍ|tantre|saṃhitā|nāma|samāpt)|samāpt(?!iś)|prārabhyate|purāṇam?\s*-|^\s*\S*gar[uū]ḍamahāpurāṇam|paṭalaḥ|stotram\s*$|laharī\s*$|prakaraṇam|niḥṣyandaḥ|sargaḥ\s*$|sarga\s*\d|prabandhaḥ|NOTE:|ZEICHEN|r̥̄|^[\s#*|/.\d()[\]:%-]*$|^\s*(?:RK[SV]|%|#|:)|vivekacuḍāmaṇi\s*$|skandhaḥ\s*$|^\s*(?:oṃ|śrī\S*)?\s*(?:\S+\s+)?namaḥ\s*[|/]*\s*$|vibhāgaḥ\s*$|^\s*\S{0,14}\s*$/;
const speaker = (s) => tidy(s).replace(/[\s:.|/-]+$/, "");

/* Vowels meeting at a compound's or a word's edge, for the files that keep the
 * words apart (prakaraṇa.adhikaraṇa, tasya^ayaṃ): the ordinary rules, vowels only. */
function joinVowels(s) {
    const V = "aāiīuūṛeo";
    const rule = (a, b) => {
        const A = { a: "a", ā: "a", i: "i", ī: "i", u: "u", ū: "u", ṛ: "ṛ" }[a];
        const B = { a: "a", ā: "a", i: "i", ī: "i", u: "u", ū: "u", ṛ: "ṛ", e: "e", o: "o" }[b];
        if (!A) return null;
        if (A === B) return { a: "ā", i: "ī", u: "ū", ṛ: "ṝ" }[A];
        if (A === "a") return { i: "e", u: "o", ṛ: "ar", e: "ai", o: "au" }[B];
        return { i: "y", u: "v", ṛ: "r" }[A] + b;
    };
    return s.replace(new RegExp(`([${V}])([.^])([${V}])([iu]?)`, "g"), (m, a, sep, b, c) => {
        if (b === "a" && c && "aā".includes(a)) return `${{ i: "ai", u: "au" }[c]}`; // a + ai, a + au
        const r = rule(a, b);
        return r === null ? `${a}${sep === "^" ? " " : ""}${b}${c}` : `${r}${c}`;
    }).replace(/\.(?=\S)/g, "").replace(/\^/g, " ");
}

/* Mends that belong to one file: what each does is said in the catalogue's `mends`. */
const CLEAN = {
    tail: (s) => s.replace(/\s*\/\/\s*[a-zāṭḍṇ]{0,3}$/, "").replace(/\/\//g, " "), // a stray letter after the daṇḍas
    foot: (s) => s.replace(/\s1$/, "").replace(/^([^\d]*)\s1\s([^\d]*)$/, "$1 $2"), // the sign of a footnote
    items: (s) => s.replace(/\[ ?(?:[ab]?\d+[a-e]?|ā)\]/g, "").replace(/[[\]]/g, "").replace(/^[a-z]\) /, "").replace(/ ,/g, ","), // [a4], b): the editor's count of a list
    lacuna: (s) => s.replace(/\[lacuna\]/g, "…").replace(/\s*\[\?\]/g, ""),
    garp: (s) => s.replace(/\s*\/\/\s*garp.*$/i, "").replace(/,\d+\.\d+$/, ""),
    durga: (s) => s.replace(/\[?\s*[DḌ]\s*p?\s*\d+[\d\s,:-]*(?:cf \S* - [\d,\s-]*)?/gi, " ").replace(/\b[cC][fF] [kK][bB] [\d ]+|\S*[kK] pt 4,\s?p 4:|\[811:|\S*[kK] 5\b/g, " ").replace(/([a-zāīṃḥ])\d\b/g, "$1").replace(/\s\]\s*$/, ""), // references to Durga's commentary
    dhruva: (s) => s.replace(/\|\|\s*dhr\S*\s*$/, "").replace(/\|+/g, " "), // the sign of the refrain
    dots: (s) => s.replace(/(\S)\.(?=\S)/g, "$1 ").replace(/(^|\s)\.|\.(?=\s|$)/g, "$1 "),
    dashes: (s) => s.replace(/\s*[-–]{2,}\s*/g, " – "),
    runs: (s) => s.replace(/,\s*-+,/g, ",").replace(/(\S),?(?:\s*-)+\s*$/, (m, x) => (/,/.test(m) ? `${x},` : x)).replace(/^\s*-+\s+/, "").replace(/\s+-+\s+/g, " — "), // " -" where a line of the file runs on
    joined: (s) => joinVowels(s),
    brackets: (s) => { for (let p = ""; p !== s;) { p = s; s = s.replace(/\([^()]*\)|\[[^\][]*\]|\{[^{}]*\}/g, " "); } return s; },
    square: (s) => s.replace(/\[[^\][]*\]/g, " "),
    round: (s) => s.replace(/\([^()]*\)/g, " "),
    notesigns: (s) => s.replace(/\(\((?:\d|,|\s)+\)\)/g, "").replace(/(\S):(?=\S)/g, "$1"),
    surya: (s) => s.replace(/H/g, "ḥ").replace(/\([^)]*\)?/g, " ").replace(/\/\/.*$/, "").replace(/ \+a/g, " '").replace(/[*+\]]/g, ""), // "+a" is an elided a
    manu: (s) => s.replace(/\[M:[^\]]*\]/g, " ").replace(/(\S{2,}) M:\S*\]?/g, "$1"), // Medhātithi's readings
    numbered: (s) => s.replace(/\[\d+\]/g, "").replace(/NOTE:/g, ""),
    refs: (s) => s.replace(/\d+,\d+:?/g, " "),
    angle: (s) => s.replace(/[<>]/g, ""),
    under: (s) => s.replace(/_/g, " "),
    stars: (s) => s.replace(/\*/g, ""),
    notes: (s) => s.replace(/:[a-z]\b|\(?\b\d+\)?/g, " "), // the Agni Purāṇa's footnote signs
    baudh: (s) => s.replace(/Baudh[\d.]+(?:-\d+)?[a-z]*\(?\/?/g, "/").replace(/\(/g, "").replace(/\)/g, " "), // "(" before each verb
    quotes: (s) => s.replace(/``|''/g, ""),
    glosses: (s) => s.replace(/([ḥo])\([^()]*\)(?=[a-zāīūṛ])/g, "$1 ").replace(/\([^()]*\)/g, "").replace(/(\S)\|(?=\S)/g, "$1 | "), // the stem of a word after it: mātuḥ(mātṛ)
    headings: (s) => s.replace(/^\s*\([^()]*\)\s*$/, ""), // the editor's own, a line each in round brackets
    bangs: (s) => s.replace(/\s*!/g, ""), // set after every name called on, in this edition alone
    duhkha: (s) => s.replace(/duḥ kh/g, "duḥkh"), // one word, split in this file at the visarga
    asks: (s) => s.replace(/\?what\?/g, " "), // the typist's question to himself
    halves: (s) => s.replace(/(\S)- (?=\S)/g, "$1-"), // a compound broken at the end of a line
    tex: (s) => s.replace(/\\var\{[^}]*\}/g, " ").replace(/\\[a-zA-Z]+/g, " "),
};

/* The body without comments, headings and notes (which may hold notes). */
function bodyOf(xml) {
    let b = xml.slice(xml.indexOf("<body"), xml.indexOf("</body>")).replace(/<!--[\s\S]*?-->/g, "").replace(/<note\b[^>]*\/>/g, "").replace(/<head\b[\s\S]*?<\/head>/g, "\n");
    for (let prev = ""; prev !== b;) { prev = b; b = b.replace(/<note\b[^>]*>(?:(?!<\/?note\b)[\s\S])*<\/note>/g, ""); }
    // of the readings of a word the first is the text's own, and of a slip and its correction the correction
    b = b.replace(/<app>\s*<rdg\b[^>]*>([\s\S]*?)<\/rdg>[\s\S]*?<\/app>/g, "$1").replace(/<choice>\s*<corr\b[^>]*>([\s\S]*?)<\/corr>[\s\S]*?<\/choice>/g, "$1");
    return b;
}
/* One file's own debris, taken out before it is read. */
const PRE = {
    agni: (b) => b.replace(/:n\b[\s\S]*?:p\s*\d+/g, " ").replace(/:e\b/g, " "), // footnotes, from :n to the page number :p
    // Kangle's section codes as mistyped: KAZU2.24.17, KAZO2.22.08, KA01.20.02
    // an E that closes each chapter, a heading typed as a line, codes run on in one line
    artha: (b) => b.replace(/\s*\bE(?:EE =[^=<]*=)?\s*(?=<\/p>)/g, "").replace(/ṛegulations for the royal resideñce/, "").replace(/KAZO(2\.22\.12) /, "KAZ0$1/ ").replace(/#(?=KAZ)/g, "").replace(/KAZ12\.4(?=\.51)/g, "KAZ12.5").replace(/ viparyaye jayati, ubhayathā sthāne/, " KAZ10.3.51/$&")
        .replace(/\/\/ ?(?:KAZ|Kaś)?(?=\d\d?\.\d+\.\d+[a-z]*\/)/g, "//\nKAZ").replace(/Kaś(?=\d)/g, "KAZ")
        .replace(/ṇ(?=")/g, "").replace(/&lt;iti siddhayah&gt;/g, "").replace(/KA(?:[ZK])?[OUYu]?(\d\d?\.\d+\.\d+[a-z]*\/)/g, (m, r) => `KAZ${/^\d\./.test(r) ? "0" : ""}${r}`)
        .replace(/(^|[\n>/])\s*(?:KAZ)?(0\d|1[0-5])(\d\d)(\d\d)([a-z]{0,2})\//gm, (m, a, x, y, z, e) => `${a}\nKAZ${x}.${+y}.${z}${e}/`),
    // variants and references in brackets, some over two lines; q and z for ṝ and ś; "(" before each verb, sometimes in place of the space
    baudh: (b) => b.replace(/\[[^\][<]*\]/g, " ").replace(/\(cf\.[^)<]*\)/g, " ").replace(/q(?=[nṇḥ])/g, "ṝ").replace(/zv(?=ā)/gi, "śv").replace(/([a-zāīūṛṝḷṃḥṅñṭḍṇśṣ'])\((?=[a-zāīūṛśṣ])/g, "$1 (").replace(/^\//gm, "")
        .replace(/atilobhāt pramādād vā \/{1,2}[\s\S]*?caturthaḥ praśnaḥ[^<]*/, ""), // the first words of each chapter, listed backwards at the end
    kama: (b) => b.replace(/(\.)\s*(\d\.\d+\.\d+[vc]?\d?\s)/g, "$1\n$2") // sūtras run on in one line
        .replace(/7\.1\.1 caṇḍa-vegāṃ[\s\S]*$/, (m) => m.replace(/(^|[\n>])7\.1\.(?=\d)/g, (x, a) => `${a}7.2.`)), // the last chapter is numbered as the one before it
};

/* The body as lines, each with where it stands: inside <lg>/<l> or in a plain <p>. */
function linesOf(xml) {
    const body = bodyOf(xml);
    const res = [];
    let lg = 0, l = 0, block = 0, buf = "";
    const flush = () => { for (const t of buf.split("\n")) { const s = decode(t); if (s.trim()) res.push({ t: s, verse: lg > 0 || l > 0, block }); } buf = ""; };
    for (const m of body.matchAll(/<(\/?)([A-Za-z]+)([^>]*?)(\/?)>|([^<]+)/g)) {
        if (m[5] !== undefined) { buf += l ? m[5].replace(/\s*\n\s*/g, " ") : m[5]; continue; }
        const [, close, tag, , self] = m;
        if (tag === "lb") { if (!l) buf += "\n"; else buf += " "; continue; }
        if (self) continue;
        if (["lg", "l", "p", "div"].includes(tag)) {
            flush();
            if (tag === "lg") lg += close ? -1 : 1;
            if (tag === "l") l += close ? -1 : 1;
            if (tag !== "l") block++;
        }
    }
    flush();
    return res;
}

const junk = (w, t) => JUNK.test(t) || (w.drop && new RegExp(w.drop).test(t));
const nums = (ref) => ref.split(/[.,:]/).map((x) => x.replace(/^0+(?=\d)/, ""));

/* ---- the four ways of marking: each gives [{ref, l, sp}] in the file's order ---- */
function byId(xml, w, rep) {
    const body = bodyOf(xml);
    const units = [];
    let sp = null, last = 0, pend = [];
    // (an <l> of its own, outside any <lg>, is a verse of one line: Paippalāda 2.68.1a)
    const re = new RegExp(`<(lg|p|l)\\b[^>]*?xml:id="${w.prefix}_([^"]+)"[^>]*>([\\s\\S]*?)</\\1>`, "g");
    const between = (a, b) => {
        for (const m of body.slice(a, b).matchAll(/<(lg|p|l)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
            if (m[1] === "lg" && w.keep && units.length) { // a whole verse without a number
                units.push({ ref: null, l: [...m[2].matchAll(/<l\b[^>]*>([\s\S]*?)<\/l>/g)].map((x) => decode(x[1].replace(/<[^>]+>/g, ""))), sp }); rep.unnumbered++; sp = null; continue;
            }
            const t = tidy(decode(m[2].replace(/<[^>]+>/g, " ")));
            if (SPEAKER.test(t)) sp = speaker(t);
            else if (t && w.keep && units.length && !junk(w, t)) { pend.push(t); rep.kept++; } else if (t) rep.dropped.push(t);
        }
    };
    for (const m of body.matchAll(re)) {
        between(last, m.index);
        last = m.index + m[0].length;
        const inner = m[3];
        if (m[1] === "l") m[2] = m[2].replace(/(\d)[a-z]$/, "$1");
        const ls = /<l\b/.test(inner) ? [...inner.matchAll(/<l\b[^>]*>([\s\S]*?)<\/l>/g)].map((x) => x[1].replace(/<lb\s*\/>/g, " ")) : inner.split(/\n|<lb\s*\/>/);
        const lines = ls.map((x) => decode(x.replace(/<[^>]+>/g, "")));
        if (w.skip && new RegExp(w.skip).test(m[2])) { rep.skipped++; sp = null; continue; }
        while (lines.length > 1 && SPEAKER.test(lines[0].trim())) sp = speaker(lines.shift());
        units.push({ ref: m[2], l: [...pend, ...lines], sp });
        sp = null; pend = [];
    }
    between(last, body.length);
    if (pend.length) units[units.length - 1].l.push(...pend);
    return units;
}

function byMark(xml, w, rep) {
    const units = [];
    const mark = new RegExp(`[|/\\s_]*\\(?(?<![A-Za-z])${w.prefix}[_ ]([0-9A-Z][0-9A-Za-zṅ.,]*?(?:\\*{1,3}\\d?)?)_?([a-zā]{0,4})\\)?\\s*(?:= [A-Za-z]+_[\\d.,]+\\s*)?(?:[|/:.)#\\s]*|\\s*//\\s?\\S{1,14}(?: \\S{1,4})?)$`);
    let buf = [], sp = null, bufBlock = -1;
    // a line with no number belongs to the verse that follows it (a third half-line, a mantra), unless it is a heading
    // …or a whole verse of its own, where it closes with a double daṇḍa
    const sift = () => { const keep = [], v = buf.verse; for (const t of buf) if ((units.length || v) && !junk(w, t) && (w.loose || /[|/]\s*$/.test(t))) keep.push(t); else rep.dropped.push(tidy(t)); buf = keep; buf.verse = v;
        if (v && buf.length > 1 && /(?:\/\/|\|\|)\s*$/.test(buf[buf.length - 1])) { units.push({ ref: null, l: [...buf], sp }); rep.unnumbered++; buf = []; sp = null; }
    };
    const joinNo = new RegExp(`(${w.prefix}_[\\d.,]*[.,])[ /]+(?=\\d)`);
    for (const { t: raw, verse, block } of linesOf(xml)) {
        if (w.variants && new RegExp(w.variants).test(raw)) { rep.dropped.push(tidy(raw)); continue; }
        const t = raw.replace(joinNo, "$1").replace(new RegExp(`(${w.prefix}_[^|/]*?[|/]+)\\s*(?:\\([^)]*\\)|\\[[^\\]]*\\])\\s*$`), "$1");
        const m = mark.exec(t);
        if (!m) {
            if (SPEAKER.test(t.trim())) { if (buf.length) sift(); sp = speaker(t); continue; }
            // a line outside verse markup counts only if its own block closes with a number
            if (buf.length && bufBlock !== block) sift();
            buf.push(t); buf.verse = verse; bufBlock = block;
            continue;
        }
        if (buf.length && bufBlock !== block) sift(); else while (buf.length && junk(w, buf[0])) rep.dropped.push(tidy(buf.shift()));
        if (bufBlock !== block) rep.kept += buf.length;
        const text = [...buf, t.slice(0, m.index)];
        buf = []; bufBlock = block;
        while (text.length > 1 && SPEAKER.test(text[0].trim())) sp = speaker(text.shift());
        const ref = m[1].replace(/[.,]$/, "");
        const prev = units[units.length - 1];
        if (w.runs && prev && prev.ref === ref && !sp) { prev.l.push(...text); continue; }
        if (m[2] && prev && prev.ref === ref && prev.part && prev.part !== m[2]) { prev.l.push(...text); prev.part = m[2]; continue; }
        units.push({ ref, l: text, sp, part: m[2] || null });
        sp = null;
    }
    for (const t of buf) rep.dropped.push(tidy(t));
    return units;
}

function byLead(xml, w, rep) {
    const units = [];
    const lead = new RegExp(w.lead);
    // a chapter's last words, said twice to close it, belong to the verse they repeat
    const bare = (x) => x.replace(/\biti\b|[^\p{L}\p{M}]|ḥ/gu, "").replace(/(.)\1/gu, "$1").replace(/[aeṃmnrtd]$/, ""), again = (a, b) => b.length > 5 && bare(a.join("")).endsWith(bare(b));
    for (const { t } of linesOf(xml)) {
        const s = t.trim();
        const m = lead.exec(s);
        if (!m) {
            // a wrapped line carries on the unit before it, unless it is a heading
            if (units.length && w.wrap && !/^[[({=*:]|^\d|^Chap/.test(s) && !junk(w, s)) units[units.length - 1].l.push(s); else rep.dropped.push(s);
            continue;
        }
        const ref = m[1], text = s.slice(m[0].length);
        const prev = units[units.length - 1];
        if (prev && prev.ref === ref && (m[2] || w.runs || again(prev.l, text))) { prev.l.push(text); continue; }
        units.push({ ref, l: [text], sp: null });
    }
    return units;
}

function byBare(xml, w, rep) {
    const units = [];
    let buf = [], sp = null, ch = 1;
    for (const { t, verse } of linesOf(xml)) {
        if (SPEAKER.test(t.trim())) { sp = speaker(t); continue; }
        if (!verse && (junk(w, t) || (!w.prose && !/[|/]\s*$/.test(t)))) { rep.dropped.push(tidy(t)); continue; }
        const m = /[|/]+\s*(\d+(?:\.\d+)?)[.*]?\s*[|/]*\s*$/.exec(t);
        if (!m) { buf.push(t); continue; }
        // where each chapter starts again at 1, the chapter is counted
        if (w.restart && units.length && +m[1] === 1) ch++;
        units.push({ ref: w.restart ? `${ch}.${m[1]}` : m[1], l: [...buf, t.slice(0, m.index)], sp });
        buf = []; sp = null;
    }
    for (const t of buf) rep.dropped.push(tidy(t));
    return units;
}
const MODES = { id: byId, mark: byMark, lead: byLead, bare: byBare };

/* Signs of the files' own bookkeeping, wherever they are left over. */
const polish = (s) => (/^(?:ka[zś])?\d+[a-z]{0,2}$|^\s*k:\s*$/.test(s) ? "" : s)
    .replace(/[+*~=`]+/g, "").replace(/ ([,;])/g, "$1").replace(/^\w>/, "").replace(/\[!+\]/g, "").replace(/\[\s*\]/g, "")
    .replace(/\u0300/g, "").replace(/[,|]\d+\.\d+\s*$/, "").replace(/[|\s]*see [\d.b]+$/, "").replace(/\s*(?:cf ṇir|cf kb|ṣk \d)[^a-z]*$/, "").replace(/@\w+/, "").replace(/^e: /, "").replace(/ḥ:/g, "ḥ").replace(/^([^[]*)\]/, "$1").replace(/\[([^\]]*)$/, "$1");

let failed = false;
for (const w of works) {
    if (only.length && !only.includes(w.key)) continue;
    const file = path.join(src, `${w.file}.xml`);
    if (!fs.existsSync(file)) { console.error(`${w.key}: ${w.file}.xml is not in SOURCE_DIR`); failed = true; continue; }
    const rep = { dropped: [], skipped: 0, moved: [], kept: 0, unnumbered: 0, mended: [], gaps: [], repeats: [], empty: [] };
    let xml = fs.readFileSync(file, "utf8");
    if (w.pre) xml = PRE[w.pre](xml);
    for (const [a, b] of w.first || []) { if (!xml.includes(a)) { console.error(`${w.key}: "${a}" does not stand in the file`); failed = true; } xml = xml.split(a).join(b); }
    const fixes = path.join(out, "fixes", `${w.key}.json`);
    const print = fs.existsSync(fixes) ? JSON.parse(fs.readFileSync(fixes, "utf8")) : null, met = new Set();
    for (const pair of print?.apart || []) { // two words that the file runs together
        const re = new RegExp(`(?<![\\p{L}\\p{M}'])${pair.replace(" ", "")}(?![\\p{L}\\p{M}'])`, "gu");
        if (!re.test(xml)) { console.error(`${w.key}: "${pair}" does not stand as one word in the file`); failed = true; }
        xml = xml.replace(re, pair);
    }
    xml = xml.replace(/<milestone unit="speaker" n="([^"]*)"\/>/g, "<p>$1</p>"); // who speaks, said beside the text and not in it
    const units = MODES[w.mode](xml, w, rep);
    const fixed = new Set();
    const fix = (s) => { for (const [a, b] of w.fix || []) if (s.includes(a)) { fixed.add(a); s = s.replace(a, b); } return s; }; // single slips, named in the catalogue
    for (const r of print?.twice || []) { const i = units.findIndex((u) => u.ref === r), k = units.findIndex((u, x) => x > i && u.ref === r); if (k > 0) units.splice(k, 1); else { console.error(`${w.key}: ${r} is not twice in the file`); failed = true; } }
    for (const u of units) {
        const n = nums(u.ref ?? "0");
        const depth = w.deep?.[n[0]] ?? w.depth ?? 1;
        u.mang = /Ma[nṅ]g/i.test(u.ref);
        u.ch = u.mang ? null : n.slice(0, depth).join(".");
        for (let k = 0; k < n.length; k++) n[k] = n[k].replace(/[:|/]+$/, "").replace(/\[\d\]$/, "").replace(/\*+\d?$/, "*").replace(/@/g, ".");
        while (n.length > depth + 1 && n[n.length - 1] === "") n.pop();
        u.v = depth === 0 ? n.join(".") : u.mang ? `0.${n[n.length - 1].replace(/\D/g, "") || 1}` : n.slice(depth).join(".");
        u.l = u.l.map((s) => line(mend(line((w.clean || []).reduce((x, c) => CLEAN[c](x), s)), w))).filter((s) => s && !/^[\s|/.,:*-]+$/.test(s));
        if (w.pairs) u.l = u.l.reduce((r, x, i) => { if (i % 2) r[r.length - 1] += ` ${x}`; else r.push(x); return r; }, []); // quarters → halves
        if (w.split) u.l = u.l.flatMap((s) => s.split(new RegExp(w.split)).map(line).filter(Boolean));
        if (depth === 0) u.ch = "1";
        u.l = u.l.map((s) => line(polish(fix(s)))).filter(Boolean);
        if (print?.lines[u.ref] && !met.has(u.ref)) {
            met.add(u.ref);
            for (const [a, b] of print.lines[u.ref]) { const k = u.l.indexOf(a); if (k < 0) { console.error(`${w.key} ${u.ref}: "${a}" is no longer in the file`); failed = true; } else u.l[k] = b; }
        }
        if (print?.numbers?.[u.ref]) u.v = nums(print.numbers[u.ref]).slice(depth).join(".");
        if (u.ref === null) { u.v = ""; u.next = true; }
    }
    for (const r of Object.keys(print?.lines || {})) if (!met.has(r)) { console.error(`${w.key}: there is no ${r} in the file`); failed = true; }
    for (const [a] of w.fix || []) if (!fixed.has(a)) { console.error(`${w.key}: the slip "${a}" is no longer in the file`); failed = true; }
    // an opening verse (Mang.1) goes with the chapter that follows it
    for (let i = units.length - 1; i >= 0; i--) if (units[i].mang || units[i].next) units[i].ch = (units[i + 1] || units.slice(0, i).reverse().find((x) => x.ref !== null)).ch;
    // a verse tagged with another chapter in the middle of one stays where it stands
    for (let i = 1; i < units.length - 1; i++) {
        const a = units[i - 1], u = units[i], b = units.slice(i + 1, i + 4).find((x) => x.ch === a.ch);
        if (u.ch !== a.ch && b && +nums(b.v)[0] > +nums(a.v)[0]) { rep.moved.push(`${u.ref} in ${a.ch}`); u.ch = a.ch; }
    }
    // 283, 2831, 284 is 283 and an extra verse, 283.1
    for (let i = 1; i < units.length; i++) {
        const a = nums(units[i - 1].v)[0], v = units[i].v;
        if (units[i - 1].ch === units[i].ch && /^\d{3,}$/.test(v) && +v > +a + 20 && [a, String(+a + 1)].includes(v.slice(0, -1))) units[i].v = `${v.slice(0, -1)}.${v.slice(-1)}`;
    }
    // a number that breaks a run it stands in (12, 31, 14) is a slip of typing for the one that keeps it
    for (let i = 1; i < units.length - 1; i++) {
        const u = units[i], near = [units[i - 1], u, units[i + 1]], [a, n, b] = near.map((x) => /^((?:\d+\.)*)(\d+)$/.exec(x.v) || []);
        if (near.some((x) => x.ch !== u.ch) || a[1] === undefined || n[1] !== a[1] || b[1] !== a[1]) continue;
        if (+n[2] !== +a[2] + 1 && +b[2] === +a[2] + 2) { u.was = u.v; u.v = `${a[1]}${+a[2] + 1}`; rep.mended.push(`${u.ref} is ${u.v}`); }
    }
    const chapters = [];
    for (const u of units) {
        if (!u.l.length) { rep.empty.push(u.ref); continue; }
        let c = chapters.find((x) => x.ref === u.ch);
        if (!c) { c = { id: u.ch.replace(/\./g, "-"), ref: u.ch, verses: [] }; chapters.push(c); }
        const base = !u.v ? "u1" : `v${u.v.replace(/\*/g, "-x").replace(/[^0-9A-Za-z]+/g, "-")}`;
        let id = base;
        for (let k = 2; c.verses.some((x) => x.id === id); k++) id = `${base}-${k}`;
        if (id !== base && u.v) rep.repeats.push(u.ref);
        const vs = { v: u.v, id, l: u.l };
        if (u.sp) vs.sp = u.sp;
        if (u.was) (c.was ||= []).push([u.v, u.was]);
        c.verses.push(vs);
    }
    // titles: a chapter's title stands as a line of its own before its first verse
    if (w.titles) for (const c of chapters) {
        const l = c.verses[0].l;
        while (l.length > 2 && /^(?:e: )?ity ādi|^ity āgneye/.test(l[0])) l.shift();
        if (l.length > 2 && /^(?!oṃ)\S+$/.test(l[0]) && l[1].length > 24) c.title = l.shift();
    }
    for (const c of chapters) {
        const seen = [];
        for (const [, n, half] of c.verses.map((x) => /^(\d+)([a-f]{0,2}|\.\d)$/.exec(x.v)).filter((m) => m && m[1] !== "0")) if (!half || !seen.includes(+n)) seen.push(+n); // 133ab and 133cd are 133, and so are 133.1 and 133.2
        if (seen.length < c.verses.filter((x) => x.v && !x.v.includes("*")).length * 0.9) { delete c.was; continue; } // numbered in more than one level
        const missing = [], twice = [...new Set(seen.filter((n, i) => seen.indexOf(n) !== i))];
        for (let n = 1; n <= Math.max(...seen); n++) if (!seen.includes(n)) missing.push(n);
        if (missing.length) rep.gaps.push(`${c.ref}: ${missing.join(" ")}`);
        const list = (a) => { // 3, 4, 5 → 3–5
            const r = []; for (const n of a) { const q = r[r.length - 1]; if (q && q[1] === n - 1) q[1] = n; else r.push([n, n]); }
            return r.map(([x, y]) => (x === y ? `${x}` : `${x}–${y}`)).join(", ");
        };
        const notes = [], unit = w.unit || "verse";
        if (missing.length) notes.push(`GRETIL’s text has no ${unit}${missing.length === 1 ? "" : "s"} numbered ${list(missing)} here.`);
        if (twice.length) notes.push(`${missing.length ? "It" : "GRETIL’s text"} gives the ${twice.length === 1 ? "number" : "numbers"} ${list(twice)} more than once.`);
        for (const [now, was] of c.was || []) notes.push(`${unit[0].toUpperCase()}${unit.slice(1)} ${now} is misnumbered ${was} in GRETIL’s file.`);
        delete c.was;
        if (notes.length) c.notes = notes;
    }
    const byEye = path.join(out, "divided", `${w.key}.json`), apart = fs.existsSync(byEye) ? JSON.parse(fs.readFileSync(byEye, "utf8")) : {};
    for (const c of chapters) for (const v of c.verses) { // the speaker's line has slips, too
        const l = right(`texts/${w.key}`, c.id, v.id, [...(v.sp ? [v.sp] : []), ...v.l]);
        if (v.sp) v.sp = l.shift();
        const parted = apart[c.id]?.[v.id]; // the same letters, with their words set apart
        if (parted && parted.join("/").replace(/[ -]/g, "") !== l.join("/").replace(/[ -]/g, "")) { console.error(`${w.key} ${c.id} ${v.id}: data/texts/divided has other letters than the verse`); failed = true; }
        v.l = w.key === "kaushitaki-brahmana" ? l : level(parted || l); // that file writes m throughout
        if (apart[c.id]) delete apart[c.id][v.id];
    }
    const unmet = Object.entries(apart).filter(([c]) => c !== "_about").flatMap(([c, verses]) => Object.keys(verses).map((v) => `${c} ${v}`));
    if (unmet.length) { console.error(`${w.key}: data/texts/divided has verses that are not in the file: ${unmet.join("; ")}`); failed = true; continue; }
    if (left(`texts/${w.key}`).length) { console.error(`${w.key}: data/slips.json has verses that are not in the file: ${left(`texts/${w.key}`).join("; ")}`); failed = true; continue; }
    const verses = chapters.reduce((a, c) => a + c.verses.length, 0);
    if (w.count && (w.count[0] !== chapters.length || w.count[1] !== verses)) { console.error(`${w.key}: ${chapters.length} chapters and ${verses} verses, expected ${w.count.join(" and ")}`); failed = true; continue; }
    fs.writeFileSync(path.join(out, `${w.key}.json`), JSON.stringify({ _about: `${w.en}: the Sanskrit in IAST from GRETIL's ${w.file}.xml, CC BY-NC-SA 4.0. Made by scripts/import-texts.mjs; do not edit by hand.`, key: w.key, chapters }) + "\n");
    console.log(`${w.key}: ${chapters.length} ch, ${verses} v` +
        (rep.moved.length ? ` | mistagged ${rep.moved.length}: ${rep.moved.slice(0, 3).join("; ")}` : "") +
        (rep.mended.length ? ` | misnumbered ${rep.mended.length}` : "") + (rep.kept ? ` | loose lines kept ${rep.kept}` : "") + (rep.unnumbered ? ` | unnumbered ${rep.unnumbered}` : "") +
        (rep.repeats.length ? ` | repeats ${rep.repeats.length}: ${rep.repeats.slice(0, 4).join(" ")}` : "") +
        (rep.gaps.length ? ` | gaps in ${rep.gaps.length} ch: ${rep.gaps.slice(0, 3).join("; ").slice(0, 90)}` : "") +
        (rep.empty.length ? ` | empty ${rep.empty.length}` : "") + (rep.skipped ? ` | skipped ${rep.skipped}` : "") + (count(`texts/${w.key}`) ? ` | slips put right ${count(`texts/${w.key}`)}` : "") + ` | dropped lines ${rep.dropped.length}`);
    if (process.env.REPORT) fs.appendFileSync(process.env.REPORT, `\n## ${w.key}\nmoved: ${rep.moved.join("; ")}\nrepeats: ${rep.repeats.join(" ")}\ngaps: ${rep.gaps.join("; ")}\nempty: ${rep.empty.join(" ")}\ndropped:\n${rep.dropped.map((x) => "  " + x.slice(0, 200)).join("\n")}\n`);
}
if (failed) process.exit(1);
