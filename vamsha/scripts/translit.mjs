/* Mechanical transliteration between IAST (Roman) and Devanagari, for Sanskrit.
 *
 *   toDevanagari("karmaṇy evādhikāras te")   → "कर्मण्येवाधिकारस्ते"
 *   toIAST("कर्मण्येवाधिकारस्ते")             → "karmaṇyevādhikāraste"
 *
 * toDevanagari follows the way Devanagari is printed: a word that ends in a
 * consonant joins the next word, compound hyphens disappear (also one that
 * ends a line, where the compound runs into the next), and an avagraha (')
 * joins the word before it. | and / become daṇḍas, || and // double ones. */

const VOWELS = [
    ["ai", "ऐ", "ै"], ["au", "औ", "ौ"],
    ["ā", "आ", "ा"], ["ī", "ई", "ी"], ["ū", "ऊ", "ू"], ["ṝ", "ॠ", "ॄ"], ["ḹ", "ॡ", "ॣ"],
    ["a", "अ", ""], ["i", "इ", "ि"], ["u", "उ", "ु"], ["ṛ", "ऋ", "ृ"], ["ḷ", "ऌ", "ॢ"],
    ["e", "ए", "े"], ["o", "ओ", "ो"],
];
const CONSONANTS = [
    ["kh", "ख"], ["gh", "घ"], ["ch", "छ"], ["jh", "झ"], ["ṭh", "ठ"], ["ḍh", "ढ"],
    ["th", "थ"], ["dh", "ध"], ["ph", "फ"], ["bh", "भ"],
    ["k", "क"], ["g", "ग"], ["ṅ", "ङ"], ["c", "च"], ["j", "ज"], ["ñ", "ञ"],
    ["ṭ", "ट"], ["ḍ", "ड"], ["ṇ", "ण"], ["t", "त"], ["d", "द"], ["n", "न"],
    ["p", "प"], ["b", "ब"], ["m", "म"], ["y", "य"], ["r", "र"], ["l", "ल"],
    ["v", "व"], ["ś", "श"], ["ṣ", "ष"], ["s", "स"], ["h", "ह"], ["ḻ", "ळ"],
];
const DIGITS = "०१२३४५६७८९";
const VIRAMA = "्";

const LETTER = new Map([...VOWELS.map(([r, s, m]) => [r, { t: "V", s, m }]), ...CONSONANTS.map(([r, s]) => [r, { t: "C", s }])]);

/** Split IAST into tokens: {t: "C"|"V"|"X", s: devanagari, m: mātrā}. */
function tokenize(text) {
    const s = text.normalize("NFC").toLowerCase().replace(/ṁ/g, "ṃ").replace(/[’‘]/g, "'");
    const out = [];
    let i = 0;
    while (i < s.length) {
        if (s[i + 1] === "\u0310" && s[i] === "m") { out.push({ t: "X", s: "ँ", mark: true }); i += 2; continue; } // m̐, before m alone is read
        const two = LETTER.get(s.slice(i, i + 2)), known = two || LETTER.get(s[i]); // kh before k, ai before a
        if (known) { out.push(known); i += two ? 2 : 1; continue; }
        const ch = s[i];
        if (ch === "ï" || ch === "ü") out.push(ch === "ï" ? { t: "V", s: "इ", m: "ि" } : { t: "V", s: "उ", m: "ु" }); // a hiatus: praüga is प्रउग
        else if (ch === "ṃ") out.push({ t: "X", s: "ं", mark: true });
        else if (ch === "ḥ") out.push({ t: "X", s: "ः", mark: true });
        else if (ch === "\u030d") out.push({ t: "X", s: "॑", mark: true });
        else if (ch === "\u0331") out.push({ t: "X", s: "॒", mark: true });
        else if (ch >= "0" && ch <= "9") out.push({ t: "X", s: DIGITS[+ch] });
        else out.push({ t: "X", s: ch });
        i += 1;
    }
    return out;
}

