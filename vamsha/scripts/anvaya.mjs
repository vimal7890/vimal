/* The anvaya: a verse's words set in prose order, sandhi undone, each with its meaning.
 *
 * data/<text>/anvaya/<part>.txt holds it, a block per verse, a line per word:
 *
 *     [v1]
 *     dhṛtarāṣṭraḥ uvāca = Dhṛtarāṣṭra said
 *     (he) sañjaya = O Sañjaya
 *
 * [v1] is the verse's anchor in the reader; round brackets mark a word that the verse
 * leaves to be understood. A part without a file has no anvaya yet, and its page does
 * not mention one. How they are written: tools/translation/STYLE-anvaya.md.
 *
 * problems() checks a block against its verse by sound: it looks for every word in the
 * verse, allowing for sandhi, and then for stretches of the verse that no word covers.
 * The build stops on either, so a skipped or invented word does not reach a page. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const ANVAYA_SHOW = { key: "anvaya", label: "Anvaya (word by word)", on: true };

export const ANVAYA_CREDIT = (up) => `Anvaya (the words in prose order, each with its meaning) made for this site by Claude, an AI model made by Anthropic; not checked by a scholar. <a href="${up}attributions.html#anvaya">About the anvaya</a>.`;

/** {v1: [[word, meaning], …], …} from the text of a file; throws on a line it cannot read. */
export function parseAnvaya(text, name = "anvaya") {
    const out = {};
    let cur = null;
    text.normalize("NFC").split("\n").forEach((raw, i) => {
        const line = raw.trim();
        if (!line) return;
        const at = `${name}, line ${i + 1}`;
        const head = line.match(/^\[(\S+)\]$/);
        if (head) {
            if (out[head[1]]) throw new Error(`${at}: ${head[1]} is there twice`);
            cur = out[head[1]] = [];
            return;
        }
        const m = line.match(/^([^=]+?) = ([^=]+)$/);
        if (!m || !cur) throw new Error(`${at}: not “word = meaning”: ${line}`);
        if (/[;<>]/.test(line)) throw new Error(`${at}: a semicolon or angle bracket: ${line}`);
        cur.push([m[1], m[2]]);
    });
    return out;
}

/** The anvaya of one part of a text, checked against its verses ([{id, l}, …]); null when not made yet. */
export function loadAnvaya(text, part, verses) {
    const file = path.join(root, "data", text, "anvaya", `${part}.txt`);
    if (!fs.existsSync(file)) return null;
    const name = `data/${text}/anvaya/${part}.txt`;
    const data = parseAnvaya(fs.readFileSync(file, "utf8"), name);
    const wrong = checkPart(data, verses);
    if (wrong.length) throw new Error(`${name}:\n  ${wrong.join("\n  ")}`);
    return data;
}

/** The words as a running paragraph: “word… meaning; word… meaning.” */
export const anvayaHtml = (words, esc, lang = "sa-Latn") =>
    `<p class="anvaya">${words.map(([w, m]) => `<span class="aw"><i lang="${lang}">${esc(w)}</i>… ${esc(m)}</span>`).join("; ")}.</p>`;

export function checkPart(data, verses) {
    const ids = new Set(verses.map((v) => v.id));
    const wrong = Object.keys(data).filter((id) => !ids.has(id)).map((id) => `[${id}]: no such verse`);
    for (const v of verses) {
        if (v.without) { if (data[v.id]) wrong.push(`[${v.id}]: has none by choice (noAnvaya in the catalogue)`); }
        else if (!data[v.id]) wrong.push(`[${v.id}]: missing`);
        else {
            const found = problems(data[v.id], v.l);
            // `alt`: the verse as the site's notes mend it
            if (found.length && !(v.alt && !problems(data[v.id], v.alt).length)) for (const p of found) wrong.push(`[${v.id}]: ${p}`);
        }
    }
    return wrong;
}

