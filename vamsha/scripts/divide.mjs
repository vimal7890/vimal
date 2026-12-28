/* Sets a line's words apart in the transliteration where the input runs them together, as Devanagari does:
 *
 *   divide("sa vai vivasvataḥ putro manurāsīditi śrutam", words)  →  "… putro manur āsīd iti śrutam"
 *
 * `words` is the verse's anvaya (anvaya.mjs), which knows its words. Each run of letters is read as a
 * row of them, with what sandhi does where they meet, in the way that leaves the fewest letters over;
 * and a space is put in where two of them meet and the first ends in a consonant. So the letters
 * stay, and the Devanagari made from the line is the same. Vowels that have run together stay so
 * (cāpi, rājovāca), as they do in print. For the import of a text that has an anvaya and whose file
 * runs its words together: none of those here now does (the Bhāgavata did). */

const SOUND = /(?:[kgcjṭḍtdpb]h|ai|au|m̐|\p{L}|['’])/gu;
const VOWEL = new Set("a ā i ī u ū ṛ ṝ ḷ e o ai au".split(" "));
const table = (o) => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => k.split(" ").map((x) => [x, v.map((f) => f.split(" "))])));
/* how a word's last sounds may stand before another word: first those that leave a consonant at its end */
const CLOSED = table({
    "ḥ s r": ["r", "ś", "ṣ", "s"], "m ṃ": ["m", "ṅ", "ñ", "n"], "t d": ["t", "d", "n", "c", "j", "l", "ṭ", "ḍ"],
    n: ["n", "n n", "ṃ ś", "ṃ s", "ṃ ṣ", "ñ", "ñ ś", "ṇ", "ṇ ṇ", "m̐ l", "l"], "k g": ["k", "g", "ṅ"], "ṭ ḍ": ["ṭ", "ḍ", "ṇ"], "p b": ["p", "b", "m"], ṅ: ["ṅ", "ṅ ṅ"],
    "i ī": ["y"], "u ū": ["v"], ṛ: ["r"], ai: ["ā y"], au: ["ā v"], o: ["a v"], e: ["a y"],
});
/* then those that leave it open */
const OPEN = table({ "ḥ s": ["ḥ"], "m ṃ": ["ṃ"], n: ["ṃ", "m̐"], e: ["a"], ai: ["ā"], o: ["a"], au: ["ā"] });
/* and "aḥ", "āḥ": yato, tata, devā */
const AH = [["o"], ["a"]], AAH = [["ā"]];
/* a word's first sound after a consonant */
const FIRST = table({ ś: ["ś", "ch"], h: ["h", "gh", "dh", "ḍh", "bh"], ch: ["ch", "c ch"] });
/* two vowels run into one, by the second: a + i is e; the first may be any that gives this */
const INTO = { a: "ā", ā: "ā", i: "ī e ai", ī: "ī e", u: "ū o", ū: "ū o", e: "ai", ai: "ai", o: "au", au: "au" };
const FROM = { a: "ā e o ai au", ā: "ā e o ai au", i: "ī", ī: "ī", u: "ū", ū: "ū" };
const within = (o, a, b) => (o[a] || "").split(" ").includes(b);
const ELIDED = /^['’]$/; // the a that is lost after e and o: yato 'nvayāt
const NASAL = /^[mnñṅṇṃ]$/;
/* s and n turn into ṣ and ṇ by what stands before them, and a nasal follows the letter after it */
const alike = (a, b) => a === b || (/^[nṇ]$/.test(a) && /^[nṇ]$/.test(b)) || (/^[sṣ]$/.test(a) && /^[sṣ]$/.test(b)) || (NASAL.test(a) && NASAL.test(b) && (a === "ṃ" || b === "ṃ")) || (a === "t" && b === "ṭ") || (a === "th" && b === "ṭh");
const soundsOf = (w) => w.normalize("NFC").toLowerCase().replace(/ṁ/g, "ṃ").match(SOUND) || [];
const has = (t, p, f) => f.every((x, i) => t[p + i] === x);

/** Where the member `m` can end in the token `t` if it begins at `p` (`shared`: with the vowel before `p`, run into it). */
function* fits(m, t, p, shared) {
    const heads = shared
        ? (within(INTO, m[0], t[p - 1]) ? [0] : m[0] === "ṛ" && t[p - 1] === "a" && t[p] === "r" ? [1] : [])
        : m[0] === "a" && ELIDED.test(t[p]) ? [1]
            : (p && !VOWEL.has(t[p - 1]) && FIRST[m[0]] || [[m[0]]]).filter((f) => has(t, p, f)).map((f) => f.length);
    for (const h of heads) {
        if (m.length === 1 && !shared) { yield* tail(m, 0, t, p, 0); continue; }
        let i = 1, q = p + h, s = h || 0.5;
        if (m.length === 1) { yield [q, "open", s]; continue; }
        for (;;) {
            if (i >= m.length - 2) yield* tail(m, i, t, q, s);
            if (i < m.length && q < t.length && alike(m[i], t[q])) { s += m[i] === t[q] ? 1 : 0.9; i++; q++; } else break;
        }
    }
}
/** The end of a member from its sound `i` on, when only one or two are left. */
function* tail(m, i, t, q, s) {
    const left = m.slice(i);
    if (!left.length) return;
    if (left.length === 2) {
        const both = left.join("");
        if (both === "aḥ" || both === "as") for (const f of AH) { if (has(t, q, f)) yield [q + 1, "open", s + 1.5]; }
        if (both === "āḥ" || both === "ās") for (const f of AAH) { if (has(t, q, f)) yield [q + 1, "open", s + 1.5]; }
        return;
    }
    const [x] = left;
    if (t[q] === x) yield [q + 1, VOWEL.has(x) || /^[ḥṃ]$/.test(x) ? "open" : "closed", s + 1];
    for (const f of CLOSED[x] || []) if (has(t, q, f) && !(f.length === 1 && f[0] === x)) yield [q + f.length, "closed", s + 0.8 * f.length];
    for (const f of OPEN[x] || []) if (has(t, q, f) && f[0] !== x) yield [q + 1, "open", s + 0.7];
    if (VOWEL.has(x) && t[q] !== undefined && (within(FROM, x, t[q]) || t[q] === x)) yield [q + 1, "shared", s + 0.6];
}
/** Where a whole word can end, its members meeting by the same rules. */
function* reach(members, k, t, p, shared, s = 0) {
    for (const [q, how, n] of fits(members[k], t, p, shared)) {
        if (k === members.length - 1) yield [q, how, s + n];
        else yield* reach(members, k + 1, t, q, how === "shared", s + n);
    }
}

/** The places in the token where a space belongs: the best row of the verse's words, by how many sounds it explains. */
function places(t, words) {
    const best = new Map([["0", { score: 0, from: null }]]), end = t.length;
    const put = (key, score, from, cut) => { const o = best.get(key); if (!o || score > o.score) best.set(key, { score, from, ...cut }); };
    for (let p = 0; p < end; p++) for (const shared of [false, true]) {
        const key = `${p}${shared ? "+" : ""}`, here = best.get(key);
        if (!here) continue;
        for (const m of words) for (const [q, how, s] of reach(m, 0, t, p, shared)) {
            if (q > end) continue;
            put(`${q}${how === "shared" ? "+" : ""}`, here.score + s - 0.6, key, { word: true, how });
        }
        if (!shared) put(`${p + 1}`, here.score - 1.2, key, { word: false });
    }
    const row = [];
    for (let key = `${end}`; key !== null && key !== "0"; key = best.get(key).from) row.unshift({ at: parseInt(key, 10), ...best.get(key) });
    const some = (at) => /^c(i[tdnjcl]|ana)/.test(t.slice(at, at + 4).join("")) && /k(aś|āś|iñ|utaś|athañ|asmiṃś|āṃś)$/.test(t.slice(0, at).join("")); // kaścit, kiñcana: one word
    return row.flatMap((x, i) => (x.word && x.how === "closed" && row[i + 1]?.word && !some(x.at) ? [x.at] : []));
}

/** The line that says who speaks: ṛṣiruvāca → ṛṣir uvāca. */
export const speaks = (line) => line.replace(/(?<=[^\saāiīuūṛeo-])(?=(?:uvāca|ūcuḥ|ūcatuḥ)$)/u, " ");

export function divide(line, words) {
    const list = [...new Set(words.flatMap(([w]) => w.replace(/[()]/g, " ").split(/\s+/)))].map((w) => w.split("-").map(soundsOf).filter((x) => x.length)).filter((m) => m.length);
    return line.replace(/[\p{L}\p{M}'’]+/gu, (token) => {
        const at = [...token.matchAll(SOUND)], t = at.map((x) => x[0].toLowerCase());
        if (t.length < 3) return token;
        let out = "", from = 0;
        for (const p of places(t, list)) if (p < t.length) { out += `${token.slice(from, at[p].index)} `; from = at[p].index; }
        return out + token.slice(from);
    });
}
