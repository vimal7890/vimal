/* Builds data/gita/aruna.json, A. K. Aruna's English of the Gītā. Run by hand, not in CI:
 *
 *   node vamsha/scripts/import-gita-aruna.mjs SOURCE_DIR
 *
 * SOURCE_DIR must hold BhG-T.htm, https://upasanayoga.org/BhG-T.htm (version 4.1, 2019),
 * which the page licenses CC BY-NC-SA 4.0.
 *
 * His page has the Sanskrit under each passage, and a passage goes to the verses whose
 * Sanskrit it has: the import stops if they differ, or if a verse has no passage or two.
 * The words are his, untouched, but for these:
 *   - he numbers the extra verse of chapter 13 as 13.0, and here it is 13.1, so his
 *     13.n, the references to it in his text included, is 13.n+1 here;
 *   - "BhG-T." is left off the numbers of verses he refers to;
 *   - his 1.26–27 ends with a half-verse that is the start of 1.28 here, so it and his
 *     1.28–29 are one passage;
 *   - he divides Sanskrit words with hyphens ("Dhṛta-rāṣṭra", "kṣetra-jña"): a name or a
 *     single word is written whole, as everywhere here, and only karma-yoga and the like
 *     keep theirs. "Draupatī", "Iśvara", "the pairs the opposites" (5.3) and those in MISPRINTS
 *     below are misprints, put right;
 *   - his dashes ( – ) are set as everywhere here (—).
 * Sanskrit words he sets in italics are kept so, as <i>…</i>.
 *
 * He takes 84 verses in 37 sentences of two to four verses each. In 32 of them his words follow
 * the verses, and DIVIDED sets them beside each verse, so that none stands empty (Vimal took the
 * empty ones for missing verses, 24 December 2026); in the other five (2.42–43, 5.8–9, 8.8–9,
 * 10.4–5 and 10.12–13) the sentence crosses its two verses, and it stays whole at the first. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const src = process.argv[2];
if (!src) { console.error("usage: node vamsha/scripts/import-gita-aruna.mjs SOURCE_DIR"); process.exit(1); }
const data = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "gita");
const html = fs.readFileSync(path.join(src, "BhG-T.htm"), "utf8");
const chapters = JSON.parse(fs.readFileSync(path.join(data, "verses.json"), "utf8")).chapters;
const ours = new Map(chapters.flatMap((c) => c.verses.map((v) => [`${c.n}.${v.v}`, v.sa.join("")])));

const stop = (m) => { console.error(m); process.exit(1); };
const decode = (s) => s.replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const strip = (s) => decode(s.replace(/<[^>]+>/g, ""));
const refs = (s) => s.replace(/BhG-T\./g, "").replace(/\b13\.(\d+)(–\d+)?/g, (m, a, b) => `13.${+a + 1}${b ? `–${+b.slice(1) + 1}` : ""}`);

const APART = /^(?:non-)?(?:karma|jñāna|buddhi|aṣṭāṅga|rāga|ātma|nimitta|iṣṭa|viśva|mat|satya|mahā|Īśvara)-/;
const whole = (t) => t.replace("the pairs the opposites", "the pairs of opposites").replace(/<i>\[/g, "[<i>").replace(/<i>([^<]*)<\/i>/g, (m, w) => `<i>${w.replace(/Draupatī/g, "Draupadī").replace(/Iśvara/g, "Īśvara").replace(/a-sat/g, "asat")
    .replace(/[^\s(),]+/g, (x) => (APART.test(x) || x.startsWith("sat-") ? x : x.replace(/(?<=.)-(.)/g, (h, c) => c.toLowerCase())))}</i>`);

/* A passage's paragraphs: a line of its own for "Arjuna said:", then the translation. */
function paragraphs(h) {
    const kept = h.replace(/<span class="Sm Gray">BhG-T\.[\d.–]+<\/span>/g, "")
        .replace(/<br>|<\/?p>/g, "\n").replace(/<i class="MLg(?: Gray)?">/g, "[[").replace(/<\/i>/g, "]]");
    return refs(strip(kept)).split("\n").map((p) => p.replace(/\s+/g, " ").trim().replace(/ – ?(?!$)/g, "—").replace(/\(– /g, "(").replace(/ –$/, "—")).filter(Boolean)
        .map((p) => whole(p.replace(/\[\[/g, "<i>").replace(/\]\]/g, "</i>")));
}

const passages = [];
for (const m of html.matchAll(/<button class="accordion">((?:<a id="BhG-T\.\d\d\.\d\d">(?:<\/a>)?)+)([\s\S]*?)<\/button>([\s\S]*?)<!-- Content -->\s*(?:<div[\s\S]*?)?([\s\S]*?)<!-- Content -->/g)) {
    const ids = [...m[1].matchAll(/BhG-T\.(\d\d)\.(\d\d)/g)].map(([, c, v]) => [+c, +c === 13 ? +v + 1 : +v]);
    const sa = [...(m[3] + m[4]).matchAll(/<span class="MLg">([\s\S]*?)<\/span>(?=\s*<)/g)].map((x) => x[1].replace(/<br>/g, " ")).join(" ");
    const [c, from] = ids[0], to = ids.at(-1)[1];
    const last = passages.at(-1);
    if (c === 1 && from === 28 && last.from === 26) {
        last.to = to; last.sa += sa; last.en.push(...paragraphs(m[2]));
    } else passages.push({ c, from, to, sa, en: paragraphs(m[2]) });
}

/* The consonants of the Sanskrit (he undoes the sandhi of vowels), without who speaks or the
 * nasals, which he writes differently. */
const letters = (s) => strip(s).replace(/\([^)]*\)/g, "").replace(/(?:श्री-?\s?भगवान्|अर्जुन|सञ्जय|धृत-?राष्ट्र)\s*उवाच/g, "")
    .replace(/[ङञणनम]/g, "").replace(/[^क-ह]/g, "");