/* ---- the check by sound ---- */
const LETTERS = /^(?:[kgcjṭḍtdpb]h|ai|au|m̐|.)/u;
function sounds(s) {
    let t = s.normalize("NFC").toLowerCase().replace(/[\u030d\u0331\u0301\u0300]/g, "").normalize("NFD")
        .replace(/[\u0331\u030d]/g, "").normalize("NFC")
        .replace(/ṁ|m̐/g, "ṃ").replace(/ḻ/g, "ḷ").replace(/[^\p{L}]/gu, "");
    const out = [];
    while (t) { const m = t.match(LETTERS)[0]; out.push(m); t = t.slice(m.length); }
    return out;
}
const CLASS = {};
[["n", "ṃ m n ṅ ñ ṇ l"], ["s", "ḥ s ś ṣ r o"], ["k", "k g kh gh h ṅ"], ["c", "c j ch jh ś t d ñ"], ["ṭ", "ṭ ḍ ṭh ḍh ṇ ḷ t d ṣ"],
    ["t", "t d th dh n l"], ["h", "h dh"], ["p", "p b ph bh m"], ["i", "i ī y e ai"], ["u", "u ū v o au"], ["r", "ṛ r ṝ"], ["a", "a ā e o ai au"]]
    .forEach(([k, v]) => v.split(" ").forEach((x) => (CLASS[x] ||= new Set()).add(k)));
const VOWEL = new Set("a ā i ī u ū ṛ ṝ ḷ e o ai au".split(" "));
const near = (a, b) => { const A = CLASS[a], B = CLASS[b]; if (A && B) for (const x of A) if (B.has(x)) return true; return false; };
/* A change counts little at a word's edges, where sandhi works, and fully inside it. */
const swap = (a, b, edge) => (a === b ? 0 : near(a, b) ? (edge ? 0.15 : 0.5) : VOWEL.has(a) && VOWEL.has(b) ? (edge ? 0.4 : 0.9) : 1);

/* The build looks for half a million words in their verses, so the sounds are numbered (`coded`) and the
 * cost of every pair is worked out once. */
const NUMBER = new Map(), EDGE = [], INSIDE = [], MOST = 128;
function number(x) {
    let n = NUMBER.get(x);
    if (n !== undefined) return n;
    NUMBER.set(x, n = NUMBER.size);
    if (n >= MOST) throw new Error("anvaya.mjs: more different sounds than there is room for");
    for (const [y, m] of NUMBER) for (const [table, edge] of [[EDGE, true], [INSIDE, false]]) { table[n * MOST + m] = swap(x, y, edge); table[m * MOST + n] = swap(y, x, edge); }
    return n;
}
const coded = (list) => Uint8Array.from(list, number);
let prev = new Float64Array(512), cur = new Float64Array(512), from = new Int32Array(512), f = new Int32Array(512);

/** Where `w` fits best in `v` (both `coded`): {cost, from, to}. A sound another word stands on costs `fee` more. */
function place(w, v, used, fee) {
    const n = w.length, m = v.length;
    if (m >= prev.length) [prev, cur, from, f] = [new Float64Array(2 * m), new Float64Array(2 * m), new Int32Array(2 * m), new Int32Array(2 * m)];
    for (let j = 0; j <= m; j++) { prev[j] = 0; from[j] = j; }
    for (let i = 1; i <= n; i++) {
        const edge = i <= 1 || i >= n - 1, out = edge ? 0.45 : 1, table = edge ? EDGE : INSIDE, row = w[i - 1] * MOST;
        cur[0] = prev[0] + out; f[0] = 0;
        for (let j = 1; j <= m; j++) {
            const a = prev[j - 1] + table[row + v[j - 1]] + (used[j - 1] ? fee : 0), b = prev[j] + out, c = cur[j - 1] + 0.9;
            if (a <= b && a <= c) { cur[j] = a; f[j] = from[j - 1]; } else if (b <= c) { cur[j] = b; f[j] = from[j]; } else { cur[j] = c; f[j] = f[j - 1]; }
        }
        [prev, cur, from, f] = [cur, prev, f, from];
    }
    let to = 0;
    for (let j = 1; j <= m; j++) if (prev[j] < prev[to]) to = j;
    return { cost: prev[to], from: from[to], to };
}