export function toDevanagari(text) {
    // daṇḍas first, so that the slash and bar never reach the tokenizer
    let s = text.replace(/\|\||\/\//g, "॥").replace(/[|/]/g, "।");
    // compound hyphens join; an avagraha joins the word before it
    s = s.replace(/([^\s\d])-(?=\S)|(\d)-(?=\D)(?=\S)/g, "$1$2").replace(/(\d)-(?=\d)/g, "$1–").replace(/([^\s-])-(?=\s*$)/, "$1").replace(/\s+'/g, "'");
    const tok = tokenize(s);
    let out = "";
    for (let i = 0; i < tok.length; i++) {
        const k = tok[i];
        if (k.t === "C") {
            out += k.s;
            const next = tok[i + 1];
            if (next && next.t === "V") { out += next.m; i += 1; }
            else {
                out += VIRAMA;
                // a word ending in a consonant joins the next word, as in print
                let j = i + 1;
                while (j < tok.length && tok[j].t === "X" && tok[j].s === " ") j++;
                if (j > i + 1 && j < tok.length && (tok[j].t === "C" || tok[j].t === "V")) i = j - 1;
            }
        } else if (k.t === "V") out += k.s;
        else if (k.s === "'") out += "ऽ";
        else out += k.s;
    }
    // a virāma before a vowel sign cannot happen, but one before a joined vowel can:
    // "स्त्व् अ" was folded into "स्त्वअ" above; make the vowel a sign instead
    const signFor = Object.fromEntries(VOWELS.map(([, ind, mat]) => [ind, mat]));
    out = out.replace(new RegExp(VIRAMA + "([अआइईउऊऋॠऌॡएऐओऔ])", "g"), (m, v) => signFor[v]);
    // ṃ, ḥ and m̐ come before the Vedic accent: after it they would hang on a dotted circle
    out = out.replace(/([\u0951\u0952])([\u0901-\u0903])/g, "$2$1");
    out = out.replace(/ +([।॥])/g, " $1").replace(/ {2,}/g, " ");
    const odd = out.match(/[^\u0900-\u097f\s\u2060.,;:?!'"“”‘’()[\]–—…-]/g);
    if (odd) for (const c of odd) { const e = strange.get(c) || []; strange.set(c, e); if (e.length < 400) e.push(text); }
    return out;
}

/** What toDevanagari was given that is no Sanskrit, by the sign: the build stops if there is any. */
export const strange = new Map();

const D2I_CONS = Object.fromEntries(CONSONANTS.map(([r, d]) => [d, r]));
const D2I_IND = Object.fromEntries(VOWELS.map(([r, ind]) => [ind, r]));
const D2I_MAT = Object.fromEntries(VOWELS.filter(([, , m]) => m).map(([r, , m]) => [m, r]));

export function toIAST(text) {
    const s = text.normalize("NFC").replace(/[\u200c\u200d]/g, "");
    let out = "";
    for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (D2I_CONS[ch]) {
            out += D2I_CONS[ch];
            const next = s[i + 1];
            if (next === VIRAMA) i += 1;
            else if (D2I_MAT[next]) { out += D2I_MAT[next]; i += 1; }
            else out += "a";
        } else if (D2I_IND[ch]) out += D2I_IND[ch];
        else if (ch === "ं") out += "ṃ";
        else if (ch === "ः") out += "ḥ";
        else if (ch === "ँ") out += "m̐";
        else if (ch === "॑") out += "\u030d";
        else if (ch === "॒") out += "\u0331";
        else if (ch === "ऽ") out += "'";
        else if (ch === "ॐ") out += "oṃ";
        else if (ch === "॥") out += "||";
        else if (ch === "।") out += "|";
        else if (DIGITS.includes(ch)) out += String(DIGITS.indexOf(ch));
        else out += ch;
    }
    return out;
}