function likeness(a, b) { // shared pairs of letters, 0 to 1
    const pairs = (s) => { const n = new Map(); for (let i = 1; i < s.length; i++) n.set(s.slice(i - 1, i + 1), (n.get(s.slice(i - 1, i + 1)) || 0) + 1); return n; };
    const x = pairs(a), y = pairs(b);
    let same = 0;
    for (const [k, n] of x) same += Math.min(n, y.get(k) || 0);
    return (2 * same) / (a.length + b.length - 2);
}

const out = {}, left = new Set(ours.keys());
for (const { c, from, to, sa, en } of passages) {
    let verse = "";
    for (let v = from; v <= to; v++) {
        if (!left.delete(`${c}.${v}`)) stop(`${c}.${v}: not a verse here, or translated twice`);
        verse += ours.get(`${c}.${v}`);
    }
    const like = likeness(letters(sa), letters(verse));
    if (like < 0.9) stop(`${c}.${from}–${to}: his Sanskrit is not ours (${like.toFixed(2)})\n${letters(sa)}\n${letters(verse)}`);
    if (!en.length || en.some((p) => /[<>&]/.test(p.replace(/<\/?i>/g, "")))) stop(`${c}.${from}: unexpected text: ${en.join(" / ")}`);
    out[`${c}.${from}`] = { to, en };
}
if (left.size) stop(`no translation of ${[...left].join(", ")}`);