/** A compound's sounds with the vowels run together where its members meet (vṛka-ādīn: vṛkādīn); null if none do. */
function joined(w) {
    const parts = w.split("-").map(sounds).filter((s) => s.length);
    let met = false;
    const out = parts.reduce((a, b) => {
        const x = a.at(-1), y = b[0], rest = b.slice(1), head = a.slice(0, -1);
        const to = /^[aā]$/.test(x) ? { a: ["ā"], ā: ["ā"], i: ["e"], ī: ["e"], u: ["o"], ū: ["o"], ṛ: ["a", "r"], e: ["ai"], ai: ["ai"], o: ["au"], au: ["au"] }[y]
            : /^[iī]$/.test(x) && VOWEL.has(y) ? (/^[iī]$/.test(y) ? ["ī"] : ["y", y])
                : /^[uū]$/.test(x) && VOWEL.has(y) ? (/^[uū]$/.test(y) ? ["ū"] : ["v", y]) : null;
        if (!to) return [...a, ...b];
        met = true;
        return [...head, ...to, ...rest];
    }, parts.shift() || []);
    return met ? out : null;
}

/** What is wrong with a verse's anvaya: words not in the verse, and parts of the verse with no word. */
export function problems(words, lines) {
    // Two short words alike can settle in each other's way, and a wrong place can cost less than the right one
    // while a compound's vowels stand apart; so when it does not come out, the words are tried in the opposite
    // order and with the vowels joined.
    let best = null;
    for (const [list, join] of [[words, false], [words, true], [[...words].reverse(), false], [[...words].reverse(), true]]) {
        const wrong = attempt(list, lines, join);
        if (!best || wrong.length < best.length) best = wrong;
        if (!best.length) break;
    }
    return best;
}

function attempt(words, lines, join) {
    const verse = sounds(lines.join(" ")), heard = coded(verse);
    const pieces = words.flatMap(([w]) => w.replace(/\([^)]*\)/g, " ").split(/\s+/)).map((w) => { const run = join && joined(w); return [w, coded(sounds(w)), run && coded(run)]; }).filter(([, s]) => s.length);
    // The longest words first, since they can stand in one place only; then every word again
    // with the others in place, a shared sound costing more each time, until each has its own.
    // Long passages say the same thing over and over, and one round does not sort them out.
    pieces.sort((a, b) => b[1].length - a[1].length);
    const used = verse.map(() => 0); // how many words stand on each sound
    const at = new Array(pieces.length).fill(null);
    const mark = (p, by) => { if (p) for (let j = p.from; j < p.to; j++) used[j] += by; };
    const limit = (s) => Math.max(1.05, s.length * 0.3);
    const shared = (p) => { let n = 0; for (let j = p.from; j < p.to; j++) if (used[j]) n++; return n; };
    let best = null;
    for (const [round, fee] of [0.3, 0.3, 0.3, 0, 0.05, 0.1, 0.2, 0.3, 0.45, 0.6, 0.8].entries()) {
        pieces.forEach(([, s, run], i) => {
            mark(at[i], -1);
            let p = place(s, heard, used, fee);
            const q = run && place(run, heard, used, fee);
            if (q && q.cost < p.cost) p = q;
            const full = p.cost;
            p.cost -= shared(p) * fee;
            // a word may take a place only another word's sounds give it from the fourth round on: that word may then move
            if ((round < 3 ? full : p.cost) <= limit(s)) at[i] = p;
            mark(at[i], 1);
        });
        const wrong = [];
        pieces.forEach(([w, s], i) => {
            mark(at[i], -1);
            if (!at[i] || (round > 2 && at[i].cost + shared(at[i]) * 0.3 > limit(s))) wrong.push(`“${w}” is not in the verse`);
            mark(at[i], 1);
        });
        wrong.push(...gaps(verse, used));
        if (!best || wrong.length < best.length) best = wrong;
        if (!best.length) break;
    }
    return best;
}

function gaps(verse, used) {
    const out = [];
    for (let j = 0; j < verse.length; j++) {
        if (used[j]) continue;
        let k = j;
        while (k < verse.length && !used[k]) k++;
        const run = verse.slice(j, k);
        if (run.length >= 3 || (run.length === 2 && run.some((x) => VOWEL.has(x)) && !VOWEL.has(run[0]))) {
            out.push(`no word for “${run.join("")}” (…${verse.slice(Math.max(0, j - 6), j).join("")}|${run.join("")}|${verse.slice(k, k + 6).join("")}…)`);
        }
        j = k;
    }
    return out;
}