/* The words with which his English of each later verse of a passage begins. */
const DIVIDED = {
    "1.4": ["<i>Dhṛṣṭaketu</i>", "the powerful <i>Yudhāmanyu</i>"],
    "1.17": ["<i>Drupada</i>, the five sons"],
    "1.20": ["and then said these words", "so that I can examine"],
    "1.24": ["right in front of"],
    "1.26": ["fathers-in-law, and friends", "and being overwhelmed", "my limbs are limp"],
    "1.33": ["teachers, fathers"],
    "1.38": ["how can we"],
    "2.62": ["from anger is delusion"],
    "5.27": ["the one who is contemplative"],
    "6.11": ["Then sitting upon that seat"],
    "6.13": ["being of clear mind"],
    "6.21": ["having gained that which", "know that disassociation"],
    "6.24": ["one should slowly"],
    "8.1": ["Here, in this body"],
    "8.12": ["chanting the single syllable"],
    "11.41": ["and if—while walking"],
    "12.3": ["and those who completely master"],
    "12.6": ["for them whose mind"],
    "12.13": ["always contented"],
    "12.18": ["for whom censure"],
    "13.1": ["The Lord said:"],
    "13.6": ["desire, aversion, pleasure"],
    "13.8": ["dispassion toward sense objects"],
    "13.10": ["unswerving devotion", "being always centered"],
    "14.22": ["who, remaining seemingly", "who is the same in pleasure", "who is the same in respect"],
    "15.3": ["Then that attainment"],
    "16.1": ["harmlessness, truthfulness", "brilliance (expressed"],
    "16.11": ["bound by hundreds"],
    "16.18": ["those hateful, cruel"],
    "17.5": ["who emaciate"],
    "18.36": ["that which in the beginning"],
    "18.51": ["having the disposition", "who is free from a notional"],
};
for (const [id, begins] of Object.entries(DIVIDED)) {
    const [c, from] = id.split(".").map(Number), { to, en } = out[id];
    if (begins.length !== to - from) stop(`${id}: ${begins.length + 1} parts for ${to - from + 1} verses`);
    const parts = [[]];
    let next = 0;
    for (let p of en) {
        for (let at; next < begins.length && (at = p.indexOf(begins[next])) >= 0; next++) {
            if (at) parts.at(-1).push(p.slice(0, at).trimEnd());
            parts.push([]);
            p = p.slice(at);
        }
        parts.at(-1).push(p);
    }
    const all = (list) => list.join(" ").replace(/\s+/g, "");
    if (parts.length !== to - from + 1 || parts.some((p) => !p.length) || all(parts.flat()) !== all(en)) stop(`${id}: cannot be divided as DIVIDED says`);
    parts.forEach((p, i) => (out[`${c}.${from + i}`] = { to: from + i, en: p }));
}

/* Plain misprints of his page, by verse: what it has, and what it means. */
const MISPRINTS = {
    "2.24": [["uncutable", "uncuttable"], ["unwetable", "unwettable"]],
    "2.48": [["whatever they are is", "whatever they are—is"]],
    "3.18": [["any-thing", "anything"]],
    "3.20": [["approriately", "appropriately"]],
    "4.11": [["which-ever", "whichever"]],
    "5.4": [["knowlege", "knowledge"]],
    "6.1": [["in terms of a having a", "in terms of having a"]],
    "8.10": [["eye-brows", "eyebrows"]],
    "8.13": [["thus freed.", "thus freed)."]],
    "9.23": [["</i>) .", "</i>)."]],
    "10.25": [["Bṛgu", "Bhṛgu"]],
    "12.14": [["resolve,with", "resolve, with"]],
    "13.6": [["intension", "intention"]],
    "13.19": [["<i>kṣetrajña</i>, the <i>jñāna</i>", "<i>kṣetra</i>, the <i>jñāna</i>"]], // the field, not its knower
    "13.26": [["pūjyā", "pūjā"]],
    "14.23": [["does not waiver", "does not waver"]],
    "15.12": [["world. Which is", "world, which is"]],
    "16.2": [["agitation,;", "agitation,"]],
    "17.23": [["Om tad sat", "Om tat sat"]], // as he has it in 17.25
};
for (const [id, list] of Object.entries(MISPRINTS)) for (const [has, means] of list) {
    const i = out[id].en.findIndex((p) => p.includes(has));
    if (i < 0 || out[id].en.join("¶").split(has).length !== 2) stop(`${id}: “${has}” is not there once to correct`);
    out[id].en[i] = out[id].en[i].replace(has, means);
}
// of the sixty lines that name a speaker, the one that his page has only in Sanskrit
if (out["4.1"].en.length !== 1) stop("4.1: it has its speaker now");
out["4.1"].en.unshift("The Lord said:");

const about = "A. K. Aruna's English of the Gītā (https://upasanayoga.org/BhG-T.htm, version 4.1, 2019), CC BY-NC-SA 4.0. Made by scripts/import-gita-aruna.mjs; do not edit. Keyed by a passage's first verse; `to` is its last, `en` its paragraphs.";
fs.writeFileSync(path.join(data, "aruna.json"), `{\n"_about": ${JSON.stringify(about)},\n"passages": {\n${[...ours.keys()].filter((k) => out[k]).map((k) => `${JSON.stringify(k)}: ${JSON.stringify(out[k])}`).join(",\n")}\n}\n}\n`);
const joint = Object.entries(out).filter(([k, v]) => v.to !== +k.split(".")[1]).map(([k, v]) => `${k}–${v.to}`);
console.log(`${ours.size} verses, all with his English; translated together: ${joint.join(", ")}`);
